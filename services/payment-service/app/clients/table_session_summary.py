"""TableSessionSummary DTO returned by RestaurantClient for QR auth and UC-044."""

from pydantic import BaseModel, ConfigDict


class TableSessionSummary(BaseModel):
    """Minimal table session metadata returned by Restaurant Service."""

    id: str
    branch_id: str
    table_id: str
    status: str
    qr_token: str | None = None

    model_config = ConfigDict(extra="ignore")
