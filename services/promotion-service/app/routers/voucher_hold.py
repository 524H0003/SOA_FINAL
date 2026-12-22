"""VoucherHoldController implementing UC-035 atomic voucher hold endpoints."""

from fastapi import Depends, Header, Query, Response, status
from fastapi_controllers import get, post, router
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.voucher_hold.voucher_hold_consume_request import VoucherHoldConsumeRequest
from app.schemas.voucher_hold.voucher_hold_create_request import VoucherHoldCreateRequest
from app.schemas.voucher_hold.voucher_hold_release_request import VoucherHoldReleaseRequest
from app.schemas.voucher_hold.voucher_hold_response import VoucherHoldResponse
from app.services.voucher_hold.voucher_hold_service import VoucherHoldService


@router(prefix="/api/v1/voucher-holds")
class VoucherHoldController:
    """Service-to-service checkout voucher hold lifecycle endpoints (UC-035)."""

    def __init__(self, db: Session = Depends(get_db)) -> None:
        """Initialize VoucherHoldController with VoucherHoldService."""
        self.service = VoucherHoldService(db)

    @post(
        "",
        response_model=VoucherHoldResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Reserve Voucher Hold Atomically (UC-035)",
    )
    async def create_hold(
        self,
        body: VoucherHoldCreateRequest,
        response: Response,
        idempotency_key: str | None = Header(default=None, alias="Idempotency-Key"),
    ) -> VoucherHoldResponse:
        """Create an atomic idempotent voucher reservation for an order quote."""
        hold, created = self.service.create_hold(body, idempotency_key=idempotency_key)
        if not created:
            response.status_code = status.HTTP_200_OK
        return hold

    @get("", response_model=list[VoucherHoldResponse], summary="List Voucher Holds")
    async def list_holds(
        self,
        order_id: str | None = Query(None),
        campaign_id: str | None = Query(None),
    ) -> list[VoucherHoldResponse]:
        """List non-deleted voucher holds filtered by order or campaign."""
        return self.service.list_holds(order_id=order_id, campaign_id=campaign_id)

    @get("/{hold_id}", response_model=VoucherHoldResponse, summary="Get Voucher Hold")
    async def get_hold(self, hold_id: str) -> VoucherHoldResponse:
        """Retrieve a single voucher hold by ID."""
        return self.service.get_hold(hold_id)

    @post(
        "/{hold_id}/protect",
        response_model=VoucherHoldResponse,
        summary="Protect Voucher Hold as PAYMENT_PENDING (UC-035)",
    )
    async def protect_hold(self, hold_id: str) -> VoucherHoldResponse:
        """Protect a HELD voucher reservation during active payment processing."""
        return self.service.protect_hold(hold_id)

    @post(
        "/{hold_id}/consume",
        response_model=VoucherHoldResponse,
        summary="Consume Voucher Hold (UC-035)",
    )
    async def consume_hold(
        self,
        hold_id: str,
        body: VoucherHoldConsumeRequest | None = None,
    ) -> VoucherHoldResponse:
        """Finalize a voucher hold as CONSUMED and log VoucherUsage + outbox."""
        return self.service.consume_hold(
            hold_id,
            customer_id=body.customer_id if body is not None else None,
        )

    @post(
        "/{hold_id}/release",
        response_model=VoucherHoldResponse,
        summary="Release Unconsumed Voucher Hold (UC-035)",
    )
    async def release_hold(
        self,
        hold_id: str,
        body: VoucherHoldReleaseRequest | None = None,
    ) -> VoucherHoldResponse:
        """Release an unconsumed voucher hold back to campaign quota."""
        return self.service.release_hold(
            hold_id,
            reason=body.reason if body is not None else None,
        )
