"""AvailabilityController exposing daily_stock_availability endpoints for KDS & Orders."""

from datetime import date

from fastapi import Depends, Query, Request
from fastapi_controllers import get, post, router
from shared.clients.user_auth_client import UserAuthClient
from shared.security.bitmask import (
    INVENTORY_MAN,
    MENU_MANAGE,
    ORDER_CREATE,
    ORDER_PROCESS,
    RECIPE_MANAGE,
)
from sqlalchemy.orm import Session

from app.clients.restaurant_client import RestaurantClient, get_restaurant_client
from app.core.auth_guard import AuthGuard, get_user_auth_client
from app.core.database import get_db
from app.schemas.availability.availability_refresh_request import AvailabilityRefreshRequest
from app.schemas.availability.daily_stock_availability_response import (
    DailyStockAvailabilityResponse,
)
from app.services.availability.availability_service import AvailabilityService


@router(prefix="/api/v1/availability")
class AvailabilityController:
    """Shift dish availability cache synced from Stock and BOM Recipes."""

    def __init__(
        self,
        db: Session = Depends(get_db),
        auth_client: UserAuthClient = Depends(get_user_auth_client),
        restaurant_client: RestaurantClient = Depends(get_restaurant_client),
    ) -> None:
        """Initialize AvailabilityController."""
        self.service = AvailabilityService(db)
        self.restaurant_client = restaurant_client
        self.auth = AuthGuard(auth_client)

    @get(
        "",
        response_model=list[DailyStockAvailabilityResponse],
        summary="List Shift Dish Availability",
    )
    async def list_availability(
        self,
        request: Request,
        branch_id: str | None = Query(None),
        shift_date: date | None = Query(None),
    ) -> list[DailyStockAvailabilityResponse]:
        """Return computed shift dish availability for public menus, KDS, and POS views."""
        if branch_id:
            return [
                DailyStockAvailabilityResponse.model_validate(row)
                for row in self.service.list_availability(branch_id, shift_date=shift_date)
            ]
        claims = await self.auth.require_any_permission(
            request,
            [INVENTORY_MAN, ORDER_PROCESS, ORDER_CREATE, MENU_MANAGE, RECIPE_MANAGE],
        )
        effective_branch = claims.branch_id or ""
        if effective_branch:
            self.auth.enforce_branch_scope(claims, effective_branch)
        return [
            DailyStockAvailabilityResponse.model_validate(row)
            for row in self.service.list_availability(effective_branch, shift_date=shift_date)
        ]

    @post(
        "/refresh",
        response_model=list[DailyStockAvailabilityResponse],
        summary="Refresh Shift Dish Availability & Sync Menu",
    )
    async def refresh_availability(
        self,
        body: AvailabilityRefreshRequest,
        request: Request,
    ) -> list[DailyStockAvailabilityResponse]:
        """Recompute daily_stock_availability from active BOMs and sync depleted dishes."""
        claims = await self.auth.require_any_permission(
            request,
            [INVENTORY_MAN, ORDER_PROCESS, MENU_MANAGE, RECIPE_MANAGE],
        )
        self.auth.enforce_branch_scope(claims, body.branch_id)
        updated, depleted = self.service.refresh_branch(
            body.branch_id,
            shift_date=body.shift_date,
        )
        if body.sync_menu and depleted:
            request_id = getattr(request.state, "request_id", None)
            cookies = dict(request.cookies)
            for row in depleted:
                await self.restaurant_client.set_menu_item_availability(
                    row.menu_item_id,
                    is_available=False,
                    cookies=cookies,
                    request_id=str(request_id) if request_id is not None else None,
                )
        return [DailyStockAvailabilityResponse.model_validate(row) for row in updated]
