"""FastAPI dependencies used by the view layer.

The database and authentication packages are intentionally not imported here.
They have not been added to the project yet. Once those packages are ready,
register concrete implementations using ``app.dependency_overrides``.
"""

from fastapi import HTTPException, status

from infrastructure.models.user import User
from infrastructure.services.user_service import UserService


def get_user_service() -> UserService:
    """Provide UserService for a request.

    Replace this dependency through FastAPI's dependency_overrides after the
    database package is implemented. The default fails closed instead of
    silently running without persistence.
    """
    raise HTTPException(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        detail="User service is not configured. Configure the database dependency first.",
    )


def get_current_user() -> User:
    """Return the authenticated user for the current request.

    Replace this dependency when the authentication layer is implemented.
    Protected profile routes remain unavailable until this is configured.
    """
    raise HTTPException(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        detail="Authentication is not configured yet.",
    )
