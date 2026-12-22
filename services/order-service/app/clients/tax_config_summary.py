"""TaxConfigSummary DTO returned by RestaurantClient for branch VAT calculation."""

from decimal import Decimal

from pydantic import BaseModel, ConfigDict


class TaxConfigSummary(BaseModel):
    """Minimal branch tax configuration from Restaurant Service."""

    branch_id: str
    tax_rate: Decimal

    model_config = ConfigDict(extra="ignore")
