from fastapi import APIRouter, Request


class MainScreenRouter:
    def __init__(self, templates):
        self.templates = templates
        self.router = APIRouter()

        self.router.add_api_route(
            "/",
            self.programs,
            methods=["GET"]
        )

    async def programs(self, request: Request):
        return self.templates.TemplateResponse(
            request=request,
            name="index.html"
        )