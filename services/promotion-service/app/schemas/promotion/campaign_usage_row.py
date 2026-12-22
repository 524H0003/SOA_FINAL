"""CampaignUsageRow schema for UC-036 per-campaign usage report."""

from decimal import Decimal

from pydantic import BaseModel


class CampaignUsageRow(BaseModel):
    """Aggregated voucher hold and consumption metrics for one campaign."""

    campaign_id: str
    code: str
    name: str
    held_count: int
    consumed_count: int
    released_count: int
    total_discount_applied: Decimal
