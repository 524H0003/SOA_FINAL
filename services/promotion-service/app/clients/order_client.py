"""OrderClient querying completed orders for UC-040 Reporting Facade."""

import httpx
from app.clients.completed_order_summary import CompletedOrderSummary
from app.core.config import settings

from shared.clients.base import BaseClient


class OrderClient(BaseClient[CompletedOrderSummary]):
    """Read-only HTTP client fetching completed orders from Order Service."""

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

    async def get_completed_orders(
        self,
        branch_id: str,
        *,
        cookies: dict[str, str] | None = None,
        request_id: str | None = None,
    ) -> list[CompletedOrderSummary]:
        """Fetch COMPLETED orders for a branch from Order Service (UC-040)."""
        response = await self.get(
            "/api/v1/orders",
            params={"branch_id": branch_id, "status": "COMPLETED"},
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
        return [CompletedOrderSummary.model_validate(item) for item in raw]


def get_order_client() -> OrderClient:
    """Dependency factory returning an OrderClient instance."""
    return OrderClient()
