"""Menu item router providing CRUD operations for menu items."""

from typing import List
from fastapi import Depends, HTTPException, status
from sqlalchemy.orm import Session
from fastapi_controllers import router, get, post

from app.core.database import get_db
from app.schemas.restaurant_schemas import MenuItemResponse, MenuItemCreateRequest
from app.services.restaurant_service import get_menu_item_service

@router(prefix="/api/v1/menu-items")
class MenuItemController:
    def __init__(self, db: Session = Depends(get_db)):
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
        return item

    @get(
        "/",
        response_model=List[MenuItemResponse],
        summary="Get All Menu Items",
    )
    async def get_menu_items(self) -> List[MenuItemResponse]:
        """Retrieve all menu items."""
        return self.menuItemService.get_all()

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
                status=status.HTTP_404_NOT_FOUND,
                detail="Menu item not found",
            )
        return item