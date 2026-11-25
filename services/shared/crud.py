"""Generic CRUD service base class for all services."""

from typing import Generic, Protocol, TypeVar

from pydantic import BaseModel
from sqlalchemy import Column
from sqlalchemy.orm import Session


class HasId(Protocol):
    """Protocol for models with an id attribute."""

    id: Column[str]


ModelType = TypeVar("ModelType", bound=HasId)
CreateSchemaType = TypeVar("CreateSchemaType", bound=BaseModel)
UpdateSchemaType = TypeVar("UpdateSchemaType", bound=BaseModel)


class BaseCRUDService(Generic[ModelType, CreateSchemaType, UpdateSchemaType]):
    """Generic CRUD service with type-safe operations.

    Services should extend this class and provide the model and schema types.
    """

    def __init__(self, db: Session, model: type[ModelType]) -> None:
        """Initialize the service.

        Args:
            db: Database session.
            model: SQLAlchemy model class.
        """
        self.db = db
        self.model = model

    def get_by_id(self, id: str) -> ModelType | None:
        """Get entity by ID."""
        return self.db.query(self.model).filter(self.model.id == id).first()

    def get_all(self, skip: int = 0, limit: int = 100) -> list[ModelType]:
        """Get all entities with pagination."""
        return self.db.query(self.model).offset(skip).limit(limit).all()

    def create(self, request: CreateSchemaType) -> ModelType:
        """Create new entity from schema."""
        model = self.model(**request.model_dump())
        self.db.add(model)
        self.db.commit()
        self.db.refresh(model)
        return model

    def update(self, id: str, request: UpdateSchemaType) -> ModelType | None:
        """Update entity by ID with schema data."""
        model = self.get_by_id(id)
        if model:
            update_data = request.model_dump(exclude_unset=True)
            for key, value in update_data.items():
                if hasattr(model, key):
                    setattr(model, key, value)
            self.db.commit()
            self.db.refresh(model)
        return model

    def update_fields(self, id: str, **kwargs: object) -> ModelType | None:
        """Update entity by ID with arbitrary fields."""
        model = self.get_by_id(id)
        if model:
            for key, value in kwargs.items():
                if hasattr(model, key):
                    setattr(model, key, value)
            self.db.commit()
            self.db.refresh(model)
        return model

    def delete(self, id: str) -> bool:
        """Delete entity by ID."""
        model = self.get_by_id(id)
        if model:
            self.db.delete(model)
            self.db.commit()
            return True
        return False


def get_crud_service(
    db: Session,
    model: type[ModelType],
) -> BaseCRUDService[ModelType, CreateSchemaType, UpdateSchemaType]:
    """Factory function to create CRUD service instance.

    Args:
        db: Database session.
        model: SQLAlchemy model class.

    Returns:
        BaseCRUDService instance.
    """
    return BaseCRUDService(db, model)
