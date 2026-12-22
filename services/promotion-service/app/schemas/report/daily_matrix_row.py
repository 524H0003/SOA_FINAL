"""DailyMatrixRow schema for UC-040 daily revenue, BOM cost, and tip pool matrix."""

from datetime import date
from decimal import Decimal

from pydantic import BaseModel


class DailyMatrixRow(BaseModel):
    """One calendar day row (Asia/Ho_Chi_Minh) in the Revenue & Cost Matrix."""

    report_date: date
    order_count: int
    food_revenue: Decimal
    voucher_discount_cost: Decimal
    net_revenue: Decimal
    bom_ingredient_cost: Decimal
    cost_ratio_pct: Decimal
    gross_profit: Decimal
    tip_pool_total: Decimal
