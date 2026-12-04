"""PaymentClient for UC-027 conditional hold expiry payment uncertainty check."""

import httpx
from app.clients.payment_status_summary import PaymentStatusSummary
from app.core.config import settings

from shared.clients.base import BaseClient


class PaymentClient(BaseClient[PaymentStatusSummary]):
    """HTTP client querying Payment Service before releasing expired holds."""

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

    async def is_payment_unclear(
        self,
        order_id: str,
        *,
        cookies: dict[str, str] | None = None,
        request_id: str | None = None,
    ) -> bool:
        """Return True if Payment Service reports an active/pending/reconciling attempt."""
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
        unclear = {"PAYMENT_PENDING", "PENDING_CASH", "RECONCILING", "PENDING"}
        for item in raw:
            summary = PaymentStatusSummary.model_validate(item)
            if summary.status.upper() in unclear:
                return True
        return False


def get_payment_client() -> PaymentClient:
    """Dependency factory returning a PaymentClient instance."""
    return PaymentClient()
