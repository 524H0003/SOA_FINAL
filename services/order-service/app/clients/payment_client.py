"""PaymentClient checking blocking payments for UC-015 edit and UC-016 cancel."""

import httpx
from shared.clients.base import BaseClient

from app.clients.payment_transaction_summary import PaymentTransactionSummary
from app.core.config import settings


class PaymentClient(BaseClient[PaymentTransactionSummary]):
    """HTTP client querying Payment Service transactions by order_id."""

    def __init__(
        self,
        base_url: str | None = None,
        *,
        timeout: float = 5.0,
        client: httpx.AsyncClient | None = None,
    ) -> None:
        """Initialize PaymentClient targeting PAYMENT_SERVICE_URL."""
        super().__init__(
            base_url=base_url or settings.PAYMENT_SERVICE_URL,
            timeout=timeout,
            service_name="payment-service",
            client=client,
        )

    async def get_order_payments(
        self,
        order_id: str,
        *,
        cookies: dict[str, str] | None = None,
        request_id: str | None = None,
    ) -> list[PaymentTransactionSummary]:
        """Return payment attempts associated with an order."""
        response = await self.get(
            "/api/v1/payments/transactions",
            params={"order_id": order_id},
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
        return [PaymentTransactionSummary.model_validate(item) for item in raw]

    async def has_blocking_payment(
        self,
        order_id: str,
        *,
        cookies: dict[str, str] | None = None,
        request_id: str | None = None,
    ) -> bool:
        """Return True if order has SUCCEEDED, PAYMENT_PENDING, PENDING_CASH, or RECONCILING."""
        txs = await self.get_order_payments(
            order_id,
            cookies=cookies,
            request_id=request_id,
        )
        blocking = {"SUCCEEDED", "PAYMENT_PENDING", "PENDING_CASH", "RECONCILING", "PENDING"}
        return any(tx.status.upper() in blocking for tx in txs)


def get_payment_client() -> PaymentClient:
    """Dependency factory returning a PaymentClient instance."""
    return PaymentClient()
