import os
from pydantic_settings import BaseSettings
from pydantic import Field

class Settings(BaseSettings):
    PROJECT_NAME: str = "CureBuddy AI Healthcare SaaS"
    API_V1_STR: str = "/api"
    SECRET_KEY: str = Field(default="dev-super-secret-key-curebuddy-123456789", validation_alias="SECRET_KEY")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days
    
    # Database URL
    DATABASE_URL: str = Field(default="sqlite:///./curebuddy.db", validation_alias="DATABASE_URL")
    
    # AI API Keys
    GEMINI_API_KEY: str | None = Field(default=None, validation_alias="GEMINI_API_KEY")
    
    # Upload and FAISS Index directories
    UPLOAD_DIR: str = "data/uploads"
    INDEX_DIR: str = "data/indices"
    
    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        extra = "ignore"

settings = Settings()

# Create directories if they do not exist
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
os.makedirs(settings.INDEX_DIR, exist_ok=True)
