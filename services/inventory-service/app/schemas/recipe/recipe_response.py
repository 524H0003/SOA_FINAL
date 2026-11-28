"""RecipeResponse schema for UC-021 and UC-041 BOM cost calculation."""

from datetime import datetime

from pydantic import BaseModel

from app.schemas.recipe.recipe_item_response import RecipeItemResponse


class RecipeResponse(BaseModel):
    """Serialized versioned dish BOM including all active ingredient lines."""

    id: str
    menu_item_id: str
    version: int
    effective_from: datetime
    effective_to: datetime | None = None
    is_active: bool
    items: list[RecipeItemResponse]
