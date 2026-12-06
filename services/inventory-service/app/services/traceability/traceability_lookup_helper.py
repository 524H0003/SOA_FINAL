"""Lookup helper for traceability display names."""

from sqlalchemy.orm import Session

from app.models.ingredient import Ingredient
from app.models.warehouse import Warehouse


class TraceabilityLookupHelper:
    """Resolve ingredient and warehouse names for traceability results."""

    def __init__(self, db: Session) -> None:
        """Initialize the helper with a database session."""
        self.db = db

    def get_ingredient_name(self, ingredient_id: str) -> str | None:
        """Get ingredient name by ID."""
        ingredient = self.db.query(Ingredient).filter(Ingredient.id == ingredient_id).first()
        return ingredient.name if ingredient else None

    def get_warehouse_name(self, warehouse_id: str) -> str | None:
        """Get warehouse name by ID."""
        warehouse = self.db.query(Warehouse).filter(Warehouse.id == warehouse_id).first()
        return warehouse.name if warehouse else None
