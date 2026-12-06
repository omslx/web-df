"""Read-only repository for content exposed on public school pages."""

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from infrastructure.models.content import Announcement, News, StudyField, Teacher


class PublicContentRepository:
    """Contains database queries for publicly visible school content."""

    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def list_news(self) -> list[News]:
        statement = (
            select(News)
            .where(News.is_published.is_(True))
            .order_by(News.published_at.desc(), News.id.asc())
        )
        result = await self.session.execute(statement)
        return list(result.scalars().all())

    async def get_news_by_id(self, news_id: str) -> News | None:
        statement = select(News).where(
            News.id == news_id,
            News.is_published.is_(True),
        )
        result = await self.session.execute(statement)
        return result.scalar_one_or_none()

    async def list_announcements(self) -> list[Announcement]:
        statement = (
            select(Announcement)
            .where(Announcement.is_published.is_(True))
            .order_by(Announcement.published_at.desc(), Announcement.id.asc())
        )
        result = await self.session.execute(statement)
        return list(result.scalars().all())

    async def list_active_fields(self) -> list[StudyField]:
        statement = (
            select(StudyField)
            .where(StudyField.is_active.is_(True))
            .order_by(StudyField.sort_order.asc(), StudyField.name.asc())
        )
        result = await self.session.execute(statement)
        return list(result.scalars().all())

    async def list_public_teachers(self) -> list[Teacher]:
        statement = (
            select(Teacher)
            .where(Teacher.is_public.is_(True))
            .order_by(Teacher.sort_order.asc(), Teacher.full_name.asc())
        )
        result = await self.session.execute(statement)
        return list(result.scalars().all())
