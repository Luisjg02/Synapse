export interface TaskExtraction {
  task_title: string;
  owner_inferred: string;
  due_date_relative: string;
  confidence_score: number;
}

export interface MeetingAnalysis {
  executive_summary: string;
  action_items: TaskExtraction[];
  risk_level: number;
}

export interface AuditLog {
  id: string;
  task_id: string;
  fallback_triggered: boolean;
  original_parse_failure: string | null;
  prompt_errors: string | null;
  metadata_dump: any | null;
}

export interface TaskResponse {
  id: string;
  task_title: string;
  owner_inferred: string;
  due_date_relative: string;
  confidence_score: number;
  status: 'PENDIENTE' | 'EN_PROGRESO' | 'COMPLETADO' | 'BLOQUEADO';
  assigned_to_id: string;
  audit_log?: AuditLog | null;
}

export interface MeetingResponse {
  id: string;
  title: string;
  platform: string;
  meeting_date: string;
  duration_seconds: number | null;
  risk_level: number;
  executive_summary: string;
  transcription: string;
  action_items: TaskResponse[];
}
