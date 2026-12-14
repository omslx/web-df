"""Business use cases for administrator authentication and content management."""

import hashlib
import secrets
from datetime import datetime, timedelta, timezone
from typing import Any

from infrastructure.admin.models import AdminAccount, AdminAuditLog, AdminSession
from infrastructure.admin.repositories import AdminAuthRepository, AdminContentRepository
from infrastructure.core.exceptions import AppException, NotFoundException, UnauthorizedException
from infrastructure.core.security import hash_password, verify_password
from sqlalchemy.exc import IntegrityError
from starlette.concurrency import run_in_threadpool

SESSION_TTL = timedelta(hours=8)
MAX_LOGIN_FAILURES = 5
LOGIN_LOCKOUT = timedelta(minutes=15)
ROLE_CONTENT = {"super_admin", "content_manager"}
ROLE_EDUCATION = {"super_admin", "education_manager"}
RESOURCE_WRITE_ROLES = {
    "news": ROLE_CONTENT,
    "announcements": ROLE_CONTENT,
    "teachers": ROLE_CONTENT,
    "fields": ROLE_EDUCATION,
}
RESOURCE_READ_ROLES = {
    "news": ROLE_CONTENT,
    "announcements": ROLE_CONTENT,
    "teachers": ROLE_CONTENT,
    "fields": ROLE_EDUCATION,
}
RESOURCE_REQUIRED_FIELDS = {
    "news": {"title", "content"},
    "announcements": {"title"},
    "fields": {"name"},
    "teachers": {"full_name"},
}


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def token_digest(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def audit_entry(actor: AdminAccount, *, action: str, resource: str, resource_id: str | None, summary: str, before: dict | None = None, after: dict | None = None) -> AdminAuditLog:
    return AdminAuditLog(
        actor_id=actor.id,
        actor_username=actor.username,
        action=action,
        resource_type=resource,
        resource_id=resource_id,
        summary=summary,
        before_data=before,
        after_data=after,
    )


class AdminAuthService:
    def __init__(self, repository: AdminAuthRepository) -> None:
        self.repository = repository

    async def authenticate(self, username: str, password: str) -> tuple[AdminAccount, str, str, datetime]:
        account = await self.repository.get_by_username(username.strip().lower())
        now = utc_now()
        if account is None or not account.is_active:
            raise UnauthorizedException("نام کاربری یا رمز عبور صحیح نیست.")

        locked_until = account.locked_until
        if locked_until is not None and locked_until.tzinfo is None:
            locked_until = locked_until.replace(tzinfo=timezone.utc)
        if locked_until is not None and locked_until > now:
            raise AppException("به‌دلیل تلاش‌های ناموفق، ورود موقتاً مسدود شده است.", 429)

        password_is_valid = await run_in_threadpool(verify_password, password, account.password_hash)
        if not password_is_valid:
            account.failed_login_attempts += 1
            if account.failed_login_attempts >= MAX_LOGIN_FAILURES:
                account.locked_until = now + LOGIN_LOCKOUT
                account.failed_login_attempts = 0
                await self.repository.save_account(account)
                raise AppException("تعداد تلاش‌های ناموفق بیش از حد مجاز است؛ ۱۵ دقیقه بعد تلاش کنید.", 429)
            await self.repository.save_account(account)
            raise UnauthorizedException("نام کاربری یا رمز عبور صحیح نیست.")

        account.failed_login_attempts = 0
        account.locked_until = None
        account.last_login_at = now
        raw_token = secrets.token_urlsafe(48)
        raw_csrf = secrets.token_urlsafe(32)
        expires_at = now + SESSION_TTL
        admin_session = AdminSession(
            token_hash=token_digest(raw_token),
            admin_id=account.id,
            csrf_token_hash=token_digest(raw_csrf),
            expires_at=expires_at,
        )
        await self.repository.create_session(account, admin_session)
        return account, raw_token, raw_csrf, expires_at

    async def revoke(self, admin_session: AdminSession) -> None:
        await self.repository.revoke_session(admin_session, utc_now())

    async def create_account(self, actor: AdminAccount, data: dict[str, Any]) -> AdminAccount:
        username = str(data["username"]).strip().lower()
        if await self.repository.get_by_username(username):
            raise AppException("این نام کاربری قبلاً ثبت شده است.", 409)
        account = AdminAccount(
            username=username,
            display_name=str(data["display_name"]).strip(),
            password_hash=await run_in_threadpool(hash_password, data["password"]),
            role=data["role"],
            is_active=True,
        )
        audit = audit_entry(actor, action="create", resource="admin_account", resource_id=None,
                            summary=f"ایجاد حساب مدیر {username}", after={"username": username, "role": data["role"]})
        try:
            return await self.repository.add_account(account, audit)
        except IntegrityError as error:
            raise AppException("این نام کاربری قبلاً ثبت شده است.", 409) from error

    async def update_account(self, actor: AdminAccount, account_id: int, data: dict[str, Any]) -> AdminAccount:
        account = await self.repository.get_account(account_id)
        if account is None:
            raise NotFoundException("حساب مدیر پیدا نشد.")
        changes = {key: value for key, value in data.items() if key in {"display_name", "password", "role", "is_active"} and value is not None}
        if not changes:
            raise AppException("هیچ تغییری ارسال نشده است.", 422)
        if account.id == actor.id and (changes.get("is_active") is False or changes.get("role", account.role) != account.role):
            raise AppException("امکان غیرفعال‌کردن یا تغییر نقش حساب خودتان وجود ندارد.", 409)
        if account.role == "super_admin" and account.is_active:
            removes_super_admin = changes.get("is_active") is False or changes.get("role", account.role) != "super_admin"
            if removes_super_admin and await self.repository.count_active_super_admins() <= 1:
                raise AppException("حداقل یک مدیر ارشد فعال باید باقی بماند.", 409)
        before = {"display_name": account.display_name, "role": account.role, "is_active": account.is_active}
        if "password" in changes:
            account.password_hash = await run_in_threadpool(hash_password, changes.pop("password"))
        for key, value in changes.items():
            setattr(account, key, value)
        after = {"display_name": account.display_name, "role": account.role, "is_active": account.is_active}
        audit = audit_entry(actor, action="update", resource="admin_account", resource_id=str(account.id),
                            summary=f"به‌روزرسانی حساب مدیر {account.username}", before=before, after=after)
        saved = await self.repository.save_account(account, audit)
        if not saved.is_active or "password_hash" in changes or "password" in data:
            await self.repository.revoke_account_sessions(saved.id, utc_now())
        return saved


class AdminContentService:
    def __init__(self, repository: AdminContentRepository) -> None:
        self.repository = repository

    async def list_items(self, resource: str, *, limit: int, offset: int, status: str, search: str | None):
        if resource not in RESOURCE_WRITE_ROLES:
            raise NotFoundException("بخش درخواستی وجود ندارد.")
        return await self.repository.list_items(resource, limit=limit, offset=offset, status=status, search=search)

    async def create_item(self, resource: str, actor: AdminAccount, data: dict[str, Any]):
        from infrastructure.admin.repositories import CONTENT_MODELS

        model = CONTENT_MODELS.get(resource)
        if model is None:
            raise NotFoundException("بخش درخواستی وجود ندارد.")
        values = {key: value for key, value in data.items() if value is not None or key in {"summary", "description", "image_url", "category", "published_at"}}
        if resource in {"news", "announcements"} and values.get("is_published") and values.get("published_at") is None:
            values["published_at"] = utc_now()
        item = model(**values)
        title = values.get("title") or values.get("name") or values.get("full_name") or resource
        audit = audit_entry(actor, action="create", resource=resource, resource_id=None,
                            summary=f"ایجاد مورد جدید: {title}", after=_snapshot(resource, item))
        saved = await self.repository.save_item(item, audit)
        return saved

    async def update_item(self, resource: str, item_id: str, actor: AdminAccount, data: dict[str, Any]):
        if resource not in RESOURCE_WRITE_ROLES:
            raise NotFoundException("بخش درخواستی وجود ندارد.")
        item = await self.repository.get_item(resource, item_id)
        if item is None:
            raise NotFoundException("مورد موردنظر پیدا نشد.")
        changes = dict(data)
        if not changes:
            raise AppException("هیچ تغییری ارسال نشده است.", 422)
        required_fields = RESOURCE_REQUIRED_FIELDS[resource]
        if any(key in changes and changes[key] is None for key in required_fields):
            raise AppException("فیلدهای اصلی نمی‌توانند خالی باشند.", 422)
        visible_field = {"news": "is_published", "announcements": "is_published", "fields": "is_active", "teachers": "is_public"}[resource]
        was_visible = getattr(item, visible_field)
        before = _snapshot(resource, item)
        for key, value in changes.items():
            setattr(item, key, value)
        if resource in {"news", "announcements"} and changes.get("is_published") is True and not was_visible and "published_at" not in changes:
            item.published_at = utc_now()
        after = _snapshot(resource, item)
        title = after.get("title") or after.get("name") or after.get("full_name") or item_id
        audit = audit_entry(actor, action="update", resource=resource, resource_id=item_id,
                            summary=f"ویرایش محتوا: {title}", before=before, after=after)
        return await self.repository.save_item(item, audit)

    async def delete_item(self, resource: str, item_id: str, actor: AdminAccount) -> None:
        if resource not in RESOURCE_WRITE_ROLES:
            raise NotFoundException("بخش درخواستی وجود ندارد.")
        item = await self.repository.get_item(resource, item_id)
        if item is None:
            raise NotFoundException("مورد موردنظر پیدا نشد.")
        before = _snapshot(resource, item)
        title = before.get("title") or before.get("name") or before.get("full_name") or item_id
        audit = audit_entry(actor, action="delete", resource=resource, resource_id=item_id,
                            summary=f"حذف محتوا: {title}", before=before)
        await self.repository.delete_item(item, audit)

    async def dashboard(self, audit_repository: AdminAuthRepository) -> dict[str, Any]:
        counts = {}
        for resource in ("news", "announcements", "fields", "teachers"):
            counts[f"{resource}_total"] = await self.repository.count_items(resource)
            counts[f"{resource}_visible"] = await self.repository.count_visible_items(resource)
        recent = await audit_repository.list_audit(limit=8, offset=0)
        counts["recent_activity"] = [
            {"id": item.id, "actor_username": item.actor_username, "action": item.action,
             "resource_type": item.resource_type, "summary": item.summary, "created_at": item.created_at}
            for item in recent
        ]
        return counts


def _snapshot(resource: str, item: Any) -> dict[str, Any]:
    fields = {
        "news": ("title", "summary", "content", "image_url", "category", "is_published", "published_at"),
        "announcements": ("title", "description", "category", "is_published", "published_at"),
        "fields": ("name", "description", "category", "image_url", "is_active", "sort_order"),
        "teachers": ("full_name", "specialization", "description", "image_url", "is_public", "sort_order"),
    }[resource]
    result = {}
    for key in fields:
        value = getattr(item, key)
        result[key] = value.isoformat() if isinstance(value, datetime) else value
    return result
