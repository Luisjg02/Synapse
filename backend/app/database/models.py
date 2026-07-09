import uuid
from datetime import datetime
from sqlalchemy import Column, String, Integer, Float, ForeignKey, DateTime, Boolean, JSON, LargeBinary
from sqlalchemy.orm import relationship
from app.database.connection import Base
from app.database.security_types import EncryptedText

def generate_uuid():
    return str(uuid.uuid4())

class Meeting(Base):
    """
    3NF Table representing the raw and parsed context of a virtual meeting.
    The fields `transcription` and `executive_summary` are encrypted using AES-256-GCM in DB storage.
    """
    __tablename__ = "meetings"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    title = Column(String(255), nullable=False)
    platform = Column(String(50), nullable=False)  # Zoom, Meet, Teams
    meeting_date = Column(DateTime, nullable=False, default=datetime.utcnow)
    duration_seconds = Column(Integer, nullable=True)
    risk_level = Column(Integer, nullable=True)  # Scale of 1 to 10
    
    # Encrypted fields
    transcription = Column(EncryptedText, nullable=True)
    executive_summary = Column(EncryptedText, nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    action_items = relationship("Task", back_populates="meeting", cascade="all, delete-orphan")


class Task(Base):
    """
    3NF Table representing action items inferred from the meeting transcript.
    """
    __tablename__ = "tasks"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    meeting_id = Column(String(36), ForeignKey("meetings.id", ondelete="CASCADE"), nullable=False)
    task_title = Column(String(255), nullable=False)
    owner_inferred = Column(String(100), nullable=False)
    due_date_relative = Column(String(100), nullable=False)
    confidence_score = Column(Float, nullable=False)
    status = Column(String(50), nullable=False, default="PENDIENTE")  # PENDIENTE, EN_PROGRESO, COMPLETADO, BLOQUEADO
    assigned_to_id = Column(String(100), nullable=False)  # Defaults to PM-DEFAULT on fallback
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    meeting = relationship("Meeting", back_populates="action_items")
    auditing_metadata = relationship("AuditingMetadata", back_populates="task", uselist=False, cascade="all, delete-orphan")


class AuditingMetadata(Base):
    """
    3NF Table logging prompt failure context and Auto-Healing events for audit tracking.
    """
    __tablename__ = "auditing_metadata"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    task_id = Column(String(36), ForeignKey("tasks.id", ondelete="CASCADE"), nullable=False)
    fallback_triggered = Column(Boolean, nullable=False, default=False)
    original_parse_failure = Column(String, nullable=True)
    prompt_errors = Column(String, nullable=True)
    metadata_dump = Column(JSON, nullable=True)  # Store exact JSON payload that caused error / healing status
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    task = relationship("Task", back_populates="auditing_metadata")


class KMSKey(Base):
    """
    3NF Table tracking symmetric key rotations.
    """
    __tablename__ = "kms_keys"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    key_hash = Column(String(255), nullable=False)
    encrypted_dek = Column(LargeBinary, nullable=False)  # Wrapped DEK using KEK
    active = Column(Boolean, nullable=False, default=True)
    rotated_at = Column(DateTime, default=datetime.utcnow)
    created_at = Column(DateTime, default=datetime.utcnow)
