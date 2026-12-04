"""RecipeResponse schema for UC-020 and UC-040 BOM cost calculation."""

from datetime import datetime

from app.schemas.recipe.recipe_item_response import RecipeItemResponse
from pydantic import BaseModel


class RecipeResponse(BaseModel):
    """Serialized versioned dish BOM including all active ingredient lines."""

    id: str
    menu_item_id: str
    version: int
    effective_from: datetime
    effective_to: datetime | None = None
    is_active: bool
    items: list[RecipeItemResponse]
