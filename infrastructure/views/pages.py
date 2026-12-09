"""HTML page routes rendered with Jinja2 templates."""

from pathlib import Path

from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse
from fastapi.templating import Jinja2Templates

PROJECT_ROOT = Path(__file__).resolve().parents[2]
TEMPLATES_DIR = PROJECT_ROOT / "templates"

templates = Jinja2Templates(directory=str(TEMPLATES_DIR))
router = APIRouter(tags=["Pages"])


def _page_endpoint(template_name: str, title: str):
    """Build a small endpoint for one existing HTML template."""

    async def endpoint(request: Request):
        return templates.TemplateResponse(
            request=request,
            name=template_name,
            context={"title": title},
        )

    endpoint.__name__ = f"render_{template_name.replace('/', '_').replace('.', '_')}"
    return endpoint


# Keep these paths aligned with the actual frontend links and template files.
_PAGE_ROUTES = (
    ("/", "index.html", "صفحه اصلی"),
    ("/about", "pages/about.html", "درباره ما"),
    ("/fields", "pages/fields.html", "رشته‌های تحصیلی"),
    ("/teachers", "pages/teachers.html", "مدرسان"),
    ("/news", "pages/news.html", "اخبار"),
    ("/news-detail", "pages/news-detail.html", "جزئیات خبر"),
    ("/announcements", "pages/announcements.html", "اطلاعیه‌ها"),
    ("/contact", "pages/contact.html", "ارتباط با ما"),
    ("/developers", "pages/developers.html", "توسعه‌دهندگان"),
)

for path, template_name, title in _PAGE_ROUTES:
    router.add_api_route(
        path,
        _page_endpoint(template_name, title),
        methods=["GET"],
        name=f"page_{path.strip('/').replace('-', '_') or 'home'}",
    )


@router.get("/{path:path}", include_in_schema=False, name="not_found")
async def not_found(request: Request, path: str):
    """Render the frontend 404 page without masking unknown API routes."""
    if request.url.path == "/api" or request.url.path.startswith("/api/"):
        return JSONResponse(
            status_code=404,
            content={"detail": "مسیر موردنظر پیدا نشد"},
        )

    return templates.TemplateResponse(
        request=request,
        name="pages/404.html",
        context={},
        status_code=404,
    )
