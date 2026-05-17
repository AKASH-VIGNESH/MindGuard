"""
Application configuration using environment variables.
"""
from pydantic_settings import BaseSettings
from typing import List


class Settings(BaseSettings):
    # App
    APP_NAME: str = "LexiSentry"
    DEBUG: bool = False

    # Database - defaults to SQLite for development
    DATABASE_URL: str = "sqlite:///./mindguard.db"

    # JWT
    SECRET_KEY: str = "change-me-in-production-use-a-long-random-string"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours

    # Groq API
    GROQ_API_KEY: str = ""
    GROQ_MODEL: str = "llama3-70b-8192"

    # CORS
    ALLOWED_ORIGINS: List[str] = [
        "http://localhost:5173",  # Vite dev server
        "http://localhost:3000",
        "chrome-extension://*",  # Chrome extension
    ]

    # Scoring rules
    SCORE_EDUCATIONAL: int = 10
    SCORE_ENTERTAINMENT: int = 2
    SCORE_ENTERTAINMENT_LONG_DURATION: int = -1
    SCORE_TOXIC: int = -5
    ENTERTAINMENT_LONG_DURATION_SECONDS: int = 300  # 5 minutes

    class Config:
        env_file = ".env"
        case_sensitive = True


settings = Settings()
