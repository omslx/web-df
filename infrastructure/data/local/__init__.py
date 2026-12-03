"""Adapters for local file-based data sources."""

from app.data.local.json_storage import (
    JSONFileStorage,
    LocalStorageError,
    LocalStorageNotFoundError,
)

__all__ = [
    "JSONFileStorage",
    "LocalStorageError",
    "LocalStorageNotFoundError",
]
