"""Validated request and response contracts for the admin API."""

from datetime import datetime
from typing import Literal
from urllib.parse import urlsplit

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

AdminRole = Literal["super_admin", "content_manager", "education_manager", "admissions_manager", "viewer"]


class StrictSchema(BaseModel):
    model_config = ConfigDict(extra="forbid")


class AdminLoginRequest(StrictSchema):
    username: str = Field(min_length=3, max_length=50)
    password: str = Field(min_length=1, max_length=128)

    @field_validator("username")
    @classmethod
    def normalize_username(cls, value: str) -> str:
        return value.strip().lower()


class AdminProfileResponse(BaseModel):
    id: int
    username: str
    display_name: str
    role: AdminRole
    is_active: bool
    last_login_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


class AdminSessionResponse(BaseModel):
    admin: AdminProfileResponse


class NewsCreate(StrictSchema):
    title: str = Field(min_length=2, max_length=200)
    summary: str | None = Field(default=None, max_length=2000)
    content: str = Field(min_length=1, max_length=100000)
    image_url: str | None = Field(default=None, max_length=1000)
    category: str | None = Field(default=None, max_length=100)
    is_published: bool = False
    published_at: datetime | None = None

    @field_validator("image_url")
    @classmethod
    def validate_image_url(cls, value: str | None) -> str | None:
        return validate_media_url(value)


class NewsUpdate(StrictSchema):
    title: str | None = Field(default=None, min_length=2, max_length=200)
    summary: str | None = Field(default=None, max_length=2000)
    content: str | None = Field(default=None, min_length=1, max_length=100000)
    image_url: str | None = Field(default=None, max_length=1000)
    category: str | None = Field(default=None, max_length=100)
    is_published: bool | None = None
    published_at: datetime | None = None

    @field_validator("image_url")
    @classmethod
    def validate_image_url(cls, value: str | None) -> str | None:
        return validate_media_url(value)


class AnnouncementCreate(StrictSchema):
    title: str = Field(min_length=2, max_length=200)
    description: str | None = Field(default=None, max_length=10000)
    category: str | None = Field(default=None, max_length=100)
    is_published: bool = False
    published_at: datetime | None = None


class AnnouncementUpdate(StrictSchema):
    title: str | None = Field(default=None, min_length=2, max_length=200)
    description: str | None = Field(default=None, max_length=10000)
    category: str | None = Field(default=None, max_length=100)
    is_published: bool | None = None
    published_at: datetime | None = None


class StudyFieldCreate(StrictSchema):
    name: str = Field(min_length=2, max_length=150)
    description: str | None = Field(default=None, max_length=10000)
    category: str | None = Field(default=None, max_length=100)
    image_url: str | None = Field(default=None, max_length=1000)
    is_active: bool = False
    sort_order: int = Field(default=0, ge=0, le=10000)

    @field_validator("image_url")
    @classmethod
    def validate_image_url(cls, value: str | None) -> str | None:
        return validate_media_url(value)


class StudyFieldUpdate(StrictSchema):
    name: str | None = Field(default=None, min_length=2, max_length=150)
    description: str | None = Field(default=None, max_length=10000)
    category: str | None = Field(default=None, max_length=100)
    image_url: str | None = Field(default=None, max_length=1000)
    is_active: bool | None = None
    sort_order: int | None = Field(default=None, ge=0, le=10000)

    @field_validator("image_url")
    @classmethod
    def validate_image_url(cls, value: str | None) -> str | None:
        return validate_media_url(value)


class TeacherCreate(StrictSchema):
    full_name: str = Field(min_length=2, max_length=150)
    specialization: str | None = Field(default=None, max_length=200)
    description: str | None = Field(default=None, max_length=10000)
    image_url: str | None = Field(default=None, max_length=1000)
    is_public: bool = False
    sort_order: int = Field(default=0, ge=0, le=10000)

    @field_validator("image_url")
    @classmethod
    def validate_image_url(cls, value: str | None) -> str | None:
        return validate_media_url(value)


class TeacherUpdate(StrictSchema):
    full_name: str | None = Field(default=None, min_length=2, max_length=150)
    specialization: str | None = Field(default=None, max_length=200)
    description: str | None = Field(default=None, max_length=10000)
    image_url: str | None = Field(default=None, max_length=1000)
    is_public: bool | None = None
    sort_order: int | None = Field(default=None, ge=0, le=10000)

    @field_validator("image_url")
    @classmethod
    def validate_image_url(cls, value: str | None) -> str | None:
        return validate_media_url(value)


class AdminAccountCreate(StrictSchema):
    username: str = Field(min_length=3, max_length=50, pattern=r"^[a-zA-Z0-9_.-]+$")
    display_name: str = Field(min_length=2, max_length=100)
    password: str = Field(min_length=12, max_length=128)
    role: AdminRole = "viewer"

    @field_validator("username")
    @classmethod
    def normalize_username(cls, value: str) -> str:
        return value.strip().lower()


class AdminAccountUpdate(StrictSchema):
    display_name: str | None = Field(default=None, min_length=2, max_length=100)
    password: str | None = Field(default=None, min_length=12, max_length=128)
    role: AdminRole | None = None
    is_active: bool | None = None


class AdminAccountResponse(BaseModel):
    id: int
    username: str
    display_name: str
    role: AdminRole
    is_active: bool
    last_login_at: datetime | None = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


def validate_media_url(value: str | None) -> str | None:
    """Allow only local static paths or HTTPS URLs for admin-managed images."""
    if value is None or value == "":
        return None
    if value.startswith("/statics/") and not value.startswith("//") and "\\" not in value:
        return value
    parsed = urlsplit(value)
    if parsed.scheme != "https" or not parsed.netloc or parsed.username or parsed.password:
        raise ValueError("تصویر باید مسیر داخلی /statics یا نشانی HTTPS باشد.")
    return value
