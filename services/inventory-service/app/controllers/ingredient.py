"""IngredientController implementing UC-018 ingredient CRUD and UC-037 price management."""

from fastapi import Depends, HTTPException, Query, Request, status
from fastapi_controllers import delete, get, patch, post, router
from shared.clients.user_auth_client import UserAuthClient
from shared.security.bitmask import (
    INVENTORY_MAN,
    INVENTORY_PRICE_WRITE,
    ORDER_PROCESS,
    RECIPE_MANAGE,
    REPORT_VIEW,
    SHELF_LIFE_CONFIG,
)
from sqlalchemy.orm import Session

from app.core.auth_guard import AuthGuard, get_user_auth_client
from app.core.database import get_db
from app.schemas.ingredient.ingredient_create_request import IngredientCreateRequest
from app.schemas.ingredient.ingredient_price_entry_response import (
    IngredientPriceEntryResponse,
)
from app.schemas.ingredient.ingredient_price_update_request import (
    IngredientPriceUpdateRequest,
)
from app.schemas.ingredient.ingredient_response import IngredientResponse
from app.schemas.ingredient.ingredient_update_request import IngredientUpdateRequest
from app.services.ingredient.ingredient_service import IngredientService


@router(prefix="/api/v1/ingredients")
class IngredientController:
    """Ingredient catalog and unit-cost audit endpoints (UC-018, UC-037)."""

    def __init__(
        self,
        db: Session = Depends(get_db),
        auth_client: UserAuthClient = Depends(get_user_auth_client),
    ) -> None:
        """Initialize IngredientController."""
        self.service = IngredientService(db)
        self.auth = AuthGuard(auth_client)

    @get(
        "/prices",
        response_model=list[IngredientPriceEntryResponse],
        summary="List Ingredient Price List and History (UC-037)",
    )
    async def list_prices(
        self,
        request: Request,
        branch_id: str | None = Query(None),
    ) -> list[IngredientPriceEntryResponse]:
        """Return ingredient unit prices and price history (MANAGER read-only / IT_ADMIN)."""
        claims = await self.auth.require_any_permission(
            request,
            [INVENTORY_MAN, INVENTORY_PRICE_WRITE, REPORT_VIEW],
        )
        effective_branch = branch_id or claims.branch_id
        if effective_branch is not None:
            self.auth.enforce_branch_scope(claims, effective_branch)
        return self.service.list_prices(branch_id=effective_branch)

    @get("", response_model=list[IngredientResponse], summary="List Ingredients (UC-018)")
    async def list_ingredients(
        self,
        request: Request,
        category: str | None = Query(None),
        q: str | None = Query(None),
    ) -> list[IngredientResponse]:
        """List non-deleted catalog ingredients."""
        await self.auth.require_any_permission(
            request,
            [
                INVENTORY_MAN,
                INVENTORY_PRICE_WRITE,
                ORDER_PROCESS,
                RECIPE_MANAGE,
                REPORT_VIEW,
                SHELF_LIFE_CONFIG,
            ],
        )
        return [
            IngredientResponse.model_validate(i)
            for i in self.service.list_ingredients(category=category, keyword=q)
        ]

    @get(
        "/{ingredient_id}",
        response_model=IngredientResponse,
        summary="Get Ingredient (UC-018)",
    )
    async def get_ingredient(self, ingredient_id: str, request: Request) -> IngredientResponse:
        """Retrieve a catalog ingredient by UUID."""
        await self.auth.require_any_permission(
            request,
            [
                INVENTORY_MAN,
                INVENTORY_PRICE_WRITE,
                ORDER_PROCESS,
                RECIPE_MANAGE,
                REPORT_VIEW,
                SHELF_LIFE_CONFIG,
            ],
        )
        ingredient = self.service.get_by_id(ingredient_id)
        if ingredient is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={
                    "code": "INGREDIENT_NOT_FOUND",
                    "message": "Ingredient not found",
                },
            )
        return IngredientResponse.model_validate(ingredient)

    @post(
        "",
        response_model=IngredientResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Create Ingredient with Opening Stock (UC-018)",
    )
    async def create_ingredient(
        self,
        body: IngredientCreateRequest,
        request: Request,
    ) -> IngredientResponse:
        """Create ingredient, enforce expiry date on opening stock, bind default warehouse."""
        claims = await self.auth.require_permission(request, INVENTORY_MAN)
        self.auth.enforce_branch_scope(claims, body.branch_id)
        return IngredientResponse.model_validate(self.service.create(body, actor_id=claims.sub))

    @patch(
        "/{ingredient_id}",
        response_model=IngredientResponse,
        summary="Update Ingredient Metadata (UC-018)",
    )
    async def update_ingredient(
        self,
        ingredient_id: str,
        body: IngredientUpdateRequest,
        request: Request,
    ) -> IngredientResponse:
        """Update non-price ingredient fields (INVENTORY_MAN)."""
        await self.auth.require_permission(request, INVENTORY_MAN)
        return IngredientResponse.model_validate(self.service.update(ingredient_id, body))

    @patch(
        "/{ingredient_id}/price",
        response_model=IngredientPriceEntryResponse,
        summary="Update Ingredient Unit Cost with History (UC-037)",
    )
    async def update_ingredient_price(
        self,
        ingredient_id: str,
        body: IngredientPriceUpdateRequest,
        request: Request,
    ) -> IngredientPriceEntryResponse:
        """Update unit_cost and log IngredientPriceHistory (INVENTORY_PRICE_WRITE)."""
        claims = await self.auth.require_permission(request, INVENTORY_PRICE_WRITE)
        return self.service.update_price(ingredient_id, body.unit_cost, updated_by=claims.sub)

    @delete(
        "/{ingredient_id}",
        status_code=status.HTTP_204_NO_CONTENT,
        summary="Soft Delete Ingredient (UC-018)",
    )
    async def delete_ingredient(self, ingredient_id: str, request: Request) -> None:
        """Soft-delete ingredient preserving BOM and stock ledger history (BR-017)."""
        await self.auth.require_permission(request, INVENTORY_MAN)
        self.service.soft_delete(ingredient_id)
