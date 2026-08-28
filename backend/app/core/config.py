from typing import List, Union
from pydantic import AnyHttpUrl, validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    API_V1_STR: str = "/api/v1"
    PROJECT_NAME: str = "Furfuri Nagar Union Parishad"
    FRONTEND_URL: str = "http://localhost"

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
    DATABASE_URL: str | None = None

    # Redis Cache
    REDIS_URL: str = "redis://redis:6379/0"

    # Weather API
    OPENWEATHERMAP_API_KEY: str = "0087ffe2715f72e0d1cca0b59e1d9481"

    # CORS Origins
    BACKEND_CORS_ORIGINS: List[str] = ["*"]

    model_config = SettingsConfigDict(
        env_file=".env",
        case_sensitive=True,
        extra="ignore"
    )

    def get_database_url(self) -> str:
        if self.DATABASE_URL:
            return self.DATABASE_URL
        return f"postgresql://{self.POSTGRES_USER}:{self.POSTGRES_PASSWORD}@{self.POSTGRES_SERVER}/{self.POSTGRES_DB}"


settings = Settings()
