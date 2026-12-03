"""Reusable asynchronous HTTP client for external JSON APIs."""

from __future__ import annotations

from typing import Any, Mapping

import httpx


class RemoteAPIError(RuntimeError):
    """Raised when a remote HTTP request fails or returns invalid JSON."""

    def __init__(
        self,
        message: str,
        *,
        status_code: int | None = None,
        response_text: str | None = None,
    ) -> None:
        super().__init__(message)
        self.status_code = status_code
        # Keep this for controlled diagnostics; do not expose it directly to
        # end users because remote responses can contain private information.
        self.response_text = response_text


class RemoteAPIClient:
    """Small async wrapper around ``httpx.AsyncClient``.

    Create one client for an application lifespan and close it during
    shutdown. Do not create a new client for every request.
    """

    def __init__(
        self,
        base_url: str,
        *,
        timeout: float = 10.0,
        headers: Mapping[str, str] | None = None,
    ) -> None:
        if not base_url or not base_url.strip():
            raise ValueError("base_url cannot be empty")
        if timeout <= 0:
            raise ValueError("timeout must be greater than zero")

        self._client = httpx.AsyncClient(
            base_url=base_url.rstrip("/"),
            timeout=httpx.Timeout(timeout),
            headers=dict(headers or {}),
        )

    async def request_json(
        self,
        method: str,
        path: str,
        *,
        params: Mapping[str, Any] | None = None,
        json_data: Any | None = None,
        headers: Mapping[str, str] | None = None,
    ) -> Any:
        """Send a request and return its JSON response.

        Returns ``None`` for an empty response body. Raises ``RemoteAPIError``
        for network errors, unsuccessful HTTP status codes or invalid JSON.
        """
        try:
            response = await self._client.request(
                method=method,
                url=path,
                params=params,
                json=json_data,
                headers=headers,
            )
            response.raise_for_status()
        except httpx.HTTPStatusError as exc:
            raise RemoteAPIError(
                "Remote API returned an unsuccessful HTTP status",
                status_code=exc.response.status_code,
                response_text=exc.response.text[:1000],
            ) from exc
        except httpx.RequestError as exc:
            raise RemoteAPIError(
                "Could not connect to the remote API"
            ) from exc

        if not response.content:
            return None

        try:
            return response.json()
        except ValueError as exc:
            raise RemoteAPIError(
                "Remote API returned an invalid JSON response",
                status_code=response.status_code,
                response_text=response.text[:1000],
            ) from exc

    async def get(
        self,
        path: str,
        *,
        params: Mapping[str, Any] | None = None,
        headers: Mapping[str, str] | None = None,
    ) -> Any:
        return await self.request_json(
            "GET", path, params=params, headers=headers
        )

    async def post(
        self,
        path: str,
        *,
        json_data: Any | None = None,
        headers: Mapping[str, str] | None = None,
    ) -> Any:
        return await self.request_json(
            "POST", path, json_data=json_data, headers=headers
        )

    async def put(
        self,
        path: str,
        *,
        json_data: Any | None = None,
        headers: Mapping[str, str] | None = None,
    ) -> Any:
        return await self.request_json(
            "PUT", path, json_data=json_data, headers=headers
        )

    async def patch(
        self,
        path: str,
        *,
        json_data: Any | None = None,
        headers: Mapping[str, str] | None = None,
    ) -> Any:
        return await self.request_json(
            "PATCH", path, json_data=json_data, headers=headers
        )

    async def delete(
        self,
        path: str,
        *,
        headers: Mapping[str, str] | None = None,
    ) -> Any:
        return await self.request_json("DELETE", path, headers=headers)

    async def aclose(self) -> None:
        """Close the underlying HTTP connection pool."""
        await self._client.aclose()

    async def __aenter__(self) -> "RemoteAPIClient":
        return self

    async def __aexit__(self, exc_type, exc, traceback) -> None:
        await self.aclose()
