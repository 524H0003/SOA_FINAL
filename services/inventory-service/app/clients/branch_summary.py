"""BranchSummary DTO returned by RestaurantClient for UC-020 verification."""

from pydantic import BaseModel, ConfigDict


class BranchSummary(BaseModel):
    """Minimal branch payload returned by GET /api/v1/branches/{branchId}."""

    id: str
    restaurant_id: str
    name: str
    is_serving: bool = True

    model_config = ConfigDict(extra="ignore")
