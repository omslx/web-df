"""Application service for public school website content."""

from infrastructure.core.exceptions import NotFoundException
from infrastructure.models.content import Announcement, News, StudyField, Teacher
from infrastructure.repositories.public_content_repository import (
    PublicContentRepository,
)


class PublicContentService:
    """Coordinates read use cases for public pages."""

    def __init__(self, repository: PublicContentRepository) -> None:
        self.repository = repository

    async def get_news_list(self) -> list[News]:
        return await self.repository.list_news()

    async def get_news_item(self, news_id: str) -> News:
        news = await self.repository.get_news_by_id(news_id)
        if news is None:
            raise NotFoundException("خبر موردنظر پیدا نشد.")
        return news

    async def get_announcements(self) -> list[Announcement]:
        return await self.repository.list_announcements()

    async def get_active_fields(self) -> list[StudyField]:
        return await self.repository.list_active_fields()

    async def get_public_teachers(self) -> list[Teacher]:
        return await self.repository.list_public_teachers()
