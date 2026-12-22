"""ShelfLifeLabelResponse schema for UC-038 thermal Date labels."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict

from app.models.shelf_life_item_type import ShelfLifeItemType
from app.models.shelf_life_label_status import ShelfLifeLabelStatus


class ShelfLifeLabelResponse(BaseModel):
    """Serialized thermal shelf-life label including computed effective expiry."""

    id: str
    rule_id: str | None = None
    prep_template_id: str | None = None
    ingredient_id: str
    item_name: str | None = None
    branch_id: str
    label_type: ShelfLifeItemType
    batch_qty_label: str
    deduct_stock_qty: Decimal
    status: ShelfLifeLabelStatus
    printed_by: str
    prepared_at: datetime
    effective_expiry_at: datetime
    disposal_note: str | None = None
    reported_at: datetime | None = None
    disposed_by: str | None = None
    disposed_at: datetime | None = None
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
