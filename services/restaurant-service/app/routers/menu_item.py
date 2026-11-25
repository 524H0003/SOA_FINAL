"""Menu item router providing CRUD operations for menu items."""

from fastapi import Depends, HTTPException, status
from fastapi_controllers import delete, get, post, put, router
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.menu_item_state import MenuItemState
from app.schemas.menu_item.menu_item_create_request import MenuItemCreateRequest
from app.schemas.menu_item.menu_item_response import MenuItemResponse
from app.schemas.menu_item.menu_item_update_request import MenuItemUpdateRequest
from app.services.menu_item.menu_item_service import get_menu_item_service


@router(prefix="/api/v1/menu-items")
class MenuItemController:
    """Menu item controller for managing menu item operations."""

    def __init__(self, db: Session = Depends(get_db)) -> None:
        """Initialize the menu item controller."""
        self.menuItemService = get_menu_item_service(db)

    @post(
        "/",
        response_model=MenuItemResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Create New Menu Item",
    )
    async def create_menu_item(self, body: MenuItemCreateRequest) -> MenuItemResponse:
        """Create a new menu item."""
        item = self.menuItemService.create(body)
        return MenuItemResponse.model_validate(item)

    @get(
        "/",
        response_model=list[MenuItemResponse],
        summary="Get All Menu Items",
    )
    async def get_menu_items(
        self, category_id: str | None = None, state: str | None = None
    ) -> list[MenuItemResponse]:
        """Retrieve all menu items, optionally filtered by category and state."""
        state_enum = MenuItemState(state) if state else None
        return [
            MenuItemResponse.model_validate(i)
            for i in self.menuItemService.get_all(category_id, state_enum)
        ]

    @get(
        "/{item_id}",
        response_model=MenuItemResponse,
        summary="Get Menu Item by ID",
    )
    async def get_menu_item(self, item_id: str) -> MenuItemResponse:
        """Retrieve menu item by ID."""
        item = self.menuItemService.get_by_id(item_id)
        if not item:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Menu item not found",
            )
        return MenuItemResponse.model_validate(item)

    @put(
        "/{item_id}",
        response_model=MenuItemResponse,
        summary="Update Menu Item",
    )
    async def update_menu_item(self, item_id: str, body: MenuItemUpdateRequest) -> MenuItemResponse:
        """Update a menu item."""
        item = self.menuItemService.update(item_id, body)
        if not item:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Menu item not found",
            )
        return MenuItemResponse.model_validate(item)

    @delete(
        "/{item_id}",
        status_code=status.HTTP_204_NO_CONTENT,
        summary="Delete Menu Item",
    )
    async def delete_menu_item(self, item_id: str) -> None:
        """Delete a menu item."""
        success = self.menuItemService.delete(item_id)
        if not success:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Menu item not found",
            )
