from fastapi import FastAPI
from starlette.staticfiles import StaticFiles
from starlette.templating import Jinja2Templates
from infrastructure.remote import MainScreenRouter

app = FastAPI()
templates = Jinja2Templates(
    directory="data/repository/templates"
)
routers = [
    MainScreenRouter(templates)
]

for item in routers:
    app.include_router(item.router)

app.mount(
    "/static",
    StaticFiles(directory="data/repository/statics"),
    name="static"
)