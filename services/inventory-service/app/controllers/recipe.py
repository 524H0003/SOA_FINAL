"""RecipeController implementing UC-020 versioned dish BOM endpoints."""

from fastapi import Depends, HTTPException, Query, Request, status
from fastapi_controllers import delete, get, post, router
from shared.clients.user_auth_client import UserAuthClient
from shared.security.bitmask import (
    INVENTORY_MAN,
    ORDER_PROCESS,
    RECIPE_MANAGE,
    REPORT_VIEW,
)
from sqlalchemy.orm import Session

from app.clients.restaurant_client import RestaurantClient, get_restaurant_client
from app.core.auth_guard import AuthGuard, get_user_auth_client
from app.core.database import get_db
from app.schemas.recipe.recipe_create_request import RecipeCreateRequest
from app.schemas.recipe.recipe_response import RecipeResponse
from app.services.recipe.recipe_service import RecipeService


@router(prefix="/api/v1/recipes")
class RecipeController:
    """Versioned dish Bill of Materials endpoints (UC-020)."""

    def __init__(
        self,
        db: Session = Depends(get_db),
        auth_client: UserAuthClient = Depends(get_user_auth_client),
        restaurant_client: RestaurantClient = Depends(get_restaurant_client),
    ) -> None:
        """Initialize RecipeController."""
        self.service = RecipeService(db, restaurant_client=restaurant_client)
        self.auth = AuthGuard(auth_client)

    @get("", response_model=list[RecipeResponse], summary="List Dish BOMs (UC-020)")
    async def list_recipes(
        self,
        request: Request,
        menu_item_id: str | None = Query(None),
        active_only: bool = Query(True),
    ) -> list[RecipeResponse]:
        """List dish BOMs filtered by menu_item_id."""
        await self.auth.require_any_permission(
            request,
            [RECIPE_MANAGE, INVENTORY_MAN, ORDER_PROCESS, REPORT_VIEW],
        )
        return self.service.list_recipes(menu_item_id=menu_item_id, active_only=active_only)

    @get(
        "/{recipe_id}",
        response_model=RecipeResponse,
        summary="Get BOM Version (UC-020)",
    )
    async def get_recipe(self, recipe_id: str, request: Request) -> RecipeResponse:
        """Retrieve a specific BOM version."""
        await self.auth.require_any_permission(
            request,
            [RECIPE_MANAGE, INVENTORY_MAN, ORDER_PROCESS, REPORT_VIEW],
        )
        recipe = self.service.get_by_id(recipe_id)
        if recipe is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "RECIPE_NOT_FOUND", "message": "Recipe not found"},
            )
        return recipe

    @post(
        "",
        response_model=RecipeResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Create New BOM Version (UC-020)",
    )
    async def create_recipe(
        self,
        body: RecipeCreateRequest,
        request: Request,
    ) -> RecipeResponse:
        """Verify dish via Restaurant Service and publish next active BOM version."""
        await self.auth.require_permission(request, RECIPE_MANAGE)
        request_id = getattr(request.state, "request_id", None)
        return await self.service.create(
            body,
            cookies=dict(request.cookies),
            request_id=str(request_id) if request_id is not None else None,
        )

    @delete(
        "/{recipe_id}",
        status_code=status.HTTP_204_NO_CONTENT,
        summary="Soft Delete BOM Version (UC-020)",
    )
    async def delete_recipe(self, recipe_id: str, request: Request) -> None:
        """Soft-delete a BOM version."""
        await self.auth.require_permission(request, RECIPE_MANAGE)
        self.service.soft_delete(recipe_id)
