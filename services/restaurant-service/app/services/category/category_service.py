"""CategoryService managing menu categories with soft-delete support."""

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.category import Category
from app.models.restaurant import Restaurant
from app.schemas.category.category_create_request import CategoryCreateRequest
from app.schemas.category.category_update_request import CategoryUpdateRequest


class CategoryService:
    """CRUD service for menu categories."""

    def __init__(self, db: Session) -> None:
        """Initialize CategoryService with DB session."""
        self.db = db

    def list_categories(self, restaurant_id: str | None = None) -> list[Category]:
        """List non-deleted categories ordered by display_order."""
        query = self.db.query(Category).filter(Category.is_deleted.is_(False))
        if restaurant_id:
            query = query.filter(Category.restaurant_id == restaurant_id)
        return query.order_by(Category.display_order.asc(), Category.name.asc()).all()

    def get_by_id(self, category_id: str) -> Category | None:
        """Retrieve a non-deleted category by UUID."""
        return (
            self.db.query(Category)
            .filter(Category.id == category_id, Category.is_deleted.is_(False))
            .first()
        )

    def create(self, data: CategoryCreateRequest) -> Category:
        """Create a category under an existing non-deleted restaurant."""
        restaurant = (
            self.db.query(Restaurant)
            .filter(Restaurant.id == data.restaurant_id, Restaurant.is_deleted.is_(False))
            .first()
        )
        if restaurant is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "RESTAURANT_NOT_FOUND", "message": "Restaurant not found"},
            )
        category = Category(
            restaurant_id=data.restaurant_id,
            name=data.name,
            display_order=data.display_order,
            is_active=data.is_active,
            is_deleted=False,
        )
        self.db.add(category)
        self.db.commit()
        self.db.refresh(category)
        return category

    def update(self, category_id: str, data: CategoryUpdateRequest) -> Category:
        """Partially update a category."""
        category = self.get_by_id(category_id)
        if category is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "CATEGORY_NOT_FOUND", "message": "Category not found"},
            )
        if data.name is not None:
            category.name = data.name
        if data.display_order is not None:
            category.display_order = data.display_order
        if data.is_active is not None:
            category.is_active = data.is_active
        self.db.commit()
        self.db.refresh(category)
        return category

    def soft_delete(self, category_id: str) -> None:
        """Soft-delete a category (BR-017)."""
        category = self.get_by_id(category_id)
        if category is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "CATEGORY_NOT_FOUND", "message": "Category not found"},
            )
        category.is_deleted = True
        category.is_active = False
        self.db.commit()
