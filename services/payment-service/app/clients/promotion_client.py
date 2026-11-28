"""PromotionClient protecting reserved voucher holds as PAYMENT_PENDING (UC-029)."""

import httpx
from fastapi import HTTPException, status
from pydantic import BaseModel
from shared.clients.base import BaseClient

from app.core.config import settings


class PromotionClient(BaseClient[BaseModel]):
    """HTTP client calling Promotion Service voucher-hold protection endpoint."""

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

    async def protect_voucher_hold(
        self,
        hold_id: str,
        *,
        request_id: str | None = None,
    ) -> None:
        """Transition a voucher hold to PAYMENT_PENDING before charging."""
        response = await self.post(
            f"/api/v1/voucher-holds/{hold_id}/protect",
            json={},
            request_id=request_id,
        )
        if response.status_code in (status.HTTP_404_NOT_FOUND, status.HTTP_409_CONFLICT):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "VOUCHER_HOLD_NOT_PROTECTABLE",
                    "message": "Voucher hold expired or unavailable; please requote order",
                },
            )
        try:
            response.raise_for_status()
        except httpx.HTTPStatusError as exc:
            raise self._translate_http_error(exc) from exc


def get_promotion_client() -> PromotionClient:
    """Dependency factory returning a PromotionClient instance."""
    return PromotionClient()
