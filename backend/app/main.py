import os
import uuid
import hashlib
import aiofiles
from fastapi import FastAPI, Depends, HTTPException, Request, Header, File, UploadFile, Form, status
from fastapi.middleware.cors import CORSMiddleware
from starlette.concurrency import run_in_threadpool
from sqlalchemy.orm import Session, selectinload
from typing import List, Optional
from pydantic import BaseModel

from app.config import settings
from app.database.connection import get_db
from app.database.models import Meeting, Task, AuditingMetadata, KMSKey
from app.security.middleware import HMACSignatureMiddleware
from app.security.auth import get_current_actor, require_admin
from app.security.encryption import kms
from app.services import MeetingIngestionService, SecurityViolationError
from app.pipeline import transcribe_audio

# Definir y crear ruta de almacenamiento para chunks de audio temporal
STORAGE_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "storage")
os.makedirs(STORAGE_DIR, exist_ok=True)

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="API Synapse que orquesta la extracción con arquitectura Zero-Trust de transcripciones y auto-curación de prompts.",
    version="1.0.0"
)

# Configuración de CORS segura basada en orígenes explícitos
allowed_origins = [origin.strip() for origin in settings.CORS_ALLOWED_ORIGINS.split(",") if origin.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Registrar el middleware estricto de firma HMAC para webhooks JSON
app.add_middleware(HMACSignatureMiddleware)

# Esquemas de solicitud y respuesta
class WebhookPayload(BaseModel):
    title: str
    platform: str
    transcription: str
    duration_seconds: Optional[int] = 300

class TaskResponse(BaseModel):
    id: str
    task_title: str
    owner_inferred: str
    due_date_relative: str
    confidence_score: float
    status: str
    assigned_to_id: str
    
    class Config:
        from_attributes = True

class MeetingResponse(BaseModel):
    id: str
    title: str
    platform: str
    meeting_date: str
    duration_seconds: Optional[int]
    risk_level: Optional[int]
    executive_summary: Optional[str]
    transcription: Optional[str]
    action_items: List[TaskResponse]
    
    class Config:
        from_attributes = True

@app.get("/health")
def health_check():
    return {"status": "saludable", "kms_active_key": kms.get_active_key().hex()[:10] + "..."}

@app.post("/api/v1/webhooks/meeting-processed")
def process_meeting_webhook(payload: WebhookPayload, db: Session = Depends(get_db)):
    """
    Endpoint protegido por firma HMAC. Procesa transcripciones JSON delegando en el servicio único.
    """
    service = MeetingIngestionService(db)
    try:
        result = service.ingest(
            title=payload.title,
            platform=payload.platform,
            transcription=payload.transcription,
            duration_seconds=payload.duration_seconds
        )
        
        meeting = result["meeting"]
        healed = result["healed"]
        audit_data = result["audit"]
        
        return {
            "message": "Webhook de reunión procesado exitosamente.",
            "meeting_id": meeting.id,
            "action_items_count": len(meeting.action_items),
            "auto_healed": healed,
            "audit_tags": {
                "fallback_triggered": audit_data["fallback_triggered"],
                "has_error_logs": audit_data["prompt_errors"] is not None
            }
        }
    except SecurityViolationError as sec_err:
        raise HTTPException(
            status_code=400,
            detail={
                "error": "Violación de seguridad detectada.",
                "reason": "Patrón de inyección de prompt detectado en la transcripción.",
                "signatures": sec_err.patterns
            }
        )

@app.post("/api/v1/audio/process")
async def process_audio_ingestion(
    title: str = Form(...),
    platform: str = Form(...),
    duration_seconds: int = Form(300),
    audio: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_actor: str = Depends(get_current_actor)
):
    """
    Ingestión multipart/form-data asíncrona. Valida el tamaño y el formato, escribe el
    chunk de audio en disco y lo transcribe de forma no bloqueante usando Whisper-1.
    Asegura la eliminación física en el bloque `finally` para mitigar fugas.
    """
    # 1. Validar Content-Type
    allowed_types = [t.strip().lower() for t in settings.ALLOWED_AUDIO_CONTENT_TYPES.split(",") if t.strip()]
    if audio.content_type.lower() not in allowed_types:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Tipo de archivo '{audio.content_type}' no soportado. Formatos válidos: {settings.ALLOWED_AUDIO_CONTENT_TYPES}"
        )

    temp_filename = f"{uuid.uuid4()}_{audio.filename}"
    temp_filepath = os.path.join(STORAGE_DIR, temp_filename)
    max_bytes = settings.MAX_AUDIO_SIZE_MB * 1024 * 1024
    
    try:
        # 2. Ingestión y escritura asíncrona por chunks con aiofiles para no bloquear
        async with aiofiles.open(temp_filepath, "wb") as buffer:
            total_written = 0
            while chunk := await audio.read(1024 * 1024):  # Chunks de 1 MB
                total_written += len(chunk)
                if total_written > max_bytes:
                    raise HTTPException(
                        status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                        detail=f"El archivo excede el tamaño máximo permitido de {settings.MAX_AUDIO_SIZE_MB} MB."
                    )
                await buffer.write(chunk)
                
        # 3. Transcripción no bloqueante (Whisper-1) en el pool de hilos de Starlette
        transcription_text = await run_in_threadpool(transcribe_audio, temp_filepath)
        
        # 4. Procesar mediante servicio único
        service = MeetingIngestionService(db)
        result = service.ingest(
            title=title,
            platform=platform,
            transcription=transcription_text,
            duration_seconds=duration_seconds
        )
        
        meeting = result["meeting"]
        healed = result["healed"]
        
        return {
            "message": "Audio procesado y transcrito exitosamente mediante Whisper-1.",
            "meeting_id": meeting.id,
            "transcription": transcription_text,
            "action_items_count": len(meeting.action_items),
            "auto_healed": healed
        }
        
    except SecurityViolationError as sec_err:
        raise HTTPException(
            status_code=400,
            detail={
                "error": "Violación de seguridad detectada.",
                "reason": "Patrón de inyección de prompt detectado en la transcripción de audio.",
                "signatures": sec_err.patterns
            }
        )
    except Exception as e:
        logger_err = os.environ.get("LOGGER_ERR", str(e))
        if isinstance(e, HTTPException):
            raise e
        raise HTTPException(status_code=500, detail=f"Error en la ingestión de audio: {str(e)}")
        
    finally:
        # Mitigación estricta de fugas binarias de audio
        if os.path.exists(temp_filepath):
            try:
                os.remove(temp_filepath)
            except Exception:
                pass

@app.get("/api/v1/meetings", response_model=List[MeetingResponse])
def get_meetings_list(
    limit: int = 20,
    offset: int = 0,
    db: Session = Depends(get_db),
    current_actor: str = Depends(get_current_actor)
):
    """
    Retorna la lista de reuniones utilizando selectinload para evitar consultas N+1 y paginación controlada.
    """
    limit = min(limit, 100)
    meetings = (
        db.query(Meeting)
        .options(selectinload(Meeting.action_items))
        .order_by(Meeting.meeting_date.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )
    
    response_list = []
    for m in meetings:
        date_str = m.meeting_date.strftime("%Y-%m-%d %H:%M:%S")
        
        tasks_list = []
        for t in m.action_items:
            tasks_list.append(TaskResponse(
                id=t.id,
                task_title=t.task_title,
                owner_inferred=t.owner_inferred,
                due_date_relative=t.due_date_relative,
                confidence_score=t.confidence_score,
                status=t.status,
                assigned_to_id=t.assigned_to_id
            ))
            
        response_list.append(MeetingResponse(
            id=m.id,
            title=m.title,
            platform=m.platform,
            meeting_date=date_str,
            duration_seconds=m.duration_seconds,
            risk_level=m.risk_level,
            executive_summary=m.executive_summary,
            transcription=m.transcription,
            action_items=tasks_list
        ))
        
    return response_list

@app.get("/api/v1/meetings/{meeting_id}")
def get_meeting_details(
    meeting_id: str,
    db: Session = Depends(get_db),
    current_actor: str = Depends(get_current_actor)
):
    """
    Retorna el detalle de una reunión descifrada usando selectinload para anidar relaciones sin consultas N+1.
    """
    meeting = (
        db.query(Meeting)
        .options(selectinload(Meeting.action_items).selectinload(Task.auditing_metadata))
        .filter(Meeting.id == meeting_id)
        .first()
    )
    if not meeting:
        raise HTTPException(status_code=404, detail="Reunión no encontrada")
        
    action_items = []
    for t in meeting.action_items:
        audit = t.auditing_metadata
        audit_info = None
        if audit:
            audit_info = {
                "id": audit.id,
                "fallback_triggered": audit.fallback_triggered,
                "original_parse_failure": audit.original_parse_failure,
                "prompt_errors": audit.prompt_errors,
                "metadata_dump": audit.metadata_dump
            }
            
        action_items.append({
            "id": t.id,
            "task_title": t.task_title,
            "owner_inferred": t.owner_inferred,
            "due_date_relative": t.due_date_relative,
            "confidence_score": t.confidence_score,
            "status": t.status,
            "assigned_to_id": t.assigned_to_id,
            "audit_log": audit_info
        })
        
    return {
        "id": meeting.id,
        "title": meeting.title,
        "platform": meeting.platform,
        "meeting_date": meeting.meeting_date.strftime("%Y-%m-%d %H:%M:%S"),
        "duration_seconds": meeting.duration_seconds,
        "risk_level": meeting.risk_level,
        "executive_summary": meeting.executive_summary,
        "transcription": meeting.transcription,
        "action_items": action_items
    }

@app.post("/api/v1/kms/rotate")
def rotate_kms_key(db: Session = Depends(get_db), admin_actor: str = Depends(require_admin)):
    """
    Rotación de la llave simétrica en KMS. Requiere autenticación de rol de Administrador.
    """
    new_key_hex = kms.rotate_key()
    
    rotation_log = KMSKey(
        key_hash=hashlib.sha256(bytes.fromhex(new_key_hex)).hexdigest(),
        encrypted_dek=b"",  # Almacenado de forma segura dentro del flujo interno de KMSManager
        active=True
    )
    
    db.query(KMSKey).update({KMSKey.active: False})
    db.add(rotation_log)
    db.commit()
    
    return {
        "message": "Llave de cifrado KMS rotada exitosamente.",
        "new_key_hash": rotation_log.key_hash,
        "rotated_at": rotation_log.rotated_at.strftime("%Y-%m-%d %H:%M:%S")
    }
