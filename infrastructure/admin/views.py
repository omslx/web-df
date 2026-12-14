"""HTTP endpoints and protected HTML pages for the isolated admin panel."""

from dataclasses import dataclass
import hmac
from typing import Annotated

from fastapi import APIRouter, Body, Depends, HTTPException, Query, Request, Response, status
from fastapi.responses import RedirectResponse
from fastapi.templating import Jinja2Templates
from sqlalchemy.ext.asyncio import AsyncSession

from infrastructure.admin.models import AdminAccount, AdminSession
from infrastructure.admin.repositories import AdminAuthRepository, AdminContentRepository
from infrastructure.admin.schemas import (
    AdminAccountCreate, AdminAccountResponse, AdminAccountUpdate, AdminLoginRequest,
    AnnouncementCreate, AnnouncementUpdate, NewsCreate, NewsUpdate,
    StudyFieldCreate, StudyFieldUpdate, TeacherCreate, TeacherUpdate,
)
from infrastructure.admin.services import (
    AdminAuthService, AdminContentService, RESOURCE_READ_ROLES, RESOURCE_WRITE_ROLES, SESSION_TTL,
    token_digest, utc_now,
)
from infrastructure.admin.viewmodels import (
    AdminContentItemViewModel, AdminDashboardViewModel, AdminPageViewModel,
    account_to_dict, admin_profile, audit_to_dict,
)
from infrastructure.core.config import BASE_DIR, settings
from infrastructure.database.session import get_db_session

router = APIRouter(tags=["Administration"])
templates = Jinja2Templates(directory=str(BASE_DIR / "templates"))
SESSION_COOKIE = "webdf_admin_session"
CSRF_COOKIE = "webdf_admin_csrf"
RESOURCE_CREATE_SCHEMAS = {
    "news": NewsCreate,
    "announcements": AnnouncementCreate,
    "fields": StudyFieldCreate,
    "teachers": TeacherCreate,
}
RESOURCE_UPDATE_SCHEMAS = {
    "news": NewsUpdate,
    "announcements": AnnouncementUpdate,
    "fields": StudyFieldUpdate,
    "teachers": TeacherUpdate,
}


@dataclass(frozen=True, slots=True)
class AdminRequestContext:
    account: AdminAccount
    session: AdminSession


async def get_optional_admin_context(
    request: Request,
    session: Annotated[AsyncSession, Depends(get_db_session)],
) -> AdminRequestContext | None:
    raw_token = request.cookies.get(SESSION_COOKIE)
    if not raw_token:
        return None
    repository = AdminAuthRepository(session)
    admin_session = await repository.get_valid_session(token_digest(raw_token), utc_now())
    if admin_session is None or not admin_session.admin.is_active:
        return None
    return AdminRequestContext(account=admin_session.admin, session=admin_session)


async def get_current_admin_context(
    context: Annotated[AdminRequestContext | None, Depends(get_optional_admin_context)],
) -> AdminRequestContext:
    if context is None:
        raise HTTPException(status_code=401, detail="برای دسترسی به پنل، ابتدا وارد شوید.")
    return context


def require_roles(*roles: str):
    async def dependency(
        context: Annotated[AdminRequestContext, Depends(get_current_admin_context)],
    ) -> AdminRequestContext:
        if context.account.role not in roles:
            raise HTTPException(status_code=403, detail="اجازهٔ دسترسی به این بخش را ندارید.")
        return context
    return dependency


async def require_csrf(
    request: Request,
    context: Annotated[AdminRequestContext, Depends(get_current_admin_context)],
) -> AdminRequestContext:
    cookie_token = request.cookies.get(CSRF_COOKIE, "")
    header_token = request.headers.get("X-CSRF-Token", "")
    if (
        not cookie_token
        or not header_token
        or not hmac.compare_digest(cookie_token, header_token)
        or not hmac.compare_digest(token_digest(cookie_token), context.session.csrf_token_hash)
    ):
        raise HTTPException(status_code=403, detail="درخواست معتبر نیست؛ صفحه را تازه‌سازی کنید.")
    return context


async def get_auth_service(
    session: Annotated[AsyncSession, Depends(get_db_session)],
) -> AdminAuthService:
    return AdminAuthService(AdminAuthRepository(session))


async def get_content_service(
    session: Annotated[AsyncSession, Depends(get_db_session)],
) -> AdminContentService:
    return AdminContentService(AdminContentRepository(session))


AuthServiceDep = Annotated[AdminAuthService, Depends(get_auth_service)]
ContentServiceDep = Annotated[AdminContentService, Depends(get_content_service)]
CurrentAdminDep = Annotated[AdminRequestContext, Depends(get_current_admin_context)]
CsrfAdminDep = Annotated[AdminRequestContext, Depends(require_csrf)]


def _render_page(request: Request, template: str, *, title: str, active_page: str, account: AdminAccount, extra: dict | None = None):
    view_model = AdminPageViewModel(title=title, active_page=active_page, admin=admin_profile(account))
    context = view_model.to_context()
    if extra:
        context.update(extra)
    return templates.TemplateResponse(request=request, name=template, context=context)


def _cookie_settings(request: Request) -> dict:
    return {
        "secure": settings.APP_ENV == "production" or request.url.scheme == "https",
        "httponly": True,
        "samesite": "strict",
        "path": "/",
    }


@router.get("/admin/login", include_in_schema=False, name="admin_login_page")
async def admin_login_page(
    request: Request,
    context: Annotated[AdminRequestContext | None, Depends(get_optional_admin_context)],
):
    if context is not None:
        return RedirectResponse("/admin", status_code=status.HTTP_303_SEE_OTHER)
    return templates.TemplateResponse(request=request, name="admin_v2/login.html", context={"title": "ورود مدیران"})


@router.get("/admin", include_in_schema=False, name="admin_dashboard_page")
async def admin_dashboard_page(
    request: Request,
    context: Annotated[AdminRequestContext | None, Depends(get_optional_admin_context)],
):
    if context is None:
        return RedirectResponse("/admin/login", status_code=status.HTTP_303_SEE_OTHER)
    return _render_page(request, "admin_v2/dashboard.html", title="داشبورد", active_page="dashboard", account=context.account)


@router.get("/admin/{resource}", include_in_schema=False, name="admin_content_page")
async def admin_content_page(
    resource: str,
    request: Request,
    context: Annotated[AdminRequestContext | None, Depends(get_optional_admin_context)],
):
    titles = {
        "news": "اخبار",
        "announcements": "اطلاعیه‌ها",
        "fields": "رشته‌های تحصیلی",
        "teachers": "مدرسان",
    }
    if resource not in titles:
        raise HTTPException(status_code=404, detail="صفحهٔ موردنظر پیدا نشد.")
    if context is None:
        return RedirectResponse("/admin/login", status_code=status.HTTP_303_SEE_OTHER)
    if context.account.role not in RESOURCE_READ_ROLES[resource]:
        return RedirectResponse("/admin", status_code=status.HTTP_303_SEE_OTHER)
    return _render_page(
        request, "admin_v2/content.html", title=titles[resource], active_page=resource,
        account=context.account, extra={
            "resource": resource,
            "can_write_resource": context.account.role in RESOURCE_WRITE_ROLES[resource],
        },
    )


@router.get("/admin/audit", include_in_schema=False, name="admin_audit_page")
async def admin_audit_page(
    request: Request,
    context: Annotated[AdminRequestContext | None, Depends(get_optional_admin_context)],
):
    if context is None:
        return RedirectResponse("/admin/login", status_code=status.HTTP_303_SEE_OTHER)
    if context.account.role != "super_admin":
        return RedirectResponse("/admin", status_code=status.HTTP_303_SEE_OTHER)
    return _render_page(request, "admin_v2/audit.html", title="گزارش تغییرات", active_page="audit", account=context.account)


@router.get("/admin/settings", include_in_schema=False, name="admin_settings_page")
async def admin_settings_page(
    request: Request,
    context: Annotated[AdminRequestContext | None, Depends(get_optional_admin_context)],
):
    if context is None:
        return RedirectResponse("/admin/login", status_code=status.HTTP_303_SEE_OTHER)
    if context.account.role != "super_admin":
        return RedirectResponse("/admin", status_code=status.HTTP_303_SEE_OTHER)
    return _render_page(request, "admin_v2/settings.html", title="مدیران و دسترسی‌ها", active_page="settings", account=context.account)


@router.post("/api/admin/auth/login", name="admin_login")
async def admin_login(data: AdminLoginRequest, request: Request, response: Response, service: AuthServiceDep):
    account, raw_token, csrf_token, expires_at = await service.authenticate(data.username, data.password)
    cookie_options = _cookie_settings(request)
    max_age = int(SESSION_TTL.total_seconds())
    response.set_cookie(SESSION_COOKIE, raw_token, max_age=max_age, **cookie_options)
    response.set_cookie(CSRF_COOKIE, csrf_token, max_age=max_age, httponly=False, **{key: value for key, value in cookie_options.items() if key != "httponly"})
    return {"admin": admin_profile(account), "expires_at": expires_at}


@router.get("/api/admin/auth/session", name="admin_session")
async def admin_session(
    request: Request,
    context: CurrentAdminDep,
):
    csrf_token = request.cookies.get(CSRF_COOKIE, "")
    if not csrf_token or not hmac.compare_digest(token_digest(csrf_token), context.session.csrf_token_hash):
        raise HTTPException(status_code=403, detail="نشست معتبر نیست؛ دوباره وارد شوید.")
    return {"admin": admin_profile(context.account), "csrf_token": csrf_token}


@router.post("/api/admin/auth/logout", status_code=status.HTTP_204_NO_CONTENT, name="admin_logout")
async def admin_logout(context: CsrfAdminDep, request: Request, service: AuthServiceDep):
    await service.revoke(context.session)
    response = Response(status_code=status.HTTP_204_NO_CONTENT)
    secure = _cookie_settings(request)["secure"]
    response.delete_cookie(SESSION_COOKIE, path="/", secure=secure, httponly=True, samesite="strict")
    response.delete_cookie(CSRF_COOKIE, path="/", secure=secure, httponly=False, samesite="strict")
    return response


@router.get("/api/admin/dashboard", name="admin_dashboard_data")
async def admin_dashboard_data(
    context: CurrentAdminDep,
    content_service: ContentServiceDep,
    session: Annotated[AsyncSession, Depends(get_db_session)],
):
    auth_repository = AdminAuthRepository(session)
    counts = await content_service.dashboard(auth_repository)
    view_model = AdminDashboardViewModel(
        news_total=counts["news_total"], news_published=counts["news_visible"],
        announcements_total=counts["announcements_total"], announcements_published=counts["announcements_visible"],
        fields_total=counts["fields_total"], fields_active=counts["fields_visible"],
        teachers_total=counts["teachers_total"], teachers_public=counts["teachers_visible"],
        recent_activity=counts["recent_activity"],
    )
    return view_model.to_dict()


@router.get("/api/admin/content/{resource}", name="admin_list_content")
async def admin_list_content(
    resource: str,
    context: CurrentAdminDep,
    service: ContentServiceDep,
    limit: Annotated[int, Query(ge=1, le=100)] = 25,
    offset: Annotated[int, Query(ge=0, le=100000)] = 0,
    status_filter: Annotated[str, Query(alias="status", pattern="^(all|published|draft|active|inactive)$")] = "all",
    search: Annotated[str | None, Query(max_length=100)] = None,
):
    if resource not in RESOURCE_READ_ROLES:
        raise HTTPException(status_code=404, detail="بخش درخواستی وجود ندارد.")
    if context.account.role not in RESOURCE_READ_ROLES[resource]:
        raise HTTPException(status_code=403, detail="نقش شما اجازهٔ مشاهدهٔ این بخش را ندارد.")
    items, total = await service.list_items(resource, limit=limit, offset=offset, status=status_filter, search=search.strip() if search else None)
    return {
        "items": [AdminContentItemViewModel.from_model(resource, item).to_dict() for item in items],
        "total": total,
        "limit": limit,
        "offset": offset,
    }


@router.post("/api/admin/content/{resource}", status_code=status.HTTP_201_CREATED, name="admin_create_content")
async def admin_create_content(
    resource: str,
    data: Annotated[NewsCreate | AnnouncementCreate | StudyFieldCreate | TeacherCreate, Body()],
    context: Annotated[AdminRequestContext, Depends(require_roles("super_admin", "content_manager", "education_manager"))],
    csrf_context: CsrfAdminDep,
    service: ContentServiceDep,
):
    schema = RESOURCE_CREATE_SCHEMAS.get(resource)
    if schema is None:
        raise HTTPException(status_code=404, detail="بخش درخواستی وجود ندارد.")
    if not isinstance(data, schema):
        raise HTTPException(status_code=422, detail="ساختار اطلاعات با نوع محتوا مطابقت ندارد.")
    if context.account.role not in RESOURCE_WRITE_ROLES[resource]:
        raise HTTPException(status_code=403, detail="نقش شما اجازهٔ ویرایش این بخش را ندارد.")
    item = await service.create_item(resource, context.account, data.model_dump())
    return AdminContentItemViewModel.from_model(resource, item).to_dict()


@router.patch("/api/admin/content/{resource}/{item_id}", name="admin_update_content")
async def admin_update_content(
    resource: str,
    item_id: str,
    data: Annotated[NewsUpdate | AnnouncementUpdate | StudyFieldUpdate | TeacherUpdate, Body()],
    context: Annotated[AdminRequestContext, Depends(require_roles("super_admin", "content_manager", "education_manager"))],
    csrf_context: CsrfAdminDep,
    service: ContentServiceDep,
):
    schema = RESOURCE_UPDATE_SCHEMAS.get(resource)
    if schema is None:
        raise HTTPException(status_code=404, detail="بخش درخواستی وجود ندارد.")
    if not isinstance(data, schema):
        raise HTTPException(status_code=422, detail="ساختار اطلاعات با نوع محتوا مطابقت ندارد.")
    if context.account.role not in RESOURCE_WRITE_ROLES[resource]:
        raise HTTPException(status_code=403, detail="نقش شما اجازهٔ ویرایش این بخش را ندارد.")
    item = await service.update_item(resource, item_id, context.account, data.model_dump(exclude_unset=True))
    return AdminContentItemViewModel.from_model(resource, item).to_dict()


@router.delete("/api/admin/content/{resource}/{item_id}", status_code=status.HTTP_204_NO_CONTENT, name="admin_delete_content")
async def admin_delete_content(
    resource: str,
    item_id: str,
    context: Annotated[AdminRequestContext, Depends(require_roles("super_admin"))],
    csrf_context: CsrfAdminDep,
    service: ContentServiceDep,
):
    await service.delete_item(resource, item_id, context.account)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/api/admin/accounts", name="admin_list_accounts")
async def admin_list_accounts(
    context: Annotated[AdminRequestContext, Depends(require_roles("super_admin"))],
    session: Annotated[AsyncSession, Depends(get_db_session)],
):
    repository = AdminAuthRepository(session)
    accounts = await repository.list_accounts()
    return {"items": [account_to_dict(account) for account in accounts]}


@router.post("/api/admin/accounts", status_code=status.HTTP_201_CREATED, name="admin_create_account")
async def admin_create_account(
    data: AdminAccountCreate,
    context: Annotated[AdminRequestContext, Depends(require_roles("super_admin"))],
    csrf_context: CsrfAdminDep,
    service: AuthServiceDep,
):
    account = await service.create_account(context.account, data.model_dump())
    return AdminAccountResponse.model_validate(account).model_dump(mode="json")


@router.patch("/api/admin/accounts/{account_id}", name="admin_update_account")
async def admin_update_account(
    account_id: int,
    data: AdminAccountUpdate,
    context: Annotated[AdminRequestContext, Depends(require_roles("super_admin"))],
    csrf_context: CsrfAdminDep,
    service: AuthServiceDep,
):
    account = await service.update_account(context.account, account_id, data.model_dump(exclude_unset=True))
    return AdminAccountResponse.model_validate(account).model_dump(mode="json")


@router.get("/api/admin/audit", name="admin_list_audit")
async def admin_list_audit(
    context: Annotated[AdminRequestContext, Depends(require_roles("super_admin"))],
    session: Annotated[AsyncSession, Depends(get_db_session)],
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
    offset: Annotated[int, Query(ge=0, le=100000)] = 0,
):
    entries = await AdminAuthRepository(session).list_audit(limit=limit, offset=offset)
    return {"items": [audit_to_dict(entry) for entry in entries], "limit": limit, "offset": offset}
