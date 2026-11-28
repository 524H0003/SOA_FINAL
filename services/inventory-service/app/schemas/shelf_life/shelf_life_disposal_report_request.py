"""ShelfLifeDisposalReportRequest schema for report-disposal endpoint (UC-039)."""

from pydantic import BaseModel, ConfigDict, Field


class ShelfLifeDisposalReportRequest(BaseModel):
    """Kitchen note submitted when flagging an expired batch for manager disposal approval."""

    disposal_note: str = Field(..., min_length=1, max_length=500)

    model_config = ConfigDict(extra="forbid")
