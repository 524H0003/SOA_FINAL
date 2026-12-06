"""HoldLineResponse schema for individual reserved ingredient lines."""

from decimal import Decimal

from pydantic import BaseModel, ConfigDict

from app.models.hold_status import HoldStatus


class HoldLineResponse(BaseModel):
    """Single ingredient reservation line inside a hold group."""

    id: str
    stock_id: str
    ingredient_id: str
    quantity: Decimal
    status: HoldStatus

    model_config = ConfigDict(from_attributes=True)
