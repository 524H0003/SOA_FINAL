"""RestaurantClient validating sessions, dishes, prices, and VAT rates via BaseClient."""

from decimal import Decimal

import httpx
from fastapi import HTTPException, status
from shared.clients.base import BaseClient

from app.clients.menu_item_detail import MenuItemDetail
from app.clients.table_session_summary import TableSessionSummary
from app.clients.tax_config_summary import TaxConfigSummary
from app.core.config import settings


class RestaurantClient(BaseClient[MenuItemDetail]):
    """HTTP client querying Restaurant Service for UC-012, UC-013, and UC-014."""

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

    async def get_open_session_by_qr(
        self,
        qr_token: str,
        *,
        request_id: str | None = None,
    ) -> TableSessionSummary:
        """Resolve an active OPEN table session from an anti-IDOR qr_token."""
        response = await self.get(
            "/api/v1/table-sessions",
            params={"qr_token": qr_token},
            request_id=request_id,
        )
        try:
            response.raise_for_status()
        except httpx.HTTPStatusError as exc:
            raise self._translate_http_error(exc) from exc
        raw: object = response.json()
        if not isinstance(raw, list) or not raw:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={
                    "code": "INVALID_SESSION_QR",
                    "message": "Table session QR token is invalid or closed",
                },
            )
        session = TableSessionSummary.model_validate(raw[0])
        if session.status.upper() != "OPEN":
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={"code": "SESSION_CLOSED", "message": "Table session is closed"},
            )
        return session

    async def get_session_by_id(
        self,
        session_id: str,
        *,
        cookies: dict[str, str] | None = None,
        request_id: str | None = None,
    ) -> TableSessionSummary:
        """Verify an open table session by UUID for staff-assisted ordering."""
        response = await self.get(
            f"/api/v1/table-sessions/{session_id}",
            cookies=cookies,
            request_id=request_id,
        )
        if response.status_code == status.HTTP_404_NOT_FOUND:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "SESSION_NOT_FOUND", "message": "Table session not found"},
            )
        try:
            response.raise_for_status()
        except httpx.HTTPStatusError as exc:
            raise self._translate_http_error(exc) from exc
        return TableSessionSummary.model_validate(response.json())

    async def get_menu_item(
        self,
        menu_item_id: str,
        *,
        request_id: str | None = None,
    ) -> MenuItemDetail:
        """Fetch current dish price, station, availability, and modifiers."""
        response = await self.get(
            f"/api/v1/menu-items/{menu_item_id}",
            request_id=request_id,
        )
        if response.status_code == status.HTTP_404_NOT_FOUND:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "MENU_ITEM_NOT_FOUND", "message": "Menu item not found"},
            )
        try:
            response.raise_for_status()
        except httpx.HTTPStatusError as exc:
            raise self._translate_http_error(exc) from exc
        return MenuItemDetail.model_validate(response.json())

    async def get_branch_tax_rate(
        self,
        branch_id: str,
        *,
        request_id: str | None = None,
    ) -> Decimal:
        """Return effective VAT tax rate for a branch, defaulting to 8% if unset."""
        response = await self.get(
            "/api/v1/tax-configs",
            params={"branch_id": branch_id},
            request_id=request_id,
        )
        try:
            response.raise_for_status()
        except httpx.HTTPStatusError as exc:
            raise self._translate_http_error(exc) from exc
        raw: object = response.json()
        if not isinstance(raw, list) or not raw:
            return Decimal("0.0800")
        return TaxConfigSummary.model_validate(raw[0]).tax_rate


def get_restaurant_client() -> RestaurantClient:
    """Dependency factory returning a RestaurantClient instance."""
    return RestaurantClient()
