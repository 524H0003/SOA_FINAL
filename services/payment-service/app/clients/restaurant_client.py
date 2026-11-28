"""RestaurantClient validating QR sessions and closing sessions after UC-045 settlement."""

import httpx
from fastapi import HTTPException, status
from shared.clients.base import BaseClient

from app.clients.table_session_summary import TableSessionSummary
from app.core.config import settings


class RestaurantClient(BaseClient[TableSessionSummary]):
    """HTTP client calling Restaurant Service table-session endpoints."""

    def __init__(
        self,
        base_url: str | None = None,
        *,
        timeout: float = 5.0,
        client: httpx.AsyncClient | None = None,
    ) -> None:
        """Initialize RestaurantClient targeting RESTAURANT_SERVICE_URL."""
        super().__init__(
            base_url=base_url or settings.RESTAURANT_SERVICE_URL,
            timeout=timeout,
            service_name="restaurant-service",
            client=client,
        )

    async def resolve_qr_token(
        self,
        qr_token: str,
        *,
        request_id: str | None = None,
    ) -> TableSessionSummary | None:
        """Resolve an active OPEN table session from an X-Session-Token QR secret."""
        response = await self.get(
            "/api/v1/table-sessions",
            params={"qr_token": qr_token},
            request_id=request_id,
        )
        try:
            response.raise_for_status()
        except httpx.HTTPStatusError as exc:
            raise self._translate_http_error(exc) from exc
        raw: object = response.json()
        if not isinstance(raw, list) or not raw:
            return None
        return TableSessionSummary.model_validate(raw[0])

    async def close_session(
        self,
        session_id: str,
        *,
        cookies: dict[str, str] | None = None,
        request_id: str | None = None,
    ) -> tuple[bool, str | None]:
        """Attempt UC-012 close_session after UC-045 settlement; return (closed, warning)."""
        try:
            response = await self.post(
                "/api/v1/table-sessions/close",
                json={"session_id": session_id},
                cookies=cookies,
                request_id=request_id,
            )
        except HTTPException:
            return False, "restaurant_service_unavailable_session_kept_open"
        if response.status_code == status.HTTP_200_OK:
            return True, None
        if response.status_code == status.HTTP_409_CONFLICT:
            return False, "kitchen_incomplete_session_kept_open"
        return False, f"session_close_skipped_status_{response.status_code}"


def get_restaurant_client() -> RestaurantClient:
    """Dependency factory returning a RestaurantClient instance."""
    return RestaurantClient()
