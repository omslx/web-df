import logging

from infrastructure.core.config import settings


def setup_logging() -> None:
    # Keep async database and event-loop internals out of normal app logs.
    logging.getLogger("aiosqlite").setLevel(logging.WARNING)
    logging.getLogger("sqlalchemy.engine").setLevel(logging.WARNING)
    logging.getLogger("asyncio").setLevel(logging.INFO)

    logging.basicConfig(
        level=(
            logging.DEBUG
            if settings.DEBUG
            else logging.INFO
        ),
        format=(
            "%(asctime)s | "
            "%(levelname)s | "
            "%(name)s | "
            "%(message)s"
        ),
        datefmt="%Y-%m-%d %H:%M:%S",
    )


logger = logging.getLogger("app")