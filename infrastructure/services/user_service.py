"""User-related application use cases."""

from typing import Protocol

from infrastructure.core.exceptions import (
    AppException,
    NotFoundException,
    UnauthorizedException,
)
from infrastructure.core.security import hash_password, verify_password
from infrastructure.models.user import User
from infrastructure.schemas.user import PasswordChange, UserCreate, UserUpdate


class UserRepositoryProtocol(Protocol):
    """Persistence operations required by UserService.

    The concrete repository should implement these asynchronous methods.
    `add` and `save` are expected to persist, commit and refresh the entity
    before returning it.
    """

    async def get_by_id(self, user_id: int) -> User | None:
        ...

    async def get_by_username(self, username: str) -> User | None:
        ...

    async def get_by_email(self, email: str) -> User | None:
        ...

    async def add(self, user: User) -> User:
        ...

    async def save(self, user: User) -> User:
        ...


class UserService:
    """Coordinates user use cases without handling HTTP or SQL queries."""

    def __init__(self, repository: UserRepositoryProtocol) -> None:
        self.repository = repository

    async def create_user(self, data: UserCreate) -> User:
        """Validate uniqueness, hash the password and create a user."""
        username = data.username.strip()
        email = str(data.email).strip().lower()

        if await self.repository.get_by_username(username):
            raise AppException(
                message="Username is already registered",
                status_code=409,
            )

        if await self.repository.get_by_email(email):
            raise AppException(
                message="Email is already registered",
                status_code=409,
            )

        user = User(
            username=username,
            email=email,
            hashed_password=hash_password(data.password),
            is_active=True,
        )

        return await self.repository.add(user)

    async def get_user_by_id(self, user_id: int) -> User:
        """Return a user or raise a 404 application exception."""
        user = await self.repository.get_by_id(user_id)

        if user is None:
            raise NotFoundException("User not found")

        return user

    async def update_user(self, user_id: int, data: UserUpdate) -> User:
        """Update only fields explicitly supplied by the caller."""
        user = await self.get_user_by_id(user_id)
        changes = data.model_dump(exclude_unset=True)

        if not changes:
            raise AppException(
                message="No fields were provided for update",
                status_code=422,
            )

        if "username" in changes:
            username = changes["username"].strip()
            existing = await self.repository.get_by_username(username)

            if existing is not None and existing.id != user.id:
                raise AppException(
                    message="Username is already registered",
                    status_code=409,
                )

            changes["username"] = username

        if "email" in changes:
            email = str(changes["email"]).strip().lower()
            existing = await self.repository.get_by_email(email)

            if existing is not None and existing.id != user.id:
                raise AppException(
                    message="Email is already registered",
                    status_code=409,
                )

            changes["email"] = email

        for field, value in changes.items():
            setattr(user, field, value)

        return await self.repository.save(user)

    async def change_password(
        self,
        user_id: int,
        data: PasswordChange,
    ) -> None:
        """Verify the current password and save a hash of the new one."""
        user = await self.get_user_by_id(user_id)

        if not verify_password(data.current_password, user.hashed_password):
            raise UnauthorizedException("Current password is incorrect")

        user.hashed_password = hash_password(data.new_password)
        await self.repository.save(user)

    async def deactivate_user(self, user_id: int) -> User:
        """Deactivate a user without deleting their database record."""
        user = await self.get_user_by_id(user_id)
        user.is_active = False

        return await self.repository.save(user)
