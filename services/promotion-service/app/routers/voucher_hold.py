"""Voucher hold router using fastapi-controllers."""

from fastapi import Depends, HTTPException, Query, status
from fastapi_controllers import get, post, router
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.voucher_hold_status import VoucherHoldStatus
from app.schemas.voucher_hold.voucher_hold_consume_request import VoucherHoldConsumeRequest
from app.schemas.voucher_hold.voucher_hold_create_request import VoucherHoldCreateRequest
from app.schemas.voucher_hold.voucher_hold_release_request import VoucherHoldReleaseRequest
from app.schemas.voucher_hold.voucher_hold_response import VoucherHoldResponse
from app.services.voucher_hold.voucher_hold_service import VoucherHoldService


@router(prefix="/api/v1/voucher-holds", tags=["Voucher Holds"])
class VoucherHoldController:
    """Controller for voucher hold endpoints."""

    def __init__(self, db: Session = Depends(get_db)) -> None:
        """Initialize controller with database session."""
        self.service = VoucherHoldService(db)

    @post("", response_model=VoucherHoldResponse, status_code=status.HTTP_201_CREATED)
    def create_hold(self, request: VoucherHoldCreateRequest) -> VoucherHoldResponse:
        """Create a new voucher hold."""
        try:
            hold = self.service.create_hold(request)
            return VoucherHoldResponse.model_validate(hold)
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e)) from e

    @get("", response_model=list[VoucherHoldResponse])
    def list_holds(
        self,
        voucher_id: str | None = Query(None),
        order_id: str | None = Query(None),
        status: VoucherHoldStatus | None = Query(None),
        skip: int = 0,
        limit: int = 100,
    ) -> list[VoucherHoldResponse]:
        """List voucher holds with optional filters."""
        holds = self.service.list_holds(voucher_id, order_id, status, skip, limit)
        return [VoucherHoldResponse.model_validate(h) for h in holds]

    @get("/{hold_id}", response_model=VoucherHoldResponse)
    def get_hold(self, hold_id: str) -> VoucherHoldResponse:
        """Get voucher hold by ID."""
        hold = self.service.get_hold(hold_id)
        if not hold:
            raise HTTPException(status_code=404, detail="Voucher hold not found")
        return VoucherHoldResponse.model_validate(hold)

    @get("/checkout/{checkout_id}", response_model=VoucherHoldResponse)
    def get_hold_by_checkout(self, checkout_id: str) -> VoucherHoldResponse:
        """Get voucher hold by checkout ID."""
        hold = self.service.get_hold_by_checkout(checkout_id)
        if not hold:
            raise HTTPException(status_code=404, detail="Voucher hold not found")
        return VoucherHoldResponse.model_validate(hold)

    @post("/{hold_id}/confirm", response_model=VoucherHoldResponse)
    def confirm_hold(self, hold_id: str, checkout_id: str) -> VoucherHoldResponse:
        """Confirm a voucher hold (transition to PAYMENT_PENDING)."""
        hold = self.service.confirm_hold(hold_id, checkout_id)
        if not hold:
            raise HTTPException(
                status_code=404,
                detail="Voucher hold not found or invalid checkout",
            )
        return VoucherHoldResponse.model_validate(hold)

    @post("/consume", response_model=VoucherHoldResponse)
    def consume_hold(self, request: VoucherHoldConsumeRequest) -> VoucherHoldResponse:
        """Consume a voucher hold (mark as used)."""
        hold = self.service.consume_hold(request)
        if not hold:
            raise HTTPException(
                status_code=404,
                detail="Voucher hold not found or invalid checkout",
            )
        return VoucherHoldResponse.model_validate(hold)

    @post("/release", response_model=VoucherHoldResponse)
    def release_hold(self, request: VoucherHoldReleaseRequest) -> VoucherHoldResponse:
        """Release a voucher hold."""
        hold = self.service.release_hold(request)
        if not hold:
            raise HTTPException(
                status_code=404,
                detail="Voucher hold not found or invalid checkout",
            )
        return VoucherHoldResponse.model_validate(hold)

    @post("/expire", response_model=dict[str, int])
    def expire_holds(self) -> dict[str, int]:
        """Expire holds that have passed their expiration time."""
        count = self.service.expire_holds()
        return {"expired_count": count}
