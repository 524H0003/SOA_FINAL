"""RecipeCreateRequest schema for POST /api/v1/recipes (UC-020)."""

from app.schemas.recipe.recipe_item_input import RecipeItemInput
from pydantic import BaseModel, ConfigDict, Field


class RecipeCreateRequest(BaseModel):
    """Payload to create a new active versioned BOM for a menu dish."""

    menu_item_id: str = Field(..., min_length=1, max_length=36)
    items: list[RecipeItemInput] = Field(..., min_length=1)

    model_config = ConfigDict(extra="forbid")
