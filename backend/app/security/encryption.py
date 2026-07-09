import os
import logging
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from app.config import settings

logger = logging.getLogger("synapse_security")

class KMSManager:
    """
    Gestor de llaves KMS con Envelope Encryption (cifrado en sobre de dos niveles).
    Utiliza una llave maestra KEK (Key Encryption Key) para cifrar y descifrar las
    DEK (Data Encryption Keys) que se persisten en la tabla kms_keys de la base de datos.
    """
    def __init__(self):
        self._active_key = None
        self._key_history = []
        self._initialized = False
        try:
            self._kek = bytes.fromhex(settings.MASTER_KEK_HEX)
        except Exception:
            # Fallback seguro para inicialización local de desarrollo
            self._kek = AESGCM.generate_key(bit_length=256)

    def _lazy_init(self):
        if self._initialized:
            return
        
        # Conexión local tardía para evitar colisiones circulares de imports en SQLAlchemy
        from app.database.connection import SessionLocal
        from app.database.models import KMSKey
        import hashlib
        
        db = SessionLocal()
        try:
            # Leer todas las llaves ordenadas por fecha de rotación
            db_keys = db.query(KMSKey).order_by(KMSKey.rotated_at.asc()).all()
            
            if not db_keys:
                # Tabla vacía: inicializar la primera DEK
                logger.info("Inicializando la base de datos de KMS por primera vez...")
                initial_dek = AESGCM.generate_key(bit_length=256)
                
                # Cifrar (wrap) la DEK con la KEK
                aesgcm_kek = AESGCM(self._kek)
                nonce = os.urandom(12)
                encrypted_dek = nonce + aesgcm_kek.encrypt(nonce, initial_dek, None)
                
                db_key = KMSKey(
                    key_hash=hashlib.sha256(initial_dek).hexdigest(),
                    encrypted_dek=encrypted_dek,
                    active=True
                )
                db.add(db_key)
                db.commit()
                db.refresh(db_key)
                db_keys = [db_key]
            
            # Descifrar (unwrap) cada DEK y cargarlas en memoria
            self._key_history = []
            for k in db_keys:
                nonce = k.encrypted_dek[:12]
                ciphertext = k.encrypted_dek[12:]
                aesgcm_kek = AESGCM(self._kek)
                dek = aesgcm_kek.decrypt(nonce, ciphertext, None)
                self._key_history.append(dek)
                if k.active:
                    self._active_key = dek
            
            # Garantizar que haya una llave activa
            if not self._active_key and self._key_history:
                self._active_key = self._key_history[-1]
                
            self._initialized = True
            logger.info(f"KMSManager cargado exitosamente. Total llaves en historial: {len(self._key_history)}")
        except Exception as e:
            logger.error(f"Error cargando llaves persistentes de KMS: {str(e)}")
            # Fallback en memoria si la base de datos no está disponible
            fallback_dek = bytes.fromhex(settings.AES_KEY_HEX)
            self._active_key = fallback_dek
            self._key_history = [fallback_dek]
        finally:
            db.close()

    def get_active_key(self) -> bytes:
        self._lazy_init()
        return self._active_key

    def get_key_history(self) -> list[bytes]:
        self._lazy_init()
        return self._key_history

    def rotate_key(self) -> str:
        self._lazy_init()
        from app.database.connection import SessionLocal
        from app.database.models import KMSKey
        import hashlib
        from datetime import datetime
        
        db = SessionLocal()
        try:
            new_dek = AESGCM.generate_key(bit_length=256)
            
            # Cifrar nueva DEK con la KEK
            aesgcm_kek = AESGCM(self._kek)
            nonce = os.urandom(12)
            encrypted_dek = nonce + aesgcm_kek.encrypt(nonce, new_dek, None)
            
            # Desactivar llaves anteriores e insertar la nueva
            db.query(KMSKey).update({KMSKey.active: False})
            
            db_key = KMSKey(
                key_hash=hashlib.sha256(new_dek).hexdigest(),
                encrypted_dek=encrypted_dek,
                active=True,
                rotated_at=datetime.utcnow()
            )
            db.add(db_key)
            db.commit()
            
            # Actualizar en memoria
            self._active_key = new_dek
            self._key_history.append(new_dek)
            
            logger.info("Llave de datos (DEK) rotada exitosamente mediante Envelope Encryption y persistida en BD.")
            return new_dek.hex()
        except Exception as e:
            db.rollback()
            logger.error(f"Error al rotar llave en base de datos: {str(e)}")
            raise e
        finally:
            db.close()

kms = KMSManager()

def encrypt_data(plain_text: str) -> bytes:
    """Cifra texto plano usando AES-256-GCM y la llave KMS activa actual."""
    if not plain_text:
        return b""
    try:
        aes_gcm = AESGCM(kms.get_active_key())
        nonce = os.urandom(12)
        ciphertext = aes_gcm.encrypt(nonce, plain_text.encode("utf-8"), None)
        return nonce + ciphertext
    except Exception as e:
        logger.error(f"Encryption failed: {str(e)}")
        raise e

def decrypt_data(encrypted_bytes: bytes) -> str:
    """Descifra datos binarios recorriendo el historial de llaves KMS."""
    if not encrypted_bytes:
        return ""
    if len(encrypted_bytes) < 12:
        raise ValueError("Invalid cipher structure - too short.")
        
    nonce = encrypted_bytes[:12]
    ciphertext = encrypted_bytes[12:]
    
    for key in reversed(kms.get_key_history()):
        try:
            aes_gcm = AESGCM(key)
            decrypted = aes_gcm.decrypt(nonce, ciphertext, None)
            return decrypted.decode("utf-8")
        except Exception:
            continue
            
    raise ValueError("Decryption failed. Key mismatch or payload corruption.")
