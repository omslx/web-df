"""Presentation model for displaying a user's public profile."""

from dataclasses import asdict, dataclass
from datetime import datetime
from typing import Protocol


class UserData(Protocol):
    """Minimum user attributes required by the profile view model.

    The protocol avoids requiring the view model to import or depend directly
    on a SQLAlchemy ORM class.
    """

    id: int
    username: str
    email: str
    is_active: bool
    created_at: datetime


@dataclass(frozen=True, slots=True)
class UserProfileViewModel:
    """Safe, presentation-focused data for a user's profile page.

    Deliberately excludes sensitive fields such as ``hashed_password``.
    """

    id: int
    username: str
    email: str
    is_active: bool
    created_at: datetime

    @classmethod
    def from_user(cls, user: UserData) -> "UserProfileViewModel":
        """Create a profile view model from a domain/ORM user object."""
        return cls(
            id=user.id,
            username=user.username,
            email=user.email,
            is_active=user.is_active,
            created_at=user.created_at,
        )

    @property
    def status_label(self) -> str:
        """Human-readable account status for a template."""
        return "Active" if self.is_active else "Inactive"

    def to_context(self) -> dict[str, object]:
        """Return a template-friendly mapping including the status label."""
        context: dict[str, object] = asdict(self)
        context["status_label"] = self.status_label
        return context
