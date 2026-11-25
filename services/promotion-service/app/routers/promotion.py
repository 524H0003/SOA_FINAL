"""Promotion router using fastapi-controllers - for applying promos and reporting."""

from fastapi import Depends, HTTPException
from fastapi_controllers import post, router
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.promotion.apply_promo_request import ApplyPromoRequest
from app.schemas.promotion.apply_promo_response import ApplyPromoResponse
from app.schemas.promotion.promotion_usage_report_request import PromotionUsageReportRequest
from app.schemas.promotion.promotion_usage_report_response import PromotionUsageReportResponse
from app.schemas.voucher_hold.voucher_hold_consume_request import VoucherHoldConsumeRequest
from app.schemas.voucher_hold.voucher_hold_release_request import VoucherHoldReleaseRequest
from app.services.promotion.promotion_service import PromotionService


@router(prefix="/api/v1/promotions", tags=["Promotions"])
class PromotionController:
    """Controller for promotion application and reporting endpoints."""

    def __init__(self, db: Session = Depends(get_db)) -> None:
        """Initialize controller with database session."""
        self.service = PromotionService(db)

    @post("/apply", response_model=ApplyPromoResponse)
    def apply_promo(self, request: ApplyPromoRequest) -> ApplyPromoResponse:
        """Apply a promotion code to an order."""
        return self.service.apply_promo(request)

    @post("/holds/{hold_id}/confirm", response_model=dict[str, str | bool])
    def confirm_hold(self, hold_id: str, checkout_id: str) -> dict[str, str | bool]:
        """Confirm a voucher hold before payment."""
        success = self.service.confirm_voucher_hold(hold_id, checkout_id)
        if not success:
            raise HTTPException(
                status_code=404,
                detail="Voucher hold not found or invalid checkout",
            )
        return {"success": True, "message": "Hold confirmed"}

    @post("/holds/consume", response_model=dict[str, str | bool])
    def consume_hold(self, request: VoucherHoldConsumeRequest) -> dict[str, str | bool]:
        """Consume a voucher hold after successful payment."""
        success = self.service.consume_voucher_hold(request.hold_id, request.checkout_id)
        if not success:
            raise HTTPException(
                status_code=404,
                detail="Voucher hold not found or invalid checkout",
            )
        return {"success": True, "message": "Hold consumed"}

    @post("/holds/release", response_model=dict[str, str | bool])
    def release_hold(self, request: VoucherHoldReleaseRequest) -> dict[str, str | bool]:
        """Release a voucher hold after failed payment or cancellation."""
        success = self.service.release_voucher_hold(
            request.hold_id, request.checkout_id, request.reason
        )
        if not success:
            raise HTTPException(
                status_code=404,
                detail="Voucher hold not found or invalid checkout",
            )
        return {"success": True, "message": "Hold released"}

    @post("/report", response_model=list[PromotionUsageReportResponse])
    def get_usage_report(
        self, request: PromotionUsageReportRequest
    ) -> list[PromotionUsageReportResponse]:
        """Get promotion usage report."""
        return self.service.get_promotion_usage_report(request)

    @post("/expire-holds", response_model=dict[str, int])
    def expire_holds(self) -> dict[str, int]:
        """Expire old holds."""
        count = self.service.expire_holds()
        return {"expired_count": count}
