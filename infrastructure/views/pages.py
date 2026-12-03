"""HTML page routes rendered with Jinja2 templates."""

from pathlib import Path

from fastapi import APIRouter, Request
from fastapi.templating import Jinja2Templates


PROJECT_ROOT = Path(__file__).resolve().parents[2]
TEMPLATES_DIR = PROJECT_ROOT / "templates"

# Templates are stored at the project root: templates/pages/*.html
templates = Jinja2Templates(directory=str(TEMPLATES_DIR))

router = APIRouter(tags=["Pages"])


async def _render_page(
    request: Request,
    template_name: str,
    title: str,
):
    """Render a page and provide the common request/title context."""
    return templates.TemplateResponse(
        request=request,
        name=template_name,
        context={"title": title},
    )


@router.get("/", name="home")
async def home_page(request: Request):
    return await _render_page(request, "pages/home.html", "Home")


@router.get("/contact", name="contact")
async def contact_page(request: Request):
    return await _render_page(request, "pages/contact.html", "Contact")


@router.get("/news", name="news")
async def news_page(request: Request):
    return await _render_page(request, "pages/news.html", "News")


@router.get("/program", name="program")
async def program_page(request: Request):
    return await _render_page(request, "pages/program.html", "Program")


@router.get("/about", name="about")
async def about_page(request: Request):
    return await _render_page(request, "pages/about.html", "About")
