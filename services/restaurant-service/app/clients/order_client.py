"""OrderClient for checking active branch/session orders via BaseClient."""

import httpx
from shared.clients.base import BaseClient

from app.clients.order_summary import OrderSummary
from app.core.config import settings


class OrderClient(BaseClient[OrderSummary]):
    """HTTP client querying Order Service for UC-007 and UC-011 guards."""

    def __init__(
        self,
        base_url: str | None = None,
        *,
        timeout: float = 5.0,
        client: httpx.AsyncClient | None = None,
    ) -> None:
        """Initialize OrderClient targeting ORDER_SERVICE_URL."""
        super().__init__(
            base_url=base_url or settings.ORDER_SERVICE_URL,
            timeout=timeout,
            service_name="order-service",
            client=client,
        )

    async def get_session_orders(
        self,
        session_id: str,
        *,
        cookies: dict[str, str] | None = None,
        request_id: str | None = None,
    ) -> list[OrderSummary]:
        """Return all orders belonging to a table session (UC-011)."""
        response = await self.get(
            "/api/v1/orders",
            params={"session_id": session_id},
            cookies=cookies,
            request_id=request_id,
        )
        try:
            response.raise_for_status()
        except httpx.HTTPStatusError as exc:
            raise self._translate_http_error(exc) from exc
        raw: object = response.json()
        if not isinstance(raw, list):
            return []
        return [OrderSummary.model_validate(item) for item in raw]

    async def has_active_branch_orders(
        self,
        branch_id: str,
        *,
        cookies: dict[str, str] | None = None,
        request_id: str | None = None,
    ) -> bool:
        """Check whether a branch still has active non-terminal orders (UC-007)."""
        response = await self.get(
            "/api/v1/orders",
            params={"branch_id": branch_id},
            cookies=cookies,
            request_id=request_id,
        )
        try:
            response.raise_for_status()
        except httpx.HTTPStatusError as exc:
            raise self._translate_http_error(exc) from exc
        raw: object = response.json()
        if not isinstance(raw, list):
            return False
        terminal = {"COMPLETED", "CANCELLED"}
        for item in raw:
            summary = OrderSummary.model_validate(item)
            if summary.status.upper() not in terminal:
                return True
        return False
