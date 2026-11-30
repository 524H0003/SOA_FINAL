"""RestaurantDetailResponse schema including branch list (UC-006)."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict

from app.schemas.branch.branch_response import BranchResponse


class RestaurantDetailResponse(BaseModel):
    """Detailed restaurant record accompanied by its active branches."""

    id: str
    name: str
    description: str | None = None
    image_url: str | None = None
    is_active: bool
    created_at: datetime
    updated_at: datetime
    branches: list[BranchResponse]

    model_config = ConfigDict(from_attributes=True)
