"""RestaurantClient verifying branches (UC-019) and menu items (UC-020) via BaseClient."""

import httpx
from fastapi import HTTPException, status
from shared.clients.base import BaseClient

from app.clients.branch_summary import BranchSummary
from app.clients.menu_item_summary import MenuItemSummary
from app.core.config import settings


class RestaurantClient(BaseClient[BranchSummary]):
    """HTTP client querying Restaurant Service for branch and dish validation."""

    def __init__(
        self,
        base_url: str | None = None,
        *,
        timeout: float = 5.0,
        client: httpx.AsyncClient | None = None,
    ) -> None:
        """Initialize RestaurantClient targeting RESTAURANT_SERVICE_URL."""
        super().__init__(
            base_url=base_url or settings.RESTAURANT_SERVICE_URL,
            timeout=timeout,
            service_name="restaurant-service",
            client=client,
        )

    async def get_branch(
        self,
        branch_id: str,
        *,
        cookies: dict[str, str] | None = None,
        request_id: str | None = None,
    ) -> BranchSummary:
        """Verify a branch exists in Restaurant Service or raise 404."""
        response = await self.get(
            f"/api/v1/branches/{branch_id}",
            cookies=cookies,
            request_id=request_id,
        )
        if response.status_code == status.HTTP_404_NOT_FOUND:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "BRANCH_NOT_FOUND", "message": "Branch not found"},
            )
        try:
            response.raise_for_status()
        except httpx.HTTPStatusError as exc:
            raise self._translate_http_error(exc) from exc
        return BranchSummary.model_validate(response.json())

    async def get_menu_item(
        self,
        menu_item_id: str,
        *,
        cookies: dict[str, str] | None = None,
        request_id: str | None = None,
    ) -> MenuItemSummary:
        """Verify a menu item exists in Restaurant Service or raise 404."""
        response = await self.get(
            f"/api/v1/menu-items/{menu_item_id}",
            cookies=cookies,
            request_id=request_id,
        )
        if response.status_code == status.HTTP_404_NOT_FOUND:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={
                    "code": "MENU_ITEM_NOT_FOUND",
                    "message": "Menu item not found",
                },
            )
        try:
            response.raise_for_status()
        except httpx.HTTPStatusError as exc:
            raise self._translate_http_error(exc) from exc
        return MenuItemSummary.model_validate(response.json())

    async def set_menu_item_availability(
        self,
        menu_item_id: str,
        *,
        is_available: bool,
        cookies: dict[str, str] | None = None,
        request_id: str | None = None,
    ) -> MenuItemSummary | None:
        """Best-effort sync of dish is_available flag to Restaurant Service."""
        try:
            response = await self.patch(
                f"/api/v1/menu-items/{menu_item_id}",
                json={"is_available": is_available},
                cookies=cookies,
                request_id=request_id,
            )
            if response.is_success:
                return MenuItemSummary.model_validate(response.json())
        except httpx.HTTPError:
            return None
        return None


def get_restaurant_client() -> RestaurantClient:
    """Dependency factory returning a RestaurantClient instance."""
    return RestaurantClient()
