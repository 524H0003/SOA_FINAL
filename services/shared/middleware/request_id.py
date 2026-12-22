"""Request ID middleware for correlation tracing across services."""

from collections.abc import Awaitable, Callable
from uuid import uuid4

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response

_MAX_REQUEST_ID_LENGTH = 128


class RequestIDMiddleware(BaseHTTPMiddleware):
    """Attach and propagate X-Request-ID header on every request and response."""

    async def dispatch(
        self,
        request: Request,
        call_next: Callable[[Request], Awaitable[Response]],
    ) -> Response:
        """Process the request and guarantee a safe X-Request-ID header."""
        incoming = (request.headers.get("X-Request-ID") or "").strip()
        request_id = (
            incoming[:_MAX_REQUEST_ID_LENGTH]
            if incoming and incoming.isascii() and "\n" not in incoming and "\r" not in incoming
            else str(uuid4())
        )
        request.state.request_id = request_id
        response = await call_next(request)
        response.headers["X-Request-ID"] = request_id
        return response
