"""TaxConfigCreateRequest schema for branch VAT rate configuration."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class TaxConfigCreateRequest(BaseModel):
    """Payload to create a branch tax rate configuration."""

    branch_id: str = Field(..., min_length=1, max_length=36)
    tax_rate: Decimal = Field(..., ge=Decimal("0"), le=Decimal("1"))
    effective_from: datetime | None = Field(default=None)
    effective_to: datetime | None = Field(default=None)
    is_active: bool = Field(default=True)

    model_config = ConfigDict(extra="forbid")
