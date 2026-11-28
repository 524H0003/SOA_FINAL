"""PublicMenuResponse schema for GET /api/v1/restaurants/{restaurantId}/menu."""

from pydantic import BaseModel

from app.schemas.category.category_response import CategoryResponse
from app.schemas.menu_item.menu_item_response import MenuItemResponse


class PublicMenuResponse(BaseModel):
    """Public branch menu response grouping categories and published items (UC-007)."""

    restaurant_id: str
    branch_id: str
    categories: list[CategoryResponse]
    items: list[MenuItemResponse]
