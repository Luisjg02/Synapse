from pydantic import BaseModel, Field, field_validator
from typing import List

class TaskExtraction(BaseModel):
    task_title: str = Field(description="Título de la acción o ticket")
    owner_inferred: str = Field(default="PM-HEALED-LEAD", description="Asignado inferido. Default: PM-HEALED-LEAD")
    due_date_relative: str = Field(default="No especificado", description="Fecha límite relativa extraída")
    confidence_score: float = Field(default=0.0, description="Score de confianza de extracción (0.0 - 1.0)")

    @field_validator("confidence_score", mode="before")
    @classmethod
    def coerce_confidence(cls, v):
        try:
            return max(0.0, min(1.0, float(v)))
        except (TypeError, ValueError):
            return 0.0

class MeetingAnalysis(BaseModel):
    executive_summary: str = Field(default="Resumen no disponible", description="Resumen ejecutivo descifrado")
    action_items: List[TaskExtraction] = Field(default=[], description="Lista de tickets de acción inferidos")
    risk_level: int = Field(default=5, description="Nivel de riesgo estimado para el proyecto (1-10)")

    @field_validator("risk_level", mode="before")
    @classmethod
    def coerce_risk(cls, v):
        if isinstance(v, str):
            mapping = {"bajo": 2, "medio": 5, "alto": 8, "critico": 10, "muy_alto": 9}
            return mapping.get(v.lower().strip(), 5)
        try:
            return max(1, min(10, int(v)))
        except (TypeError, ValueError):
            return 5
