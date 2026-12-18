"""MonthlyShrinkageResetRequest schema for branch monthly shrinkage reset."""

from pydantic import BaseModel, ConfigDict, Field


class MonthlyShrinkageResetRequest(BaseModel):
    """Payload to reset branch monthly shrinkage meter with mandatory audit reason."""

    branch_id: str = Field(..., min_length=1, max_length=36)
    reason: str = Field(..., min_length=3, max_length=500)

    model_config = ConfigDict(extra="forbid")
