FROM python:3.12-slim
COPY --from=ghcr.io/astral-sh/uv:latest /uv /uvx /bin/
WORKDIR /app
ENV UV_COMPILE_BYTECODE=1
ENV UV_LINK_MODE=copy
ENV PYTHONUNBUFFERED=1
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev --no-install-project
COPY . .
RUN uv sync --frozen --no-dev
EXPOSE 8000
CMD [
  "uv",
  "run",
  "--no-sync",
  "uvicorn",
  "main:app",
  "--host",
  "0.0.0.0",
  "--port",
  "8000",
  "--proxy-headers",
  "--forwarded-allow-ips=*"
]
