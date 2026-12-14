"""Database access for administrator identities, sessions, content and audit logs."""

from datetime import datetime
from typing import Any

from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload

from infrastructure.admin.models import AdminAccount, AdminAuditLog, AdminSession
from infrastructure.models.content import Announcement, News, StudyField, Teacher

CONTENT_MODELS = {
    "news": News,
    "announcements": Announcement,
    "fields": StudyField,
    "teachers": Teacher,
}


class AdminAuthRepository:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def get_by_username(self, username: str) -> AdminAccount | None:
        result = await self.session.execute(select(AdminAccount).where(AdminAccount.username == username))
        return result.scalar_one_or_none()

    async def get_account(self, account_id: int) -> AdminAccount | None:
        return await self.session.get(AdminAccount, account_id)

    async def list_accounts(self) -> list[AdminAccount]:
        result = await self.session.execute(select(AdminAccount).order_by(AdminAccount.created_at.asc()))
        return list(result.scalars().all())

    async def count_active_super_admins(self) -> int:
        result = await self.session.execute(
            select(func.count()).select_from(AdminAccount).where(
                AdminAccount.role == "super_admin", AdminAccount.is_active.is_(True)
            )
        )
        return int(result.scalar_one())

    async def add_account(self, account: AdminAccount, audit: AdminAuditLog | None = None) -> AdminAccount:
        self.session.add(account)
        try:
            await self.session.flush()
            if audit is not None:
                if audit.resource_type == "admin_account" and audit.resource_id is None:
                    audit.resource_id = str(account.id)
                self.session.add(audit)
            await self.session.commit()
            await self.session.refresh(account)
        except Exception:
            await self.session.rollback()
            raise
        return account

    async def save_account(self, account: AdminAccount, audit: AdminAuditLog | None = None) -> AdminAccount:
        self.session.add(account)
        if audit is not None:
            self.session.add(audit)
        await self._commit()
        await self.session.refresh(account)
        return account

    async def create_session(self, account: AdminAccount, admin_session: AdminSession) -> None:
        self.session.add_all([account, admin_session])
        await self._commit()

    async def get_valid_session(self, token_hash: str, now: datetime) -> AdminSession | None:
        statement = (
            select(AdminSession)
            .options(joinedload(AdminSession.admin))
            .where(
                AdminSession.token_hash == token_hash,
                AdminSession.revoked_at.is_(None),
                AdminSession.expires_at > now,
                AdminAccount.is_active.is_(True),
            )
            .join(AdminSession.admin)
        )
        result = await self.session.execute(statement)
        return result.scalar_one_or_none()

    async def revoke_session(self, admin_session: AdminSession, now: datetime) -> None:
        admin_session.revoked_at = now
        await self._commit()

    async def revoke_account_sessions(self, account_id: int, now: datetime) -> None:
        result = await self.session.execute(
            select(AdminSession).where(AdminSession.admin_id == account_id, AdminSession.revoked_at.is_(None))
        )
        for item in result.scalars().all():
            item.revoked_at = now
        await self._commit()

    async def add_audit(self, entry: AdminAuditLog) -> AdminAuditLog:
        self.session.add(entry)
        await self._commit()
        await self.session.refresh(entry)
        return entry

    async def list_audit(self, *, limit: int, offset: int) -> list[AdminAuditLog]:
        result = await self.session.execute(
            select(AdminAuditLog).order_by(AdminAuditLog.created_at.desc(), AdminAuditLog.id.desc())
            .limit(limit).offset(offset)
        )
        return list(result.scalars().all())

    async def _commit(self) -> None:
        try:
            await self.session.commit()
        except Exception:
            await self.session.rollback()
            raise


class AdminContentRepository:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def list_items(
        self, resource: str, *, limit: int, offset: int, status: str, search: str | None
    ) -> tuple[list[Any], int]:
        model = CONTENT_MODELS[resource]
        statement = select(model)
        count_statement = select(func.count()).select_from(model)
        status_field = {"news": "is_published", "announcements": "is_published", "fields": "is_active", "teachers": "is_public"}[resource]
        if status in {"published", "active"}:
            statement = statement.where(getattr(model, status_field).is_(True))
            count_statement = count_statement.where(getattr(model, status_field).is_(True))
        elif status in {"draft", "inactive"}:
            statement = statement.where(getattr(model, status_field).is_(False))
            count_statement = count_statement.where(getattr(model, status_field).is_(False))
        if search:
            searchable = [getattr(model, field) for field in ({"news": ("title", "summary"), "announcements": ("title", "description"), "fields": ("name", "category"), "teachers": ("full_name", "specialization")}[resource])]
            predicate = or_(*(column.ilike(f"%{search}%") for column in searchable))
            statement = statement.where(predicate)
            count_statement = count_statement.where(predicate)
        result = await self.session.execute(statement.order_by(model.updated_at.desc()).limit(limit).offset(offset))
        count_result = await self.session.execute(count_statement)
        return list(result.scalars().all()), int(count_result.scalar_one())

    async def get_item(self, resource: str, item_id: str) -> Any | None:
        return await self.session.get(CONTENT_MODELS[resource], item_id)

    async def save_item(self, item: Any, audit: AdminAuditLog) -> Any:
        self.session.add(item)
        try:
            await self.session.flush()
            if audit.resource_id is None:
                audit.resource_id = str(item.id)
            self.session.add(audit)
            await self.session.commit()
            await self.session.refresh(item)
        except Exception:
            await self.session.rollback()
            raise
        return item

    async def delete_item(self, item: Any, audit: AdminAuditLog) -> None:
        self.session.add(audit)
        await self.session.delete(item)
        await self._commit()

    async def count_items(self, resource: str) -> int:
        model = CONTENT_MODELS[resource]
        result = await self.session.execute(select(func.count()).select_from(model))
        return int(result.scalar_one())

    async def count_visible_items(self, resource: str) -> int:
        model = CONTENT_MODELS[resource]
        flag_name = {
            "news": "is_published",
            "announcements": "is_published",
            "fields": "is_active",
            "teachers": "is_public",
        }[resource]
        result = await self.session.execute(
            select(func.count()).select_from(model).where(getattr(model, flag_name).is_(True))
        )
        return int(result.scalar_one())

    async def _commit(self) -> None:
        try:
            await self.session.commit()
        except Exception:
            await self.session.rollback()
            raise
