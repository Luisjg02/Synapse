# CHANGELOG - MEJORAS IMPLEMENTADAS EN SYNAPSE
Todas las prioridades del plan de refactorización han sido ejecutadas exitosamente.

## [1.0.0] - 2026-07-08

### Tareas Completadas

#### 1. Eliminar secretos hardcodeados (Prioridad 1)
- Refactorización completa de `app/config.py` utilizando `pydantic_settings.BaseSettings`.
- Eliminación de defaults sensibles en `AES_KEY_HEX`, `WEBHOOK_SECRET`, `MASTER_KEK_HEX`, `OPENAI_API_KEY`, etc.
- Creación de plantilla limpia en `.env.example` y resguardo seguro en el archivo local `.env`.
- El servidor FastAPI lanza una excepción de validación explícita e impide el arranque si falta alguna de estas llaves.

#### 2. Persistencia del KMS mediante Envelope Encryption (Prioridad 2)
- Añadida columna `encrypted_dek` de tipo `LargeBinary` en la tabla `kms_keys` en [database/models.py](file:///C:/Users/5060/source/repos/ai_knowledge_pipeline/backend/app/database/models.py).
- Implementación de lógica de cifrado en dos niveles (Envelope Encryption) en [security/encryption.py](file:///C:/Users/5060/source/repos/ai_knowledge_pipeline/backend/app/security/encryption.py). Las DEK (Data Encryption Keys) se cifran ("wrap") usando la llave maestra KEK (`MASTER_KEK_HEX`) antes de guardarse en base de datos.
- Reconstrucción dinámica del historial y llave KMS activa al instanciar de forma perezosa (`lazy_init`) el KMSManager tras reinicios del servidor.

#### 3. Autenticación y Autorización (Prioridad 3)
- Creación de [security/auth.py](file:///C:/Users/5060/source/repos/ai_knowledge_pipeline/backend/app/security/auth.py) que implementa seguridad de tokens Bearer (`HTTPBearer`).
- Los endpoints `/api/v1/meetings` y `/api/v1/audio/process` requieren autenticación para usuarios normales.
- El endpoint de rotación `/api/v1/kms/rotate` requiere permisos elevados de Administrador (`API_KEY_ADMIN`).

#### 4. Capa de Servicio Única DRY (Prioridad 4)
- Extracción de la lógica duplicada hacia `MeetingIngestionService` en [services/meeting_service.py](file:///C:/Users/5060/source/repos/ai_knowledge_pipeline/backend/app/services/meeting_service.py).
- Manejo de transacciones unitarias seguras de base de datos para la persistencia relacional 3NF de reuniones, tareas e historial de auditoría.

#### 5. Audio Asíncrono no Bloqueante (Prioridad 5)
- Ingestión de archivos de audio mediante streaming asíncrono usando `aiofiles` por chunks de 1 MB.
- Validación de tamaño máximo permitido `MAX_AUDIO_SIZE_MB` y whitelist de formatos en cabecera `content_type`.
- Delegación de la ejecución bloqueante de Whisper-1 en el pool de hilos de Starlette (`run_in_threadpool`).

#### 6. Retry y Circuit Breaker en OpenAI GPT-4o (Prioridad 6)
- Integrado `tenacity` para reintentar peticiones fallidas transitorias (Rate limits, API timeouts y fallos de conexión) con backoff exponencial.
- Implementación de clase `CircuitBreaker` para evitar sobrecarga de peticiones reales en situaciones críticas, derivando de forma resiliente hacia el simulador local.

#### 7. Validación Pydantic Tolerante y Coerción (Prioridad 7)
- Coerción automática en [models.py](file:///C:/Users/5060/source/repos/ai_knowledge_pipeline/backend/app/models.py) para que strings como `"critico"` o `"alto"` se transformen directamente a enteros (`10` y `8` respectivamente) y los scores numéricos se acoten en rangos `0.0 - 1.0`, previniendo errores innecesarios de Pydantic.

#### 8. Migraciones con Alembic (Prioridad 8)
- Inicialización del entorno de Alembic y generación de la primera revisión autogenerada limpia de base de datos en [migrations/versions/534565bb7bbd_initial_schema_with_envelope_encryption.py](file:///C:/Users/5060/source/repos/ai_knowledge_pipeline/backend/migrations/versions/534565bb7bbd_initial_schema_with_envelope_encryption.py).
- Las tablas se inicializan ahora corriendo `alembic upgrade head`.

#### 9. Paginación y Eliminación de Consultas N+1 (Prioridad 9)
- Optimización de queries relacionales mediante `selectinload(Meeting.action_items)` en `/api/v1/meetings`.
- Soporte para parámetros `limit` y `offset` (con tope de 100 resultados) para la consulta del tablero.

#### 10. CORS Explicito y Seguro (Prioridad 10)
- Configurada lista de orígenes explícita provista por la variable `CORS_ALLOWED_ORIGINS` para poder usar `allow_credentials=True` con seguridad de navegadores.

---
*Fin del Registro de Cambios.*
