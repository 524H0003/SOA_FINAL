"""RecipeBomSummary DTO returned by InventoryClient for UC-040."""

from pydantic import BaseModel, ConfigDict, Field

from app.clients.recipe_bom_item_summary import RecipeBomItemSummary


class RecipeBomSummary(BaseModel):
    """Active BOM recipe linking a menu_item_id to ingredient lines."""

    menu_item_id: str
    is_active: bool = True
    items: list[RecipeBomItemSummary] = Field(default_factory=list)

    model_config = ConfigDict(extra="ignore")
