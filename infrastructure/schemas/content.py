"""Pydantic response schemas for public website content."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class PublicContentSchema(BaseModel):
    """Base for schemas populated from SQLAlchemy objects."""

    model_config = ConfigDict(from_attributes=True)


class NewsResponse(PublicContentSchema):
    id: str = Field(pattern=r"^[A-Za-z0-9_-]{1,64}$")
    title: str
    summary: str | None = None
    content: str
    image_url: str | None = None
    published_at: datetime | None = None
    category: str | None = None


class AnnouncementResponse(PublicContentSchema):
    id: str = Field(pattern=r"^[A-Za-z0-9_-]{1,64}$")
    title: str
    description: str | None = None
    published_at: datetime | None = None
    category: str | None = None


class StudyFieldResponse(PublicContentSchema):
    id: str = Field(pattern=r"^[A-Za-z0-9_-]{1,64}$")
    name: str
    description: str | None = None
    category: str | None = None
    image_url: str | None = None
    is_active: bool


class TeacherResponse(PublicContentSchema):
    id: str = Field(pattern=r"^[A-Za-z0-9_-]{1,64}$")
    full_name: str
    specialization: str | None = None
    description: str | None = None
    image_url: str | None = None
