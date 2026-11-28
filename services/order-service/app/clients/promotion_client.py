"""PromotionClient reserving and releasing voucher holds for UC-014, UC-015, UC-016."""

from decimal import Decimal

import httpx
from fastapi import HTTPException, status
from shared.clients.base import BaseClient

from app.clients.voucher_hold_summary import VoucherHoldSummary
from app.core.config import settings


class PromotionClient(BaseClient[VoucherHoldSummary]):
    """HTTP client calling Promotion Service voucher-hold endpoints."""

    def __init__(
        self,
        base_url: str | None = None,
        *,
        timeout: float = 5.0,
        client: httpx.AsyncClient | None = None,
    ) -> None:
        """Initialize PromotionClient targeting PROMOTION_SERVICE_URL."""
        super().__init__(
            base_url=base_url or settings.PROMOTION_SERVICE_URL,
            timeout=timeout,
            service_name="promotion-service",
            client=client,
        )

    async def reserve_voucher(
        self,
        *,
        voucher_code: str,
        order_id: str,
        quote_version: int,
        branch_id: str,
        subtotal: Decimal,
        user_id: str | None = None,
        idempotency_key: str | None = None,
        request_id: str | None = None,
    ) -> VoucherHoldSummary:
        """Validate voucher eligibility and create an atomic voucher hold (UC-035/036)."""
        headers: dict[str, str] = {}
        if idempotency_key:
            headers["Idempotency-Key"] = idempotency_key
        response = await self.post(
            "/api/v1/voucher-holds",
            json={
                "voucher_code": voucher_code,
                "order_id": order_id,
                "quote_version": quote_version,
                "branch_id": branch_id,
                "order_subtotal": str(subtotal),
                "user_id": user_id,
            },
            headers=headers or None,
            request_id=request_id,
        )
        if response.status_code in (
            status.HTTP_400_BAD_REQUEST,
            status.HTTP_404_NOT_FOUND,
            status.HTTP_409_CONFLICT,
            status.HTTP_422_UNPROCESSABLE_CONTENT,
        ):
            raise HTTPException(
                status_code=response.status_code,
                detail=response.json().get("detail", response.json()),
            )
        try:
            response.raise_for_status()
        except httpx.HTTPStatusError as exc:
            raise self._translate_http_error(exc) from exc
        return VoucherHoldSummary.model_validate(response.json())

    async def release_voucher(
        self,
        voucher_hold_id: str,
        *,
        order_id: str,
        request_id: str | None = None,
    ) -> VoucherHoldSummary:
        """Release an unconsumed voucher hold (UC-036)."""
        response = await self.post(
            f"/api/v1/voucher-holds/{voucher_hold_id}/release",
            json={"order_id": order_id},
            request_id=request_id,
        )
        try:
            response.raise_for_status()
        except httpx.HTTPStatusError as exc:
            raise self._translate_http_error(exc) from exc
        return VoucherHoldSummary.model_validate(response.json())


def get_promotion_client() -> PromotionClient:
    """Dependency factory returning a PromotionClient instance."""
    return PromotionClient()
