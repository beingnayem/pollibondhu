from typing import List
from pathlib import Path
from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    ENVIRONMENT: str = "development"
    API_V1_STR: str = "/api/v1"
    PROJECT_NAME: str = "Furfuri Nagar Union Parishad"
    FRONTEND_URL: str = "http://localhost"
    # Public browser URL used when generating certificate verification QR codes.
    # Local development uses localhost; set this to the HTTPS public domain in
    # Render or any other hosting provider.
    PUBLIC_APP_URL: str = "http://localhost"

    # JWT Security
    SECRET_KEY: str = "supersecretkeychangeinproduction"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 15
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    # Database
    POSTGRES_SERVER: str = "db"
    POSTGRES_USER: str = "pollibondhu"
    POSTGRES_PASSWORD: str = "pollibondhupassword"
    POSTGRES_DB: str = "pollibondhudb"
    # Set DATABASE_PROVIDER=supabase (or any non-local value) with DATABASE_URL
    # when deploying. The default keeps Docker/local development self-contained.
    DATABASE_PROVIDER: str = "local"
    DATABASE_URL: str | None = None

    # Redis Cache
    REDIS_URL: str = "redis://redis:6379/0"

    # Weather API
    WEATHER_PROVIDER: str = "openweathermap"
    OPENWEATHERMAP_API_KEY: str | None = None
    HARVEST_SUITABILITY_MODE: str = "standard"

    # CORS Origins
    BACKEND_CORS_ORIGINS: List[str] = ["*"]

    model_config = SettingsConfigDict(
        # Resolve from the backend directory so commands work from either the
        # repository root or the backend directory.
        env_file=Path(__file__).resolve().parents[2] / ".env",
        case_sensitive=True,
        extra="ignore"
    )

    def get_database_url(self) -> str:
        if self.DATABASE_URL:
            return self.DATABASE_URL
        if self.DATABASE_PROVIDER.lower() != "local":
            raise ValueError(
                "DATABASE_URL must be set when DATABASE_PROVIDER is not 'local'."
            )
        return f"postgresql://{self.POSTGRES_USER}:{self.POSTGRES_PASSWORD}@{self.POSTGRES_SERVER}/{self.POSTGRES_DB}"

    def get_public_app_url(self) -> str:
        """Return the canonical browser URL used in generated QR codes."""
        return self.PUBLIC_APP_URL.rstrip("/")

    @model_validator(mode="after")
    def validate_production_settings(self):
        if self.ENVIRONMENT.lower() != "production":
            return self

        if self.SECRET_KEY == "supersecretkeychangeinproduction" or len(self.SECRET_KEY) < 32:
            raise ValueError("Set a strong SECRET_KEY (at least 32 characters) in production.")
        if not self.DATABASE_URL:
            raise ValueError("Set DATABASE_URL in production.")
        if "*" in self.BACKEND_CORS_ORIGINS:
            raise ValueError("Set explicit BACKEND_CORS_ORIGINS in production; '*' is not allowed.")
        if not self.FRONTEND_URL.startswith("https://"):
            raise ValueError("Set FRONTEND_URL to the public HTTPS URL in production.")
        if not self.get_public_app_url().startswith("https://"):
            raise ValueError("Set PUBLIC_APP_URL to the public HTTPS URL in production.")
        return self


settings = Settings()
