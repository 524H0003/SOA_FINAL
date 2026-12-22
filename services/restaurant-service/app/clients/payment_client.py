"""PaymentClient for verifying settled order payments before closing sessions (UC-011)."""

import httpx
from shared.clients.base import BaseClient

from app.clients.payment_attempt_summary import PaymentAttemptSummary
from app.core.config import settings


class PaymentClient(BaseClient[PaymentAttemptSummary]):
    """HTTP client querying Payment Service for UC-011 close validation."""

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

    async def is_order_settled(
        self,
        order_id: str,
        *,
        cookies: dict[str, str] | None = None,
        request_id: str | None = None,
    ) -> bool:
        """Return True only when an order has a SUCCEEDED attempt and zero pending/reconciling."""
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
            return False
        statuses = [PaymentAttemptSummary.model_validate(item).status.upper() for item in raw]
        blocking = {"PAYMENT_PENDING", "PENDING_CASH", "RECONCILING", "PENDING"}
        if any(st in blocking for st in statuses):
            return False
        return "SUCCEEDED" in statuses
