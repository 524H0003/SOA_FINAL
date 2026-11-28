"""RestaurantController implementing UC-007 public menu and brand CRUD."""

from fastapi import Depends, HTTPException, Query, Request, status
from fastapi_controllers import delete, get, patch, post, router
from shared.clients.user_auth_client import UserAuthClient
from shared.security.bitmask import MENU_MANAGE
from sqlalchemy.orm import Session

from app.core.auth_guard import AuthGuard, get_user_auth_client
from app.core.database import get_db
from app.schemas.branch.branch_response import BranchResponse
from app.schemas.restaurant.public_menu_response import PublicMenuResponse
from app.schemas.restaurant.restaurant_create_request import RestaurantCreateRequest
from app.schemas.restaurant.restaurant_detail_response import RestaurantDetailResponse
from app.schemas.restaurant.restaurant_response import RestaurantResponse
from app.schemas.restaurant.restaurant_update_request import RestaurantUpdateRequest
from app.services.restaurant.restaurant_service import RestaurantService


@router(prefix="/api/v1/restaurants")
class RestaurantController:
    """Restaurant and public branch menu endpoints (UC-007)."""

    def __init__(
        self,
        db: Session = Depends(get_db),
        auth_client: UserAuthClient = Depends(get_user_auth_client),
    ) -> None:
        """Initialize RestaurantController."""
        self.service = RestaurantService(db)
        self.auth = AuthGuard(auth_client)

    @get("", response_model=list[RestaurantResponse], summary="List Active Restaurants (UC-007)")
    async def list_restaurants(self) -> list[RestaurantResponse]:
        """Publicly list all active restaurants."""
        return [RestaurantResponse.model_validate(r) for r in self.service.list_active()]

    @get(
        "/{restaurant_id}",
        response_model=RestaurantDetailResponse,
        summary="Get Restaurant Detail with Branches (UC-007)",
    )
    async def get_restaurant(self, restaurant_id: str) -> RestaurantDetailResponse:
        """Publicly retrieve a restaurant alongside its branches."""
        restaurant = self.service.get_by_id(restaurant_id)
        if restaurant is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "RESTAURANT_NOT_FOUND", "message": "Restaurant not found"},
            )
        branches = self.service.get_active_branches(restaurant_id)
        return RestaurantDetailResponse(
            id=restaurant.id,
            name=restaurant.name,
            description=restaurant.description,
            is_active=restaurant.is_active,
            created_at=restaurant.created_at,
            updated_at=restaurant.updated_at,
            branches=[BranchResponse.model_validate(b) for b in branches],
        )

    @get(
        "/{restaurant_id}/menu",
        response_model=PublicMenuResponse,
        summary="Get Public Branch Menu (UC-007)",
    )
    async def get_menu(
        self,
        restaurant_id: str,
        branch_id: str = Query(..., min_length=1),
    ) -> PublicMenuResponse:
        """Publicly return categories and available dishes for a serving branch."""
        return self.service.get_public_menu(restaurant_id, branch_id)

    @post(
        "",
        response_model=RestaurantResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Create Restaurant",
    )
    async def create_restaurant(
        self,
        body: RestaurantCreateRequest,
        request: Request,
    ) -> RestaurantResponse:
        """Create a restaurant brand (MENU_MANAGE)."""
        await self.auth.require_permission(request, MENU_MANAGE)
        return RestaurantResponse.model_validate(self.service.create(body))

    @patch(
        "/{restaurant_id}",
        response_model=RestaurantResponse,
        summary="Update Restaurant",
    )
    async def update_restaurant(
        self,
        restaurant_id: str,
        body: RestaurantUpdateRequest,
        request: Request,
    ) -> RestaurantResponse:
        """Partially update a restaurant brand (MENU_MANAGE)."""
        await self.auth.require_permission(request, MENU_MANAGE)
        return RestaurantResponse.model_validate(self.service.update(restaurant_id, body))

    @delete(
        "/{restaurant_id}",
        status_code=status.HTTP_204_NO_CONTENT,
        summary="Soft Delete Restaurant",
    )
    async def delete_restaurant(self, restaurant_id: str, request: Request) -> None:
        """Soft-delete a restaurant brand (MENU_MANAGE)."""
        await self.auth.require_permission(request, MENU_MANAGE)
        self.service.soft_delete(restaurant_id)
