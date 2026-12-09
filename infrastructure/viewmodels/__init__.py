"""Presentation models used to prepare data for HTML templates."""

from infrastructure.viewmodels.base import PageViewModel
from infrastructure.viewmodels.pagination import PaginationViewModel
from infrastructure.viewmodels.user import UserProfileViewModel

__all__ = [
    "PageViewModel",
    "PaginationViewModel",
    "UserProfileViewModel",
]
