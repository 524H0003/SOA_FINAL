"""ReportService implementing UC-036 promo usage report and UC-040 Reporting Facade."""

from datetime import date, timedelta
from decimal import Decimal

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.clients.completed_order_summary import CompletedOrderSummary
from app.clients.inventory_client import InventoryClient
from app.clients.order_client import OrderClient
from app.clients.payment_client import PaymentClient
from app.clients.recipe_bom_summary import RecipeBomSummary
from app.models.campaign import Campaign
from app.models.voucher_hold import VoucherHold
from app.models.voucher_hold_status import VoucherHoldStatus
from app.models.voucher_usage import VoucherUsage
from app.schemas.promotion.campaign_usage_row import CampaignUsageRow
from app.schemas.promotion.promotion_usage_report_response import PromotionUsageReportResponse
from app.schemas.report.daily_matrix_row import DailyMatrixRow
from app.schemas.report.revenue_cost_matrix_response import RevenueCostMatrixResponse
from app.services.voucher_hold.discount_calculator import DiscountCalculator


class ReportService:
    """Aggregates promotion effectiveness (UC-036) and Revenue/BOM/Tip Matrix (UC-040)."""

    def __init__(
        self,
        db: Session,
        *,
        order_client: OrderClient | None = None,
        inventory_client: InventoryClient | None = None,
        payment_client: PaymentClient | None = None,
    ) -> None:
        """Initialize ReportService with DB session and read-only peer clients."""
        self.db = db
        self.order_client = order_client or OrderClient()
        self.inventory_client = inventory_client or InventoryClient()
        self.payment_client = payment_client or PaymentClient()

    @staticmethod
    def _validate_range(from_date: date, to_date: date) -> None:
        """Reject reversed reporting date ranges with 400 Bad Request."""
        if from_date > to_date:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={
                    "code": "INVALID_DATE_RANGE",
                    "message": "from date must be on or before to date",
                },
            )

    def usage_report(
        self,
        *,
        from_date: date,
        to_date: date,
        campaign_id: str | None = None,
        branch_id: str | None = None,
    ) -> PromotionUsageReportResponse:
        """Compute HELD, CONSUMED, RELEASED counts and total discount per campaign (UC-036)."""
        self._validate_range(from_date, to_date)
        camp_query = self.db.query(Campaign).filter(Campaign.is_deleted.is_(False))
        if campaign_id:
            camp_query = camp_query.filter(Campaign.id == campaign_id)
        if branch_id:
            camp_query = camp_query.filter(
                (Campaign.branch_id.is_(None)) | (Campaign.branch_id == branch_id)
            )
        campaigns = camp_query.order_by(Campaign.created_at.desc()).all()

        rows: list[CampaignUsageRow] = []
        tot_held = 0
        tot_consumed = 0
        tot_released = 0
        tot_discount = Decimal("0.00")

        for camp in campaigns:
            holds = (
                self.db.query(VoucherHold)
                .filter(VoucherHold.campaign_id == camp.id, VoucherHold.is_deleted.is_(False))
                .all()
            )
            usages = (
                self.db.query(VoucherUsage)
                .filter(VoucherUsage.campaign_id == camp.id, VoucherUsage.is_deleted.is_(False))
                .all()
            )
            held_c = sum(
                1
                for h in holds
                if from_date <= DiscountCalculator.to_vn_date(h.created_at) <= to_date
                and h.status
                in {
                    VoucherHoldStatus.AVAILABLE,
                    VoucherHoldStatus.HELD,
                    VoucherHoldStatus.PAYMENT_PENDING,
                    VoucherHoldStatus.RECONCILING,
                }
            )
            rel_c = sum(
                1
                for h in holds
                if from_date <= DiscountCalculator.to_vn_date(h.created_at) <= to_date
                and h.status == VoucherHoldStatus.RELEASED
            )
            in_range_usages = [
                u
                for u in usages
                if from_date <= DiscountCalculator.to_vn_date(u.used_at) <= to_date
            ]
            cons_c = len(in_range_usages)
            disc_sum = DiscountCalculator.quantize(
                sum((u.discount_applied for u in in_range_usages), Decimal("0.00"))
            )
            tot_held += held_c
            tot_consumed += cons_c
            tot_released += rel_c
            tot_discount += disc_sum
            rows.append(
                CampaignUsageRow(
                    campaign_id=camp.id,
                    code=camp.code,
                    name=camp.name,
                    held_count=held_c,
                    consumed_count=cons_c,
                    released_count=rel_c,
                    total_discount_applied=disc_sum,
                )
            )

        return PromotionUsageReportResponse(
            from_date=from_date,
            to_date=to_date,
            total_held=tot_held,
            total_consumed=tot_consumed,
            total_released=tot_released,
            total_discount_applied=DiscountCalculator.quantize(tot_discount),
            campaigns=rows,
        )

    @staticmethod
    def _compute_order_bom_cost(
        order: CompletedOrderSummary,
        recipes_by_menu: dict[str, RecipeBomSummary],
        price_by_ingredient: dict[str, Decimal],
    ) -> Decimal:
        """Compute total ingredient BOM cost for one completed order."""
        cost = Decimal("0.00")
        for line in order.items:
            recipe = recipes_by_menu.get(line.menu_item_id)
            if recipe is None:
                continue
            for bom_item in recipe.items:
                unit_cost = price_by_ingredient.get(bom_item.ingredient_id, Decimal("0.00"))
                cost += (
                    Decimal(line.quantity)
                    * line.quantity_factor
                    * bom_item.quantity_per_unit
                    * unit_cost
                )
        return DiscountCalculator.quantize(cost)

    async def revenue_cost_matrix(
        self,
        *,
        branch_id: str,
        from_date: date,
        to_date: date,
        cookies: dict[str, str] | None = None,
        request_id: str | None = None,
    ) -> RevenueCostMatrixResponse:
        """Build read-only daily Revenue, BOM Cost, Gross Profit, and Tip Pool matrix (UC-040)."""
        self._validate_range(from_date, to_date)
        orders = await self.order_client.get_completed_orders(
            branch_id,
            cookies=cookies,
            request_id=request_id,
        )
        prices = await self.inventory_client.get_ingredient_prices(
            branch_id,
            cookies=cookies,
            request_id=request_id,
        )
        recipes = await self.inventory_client.get_active_recipes(
            cookies=cookies,
            request_id=request_id,
        )
        tips = await self.payment_client.get_tip_records(
            branch_id,
            from_date=from_date,
            to_date=to_date,
            cookies=cookies,
            request_id=request_id,
        )

        price_map = {p.ingredient_id: p.unit_cost for p in prices}
        recipe_map = {r.menu_item_id: r for r in recipes if r.is_active}

        usage_by_order: dict[str, Decimal] = {}
        for usage in self.db.query(VoucherUsage).filter(VoucherUsage.is_deleted.is_(False)).all():
            usage_by_order[usage.order_id] = (
                usage_by_order.get(usage.order_id, Decimal("0.00")) + usage.discount_applied
            )

        buckets = self._init_day_buckets(from_date, to_date)
        for order in orders:
            day = DiscountCalculator.to_vn_date(order.created_at)
            if day not in buckets:
                continue
            bucket = buckets[day]
            voucher_disc = usage_by_order.get(order.id, order.discount_amount)
            bom_cost = self._compute_order_bom_cost(order, recipe_map, price_map)
            bucket["order_count"] += Decimal("1")
            bucket["food_revenue"] += order.subtotal_amount
            bucket["voucher_discount_cost"] += voucher_disc
            bucket["net_revenue"] += max(Decimal("0.00"), order.subtotal_amount - voucher_disc)
            bucket["bom_ingredient_cost"] += bom_cost

        for tip in tips:
            day = DiscountCalculator.to_vn_date(tip.recorded_at)
            if day in buckets:
                buckets[day]["tip_pool_total"] += tip.amount

        return self._build_matrix_response(branch_id, from_date, to_date, buckets)

    @staticmethod
    def _init_day_buckets(from_date: date, to_date: date) -> dict[date, dict[str, Decimal]]:
        """Initialize zeroed metric buckets for every day in [from_date, to_date]."""
        buckets: dict[date, dict[str, Decimal]] = {}
        cursor = from_date
        while cursor <= to_date:
            buckets[cursor] = {
                "order_count": Decimal("0"),
                "food_revenue": Decimal("0.00"),
                "voucher_discount_cost": Decimal("0.00"),
                "net_revenue": Decimal("0.00"),
                "bom_ingredient_cost": Decimal("0.00"),
                "tip_pool_total": Decimal("0.00"),
            }
            cursor += timedelta(days=1)
        return buckets

    @staticmethod
    def _build_matrix_response(
        branch_id: str,
        from_date: date,
        to_date: date,
        buckets: dict[date, dict[str, Decimal]],
    ) -> RevenueCostMatrixResponse:
        """Assemble daily rows and period totals keeping Tip Pool separate (BR-023)."""
        daily_rows: list[DailyMatrixRow] = []
        tot_orders = 0
        tot_food = Decimal("0.00")
        tot_disc = Decimal("0.00")
        tot_net = Decimal("0.00")
        tot_bom = Decimal("0.00")
        tot_tips = Decimal("0.00")

        for day in sorted(buckets.keys()):
            b = buckets[day]
            net_rev = DiscountCalculator.quantize(b["net_revenue"])
            bom_cost = DiscountCalculator.quantize(b["bom_ingredient_cost"])
            ratio = (
                DiscountCalculator.quantize((bom_cost / net_rev) * Decimal("100"))
                if net_rev > Decimal("0.00")
                else Decimal("0.00")
            )
            gross = DiscountCalculator.quantize(net_rev - bom_cost)
            row = DailyMatrixRow(
                report_date=day,
                order_count=int(b["order_count"]),
                food_revenue=DiscountCalculator.quantize(b["food_revenue"]),
                voucher_discount_cost=DiscountCalculator.quantize(b["voucher_discount_cost"]),
                net_revenue=net_rev,
                bom_ingredient_cost=bom_cost,
                cost_ratio_pct=ratio,
                gross_profit=gross,
                tip_pool_total=DiscountCalculator.quantize(b["tip_pool_total"]),
            )
            daily_rows.append(row)
            tot_orders += row.order_count
            tot_food += row.food_revenue
            tot_disc += row.voucher_discount_cost
            tot_net += row.net_revenue
            tot_bom += row.bom_ingredient_cost
            tot_tips += row.tip_pool_total

        avg_ratio = (
            DiscountCalculator.quantize((tot_bom / tot_net) * Decimal("100"))
            if tot_net > Decimal("0.00")
            else Decimal("0.00")
        )
        return RevenueCostMatrixResponse(
            branch_id=branch_id,
            from_date=from_date,
            to_date=to_date,
            total_orders=tot_orders,
            total_food_revenue=DiscountCalculator.quantize(tot_food),
            total_voucher_discount_cost=DiscountCalculator.quantize(tot_disc),
            total_net_revenue=DiscountCalculator.quantize(tot_net),
            total_bom_ingredient_cost=DiscountCalculator.quantize(tot_bom),
            average_cost_ratio_pct=avg_ratio,
            total_gross_profit=DiscountCalculator.quantize(tot_net - tot_bom),
            total_tip_pool=DiscountCalculator.quantize(tot_tips),
            daily_rows=daily_rows,
        )
