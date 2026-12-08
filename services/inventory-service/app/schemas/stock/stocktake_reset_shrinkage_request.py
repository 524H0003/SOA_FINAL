"""StocktakeResetShrinkageRequest schema for audited shrinkage reset."""

from pydantic import BaseModel, ConfigDict, Field


class StocktakeResetShrinkageRequest(BaseModel):
    """Mandatory reason payload when resetting computed stocktake shrinkage to 0."""

    reason: str = Field(..., min_length=3, max_length=500)

    model_config = ConfigDict(extra="forbid")
