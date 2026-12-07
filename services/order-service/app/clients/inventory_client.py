"""InventoryClient orchestrating atomic BOM holds for UC-013, UC-014, UC-015, UC-016."""

import httpx
from fastapi import HTTPException, status
from shared.clients.base import BaseClient

from app.clients.stock_hold_summary import StockHoldSummary
from app.core.config import settings


class InventoryClient(BaseClient[StockHoldSummary]):
    """HTTP client calling Inventory Service hold endpoints."""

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

    async def create_hold(
        self,
        *,
        branch_id: str,
        order_id: str,
        quote_version: int,
        items: list[dict[str, object]],
        idempotency_key: str | None = None,
        request_id: str | None = None,
    ) -> StockHoldSummary:
        """Request atomic BOM ingredient reservation from Inventory Service (UC-026)."""
        headers: dict[str, str] = {}
        if idempotency_key:
            headers["Idempotency-Key"] = idempotency_key
        response = await self.post(
            "/api/v1/holds",
            json={
                "branch_id": branch_id,
                "order_id": order_id,
                "quote_version": quote_version,
                "items": items,
            },
            headers=headers or None,
            request_id=request_id,
        )
        if response.status_code in (
            status.HTTP_409_CONFLICT,
            status.HTTP_422_UNPROCESSABLE_CONTENT,
        ):
            error_body = response.json()
            print(f"[DEBUG] Inventory create_hold error: {error_body}")
            # Extract inner error from envelope if present
            if isinstance(error_body, dict) and "error" in error_body:
                inner = error_body["error"]
                raise HTTPException(
                    status_code=response.status_code,
                    detail=inner,
                )
            raise HTTPException(
                status_code=response.status_code,
                detail=error_body.get("detail", error_body),
            )
        try:
            response.raise_for_status()
        except httpx.HTTPStatusError as exc:
            raise self._translate_http_error(exc) from exc
        return StockHoldSummary.model_validate(response.json())

    async def release_hold(
        self,
        hold_id: str,
        *,
        order_id: str,
        reason: str = "order_release",
        request_id: str | None = None,
    ) -> StockHoldSummary:
        """Release an unconsumed inventory hold (UC-027)."""
        response = await self.post(
            f"/api/v1/holds/{hold_id}/release",
            json={"order_id": order_id, "reason": reason},
            request_id=request_id,
        )
        try:
            response.raise_for_status()
        except httpx.HTTPStatusError as exc:
            raise self._translate_http_error(exc) from exc
        return StockHoldSummary.model_validate(response.json())

    async def get_order_holds(
        self,
        order_id: str,
        *,
        request_id: str | None = None,
    ) -> list[StockHoldSummary]:
        """List stock holds associated with an order (UC-016)."""
        response = await self.get(
            "/api/v1/holds",
            params={"order_id": order_id},
            request_id=request_id,
        )
        try:
            response.raise_for_status()
        except httpx.HTTPStatusError as exc:
            raise self._translate_http_error(exc) from exc
        raw: object = response.json()
        if not isinstance(raw, list):
            return []
        return [StockHoldSummary.model_validate(item) for item in raw]


def get_inventory_client() -> InventoryClient:
    """Dependency factory returning an InventoryClient instance."""
    return InventoryClient()
