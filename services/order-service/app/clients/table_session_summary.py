"""TableSessionSummary DTO returned by RestaurantClient."""

from pydantic import BaseModel, ConfigDict


class TableSessionSummary(BaseModel):
    """Minimal table session payload from Restaurant Service."""

    id: str
    table_id: str
    branch_id: str
    qr_token: str
    status: str

    model_config = ConfigDict(extra="ignore")
