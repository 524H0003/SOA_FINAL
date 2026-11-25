"""IngredientService definition."""

from sqlalchemy.orm import Session

from app.models.ingredient import Ingredient
from app.schemas.ingredient.ingredient_create_request import IngredientCreateRequest


class IngredientService:
    """Service for ingredient operations."""

    def __init__(self, db: Session) -> None:
        """Initialize the service."""
        self.db = db

    def create_ingredient(self, request: IngredientCreateRequest) -> Ingredient:
        """Create a new ingredient."""
        ingredient = Ingredient(
            name=request.name,
            description=request.description,
            unit=request.unit,
            cost_per_unit=request.cost_per_unit,
            supplier_id=request.supplier_id,
        )
        self.db.add(ingredient)
        self.db.commit()
        self.db.refresh(ingredient)
        return ingredient

    def get_ingredient(self, ingredient_id: str) -> Ingredient | None:
        """Get ingredient by ID."""
        return self.db.query(Ingredient).filter(Ingredient.id == ingredient_id).first()

    def get_ingredient_by_name(self, name: str) -> Ingredient | None:
        """Get ingredient by name."""
        return self.db.query(Ingredient).filter(Ingredient.name == name).first()

    def list_ingredients(self, skip: int = 0, limit: int = 100) -> list[Ingredient]:
        """List all ingredients with pagination."""
        return self.db.query(Ingredient).offset(skip).limit(limit).all()

    def update_ingredient(self, ingredient_id: str, **kwargs: object) -> Ingredient | None:
        """Update ingredient fields."""
        ingredient = self.get_ingredient(ingredient_id)
        if ingredient:
            for key, value in kwargs.items():
                if hasattr(ingredient, key):
                    setattr(ingredient, key, value)
            self.db.commit()
            self.db.refresh(ingredient)
        return ingredient

    def delete_ingredient(self, ingredient_id: str) -> bool:
        """Delete ingredient."""
        ingredient = self.get_ingredient(ingredient_id)
        if ingredient:
            self.db.delete(ingredient)
            self.db.commit()
            return True
        return False
