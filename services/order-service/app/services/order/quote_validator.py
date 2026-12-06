"""QuoteValidator checking live Restaurant menu pricing and replacement items."""

from decimal import Decimal

from fastapi import HTTPException, status

from app.clients.restaurant_client import RestaurantClient
from app.models.kitchen_station import KitchenStation
from app.models.order_item import OrderItem
from app.schemas.order.requote_item_input import RequoteItemInput
from app.services.order.order_serializer import OrderSerializer

ResolvedItem = tuple[str, str, KitchenStation, str | None, Decimal, int, Decimal, str | None]


class QuoteValidator:
    """Validates cart items and replacement requote items against Restaurant Service."""

    def __init__(self, restaurant_client: RestaurantClient) -> None:
        """Initialize QuoteValidator with a RestaurantClient instance."""
        self.restaurant_client = restaurant_client

    async def validate_cart_items(
        self,
        items: list[OrderItem],
        *,
        request_id: str | None,
    ) -> tuple[Decimal, list[dict[str, object]]]:
        """Verify live menu availability and prices for existing cart items (UC-013)."""
        changed: list[dict[str, str]] = []
        hold_items: list[dict[str, object]] = []
        subtotal = Decimal("0.00")
        for item in items:
            menu_item = await self.restaurant_client.get_menu_item(
                item.menu_item_id,
                request_id=request_id,
            )
            try:
                live_price, factor, _ = OrderSerializer.resolve_item_pricing(
                    menu_item,
                    item.modifier_name,
                )
            except HTTPException:
                changed.append({"item_id": item.id, "reason": "UNAVAILABLE"})
                continue
            if live_price != item.unit_price:
                changed.append(
                    {
                        "item_id": item.id,
                        "reason": "PRICE_CHANGED",
                        "old_price": str(item.unit_price),
                        "new_price": str(live_price),
                    }
                )
                continue
            subtotal += live_price * Decimal(item.quantity)
            hold_items.append(
                {
                    "menu_item_id": item.menu_item_id,
                    "quantity": item.quantity,
                    "quantity_factor": str(factor),
                }
            )
        if changed:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "QUOTE_NEEDS_REFRESH",
                    "message": "One or more dishes changed price or availability",
                    "details": {"changed_items": changed},
                },
            )
        return OrderSerializer.quantize_money(subtotal), hold_items

    async def validate_replacement_items(
        self,
        items: list[RequoteItemInput],
        *,
        request_id: str | None,
    ) -> tuple[list[ResolvedItem], Decimal, list[dict[str, object]]]:
        """Validate replacement dish items against Restaurant Service before holding (UC-014)."""
        resolved: list[ResolvedItem] = []
        hold_items: list[dict[str, object]] = []
        subtotal = Decimal("0.00")
        for req_item in items:
            menu_item = await self.restaurant_client.get_menu_item(
                req_item.menu_item_id,
                request_id=request_id,
            )
            unit_price, factor, station = OrderSerializer.resolve_item_pricing(
                menu_item,
                req_item.modifier_name,
            )
            subtotal += unit_price * Decimal(req_item.quantity)
            resolved.append(
                (
                    menu_item.id,
                    menu_item.name,
                    station,
                    req_item.modifier_name,
                    factor,
                    req_item.quantity,
                    unit_price,
                    req_item.item_note,
                )
            )
            hold_items.append(
                {
                    "menu_item_id": menu_item.id,
                    "quantity": req_item.quantity,
                    "quantity_factor": str(factor),
                }
            )
        return resolved, OrderSerializer.quantize_money(subtotal), hold_items
