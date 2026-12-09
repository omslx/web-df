"""FastAPI application entry point."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from infrastructure.core.config import BASE_DIR, settings
from infrastructure.core.exceptions import register_exception_handlers
from infrastructure.core.logging import logger, setup_logging
from infrastructure.core.middleware import RequestLoggingMiddleware
from infrastructure.database.session import close_database, initialize_database
from infrastructure.views import (
    pages_router,
    public_content_router,
    users_router,
)

setup_logging()


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    """Initialize database resources on startup and release them on shutdown."""
    await initialize_database()
    logger.info(
        "Starting %s in %s mode",
        settings.APP_NAME,
        settings.APP_ENV,
    )
    try:
        yield
    finally:
        await close_database()
        logger.info("Shutting down %s", settings.APP_NAME)


app = FastAPI(
    title=settings.APP_NAME,
    debug=settings.DEBUG,
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(RequestLoggingMiddleware)
register_exception_handlers(app)

# The frontend references /statics/... and the directory is named statics/.
STATIC_DIR = BASE_DIR / "statics"
if STATIC_DIR.is_dir():
    app.mount(
        "/statics",
        StaticFiles(directory=str(STATIC_DIR)),
        name="statics",
    )
else:
    logger.warning(
        "Static directory was not found at %s; /statics will not be mounted",
        STATIC_DIR,
    )

# Register JSON APIs before the HTML catch-all page router.
app.include_router(public_content_router, prefix=settings.API_PREFIX)
app.include_router(users_router, prefix=settings.API_PREFIX)


@app.get("/health", tags=["Health"], name="health_check")
async def health_check() -> dict[str, str]:
    """Check that the application process is responding."""
    return {"status": "ok"}


app.include_router(pages_router)
