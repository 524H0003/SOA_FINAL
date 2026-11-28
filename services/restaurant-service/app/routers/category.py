"""CategoryController implementing menu category management."""

from fastapi import Depends, HTTPException, Query, Request, status
from fastapi_controllers import delete, get, patch, post, router
from shared.clients.user_auth_client import UserAuthClient
from shared.security.bitmask import MENU_MANAGE
from sqlalchemy.orm import Session

from app.core.auth_guard import AuthGuard, get_user_auth_client
from app.core.database import get_db
from app.schemas.category.category_create_request import CategoryCreateRequest
from app.schemas.category.category_response import CategoryResponse
from app.schemas.category.category_update_request import CategoryUpdateRequest
from app.services.category.category_service import CategoryService


@router(prefix="/api/v1/categories")
class CategoryController:
    """Menu category read and IT_ADMIN management endpoints."""

    def __init__(
        self,
        db: Session = Depends(get_db),
        auth_client: UserAuthClient = Depends(get_user_auth_client),
    ) -> None:
        """Initialize CategoryController."""
        self.service = CategoryService(db)
        self.auth = AuthGuard(auth_client)

    @get("", response_model=list[CategoryResponse], summary="List Categories")
    async def list_categories(
        self,
        restaurant_id: str | None = Query(None),
    ) -> list[CategoryResponse]:
        """Publicly list non-deleted categories."""
        return [
            CategoryResponse.model_validate(c)
            for c in self.service.list_categories(restaurant_id=restaurant_id)
        ]

    @get("/{category_id}", response_model=CategoryResponse, summary="Get Category")
    async def get_category(self, category_id: str) -> CategoryResponse:
        """Retrieve a category by UUID."""
        category = self.service.get_by_id(category_id)
        if category is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "CATEGORY_NOT_FOUND", "message": "Category not found"},
            )
        return CategoryResponse.model_validate(category)

    @post(
        "",
        response_model=CategoryResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Create Category",
    )
    async def create_category(
        self,
        body: CategoryCreateRequest,
        request: Request,
    ) -> CategoryResponse:
        """Create a menu category (MENU_MANAGE)."""
        await self.auth.require_permission(request, MENU_MANAGE)
        return CategoryResponse.model_validate(self.service.create(body))

    @patch("/{category_id}", response_model=CategoryResponse, summary="Update Category")
    async def update_category(
        self,
        category_id: str,
        body: CategoryUpdateRequest,
        request: Request,
    ) -> CategoryResponse:
        """Partially update a category (MENU_MANAGE)."""
        await self.auth.require_permission(request, MENU_MANAGE)
        return CategoryResponse.model_validate(self.service.update(category_id, body))

    @delete(
        "/{category_id}",
        status_code=status.HTTP_204_NO_CONTENT,
        summary="Soft Delete Category",
    )
    async def delete_category(self, category_id: str, request: Request) -> None:
        """Soft-delete a category (MENU_MANAGE)."""
        await self.auth.require_permission(request, MENU_MANAGE)
        self.service.soft_delete(category_id)
