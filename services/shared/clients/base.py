"""Base HTTP client for inter-service communication."""

from typing import Generic, TypeVar

import httpx
from pydantic import BaseModel

T = TypeVar("T", bound=BaseModel)


class BaseClient(Generic[T]):
    """Base client for service-to-service HTTP calls."""

    def __init__(
        self,
        base_url: str,
        timeout: float = 30.0,
        service_name: str = "unknown",
    ) -> None:
        """Initialize the base client."""
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout
        self.service_name = service_name
        self._client: httpx.AsyncClient | None = None

    async def _get_client(self) -> httpx.AsyncClient:
        """Get or create the HTTP client."""
        if self._client is None:
            self._client = httpx.AsyncClient(timeout=self.timeout)
        return self._client

    async def close(self) -> None:
        """Close the HTTP client."""
        if self._client is not None:
            await self._client.aclose()
            self._client = None

    async def _request(
        self,
        method: str,
        path: str,
        *,
        json: dict[str, object] | None = None,
        params: dict[str, str | int | float | bool | None] | None = None,
        headers: dict[str, str] | None = None,
    ) -> httpx.Response:
        """Make an HTTP request."""
        client = await self._get_client()
        url = f"{self.base_url}{path}"
        request_headers = {"X-Service-Name": self.service_name}
        if headers:
            request_headers.update(headers)
        return await client.request(method, url, json=json, params=params, headers=request_headers)

    async def get(
        self, path: str, *, params: dict[str, str | int | float | bool | None] | None = None
    ) -> httpx.Response:
        """Make a GET request."""
        return await self._request("GET", path, params=params)

    async def post(self, path: str, *, json: dict[str, object] | None = None) -> httpx.Response:
        """Make a POST request."""
        return await self._request("POST", path, json=json)

    async def put(self, path: str, *, json: dict[str, object] | None = None) -> httpx.Response:
        """Make a PUT request."""
        return await self._request("PUT", path, json=json)

    async def delete(self, path: str) -> httpx.Response:
        """Make a DELETE request."""
        return await self._request("DELETE", path)

    async def get_model(
        self,
        path: str,
        model: type[T],
        *,
        params: dict[str, str | int | float | bool | None] | None = None,
    ) -> T:
        """Make a GET request and parse response as model."""
        response = await self.get(path, params=params)
        response.raise_for_status()
        return model.model_validate(response.json())

    async def post_model(
        self, path: str, model: type[T], *, json: dict[str, object] | None = None
    ) -> T:
        """Make a POST request and parse response as model."""
        response = await self.post(path, json=json)
        response.raise_for_status()
        return model.model_validate(response.json())
