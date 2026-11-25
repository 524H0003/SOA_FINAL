"""Category router providing CRUD operations for categories."""

from fastapi import Depends, HTTPException, status
from fastapi_controllers import delete, get, post, put, router
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.category.category_create_request import CategoryCreateRequest
from app.schemas.category.category_response import CategoryResponse
from app.schemas.category.category_update_request import CategoryUpdateRequest
from app.services.category.category_service import get_category_service


@router(prefix="/api/v1/categories")
class CategoryController:
    """Category controller for managing category operations."""

    def __init__(self, db: Session = Depends(get_db)) -> None:
        """Initialize the category controller."""
        self.categoryService = get_category_service(db)

    @post(
        "/",
        response_model=CategoryResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Create New Category",
    )
    async def create_category(self, body: CategoryCreateRequest) -> CategoryResponse:
        """Create a new category."""
        category = self.categoryService.create(body)
        return CategoryResponse.model_validate(category)

    @get(
        "/",
        response_model=list[CategoryResponse],
        summary="Get All Categories",
    )
    async def get_categories(self, restaurant_id: str | None = None) -> list[CategoryResponse]:
        """Retrieve all categories, optionally filtered by restaurant."""
        return [
            CategoryResponse.model_validate(c) for c in self.categoryService.get_all(restaurant_id)
        ]

    @get(
        "/{category_id}",
        response_model=CategoryResponse,
        summary="Get Category by ID",
    )
    async def get_category(self, category_id: str) -> CategoryResponse:
        """Retrieve category by ID."""
        category = self.categoryService.get_by_id(category_id)
        if not category:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Category not found",
            )
        return CategoryResponse.model_validate(category)

    @put(
        "/{category_id}",
        response_model=CategoryResponse,
        summary="Update Category",
    )
    async def update_category(
        self, category_id: str, body: CategoryUpdateRequest
    ) -> CategoryResponse:
        """Update a category."""
        category = self.categoryService.update(category_id, body)
        if not category:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Category not found",
            )
        return CategoryResponse.model_validate(category)

    @delete(
        "/{category_id}",
        status_code=status.HTTP_204_NO_CONTENT,
        summary="Delete Category",
    )
    async def delete_category(self, category_id: str) -> None:
        """Delete a category."""
        success = self.categoryService.delete(category_id)
        if not success:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Category not found",
            )
