"""User HTTP endpoints.

The router translates HTTP requests into calls to UserService. It does not
contain SQLAlchemy queries or business rules.
"""

from typing import Annotated

from fastapi import APIRouter, Depends, status

from infrastructure.models.user import User
from infrastructure.schemas.common import MessageResponse
from infrastructure.schemas.user import (
    PasswordChange,
    UserCreate,
    UserResponse,
    UserUpdate,
)
from infrastructure.services.user_service import UserService
from infrastructure.views.dependencies import get_current_user, get_user_service


UserServiceDep = Annotated[UserService, Depends(get_user_service)]
CurrentUserDep = Annotated[User, Depends(get_current_user)]

router = APIRouter(
    prefix="/users",
    tags=["Users"],
)


@router.post(
    "/",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
    name="register_user",
)
async def register_user(
    data: UserCreate,
    service: UserServiceDep,
) -> UserResponse:
    """Register a user account."""
    return await service.create_user(data)


@router.get(
    "/me",
    response_model=UserResponse,
    name="read_my_profile",
)
async def read_my_profile(
    current_user: CurrentUserDep,
    service: UserServiceDep,
) -> UserResponse:
    """Return the authenticated user's public profile."""
    return await service.get_user_by_id(current_user.id)


@router.patch(
    "/me",
    response_model=UserResponse,
    name="update_my_profile",
)
async def update_my_profile(
    data: UserUpdate,
    current_user: CurrentUserDep,
    service: UserServiceDep,
) -> UserResponse:
    """Update the authenticated user's profile."""
    return await service.update_user(current_user.id, data)


@router.put(
    "/me/password",
    response_model=MessageResponse,
    name="change_my_password",
)
async def change_my_password(
    data: PasswordChange,
    current_user: CurrentUserDep,
    service: UserServiceDep,
) -> MessageResponse:
    """Change the authenticated user's password."""
    await service.change_password(current_user.id, data)
    return MessageResponse(message="Password changed successfully")


@router.post(
    "/me/deactivate",
    response_model=UserResponse,
    name="deactivate_my_account",
)
async def deactivate_my_account(
    current_user: CurrentUserDep,
    service: UserServiceDep,
) -> UserResponse:
    """Deactivate the authenticated user's account."""
    return await service.deactivate_user(current_user.id)
