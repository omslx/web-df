"""Administration module: isolated from the existing public-site implementation."""

from infrastructure.admin import models as _models  # noqa: F401

__all__ = ["_models"]
