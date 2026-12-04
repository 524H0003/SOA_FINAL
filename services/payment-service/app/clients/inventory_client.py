"""InventoryClient protecting reserved stock holds as PAYMENT_PENDING (UC-028)."""

import httpx
from app.core.config import settings
from fastapi import HTTPException, status
from pydantic import BaseModel

from shared.clients.base import BaseClient


class InventoryClient(BaseClient[BaseModel]):
    """HTTP client calling Inventory Service hold protection endpoint."""

    def __init__(
        self,
        base_url: str | None = None,
        *,
        timeout: float = 5.0,
        client: httpx.AsyncClient | None = None,
    ) -> None:
        """Initialize InventoryClient targeting INVENTORY_SERVICE_URL."""
        super().__init__(
            base_url=base_url or settings.INVENTORY_SERVICE_URL,
            timeout=timeout,
            service_name="inventory-service",
            client=client,
        )

    async def protect_hold(
        self,
        hold_id: str,
        *,
        order_id: str,
        request_id: str | None = None,
    ) -> None:
        """Transition an inventory stock hold to PAYMENT_PENDING before charging."""
        response = await self.post(
            f"/api/v1/holds/{hold_id}/protect",
            json={"order_id": order_id},
            request_id=request_id,
        )
        if response.status_code in (status.HTTP_404_NOT_FOUND, status.HTTP_409_CONFLICT):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "STOCK_HOLD_NOT_PROTECTABLE",
                    "message": "Stock hold expired or unavailable; please requote order",
                },
            )
        try:
            response.raise_for_status()
        except httpx.HTTPStatusError as exc:
            raise self._translate_http_error(exc) from exc


def get_inventory_client() -> InventoryClient:
    """Dependency factory returning an InventoryClient instance."""
    return InventoryClient()
