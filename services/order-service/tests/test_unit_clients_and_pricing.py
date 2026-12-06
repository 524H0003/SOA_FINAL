"""Isolated unit tests for schemas, OrderSerializer pricing, AuthGuard, and peer clients."""

from decimal import Decimal

import httpx
import pytest
from fastapi import HTTPException
from pydantic import ValidationError
from shared.clients.user_auth_client import UserAuthClient
from shared.security.bitmask import ORDER_CREATE, ORDER_PROCESS, ROLE_BITMASKS
from starlette.requests import Request

from app.clients.inventory_client import InventoryClient
from app.clients.menu_item_detail import MenuItemDetail
from app.clients.menu_item_modifier_detail import MenuItemModifierDetail
from app.clients.payment_client import PaymentClient
from app.clients.promotion_client import PromotionClient
from app.clients.restaurant_client import RestaurantClient
from app.core.auth_guard import AuthGuard
from app.models.kitchen_station import KitchenStation
from app.schemas.order.order_quote_request import OrderQuoteRequest
from app.schemas.order_item.order_item_create_request import OrderItemCreateRequest
from app.services.order.order_serializer import OrderSerializer
from tests.mock_peer_state import MockPeerState


def _make_request(cookie_header: str | None = None) -> Request:
    """Build a minimal Starlette Request with optional Cookie header."""
    headers: list[tuple[bytes, bytes]] = []
    if cookie_header is not None:
        headers.append((b"cookie", cookie_header.encode("latin-1")))
    scope: dict[str, object] = {
        "type": "http",
        "method": "GET",
        "path": "/unit-test",
        "headers": headers,
        "query_string": b"",
    }
    return Request(scope)


@pytest.mark.unit
def test_schemas_forbid_extra_and_enforce_quantity_bounds() -> None:
    """Validate strict extra='forbid' and positive quantity bounds on Order schemas."""
    with pytest.raises(ValidationError):
        OrderItemCreateRequest.model_validate(
            {"menu_item_id": "d1", "quantity": 1, "unexpected": True}
        )
    with pytest.raises(ValidationError):
        OrderItemCreateRequest(menu_item_id="d1", quantity=0)
    with pytest.raises(ValidationError):
        OrderQuoteRequest.model_validate({"order_id": "o1", "spoof_price": 1})


@pytest.mark.unit
def test_order_serializer_resolves_modifier_pricing_and_rejects_unavailable() -> None:
    """Test OrderSerializer.resolve_item_pricing across valid, unavailable, and bad modifier."""
    dish = MenuItemDetail(
        id="d1",
        name="Mala",
        station="UNKNOWN_STATION",
        price=Decimal("100000.00"),
        state="AVAILABLE",
        is_available=True,
        modifiers=[
            MenuItemModifierDetail(
                name="Large",
                quantity_factor=Decimal("1.50"),
                price_delta=Decimal("25000.00"),
                is_active=True,
            )
        ],
    )
    price, factor, station = OrderSerializer.resolve_item_pricing(dish, "Large")
    assert price == Decimal("125000.00")
    assert factor == Decimal("1.50")
    assert station == KitchenStation.HOT_POT

    with pytest.raises(HTTPException) as bad_mod:
        OrderSerializer.resolve_item_pricing(dish, "NoSuchModifier")
    assert bad_mod.value.status_code == 400

    unavailable = dish.model_copy(update={"is_available": False})
    with pytest.raises(HTTPException) as unavail:
        OrderSerializer.resolve_item_pricing(unavailable, None)
    assert unavail.value.status_code == 400


@pytest.mark.unit
@pytest.mark.asyncio
async def test_auth_guard_checks_cookies_rbac_and_branch_scope() -> None:
    """Verify AuthGuard 401/403 checks and branch isolation."""
    state = MockPeerState()
    state.register_token(
        "cust",
        role_name="CUSTOMER",
        permissions_bitmask=ROLE_BITMASKS["CUSTOMER"],
        branch_id=None,
    )
    state.register_token(
        "kds",
        role_name="KITCHEN_KDS",
        permissions_bitmask=ROLE_BITMASKS["KITCHEN_KDS"],
        branch_id="b1",
    )
    async with httpx.AsyncClient(
        base_url="http://auth.test",
        transport=state.auth_transport(),
    ) as http_client:
        guard = AuthGuard(UserAuthClient(base_url="http://auth.test", client=http_client))
        assert await guard.verify_optional(_make_request(None)) is None
        with pytest.raises(HTTPException) as err401:
            await guard.verify(_make_request(None))
        assert err401.value.status_code == 401

        with pytest.raises(HTTPException) as err403:
            await guard.require_permission(_make_request("access_token=cust"), ORDER_PROCESS)
        assert err403.value.status_code == 403

        with pytest.raises(HTTPException) as err_any:
            await guard.require_any_permission(
                _make_request("access_token=cust"),
                [ORDER_CREATE, ORDER_PROCESS],
            )
        assert err_any.value.status_code == 403

        claims = await guard.require_permission(_make_request("access_token=kds"), ORDER_PROCESS)
        guard.enforce_branch_scope(claims, "b1")
        with pytest.raises(HTTPException) as cross:
            guard.enforce_branch_scope(claims, "b2")
        assert cross.value.status_code == 403


@pytest.mark.unit
@pytest.mark.asyncio
async def test_peer_clients_handle_edge_cases_and_errors() -> None:
    """Verify RestaurantClient, InventoryClient, PaymentClient, and PromotionClient edge cases."""

    def _rest_handler(request: httpx.Request) -> httpx.Response:
        if request.url.path == "/api/v1/table-sessions":
            qr = request.url.params.get("qr_token")
            if qr == "closed":
                return httpx.Response(
                    200,
                    json=[
                        {
                            "id": "s1",
                            "table_id": "t1",
                            "branch_id": "b1",
                            "qr_token": "closed",
                            "status": "CLOSED",
                        }
                    ],
                )
            return httpx.Response(200, json=[])
        if request.url.path == "/api/v1/table-sessions/s-ok":
            return httpx.Response(
                200,
                json={
                    "id": "s-ok",
                    "table_id": "t1",
                    "branch_id": "b1",
                    "qr_token": "q",
                    "status": "OPEN",
                },
            )
        if request.url.path == "/api/v1/table-sessions/s-404":
            return httpx.Response(404, json={"detail": "missing"})
        if request.url.path == "/api/v1/tax-configs":
            bid = request.url.params.get("branch_id", "")
            if bid == "b-default":
                return httpx.Response(200, json=[{"branch_id": "b-default", "tax_rate": "0.0800"}])
            return httpx.Response(200, json=[])
        return httpx.Response(503, json={"detail": "down"})

    async with httpx.AsyncClient(
        base_url="http://restaurant.test",
        transport=httpx.MockTransport(_rest_handler),
    ) as rest_http:
        rc = RestaurantClient(base_url="http://restaurant.test", client=rest_http)
        assert await rc.get_branch_tax_rate("b-default") == Decimal("0.0800")
        assert (await rc.get_session_by_id("s-ok")).id == "s-ok"
        with pytest.raises(HTTPException) as qr404:
            await rc.get_open_session_by_qr("missing")
        assert qr404.value.status_code == 404
        with pytest.raises(HTTPException) as qr409:
            await rc.get_open_session_by_qr("closed")
        assert qr409.value.status_code == 409
        with pytest.raises(HTTPException) as sid404:
            await rc.get_session_by_id("s-404")
        assert sid404.value.status_code == 404

    def _inv_handler(request: httpx.Request) -> httpx.Response:
        if request.method == "GET":
            return httpx.Response(
                200, json=[{"hold_id": "h1", "order_id": "o1", "status": "RESERVED"}]
            )
        return httpx.Response(422, json={"detail": "BOM missing"})

    async with httpx.AsyncClient(
        base_url="http://inv.test",
        transport=httpx.MockTransport(_inv_handler),
    ) as inv_http:
        ic = InventoryClient(base_url="http://inv.test", client=inv_http)
        assert len(await ic.get_order_holds("o1")) == 1
        with pytest.raises(HTTPException) as err422:
            await ic.create_hold(branch_id="b1", order_id="o1", quote_version=1, items=[])
        assert err422.value.status_code == 422

    async with httpx.AsyncClient(
        base_url="http://pay.test",
        transport=httpx.MockTransport(lambda _: httpx.Response(200, json={"not": "list"})),
    ) as pay_http:
        pc = PaymentClient(base_url="http://pay.test", client=pay_http)
        assert await pc.has_blocking_payment("o1") is False

    async with httpx.AsyncClient(
        base_url="http://promo.test",
        transport=httpx.MockTransport(lambda _: httpx.Response(503, json={"detail": "down"})),
    ) as promo_http:
        prc = PromotionClient(base_url="http://promo.test", client=promo_http)
        with pytest.raises(HTTPException) as err503:
            await prc.reserve_voucher(
                voucher_code="X",
                order_id="o1",
                quote_version=1,
                branch_id="b1",
                subtotal=Decimal("100"),
            )
        assert err503.value.status_code in (502, 503)
