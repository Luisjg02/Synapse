from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    PROJECT_NAME: str = "Synapse"
    
    # Required fields (app fails to start with ValidationError if missing)
    DATABASE_URL: str
    WEBHOOK_SECRET: str
    AES_KEY_HEX: str
    MASTER_KEK_HEX: str
    OPENAI_API_KEY: str
    
    # Authentication
    API_KEY: str
    API_KEY_ADMIN: str
    
    # Default configs
    DEFAULT_PM_ID: str = "PM-HEALED-LEAD"
    CORS_ALLOWED_ORIGINS: str = "http://localhost:5173"
    MAX_AUDIO_SIZE_MB: int = 15
    ALLOWED_AUDIO_CONTENT_TYPES: str = "audio/mpeg,audio/wav,audio/m4a,audio/x-m4a,audio/mp3,audio/x-wav"
    
    model_config = SettingsConfigDict(env_file='.env', extra='ignore')

settings = Settings()
