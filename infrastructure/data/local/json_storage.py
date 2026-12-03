"""Asynchronous JSON file storage for small local application data."""

from __future__ import annotations

import asyncio
import json
import os
from pathlib import Path
from typing import Any
from uuid import uuid4


class LocalStorageError(RuntimeError):
    """Raised when local JSON storage cannot complete an operation."""


class LocalStorageNotFoundError(LocalStorageError):
    """Raised when the requested JSON file does not exist."""


class JSONFileStorage:
    """Read and write JSON files inside a fixed storage directory.

    Keys are relative paths ending in ``.json``. Parent-directory traversal
    and absolute paths are rejected so callers cannot access files outside
    ``root_dir``.

    File operations run in a worker thread to avoid blocking the FastAPI
    event loop. Writes use a temporary file followed by ``os.replace`` so
    readers do not observe a partially written JSON document.
    """

    def __init__(self, root_dir: str | Path) -> None:
        self.root_dir = Path(root_dir).expanduser().resolve()
        self.root_dir.mkdir(parents=True, exist_ok=True)

    def _resolve_key(self, key: str) -> Path:
        if not key or not key.strip():
            raise ValueError("Storage key cannot be empty")

        relative_path = Path(key)
        if relative_path.is_absolute() or ".." in relative_path.parts:
            raise ValueError("Storage key must stay inside the storage directory")

        if relative_path.suffix.lower() != ".json":
            raise ValueError("Storage key must have a .json extension")

        target = (self.root_dir / relative_path).resolve()
        try:
            target.relative_to(self.root_dir)
        except ValueError as exc:
            raise ValueError(
                "Storage key must stay inside the storage directory"
            ) from exc

        return target

    async def save(self, key: str, data: Any) -> None:
        """Serialize ``data`` as JSON and atomically save it under ``key``."""
        target = self._resolve_key(key)

        try:
            serialized = json.dumps(
                data,
                ensure_ascii=False,
                indent=2,
            )
        except (TypeError, ValueError) as exc:
            raise LocalStorageError("Data cannot be serialized as JSON") from exc

        await asyncio.to_thread(self._write_atomic, target, serialized)

    async def load(self, key: str) -> Any:
        """Load and decode a JSON file."""
        target = self._resolve_key(key)
        return await asyncio.to_thread(self._read_json, target)

    async def delete(self, key: str) -> None:
        """Delete a JSON file. Raises if the file does not exist."""
        target = self._resolve_key(key)
        await asyncio.to_thread(self._delete_file, target)

    async def exists(self, key: str) -> bool:
        """Return whether the requested JSON file exists."""
        target = self._resolve_key(key)
        return await asyncio.to_thread(target.is_file)

    @staticmethod
    def _write_atomic(target: Path, serialized: str) -> None:
        temporary = target.with_name(f".{target.name}.{uuid4().hex}.tmp")
        try:
            target.parent.mkdir(parents=True, exist_ok=True)
            temporary.write_text(serialized, encoding="utf-8")
            os.replace(temporary, target)
        except OSError as exc:
            raise LocalStorageError("Could not write the JSON file") from exc
        finally:
            try:
                temporary.unlink(missing_ok=True)
            except OSError:
                pass

    @staticmethod
    def _read_json(target: Path) -> Any:
        try:
            content = target.read_text(encoding="utf-8")
        except FileNotFoundError as exc:
            raise LocalStorageNotFoundError(
                f"Stored JSON file was not found: {target.name}"
            ) from exc
        except OSError as exc:
            raise LocalStorageError("Could not read the JSON file") from exc

        try:
            return json.loads(content)
        except json.JSONDecodeError as exc:
            raise LocalStorageError("Stored file contains invalid JSON") from exc

    @staticmethod
    def _delete_file(target: Path) -> None:
        try:
            target.unlink()
        except FileNotFoundError as exc:
            raise LocalStorageNotFoundError(
                f"Stored JSON file was not found: {target.name}"
            ) from exc
        except OSError as exc:
            raise LocalStorageError("Could not delete the JSON file") from exc
