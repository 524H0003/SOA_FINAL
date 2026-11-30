"""MenuItemService implementing UC-008 menu CRUD, state machine, version bump, and role split."""

from fastapi import HTTPException, status
from sqlalchemy.orm import Session, selectinload

from app.core.media_url import resolve_image_key
from app.models.category import Category
from app.models.kitchen_station import KitchenStation
from app.models.menu_item import MenuItem
from app.models.menu_item_modifier import MenuItemModifier
from app.models.menu_item_state import MenuItemState
from app.schemas.menu_item.menu_item_create_request import MenuItemCreateRequest
from app.schemas.menu_item.menu_item_modifier_input import MenuItemModifierInput
from app.schemas.menu_item.menu_item_update_request import MenuItemUpdateRequest

_ALLOWED_TRANSITIONS: dict[MenuItemState, set[MenuItemState]] = {
    MenuItemState.DRAFT: {MenuItemState.AVAILABLE, MenuItemState.ARCHIVED},
    MenuItemState.AVAILABLE: {MenuItemState.UNAVAILABLE, MenuItemState.ARCHIVED},
    MenuItemState.UNAVAILABLE: {MenuItemState.AVAILABLE, MenuItemState.ARCHIVED},
    MenuItemState.ARCHIVED: set(),
}


class MenuItemService:
    """Menu item lifecycle service enforcing IT_ADMIN vs MANAGER edit boundaries (UC-008)."""

    def __init__(self, db: Session) -> None:
        """Initialize MenuItemService with DB session."""
        self.db = db

    def list_items(
        self,
        *,
        category_id: str | None = None,
        station: KitchenStation | None = None,
        state: MenuItemState | None = None,
        is_available: bool | None = None,
    ) -> list[MenuItem]:
        """List non-deleted menu items with optional filters."""
        query = (
            self.db.query(MenuItem)
            .options(selectinload(MenuItem.modifiers))
            .filter(MenuItem.is_deleted.is_(False))
        )
        if category_id:
            query = query.filter(MenuItem.category_id == category_id)
        if station is not None:
            query = query.filter(MenuItem.station == station)
        if state is not None:
            query = query.filter(MenuItem.state == state)
        if is_available is not None:
            query = query.filter(MenuItem.is_available.is_(is_available))
        return query.order_by(MenuItem.name.asc()).all()

    def get_by_id(self, item_id: str) -> MenuItem | None:
        """Retrieve a non-deleted menu item with modifiers preloaded."""
        return (
            self.db.query(MenuItem)
            .options(selectinload(MenuItem.modifiers))
            .filter(MenuItem.id == item_id, MenuItem.is_deleted.is_(False))
            .first()
        )

    def _replace_modifiers(
        self,
        item: MenuItem,
        modifiers: list[MenuItemModifierInput],
    ) -> None:
        """Soft-delete old modifiers and stage replacement modifiers."""
        for existing in item.modifiers:
            existing.is_deleted = True
            existing.is_active = False
        for mod in modifiers:
            self.db.add(
                MenuItemModifier(
                    menu_item_id=item.id,
                    name=mod.name,
                    quantity_factor=mod.quantity_factor,
                    price_delta=mod.price_delta,
                    is_active=mod.is_active,
                    is_deleted=False,
                )
            )

    @staticmethod
    def _validate_state_transition(current: MenuItemState, target: MenuItemState) -> None:
        """Validate state change against menu-item-state.puml."""
        if current == target:
            return
        if target not in _ALLOWED_TRANSITIONS[current]:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "INVALID_STATE_TRANSITION",
                    "message": f"Cannot transition menu item from {current} to {target}",
                },
            )

    @staticmethod
    def _enforce_manager_toggle_only(data: MenuItemUpdateRequest) -> None:
        """Reject non-availability field mutations when caller lacks MENU_MANAGE (UC-008)."""
        provided = set(data.model_fields_set)
        allowed_for_manager = {"is_available", "state"}
        if not provided.issubset(allowed_for_manager):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={
                    "code": "MENU_EDIT_FORBIDDEN",
                    "message": "Managers may only toggle dish availability",
                },
            )
        if data.state is not None and data.state not in (
            MenuItemState.AVAILABLE,
            MenuItemState.UNAVAILABLE,
        ):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={
                    "code": "MENU_STATE_FORBIDDEN",
                    "message": "Managers may only switch between AVAILABLE and UNAVAILABLE",
                },
            )

    def create(self, data: MenuItemCreateRequest) -> MenuItem:
        """Create a version-1 menu item with inline modifiers under an active category."""
        category = (
            self.db.query(Category)
            .filter(Category.id == data.category_id, Category.is_deleted.is_(False))
            .first()
        )
        if category is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "CATEGORY_NOT_FOUND", "message": "Category not found"},
            )
        is_avail = data.is_available and data.state == MenuItemState.AVAILABLE
        item = MenuItem(
            category_id=data.category_id,
            name=data.name,
            description=data.description,
            station=data.station,
            price=data.price,
            prep_time_minutes=data.prep_time_minutes,
            image_key=resolve_image_key(data.image_key, data.image_url),
            badge=data.badge,
            recipe_steps=list(data.recipe_steps),
            state=data.state,
            is_available=is_avail,
            version=1,
            is_deleted=False,
        )
        self.db.add(item)
        self.db.flush()
        for mod in data.modifiers:
            self.db.add(
                MenuItemModifier(
                    menu_item_id=item.id,
                    name=mod.name,
                    quantity_factor=mod.quantity_factor,
                    price_delta=mod.price_delta,
                    is_active=mod.is_active,
                    is_deleted=False,
                )
            )
        self.db.commit()
        refreshed = self.get_by_id(item.id)
        return refreshed if refreshed is not None else item

    def _assign_category(self, item: MenuItem, category_id: str) -> None:
        """Validate target category exists and assign it to the menu item."""
        cat = (
            self.db.query(Category)
            .filter(Category.id == category_id, Category.is_deleted.is_(False))
            .first()
        )
        if cat is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "CATEGORY_NOT_FOUND", "message": "Category not found"},
            )
        item.category_id = category_id

    @staticmethod
    def _apply_scalar_fields(item: MenuItem, data: MenuItemUpdateRequest) -> None:
        """Apply optional non-versioned scalar field updates to a menu item."""
        if data.name is not None:
            item.name = data.name
        if data.description is not None:
            item.description = data.description
        if data.station is not None:
            item.station = data.station
        if data.prep_time_minutes is not None:
            item.prep_time_minutes = data.prep_time_minutes
        image_key = resolve_image_key(data.image_key, data.image_url)
        if image_key is not None:
            item.image_key = image_key
        if "badge" in data.model_fields_set:
            item.badge = data.badge

    def _apply_admin_fields(self, item: MenuItem, data: MenuItemUpdateRequest) -> bool:
        """Apply admin-only field edits and return True if version should bump."""
        version_bump = False
        if data.category_id is not None:
            self._assign_category(item, data.category_id)
        self._apply_scalar_fields(item, data)
        if data.price is not None and data.price != item.price:
            item.price = data.price
            version_bump = True
        if data.recipe_steps is not None:
            item.recipe_steps = list(data.recipe_steps)
            version_bump = True
        if data.modifiers is not None:
            self._replace_modifiers(item, data.modifiers)
            version_bump = True
        return version_bump

    def update(
        self,
        item_id: str,
        data: MenuItemUpdateRequest,
        *,
        is_menu_admin: bool,
    ) -> MenuItem:
        """Update dish details (IT_ADMIN) or toggle availability only (MANAGER)."""
        item = self.get_by_id(item_id)
        if item is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "MENU_ITEM_NOT_FOUND", "message": "Menu item not found"},
            )
        if not is_menu_admin:
            self._enforce_manager_toggle_only(data)

        version_bump = self._apply_admin_fields(item, data) if is_menu_admin else False

        target_state = data.state
        if target_state is None and data.is_available is not None:
            target_state = (
                MenuItemState.AVAILABLE if data.is_available else MenuItemState.UNAVAILABLE
            )
        if target_state is not None:
            self._validate_state_transition(item.state, target_state)
            item.state = target_state
            item.is_available = target_state == MenuItemState.AVAILABLE

        if version_bump:
            item.version += 1

        self.db.commit()
        refreshed = self.get_by_id(item.id)
        return refreshed if refreshed is not None else item

    def soft_delete(self, item_id: str) -> None:
        """Archive and soft-delete a menu item preserving order snapshot history (BR-017)."""
        item = self.get_by_id(item_id)
        if item is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "MENU_ITEM_NOT_FOUND", "message": "Menu item not found"},
            )
        item.is_deleted = True
        item.is_available = False
        item.state = MenuItemState.ARCHIVED
        self.db.commit()
