from sqlalchemy.orm import Session
from app.database.models import Meeting, Task, AuditingMetadata
from app.security.sanitization import scan_for_injection
from app.pipeline import run_orchestration_pipeline

class SecurityViolationError(Exception):
    def __init__(self, patterns: list[str]):
        self.patterns = patterns
        super().__init__(f"Violación de seguridad detectada: {patterns}")

class MeetingIngestionService:
    def __init__(self, db: Session):
        self.db = db

    def ingest(self, *, title: str, platform: str, transcription: str, duration_seconds: int) -> dict:
        """
        Ejecuta el escaneo de inyecciones, corre el pipeline de IA (con auto-heal)
        y persiste los registros relacionales en estructura 3NF con una única transacción.
        """
        # 1. Sanitización Pre-LLM
        is_attack, patterns = scan_for_injection(transcription)
        if is_attack:
            raise SecurityViolationError(patterns)

        # 2. Orquestación del pipeline LLM
        analysis, healed, audit_data = run_orchestration_pipeline(transcription)

        # 3. Persistir en base de datos
        try:
            meeting = Meeting(
                title=title,
                platform=platform,
                duration_seconds=duration_seconds,
                risk_level=analysis.risk_level,
                transcription=transcription,
                executive_summary=analysis.executive_summary
            )
            self.db.add(meeting)
            self.db.flush()  # Generar meeting.id

            for item in analysis.action_items:
                # Si falló la extracción y es PM-HEALED-LEAD, usar ese ID de fallback
                assigned_id = item.owner_inferred if item.owner_inferred != "PM-HEALED-LEAD" else "PM-HEALED-LEAD"
                
                task = Task(
                    meeting_id=meeting.id,
                    task_title=item.task_title,
                    owner_inferred=item.owner_inferred,
                    due_date_relative=item.due_date_relative,
                    confidence_score=item.confidence_score,
                    status="PENDIENTE",
                    assigned_to_id=assigned_id
                )
                self.db.add(task)
                self.db.flush()

                # Persistir metadatos de auditoría en 3NF si se activó el fallback/curación
                if audit_data["fallback_triggered"]:
                    audit_log = AuditingMetadata(
                        task_id=task.id,
                        fallback_triggered=audit_data["fallback_triggered"],
                        original_parse_failure=audit_data["original_parse_failure"],
                        prompt_errors=audit_data["prompt_errors"],
                        metadata_dump=audit_data["metadata_dump"]
                    )
                    self.db.add(audit_log)

            self.db.commit()
            self.db.refresh(meeting)
            return {
                "meeting": meeting,
                "healed": healed,
                "audit": audit_data
            }
        except Exception as e:
            self.db.rollback()
            raise e
