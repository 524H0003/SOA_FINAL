"""StockIssueResponse schema for UC-022."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict

from app.models.stock_issue_status import StockIssueStatus


class StockIssueResponse(BaseModel):
    """Serialized stock issue / kitchen pick document."""

    id: str
    warehouse_id: str
    ingredient_id: str
    quantity_issued: Decimal
    unit: str
    reference_type: str
    reference_id: str
    status: StockIssueStatus
    deducted_stock: bool
    issued_by: str
    confirmed_by: str | None = None
    confirmed_at: datetime | None = None
    notes: str | None = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
