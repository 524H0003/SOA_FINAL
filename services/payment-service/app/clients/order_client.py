"""OrderClient fetching order snapshots and locking quotes for UC-028 and UC-044."""

import httpx
from app.clients.order_snapshot import OrderSnapshot
from app.core.config import settings
from fastapi import HTTPException, status

from shared.clients.base import BaseClient


class OrderClient(BaseClient[OrderSnapshot]):
    """HTTP client talking to Order Service for quote lookup and payment lock."""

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

    async def get_order(
        self,
        order_id: str,
        *,
        cookies: dict[str, str] | None = None,
        qr_token: str | None = None,
        request_id: str | None = None,
    ) -> OrderSnapshot:
        """Fetch an order snapshot by ID or raise 404/translated error."""
        headers = {"X-Session-Token": qr_token} if qr_token else None
        response = await self.get(
            f"/api/v1/orders/{order_id}",
            cookies=cookies,
            headers=headers,
            request_id=request_id,
        )
        if response.status_code == status.HTTP_404_NOT_FOUND:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "ORDER_NOT_FOUND", "message": "Order not found"},
            )
        try:
            response.raise_for_status()
        except httpx.HTTPStatusError as exc:
            raise self._translate_http_error(exc) from exc
        return OrderSnapshot.model_validate(response.json())

    async def list_session_orders(
        self,
        session_id: str,
        *,
        cookies: dict[str, str] | None = None,
        request_id: str | None = None,
    ) -> list[OrderSnapshot]:
        """List all orders belonging to a table session for UC-044 settlement."""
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
        return [OrderSnapshot.model_validate(item) for item in raw]

    async def lock_for_payment(
        self,
        order_id: str,
        *,
        quote_version: int | None = None,
        request_id: str | None = None,
    ) -> OrderSnapshot:
        """Lock an INVENTORY_RESERVED order into PAYMENT_PENDING before charging."""
        payload: dict[str, object] = {}
        if quote_version is not None:
            payload["quote_version"] = quote_version
        response = await self.post(
            f"/api/v1/orders/{order_id}/lock-payment",
            json=payload,
            request_id=request_id,
        )
        if response.status_code in (status.HTTP_404_NOT_FOUND, status.HTTP_409_CONFLICT):
            raise HTTPException(
                status_code=response.status_code,
                detail=response.json().get("detail", response.json()),
            )
        try:
            response.raise_for_status()
        except httpx.HTTPStatusError as exc:
            raise self._translate_http_error(exc) from exc
        return OrderSnapshot.model_validate(response.json())


def get_order_client() -> OrderClient:
    """Dependency factory returning an OrderClient instance."""
    return OrderClient()
