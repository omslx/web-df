"""Read-only public API endpoints used by the website JavaScript."""

from typing import Annotated

from fastapi import APIRouter, Depends, Path
from sqlalchemy.ext.asyncio import AsyncSession

from infrastructure.database.session import get_db_session
from infrastructure.schemas.content import (
    AnnouncementResponse,
    NewsResponse,
    StudyFieldResponse,
    TeacherResponse,
)
from infrastructure.services.public_content_service import PublicContentService
from infrastructure.repositories.public_content_repository import (
    PublicContentRepository,
)

router = APIRouter(tags=["Public Content"])


def get_public_content_service(
    session: Annotated[AsyncSession, Depends(get_db_session)],
) -> PublicContentService:
    """Build the request-scoped content service."""
    repository = PublicContentRepository(session)
    return PublicContentService(repository)


PublicContentServiceDep = Annotated[
    PublicContentService,
    Depends(get_public_content_service),
]


@router.get(
    "/health",
    tags=["Health"],
    name="api_health_check",
)
async def api_health_check() -> dict[str, str]:
    """Endpoint used by the frontend API connection indicator."""
    return {"status": "ok"}


@router.get(
    "/news",
    response_model=list[NewsResponse],
    name="list_public_news",
)
async def list_public_news(
    service: PublicContentServiceDep,
) -> list[NewsResponse]:
    """Return published news, newest first."""
    return await service.get_news_list()


@router.get(
    "/news/{news_id}",
    response_model=NewsResponse,
    name="read_public_news",
)
async def read_public_news(
    news_id: Annotated[
        str,
        Path(min_length=1, max_length=64, pattern=r"^[A-Za-z0-9_-]+$"),
    ],
    service: PublicContentServiceDep,
) -> NewsResponse:
    """Return one published news article or HTTP 404."""
    return await service.get_news_item(news_id)


@router.get(
    "/announcements",
    response_model=list[AnnouncementResponse],
    name="list_public_announcements",
)
async def list_public_announcements(
    service: PublicContentServiceDep,
) -> list[AnnouncementResponse]:
    """Return published announcements, newest first."""
    return await service.get_announcements()


@router.get(
    "/fields",
    response_model=list[StudyFieldResponse],
    name="list_active_fields",
)
async def list_active_fields(
    service: PublicContentServiceDep,
) -> list[StudyFieldResponse]:
    """Return only study fields enabled for this school."""
    return await service.get_active_fields()


@router.get(
    "/teachers",
    response_model=list[TeacherResponse],
    name="list_public_teachers",
)
async def list_public_teachers(
    service: PublicContentServiceDep,
) -> list[TeacherResponse]:
    """Return only teachers approved for public display."""
    return await service.get_public_teachers()
