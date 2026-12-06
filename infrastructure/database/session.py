"""Async SQLAlchemy engine and session dependencies."""

from collections.abc import AsyncIterator

from sqlalchemy.ext.asyncio import (
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)

from infrastructure.core.config import BASE_DIR, settings

DEFAULT_DATABASE_PATH = BASE_DIR / "data" / "web_df.sqlite3"
DEFAULT_DATABASE_URL = (
    "sqlite+aiosqlite:///"
    + DEFAULT_DATABASE_PATH.as_posix()
)

configured_url = (settings.DATABASE_URL or "").strip()
DATABASE_URL = configured_url or DEFAULT_DATABASE_URL

# Accept the common SQLite URL and transparently use its async driver.
if DATABASE_URL.startswith("sqlite:///") and not DATABASE_URL.startswith(
    "sqlite+aiosqlite:///"
):
    DATABASE_URL = DATABASE_URL.replace(
        "sqlite:///",
        "sqlite+aiosqlite:///",
        1,
    )

if DATABASE_URL.startswith("sqlite+aiosqlite:///"):
    DEFAULT_DATABASE_PATH.parent.mkdir(parents=True, exist_ok=True)

engine = create_async_engine(
    DATABASE_URL,
    echo=settings.DATABASE_ECHO,
    pool_pre_ping=True,
)

SessionFactory = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autoflush=False,
)


async def get_db_session() -> AsyncIterator[AsyncSession]:
    """Yield one database session per FastAPI request."""
    async with SessionFactory() as session:
        yield session


async def initialize_database() -> None:
    """Create missing tables for the initial development setup.

    This is non-destructive: existing tables and rows are not dropped.
    Use Alembic migrations for schema changes in production.
    """
    from infrastructure.models import Base
    from infrastructure.models import Announcement, News, StudyField, Teacher, User  # noqa: F401

    async with engine.begin() as connection:
        await connection.run_sync(Base.metadata.create_all)


async def close_database() -> None:
    """Dispose database connections during application shutdown."""
    await engine.dispose()
