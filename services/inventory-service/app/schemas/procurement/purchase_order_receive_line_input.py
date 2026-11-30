"""PurchaseOrderReceiveLineInput schema for UC-042 receiving count per ingredient."""

from datetime import date
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class PurchaseOrderReceiveLineInput(BaseModel):
    """Verified physical quantity, lot number, and expiry date received for a PO line."""

    ingredient_id: str = Field(..., min_length=1, max_length=36)
    received_qty: Decimal = Field(..., gt=Decimal("0"))
    lot_no: str = Field(..., min_length=1, max_length=50)
    expiry_date: date

    model_config = ConfigDict(extra="forbid")
