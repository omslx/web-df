"""ASGI entry point that adds the new admin module without editing main.py.

Run: uv run uvicorn admin_app:app --reload
The public application remains the existing ``main:app`` implementation.
"""

from main import app
from infrastructure.admin import models as _admin_models  # noqa: F401
from infrastructure.admin.views import router as admin_router
from infrastructure.views import pages_router

# Keep fixed admin pages ahead of the generic /admin/{resource} page route.
admin_router.routes.sort(
    key=lambda route: getattr(route, "path", None) == "/admin/{resource}"
)

# FastAPI 0.165 stores included routers lazily, so identify the existing page
# router by identity rather than looking for a flattened catch-all APIRoute.
_original_route_count = len(app.router.routes)
app.include_router(admin_router)
_new_routes = app.router.routes[_original_route_count:]
del app.router.routes[_original_route_count:]
_pages_router_index = next(
    (index for index, route in enumerate(app.router.routes)
     if getattr(route, "original_router", None) is pages_router),
    len(app.router.routes),
)
app.router.routes[_pages_router_index:_pages_router_index] = _new_routes


@app.middleware("http")
async def prevent_admin_caching(request, call_next):
    response = await call_next(request)
    if request.url.path.startswith("/admin") or request.url.path.startswith("/api/admin"):
        response.headers["Cache-Control"] = "no-store, private"
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Referrer-Policy"] = "same-origin"
    return response
