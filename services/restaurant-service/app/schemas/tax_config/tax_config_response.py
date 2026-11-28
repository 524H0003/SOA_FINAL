"""TaxConfigResponse schema."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict


class TaxConfigResponse(BaseModel):
    """Serialized branch tax rate configuration."""

    id: str
    branch_id: str
    tax_rate: Decimal
    effective_from: datetime
    effective_to: datetime | None = None
    is_active: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
