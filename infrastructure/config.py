"""Backward-compatible exports for application settings.

The canonical settings implementation lives in infrastructure.core.config.
"""

from infrastructure.core.config import BASE_DIR, Settings, get_settings, settings

__all__ = ["BASE_DIR", "Settings", "get_settings", "settings"]
