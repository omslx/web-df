"""Presentation models for the administration HTML pages and JSON payloads."""

from dataclasses import asdict, dataclass
from datetime import datetime
from typing import Any

ROLE_LABELS = {
    "super_admin": "مدیر ارشد",
    "content_manager": "مدیر محتوا",
    "education_manager": "مسئول آموزشی",
    "admissions_manager": "مسئول پذیرش",
    "viewer": "ناظر",
}


@dataclass(frozen=True, slots=True)
class AdminPageViewModel:
    title: str
    active_page: str
    admin: dict[str, Any]

    def to_context(self) -> dict[str, Any]:
        role = self.admin["role"]
        return {
            "title": self.title,
            "active_page": self.active_page,
            "admin": {**self.admin, "role_label": ROLE_LABELS.get(role, role)},
            "is_super_admin": role == "super_admin",
            "can_manage_content": role in {"super_admin", "content_manager"},
            "can_manage_education": role in {"super_admin", "education_manager"},
            "can_write": role != "viewer",
        }


@dataclass(frozen=True, slots=True)
class AdminDashboardViewModel:
    news_total: int
    news_published: int
    announcements_total: int
    announcements_published: int
    fields_total: int
    fields_active: int
    teachers_total: int
    teachers_public: int
    recent_activity: list[dict[str, Any]]

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


@dataclass(frozen=True, slots=True)
class AdminContentItemViewModel:
    id: str
    title: str
    status: str
    updated_at: datetime | None
    fields: dict[str, Any]

    @classmethod
    def from_model(cls, resource: str, item: Any) -> "AdminContentItemViewModel":
        if resource == "news":
            title, visible = item.title, item.is_published
            names = ("title", "summary", "content", "image_url", "category", "published_at", "is_published")
        elif resource == "announcements":
            title, visible = item.title, item.is_published
            names = ("title", "description", "category", "published_at", "is_published")
        elif resource == "fields":
            title, visible = item.name, item.is_active
            names = ("name", "description", "category", "image_url", "is_active", "sort_order")
        else:
            title, visible = item.full_name, item.is_public
            names = ("full_name", "specialization", "description", "image_url", "is_public", "sort_order")
        fields = {name: getattr(item, name) for name in names}
        return cls(
            id=str(item.id),
            title=title,
            status="published" if visible else "draft",
            updated_at=getattr(item, "updated_at", None),
            fields=fields,
        )

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


def admin_profile(account: Any) -> dict[str, Any]:
    return {
        "id": account.id,
        "username": account.username,
        "display_name": account.display_name,
        "role": account.role,
        "role_label": ROLE_LABELS.get(account.role, account.role),
        "is_active": account.is_active,
        "last_login_at": account.last_login_at,
    }


def account_to_dict(account: Any) -> dict[str, Any]:
    return {
        **admin_profile(account),
        "created_at": account.created_at,
    }


def audit_to_dict(entry: Any) -> dict[str, Any]:
    return {
        "id": entry.id,
        "actor_username": entry.actor_username,
        "action": entry.action,
        "resource_type": entry.resource_type,
        "resource_id": entry.resource_id,
        "summary": entry.summary,
        "created_at": entry.created_at,
        "before_data": entry.before_data,
        "after_data": entry.after_data,
    }
