"""PaymentClient querying succeeded transactions and tip pool ledger for UC-041."""

from datetime import date

import httpx
from shared.clients.base import BaseClient

from app.clients.payment_tx_summary import PaymentTxSummary
from app.clients.tip_record_summary import TipRecordSummary
from app.core.config import settings


class PaymentClient(BaseClient[PaymentTxSummary]):
    """Read-only HTTP client fetching settled payments and tip records."""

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

    async def get_succeeded_transactions(
        self,
        branch_id: str,
        *,
        from_date: date,
        to_date: date,
        cookies: dict[str, str] | None = None,
        request_id: str | None = None,
    ) -> list[PaymentTxSummary]:
        """Fetch SUCCEEDED payment transactions within the reporting period."""
        response = await self.get(
            "/api/v1/payments/transactions",
            params={
                "branch_id": branch_id,
                "status": "SUCCEEDED",
                "from": from_date.isoformat(),
                "to": to_date.isoformat(),
            },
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
        return [PaymentTxSummary.model_validate(item) for item in raw]

    async def get_tip_records(
        self,
        branch_id: str,
        *,
        from_date: date,
        to_date: date,
        cookies: dict[str, str] | None = None,
        request_id: str | None = None,
    ) -> list[TipRecordSummary]:
        """Fetch separated tip pool records from Payment Service (BR-023)."""
        response = await self.get(
            "/api/v1/payments/tips",
            params={
                "branch_id": branch_id,
                "from": from_date.isoformat(),
                "to": to_date.isoformat(),
            },
            cookies=cookies,
            request_id=request_id,
        )
        try:
            response.raise_for_status()
        except httpx.HTTPStatusError as exc:
            raise self._translate_http_error(exc) from exc
        raw: object = response.json()
        if isinstance(raw, dict):
            records = raw.get("records", [])
            if isinstance(records, list):
                return [TipRecordSummary.model_validate(item) for item in records]
        if isinstance(raw, list):
            return [TipRecordSummary.model_validate(item) for item in raw]
        return []


def get_payment_client() -> PaymentClient:
    """Dependency factory returning a PaymentClient instance."""
    return PaymentClient()
