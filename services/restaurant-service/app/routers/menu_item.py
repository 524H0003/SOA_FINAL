"""MenuItemController implementing UC-007 dish detail and UC-009 menu management."""

from fastapi import Depends, HTTPException, Query, Request, status
from fastapi_controllers import delete, get, patch, post, router
from shared.clients.user_auth_client import UserAuthClient
from shared.security.bitmask import INVENTORY_MAN, MENU_MANAGE, has_permission
from sqlalchemy.orm import Session

from app.core.auth_guard import AuthGuard, get_user_auth_client
from app.core.database import get_db
from app.models.kitchen_station import KitchenStation
from app.models.menu_item import MenuItem
from app.models.menu_item_state import MenuItemState
from app.schemas.menu_item.menu_item_create_request import MenuItemCreateRequest
from app.schemas.menu_item.menu_item_modifier_response import MenuItemModifierResponse
from app.schemas.menu_item.menu_item_response import MenuItemResponse
from app.schemas.menu_item.menu_item_update_request import MenuItemUpdateRequest
from app.services.menu_item.menu_item_service import MenuItemService


def _serialize_item(item: MenuItem) -> MenuItemResponse:
    """Serialize MenuItem including non-deleted modifiers."""
    return MenuItemResponse(
        id=item.id,
        category_id=item.category_id,
        name=item.name,
        description=item.description,
        station=item.station,
        price=item.price,
        prep_time_minutes=item.prep_time_minutes,
        image_url=item.image_url,
        badge=item.badge,
        recipe_steps=list(item.recipe_steps),
        state=item.state,
        is_available=item.is_available,
        version=item.version,
        modifiers=[
            MenuItemModifierResponse.model_validate(m) for m in item.modifiers if not m.is_deleted
        ],
        created_at=item.created_at,
        updated_at=item.updated_at,
    )


@router(prefix="/api/v1/menu-items")
class MenuItemController:
    """Menu item read and role-separated edit endpoints (UC-007, UC-009)."""

    def __init__(
        self,
        db: Session = Depends(get_db),
        auth_client: UserAuthClient = Depends(get_user_auth_client),
    ) -> None:
        """Initialize MenuItemController."""
        self.service = MenuItemService(db)
        self.auth = AuthGuard(auth_client)

    @get("", response_model=list[MenuItemResponse], summary="List Menu Items (UC-007)")
    async def list_items(
        self,
        category_id: str | None = Query(None),
        station: KitchenStation | None = Query(None),
        state: MenuItemState | None = Query(None),
        is_available: bool | None = Query(None),
    ) -> list[MenuItemResponse]:
        """Publicly list menu items with type-safe enum query filters."""
        items = self.service.list_items(
            category_id=category_id,
            station=station,
            state=state,
            is_available=is_available,
        )
        return [_serialize_item(item) for item in items]

    @get("/{item_id}", response_model=MenuItemResponse, summary="Get Menu Item Detail (UC-007)")
    async def get_item(self, item_id: str) -> MenuItemResponse:
        """Publicly return dish details, modifiers, and recipe SOP steps."""
        item = self.service.get_by_id(item_id)
        if item is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "MENU_ITEM_NOT_FOUND", "message": "Menu item not found"},
            )
        return _serialize_item(item)

    @post(
        "",
        response_model=MenuItemResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Create Menu Item (UC-009)",
    )
    async def create_item(
        self,
        body: MenuItemCreateRequest,
        request: Request,
    ) -> MenuItemResponse:
        """Create a versioned menu item with modifiers and SOP steps (MENU_MANAGE)."""
        await self.auth.require_permission(request, MENU_MANAGE)
        return _serialize_item(self.service.create(body))

    @patch("/{item_id}", response_model=MenuItemResponse, summary="Update Menu Item (UC-009)")
    async def update_item(
        self,
        item_id: str,
        body: MenuItemUpdateRequest,
        request: Request,
    ) -> MenuItemResponse:
        """IT_ADMIN (MENU_MANAGE) edits full dish/price/SOP; MANAGER toggles availability only."""
        claims = await self.auth.require_any_permission(request, [MENU_MANAGE, INVENTORY_MAN])
        is_menu_admin = has_permission(claims.permissions_bitmask, MENU_MANAGE)
        updated = self.service.update(item_id, body, is_menu_admin=is_menu_admin)
        return _serialize_item(updated)

    @delete(
        "/{item_id}",
        status_code=status.HTTP_204_NO_CONTENT,
        summary="Soft Delete Menu Item (UC-009)",
    )
    async def delete_item(self, item_id: str, request: Request) -> None:
        """Soft-delete and archive a menu item (MENU_MANAGE)."""
        await self.auth.require_permission(request, MENU_MANAGE)
        self.service.soft_delete(item_id)
