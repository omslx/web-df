import logging
from time import perf_counter

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request


logger = logging.getLogger("app.requests")


class RequestLoggingMiddleware(BaseHTTPMiddleware):

    async def dispatch(self, request: Request, call_next):

        start_time = perf_counter()

        try:
            response = await call_next(request)

        except Exception:
            logger.exception(
                "Request failed: %s %s",
                request.method,
                request.url.path
            )
            raise

        process_time = (
            perf_counter() - start_time
        ) * 1000

        logger.info(
            "%s %s | Status: %s | Time: %.2f ms",
            request.method,
            request.url.path,
            response.status_code,
            process_time
        )

        return response