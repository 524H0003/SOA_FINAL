"""RestaurantService implementing UC-007 public menu lookup and brand CRUD."""

from fastapi import HTTPException, status
from sqlalchemy.orm import Session, selectinload

from app.models.branch import Branch
from app.models.category import Category
from app.models.menu_item import MenuItem
from app.models.menu_item_state import MenuItemState
from app.models.restaurant import Restaurant
from app.schemas.category.category_response import CategoryResponse
from app.schemas.menu_item.menu_item_modifier_response import MenuItemModifierResponse
from app.schemas.menu_item.menu_item_response import MenuItemResponse
from app.schemas.restaurant.public_menu_response import PublicMenuResponse
from app.schemas.restaurant.restaurant_create_request import RestaurantCreateRequest
from app.schemas.restaurant.restaurant_update_request import RestaurantUpdateRequest


class RestaurantService:
    """Business logic for Restaurant records and UC-007 public branch menus."""

    def __init__(self, db: Session) -> None:
        """Initialize RestaurantService with an active SQLAlchemy session."""
        self.db = db

    def list_active(self) -> list[Restaurant]:
        """Return all active, non-deleted restaurants."""
        return (
            self.db.query(Restaurant)
            .filter(Restaurant.is_deleted.is_(False), Restaurant.is_active.is_(True))
            .order_by(Restaurant.name.asc())
            .all()
        )

    def get_by_id(self, restaurant_id: str) -> Restaurant | None:
        """Return a non-deleted restaurant by UUID."""
        return (
            self.db.query(Restaurant)
            .filter(Restaurant.id == restaurant_id, Restaurant.is_deleted.is_(False))
            .first()
        )

    def get_active_branches(self, restaurant_id: str) -> list[Branch]:
        """Return all non-deleted branches owned by a restaurant."""
        return (
            self.db.query(Branch)
            .filter(Branch.restaurant_id == restaurant_id, Branch.is_deleted.is_(False))
            .order_by(Branch.name.asc())
            .all()
        )

    def get_public_menu(self, restaurant_id: str, branch_id: str) -> PublicMenuResponse:
        """Return categories and published available dishes for a serving branch (UC-007)."""
        restaurant = self.get_by_id(restaurant_id)
        if restaurant is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "RESTAURANT_NOT_FOUND", "message": "Restaurant not found"},
            )
        branch = (
            self.db.query(Branch)
            .filter(
                Branch.id == branch_id,
                Branch.restaurant_id == restaurant_id,
                Branch.is_deleted.is_(False),
            )
            .first()
        )
        if branch is None or not branch.is_serving:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={
                    "code": "BRANCH_UNAVAILABLE",
                    "message": "Branch does not exist or is not currently serving",
                },
            )

        categories = (
            self.db.query(Category)
            .filter(
                Category.restaurant_id == restaurant_id,
                Category.is_active.is_(True),
                Category.is_deleted.is_(False),
            )
            .order_by(Category.display_order.asc(), Category.name.asc())
            .all()
        )
        category_ids = [cat.id for cat in categories]
        items: list[MenuItem] = []
        if category_ids:
            items = (
                self.db.query(MenuItem)
                .options(selectinload(MenuItem.modifiers))
                .filter(
                    MenuItem.category_id.in_(category_ids),
                    MenuItem.is_deleted.is_(False),
                    MenuItem.state == MenuItemState.AVAILABLE,
                    MenuItem.is_available.is_(True),
                )
                .order_by(MenuItem.name.asc())
                .all()
            )
        item_responses = [
            MenuItemResponse(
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
                    MenuItemModifierResponse.model_validate(mod)
                    for mod in item.modifiers
                    if not mod.is_deleted and mod.is_active
                ],
                created_at=item.created_at,
                updated_at=item.updated_at,
            )
            for item in items
        ]
        return PublicMenuResponse(
            restaurant_id=restaurant_id,
            branch_id=branch_id,
            categories=[CategoryResponse.model_validate(cat) for cat in categories],
            items=item_responses,
        )

    def create(self, data: RestaurantCreateRequest) -> Restaurant:
        """Create a new restaurant brand."""
        restaurant = Restaurant(
            name=data.name,
            description=data.description,
            is_active=True,
            is_deleted=False,
        )
        self.db.add(restaurant)
        self.db.commit()
        self.db.refresh(restaurant)
        return restaurant

    def update(self, restaurant_id: str, data: RestaurantUpdateRequest) -> Restaurant:
        """Partially update a restaurant brand."""
        restaurant = self.get_by_id(restaurant_id)
        if restaurant is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "RESTAURANT_NOT_FOUND", "message": "Restaurant not found"},
            )
        if data.name is not None:
            restaurant.name = data.name
        if data.description is not None:
            restaurant.description = data.description
        if data.is_active is not None:
            restaurant.is_active = data.is_active
        self.db.commit()
        self.db.refresh(restaurant)
        return restaurant

    def soft_delete(self, restaurant_id: str) -> None:
        """Soft-delete a restaurant brand preserving historical references (BR-017)."""
        restaurant = self.get_by_id(restaurant_id)
        if restaurant is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "RESTAURANT_NOT_FOUND", "message": "Restaurant not found"},
            )
        restaurant.is_deleted = True
        restaurant.is_active = False
        self.db.commit()
