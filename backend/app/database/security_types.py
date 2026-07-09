from sqlalchemy.types import TypeDecorator, LargeBinary
from app.security.encryption import encrypt_data, decrypt_data

class EncryptedText(TypeDecorator):
    """
    SQLAlchemy Custom TypeDecorator.
    Automatically encrypts string data using AES-256-GCM before database insertion
    and decrypts it into plain text on database reads.
    
    Persists data in the DB as LargeBinary (bytea in PostgreSQL).
    """
    impl = LargeBinary
    cache_ok = True

    def process_bind_param(self, value, dialect):
        if value is None:
            return None
        if not isinstance(value, str):
            value = str(value)
        return encrypt_data(value)

    def process_result_value(self, value, dialect):
        if value is None:
            return None
        try:
            return decrypt_data(value)
        except Exception as e:
            # Return placeholder/error if decryption keys mismatch
            return f"[Decryption Error: {str(e)}]"
