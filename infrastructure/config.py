"""Application settings loaded from environment variables and a root .env file."""

from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


# Project root: the directory that contains app/, templates/, static/ and .env.
BASE_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    """Typed application configuration.

    Environment variables take precedence over values in the .env file.
    Field names are case-insensitive when reading environment variables.
    """

    APP_NAME: str = "My Application"
    APP_ENV: Literal["development", "testing", "production"] = "development"
    DEBUG: bool = False
    API_PREFIX: str = "/api"
    # These are optional until the database and authentication layers are wired up.
    SECRET_KEY: SecretStr | None = None
    DATABASE_URL: str | None = None

    model_config = SettingsConfigDict(
        env_file=BASE_DIR / ".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return one cached settings instance for the application process."""
    return Settings()


# Convenient shared instance. Use get_settings as a FastAPI dependency when needed.
settings = get_settings()
