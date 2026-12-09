"""SQLAlchemy repository for User persistence."""

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from infrastructure.models.user import User


class UserRepository:
    """Encapsulates database queries and persistence for User objects.

    The repository receives an AsyncSession from FastAPI dependency
    injection. It does not create or close the session itself.

    `add` and `save` commit and refresh the entity to match the contract
    expected by UserService.
    """

    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def get_by_id(self, user_id: int) -> User | None:
        """Return a user by primary key, or None when it does not exist."""
        return await self.session.get(User, user_id)

    async def get_by_username(self, username: str) -> User | None:
        """Return a user with the given username, or None."""
        statement = select(User).where(User.username == username)
        result = await self.session.execute(statement)
        return result.scalar_one_or_none()

    async def get_by_email(self, email: str) -> User | None:
        """Return a user with the given email address, or None."""
        statement = select(User).where(User.email == email)
        result = await self.session.execute(statement)
        return result.scalar_one_or_none()

    async def add(self, user: User) -> User:
        """Add and commit a new user, then refresh it from the database."""
        self.session.add(user)
        return await self._commit_and_refresh(user)

    async def save(self, user: User) -> User:
        """Commit changes to an attached user and refresh it."""
        return await self._commit_and_refresh(user)

    async def _commit_and_refresh(self, user: User) -> User:
        """Commit the current transaction and refresh the given entity.

        On database failure, rollback the active transaction before
        propagating the original exception to the caller.
        """
        try:
            await self.session.commit()
            await self.session.refresh(user)
        except Exception:
            await self.session.rollback()
            raise

        return user
