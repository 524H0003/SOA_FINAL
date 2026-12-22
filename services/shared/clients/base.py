"""Base HTTP client for resilient, cookie-aware inter-service communication."""

from typing import Generic, TypeVar

import httpx
from fastapi import HTTPException, status
from pydantic import BaseModel

T = TypeVar("T", bound=BaseModel)

QueryParams = dict[str, str | int | float | bool | None]
JsonPayload = dict[str, object]


class BaseClient(Generic[T]):
    """Base client managing httpx transport, cookie/header forwarding, and error translation."""

    def __init__(
        self,
        base_url: str,
        timeout: float = 10.0,
        service_name: str = "unknown",
        client: httpx.AsyncClient | None = None,
    ) -> None:
        """Initialize the base client."""
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout
        self.service_name = service_name
        self._client = client

    async def _get_client(self) -> httpx.AsyncClient:
        """Return existing or lazily initialized AsyncClient."""
        if self._client is None:
            self._client = httpx.AsyncClient(timeout=self.timeout)
        return self._client

    async def close(self) -> None:
        """Close the underlying AsyncClient."""
        if self._client is not None:
            await self._client.aclose()
            self._client = None

    def _translate_http_error(self, exc: httpx.HTTPStatusError) -> HTTPException:
        """Translate upstream HTTPStatusError into a contextual HTTPException."""
        upstream_status = exc.response.status_code
        message = f"Upstream service '{self.service_name}' returned {upstream_status}"
        code = "UPSTREAM_ERROR"
        try:
            body = exc.response.json()
            if isinstance(body, dict):
                err = body.get("error")
                if isinstance(err, dict):
                    code = str(err.get("code", code))
                    message = str(err.get("message", message))
                elif "detail" in body:
                    message = str(body["detail"])
        except ValueError:
            pass

        if 400 <= upstream_status < 500:
            return HTTPException(
                status_code=upstream_status,
                detail={"code": code, "message": message},
            )
        return HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail={"code": "UPSTREAM_ERROR", "message": message},
        )

    async def _request(
        self,
        method: str,
        path: str,
        *,
        json: JsonPayload | None = None,
        params: QueryParams | None = None,
        headers: dict[str, str] | None = None,
        cookies: dict[str, str] | None = None,
        request_id: str | None = None,
    ) -> httpx.Response:
        """Send an HTTP request with centralized timeout and connectivity error handling."""
        client = await self._get_client()
        url = f"{self.base_url}{path}"
        request_headers: dict[str, str] = {"X-Service-Name": self.service_name}
        if request_id:
            request_headers["X-Request-ID"] = request_id
        if cookies:
            request_headers["Cookie"] = "; ".join(
                f"{name}={value}" for name, value in cookies.items()
            )
        if headers:
            request_headers.update(headers)
        try:
            return await client.request(
                method,
                url,
                json=json,
                params=params,
                headers=request_headers,
            )
        except httpx.TimeoutException as exc:
            raise HTTPException(
                status_code=status.HTTP_504_GATEWAY_TIMEOUT,
                detail={
                    "code": "UPSTREAM_TIMEOUT",
                    "message": f"Upstream service '{self.service_name}' timed out",
                },
            ) from exc
        except httpx.RequestError as exc:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail={
                    "code": "SERVICE_UNAVAILABLE",
                    "message": f"Upstream service '{self.service_name}' is unreachable",
                },
            ) from exc

    async def _send_and_parse(
        self,
        method: str,
        path: str,
        model: type[T],
        *,
        json: JsonPayload | None = None,
        params: QueryParams | None = None,
        headers: dict[str, str] | None = None,
        cookies: dict[str, str] | None = None,
        request_id: str | None = None,
    ) -> T:
        """Execute a request, raise contextual HTTPException on errors, and validate JSON."""
        response = await self._request(
            method,
            path,
            json=json,
            params=params,
            headers=headers,
            cookies=cookies,
            request_id=request_id,
        )
        try:
            response.raise_for_status()
        except httpx.HTTPStatusError as exc:
            raise self._translate_http_error(exc) from exc
        return model.model_validate(response.json())

    async def get(
        self,
        path: str,
        *,
        params: QueryParams | None = None,
        headers: dict[str, str] | None = None,
        cookies: dict[str, str] | None = None,
        request_id: str | None = None,
    ) -> httpx.Response:
        """Perform a GET request."""
        return await self._request(
            "GET",
            path,
            params=params,
            headers=headers,
            cookies=cookies,
            request_id=request_id,
        )

    async def post(
        self,
        path: str,
        *,
        json: JsonPayload | None = None,
        headers: dict[str, str] | None = None,
        cookies: dict[str, str] | None = None,
        request_id: str | None = None,
    ) -> httpx.Response:
        """Perform a POST request."""
        return await self._request(
            "POST",
            path,
            json=json,
            headers=headers,
            cookies=cookies,
            request_id=request_id,
        )

    async def put(
        self,
        path: str,
        *,
        json: JsonPayload | None = None,
        headers: dict[str, str] | None = None,
        cookies: dict[str, str] | None = None,
        request_id: str | None = None,
    ) -> httpx.Response:
        """Perform a PUT request."""
        return await self._request(
            "PUT",
            path,
            json=json,
            headers=headers,
            cookies=cookies,
            request_id=request_id,
        )

    async def patch(
        self,
        path: str,
        *,
        json: JsonPayload | None = None,
        headers: dict[str, str] | None = None,
        cookies: dict[str, str] | None = None,
        request_id: str | None = None,
    ) -> httpx.Response:
        """Perform a PATCH request."""
        return await self._request(
            "PATCH",
            path,
            json=json,
            headers=headers,
            cookies=cookies,
            request_id=request_id,
        )

    async def delete(
        self,
        path: str,
        *,
        headers: dict[str, str] | None = None,
        cookies: dict[str, str] | None = None,
        request_id: str | None = None,
    ) -> httpx.Response:
        """Perform a DELETE request."""
        return await self._request(
            "DELETE",
            path,
            headers=headers,
            cookies=cookies,
            request_id=request_id,
        )

    async def get_model(
        self,
        path: str,
        model: type[T],
        *,
        params: QueryParams | None = None,
        headers: dict[str, str] | None = None,
        cookies: dict[str, str] | None = None,
        request_id: str | None = None,
    ) -> T:
        """Perform a GET request and validate JSON response against model."""
        return await self._send_and_parse(
            "GET",
            path,
            model,
            params=params,
            headers=headers,
            cookies=cookies,
            request_id=request_id,
        )

    async def post_model(
        self,
        path: str,
        model: type[T],
        *,
        json: JsonPayload | None = None,
        headers: dict[str, str] | None = None,
        cookies: dict[str, str] | None = None,
        request_id: str | None = None,
    ) -> T:
        """Perform a POST request and validate JSON response against model."""
        return await self._send_and_parse(
            "POST",
            path,
            model,
            json=json,
            headers=headers,
            cookies=cookies,
            request_id=request_id,
        )

    async def patch_model(
        self,
        path: str,
        model: type[T],
        *,
        json: JsonPayload | None = None,
        headers: dict[str, str] | None = None,
        cookies: dict[str, str] | None = None,
        request_id: str | None = None,
    ) -> T:
        """Perform a PATCH request and validate JSON response against model."""
        return await self._send_and_parse(
            "PATCH",
            path,
            model,
            json=json,
            headers=headers,
            cookies=cookies,
            request_id=request_id,
        )
