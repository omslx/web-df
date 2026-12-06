from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


BASE_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    APP_NAME: str = "My Application"
    APP_ENV: Literal["development", "testing", "production"] = "development"

    DEBUG: bool = False
    API_PREFIX: str = "/api"
    DATABASE_ECHO: bool = False

    SECRET_KEY: SecretStr | None = None
    DATABASE_URL: str | None = None

    model_config = SettingsConfigDict(
        env_file=BASE_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()