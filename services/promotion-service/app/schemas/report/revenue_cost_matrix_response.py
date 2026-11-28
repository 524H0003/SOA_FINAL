"""RevenueCostMatrixResponse schema for UC-041 Reporting Facade."""

from datetime import date
from decimal import Decimal

from pydantic import BaseModel, Field

from app.schemas.report.daily_matrix_row import DailyMatrixRow


class RevenueCostMatrixResponse(BaseModel):
    """Aggregated Revenue, BOM Cost Matrix, Gross Profit, and separated Tip Pool (BR-023)."""

    branch_id: str
    from_date: date
    to_date: date
    total_orders: int
    total_food_revenue: Decimal
    total_voucher_discount_cost: Decimal
    total_net_revenue: Decimal
    total_bom_ingredient_cost: Decimal
    average_cost_ratio_pct: Decimal
    total_gross_profit: Decimal
    total_tip_pool: Decimal
    daily_rows: list[DailyMatrixRow] = Field(default_factory=list)
