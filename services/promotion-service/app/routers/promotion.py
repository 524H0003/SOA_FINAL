"""PromotionController implementing UC-034 promo apply and UC-036 usage report."""

from datetime import UTC, date, datetime, timedelta

from fastapi import Depends, Header, Query, Request
from fastapi_controllers import get, post, router
from shared.clients.user_auth_client import UserAuthClient
from shared.security.bitmask import PROMO_MANAGE
from sqlalchemy.orm import Session

from app.core.auth_guard import AuthGuard, get_user_auth_client
from app.core.database import get_db
from app.schemas.promotion.apply_promo_request import ApplyPromoRequest
from app.schemas.promotion.apply_promo_response import ApplyPromoResponse
from app.schemas.promotion.promotion_usage_report_response import PromotionUsageReportResponse
from app.services.report.report_service import ReportService
from app.services.voucher_hold.discount_calculator import DiscountCalculator
from app.services.voucher_hold.voucher_hold_service import VoucherHoldService


@router(prefix="/api/v1/promotions")
class PromotionController:
    """Promo evaluation (UC-034) and promotion usage reporting (UC-036)."""

    def __init__(
        self,
        db: Session = Depends(get_db),
        auth_client: UserAuthClient = Depends(get_user_auth_client),
    ) -> None:
        """Initialize PromotionController."""
        self.hold_service = VoucherHoldService(db)
        self.report_service = ReportService(db)
        self.auth = AuthGuard(auth_client)

    @post("/apply", response_model=ApplyPromoResponse, summary="Apply Promo Code (UC-034)")
    async def apply_promo(
        self,
        body: ApplyPromoRequest,
        idempotency_key: str | None = Header(default=None, alias="Idempotency-Key"),
    ) -> ApplyPromoResponse:
        """Validate voucher eligibility, calculate discount, and optionally reserve a hold."""
        return self.hold_service.apply_promo(body, idempotency_key=idempotency_key)

    @get(
        "/usage-report",
        response_model=PromotionUsageReportResponse,
        summary="Promotion Usage Report (UC-036)",
    )
    async def usage_report(
        self,
        request: Request,
        from_date: date | None = Query(default=None, alias="from"),
        to_date: date | None = Query(default=None, alias="to"),
        campaign_id: str | None = Query(default=None),
        branch_id: str | None = Query(default=None),
    ) -> PromotionUsageReportResponse:
        """Return HELD, CONSUMED, RELEASED counts and discount totals (PROMO_MANAGE)."""
        claims = await self.auth.require_permission(request, PROMO_MANAGE)
        effective_branch = branch_id or claims.branch_id
        if effective_branch is not None:
            self.auth.enforce_branch_scope(claims, effective_branch)
        today_vn = DiscountCalculator.to_vn_date(datetime.now(UTC))
        start = from_date or (today_vn - timedelta(days=30))
        end = to_date or today_vn
        return self.report_service.usage_report(
            from_date=start,
            to_date=end,
            campaign_id=campaign_id,
            branch_id=effective_branch,
        )
