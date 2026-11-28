"""InventoryClient querying ingredient prices and active BOMs for UC-041."""

import httpx
from shared.clients.base import BaseClient

from app.clients.ingredient_price_summary import IngredientPriceSummary
from app.clients.recipe_bom_summary import RecipeBomSummary
from app.core.config import settings


class InventoryClient(BaseClient[IngredientPriceSummary]):
    """Read-only HTTP client fetching ingredient prices and active BOM recipes."""

    def __init__(
        self,
        base_url: str | None = None,
        *,
        timeout: float = 5.0,
        client: httpx.AsyncClient | None = None,
    ) -> None:
        """Initialize InventoryClient targeting INVENTORY_SERVICE_URL."""
        super().__init__(
            base_url=base_url or settings.INVENTORY_SERVICE_URL,
            timeout=timeout,
            service_name="inventory-service",
            client=client,
        )

    async def get_ingredient_prices(
        self,
        branch_id: str,
        *,
        cookies: dict[str, str] | None = None,
        request_id: str | None = None,
    ) -> list[IngredientPriceSummary]:
        """Fetch current ingredient unit costs from Inventory Service (UC-041)."""
        response = await self.get(
            "/api/v1/ingredients/prices",
            params={"branch_id": branch_id},
            cookies=cookies,
            request_id=request_id,
        )
        try:
            response.raise_for_status()
        except httpx.HTTPStatusError as exc:
            raise self._translate_http_error(exc) from exc
        raw: object = response.json()
        if not isinstance(raw, list):
            return []
        return [IngredientPriceSummary.model_validate(item) for item in raw]

    async def get_active_recipes(
        self,
        *,
        cookies: dict[str, str] | None = None,
        request_id: str | None = None,
    ) -> list[RecipeBomSummary]:
        """Fetch active dish BOM recipes from Inventory Service (UC-041)."""
        response = await self.get(
            "/api/v1/recipes",
            params={"active_only": "true"},
            cookies=cookies,
            request_id=request_id,
        )
        try:
            response.raise_for_status()
        except httpx.HTTPStatusError as exc:
            raise self._translate_http_error(exc) from exc
        raw: object = response.json()
        if not isinstance(raw, list):
            return []
        return [RecipeBomSummary.model_validate(item) for item in raw]


def get_inventory_client() -> InventoryClient:
    """Dependency factory returning an InventoryClient instance."""
    return InventoryClient()
