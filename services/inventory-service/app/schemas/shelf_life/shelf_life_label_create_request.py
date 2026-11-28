"""ShelfLifeLabelCreateRequest schema for POST /api/v1/shelf-life/labels (UC-039)."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field

from app.models.shelf_life_item_type import ShelfLifeItemType


class ShelfLifeLabelCreateRequest(BaseModel):
    """Kitchen request to print a Date label for an opened package or prep batch."""

    branch_id: str = Field(..., min_length=1, max_length=36)
    label_type: ShelfLifeItemType
    rule_id: str | None = Field(default=None, min_length=1, max_length=36)
    prep_template_id: str | None = Field(default=None, min_length=1, max_length=36)
    batch_qty_label: str = Field(..., min_length=1, max_length=50)
    deduct_stock_qty: Decimal = Field(..., gt=Decimal("0"))
    prepared_at: datetime | None = Field(default=None)

    model_config = ConfigDict(extra="forbid")
