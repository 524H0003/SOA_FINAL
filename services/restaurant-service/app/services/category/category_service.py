"""Database CRUD operations for Category service."""

from sqlalchemy.orm import Session

from app.models.category import Category
from app.schemas.category.category_create_request import CategoryCreateRequest
from app.schemas.category.category_update_request import CategoryUpdateRequest


class CategoryService:
    """Service for category CRUD operations."""

    def __init__(self, db: Session) -> None:
        """Initialize the category service."""
        self.db = db

    def get_by_id(self, category_id: str) -> Category | None:
        """Retrieve category by ID."""
        return self.db.query(Category).filter(Category.id == category_id).first()

    def get_all(self, restaurant_id: str | None = None) -> list[Category]:
        """Retrieve all categories, optionally filtered by restaurant."""
        query = self.db.query(Category)
        if restaurant_id:
            query = query.filter(Category.restaurant_id == restaurant_id)
        return query.all()

    def create(self, data: CategoryCreateRequest) -> Category:
        """Create a new category."""
        category = Category(
            name=data.name,
            description=data.description,
            restaurant_id=data.restaurant_id,
        )
        self.db.add(category)
        self.db.commit()
        self.db.refresh(category)
        return category

    def update(self, category_id: str, data: CategoryUpdateRequest) -> Category | None:
        """Update a category."""
        category = self.get_by_id(category_id)
        if not category:
            return None
        if data.name is not None:
            category.name = data.name
        if data.description is not None:
            category.description = data.description
        self.db.commit()
        self.db.refresh(category)
        return category

    def delete(self, category_id: str) -> bool:
        """Delete a category."""
        category = self.get_by_id(category_id)
        if not category:
            return False
        self.db.delete(category)
        self.db.commit()
        return True


def get_category_service(db: Session) -> CategoryService:
    """Dependency to get CategoryService instance."""
    return CategoryService(db)
