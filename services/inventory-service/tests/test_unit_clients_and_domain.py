"""Isolated unit tests for schemas, unit conversion, AuthGuard, and peer HTTP clients."""

from decimal import Decimal

import httpx
import pytest
from fastapi import HTTPException
from pydantic import ValidationError
from shared.clients.user_auth_client import UserAuthClient
from shared.security.bitmask import INVENTORY_MAN, INVENTORY_PRICE_WRITE, ROLE_BITMASKS
from starlette.requests import Request

from app.clients.payment_client import PaymentClient
from app.clients.restaurant_client import RestaurantClient
from app.core.auth_guard import AuthGuard
from app.schemas.ingredient.ingredient_create_request import IngredientCreateRequest
from app.schemas.procurement.purchase_order_line_input import PurchaseOrderLineInput
from app.schemas.shelf_life.shelf_life_rule_upsert_request import (
    ShelfLifeRuleUpsertRequest,
)
from app.schemas.waste.waste_disposal_create_request import WasteDisposalCreateRequest
from app.services.recipe.recipe_service import convert_quantity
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
def test_schemas_forbid_extra_fields_and_negative_values() -> None:
    """Validate strict schema bounds across UC-018, UC-038, UC-039, UC-042 inputs."""
    with pytest.raises(ValidationError):
        IngredientCreateRequest.model_validate(
            {"branch_id": "b1", "name": "Salt", "unit": "kg", "unexpected": 1}
        )
    with pytest.raises(ValidationError):
        ShelfLifeRuleUpsertRequest(ingredient_id="i1", shelf_life_hours=0)
    with pytest.raises(ValidationError):
        WasteDisposalCreateRequest(
            branch_id="b1",
            ingredient_id="i1",
            quantity=Decimal("0"),
            reason_category="SPOILED",
        )
    with pytest.raises(ValidationError):
        PurchaseOrderLineInput(
            ingredient_id="i1",
            unit="kg",
            ordered_qty=Decimal("1"),
            unit_cost=Decimal("-5"),
        )


@pytest.mark.unit
def test_convert_quantity_handles_compatible_and_incompatible_units() -> None:
    """Verify g<->kg and ml<->l conversion and 400 error on incompatible units."""
    assert convert_quantity(Decimal("500"), "g", "kg") == Decimal("0.5")
    assert convert_quantity(Decimal("1.5"), "l", "ml") == Decimal("1500")
    assert convert_quantity(Decimal("3"), "pcs", "pcs") == Decimal("3")

    with pytest.raises(HTTPException) as exc:
        convert_quantity(Decimal("10"), "kg", "ml")
    assert exc.value.status_code == 400


@pytest.mark.unit
@pytest.mark.asyncio
async def test_auth_guard_enforces_cookies_rbac_and_branch_scope() -> None:
    """Verify AuthGuard 401/403 behaviors and HQ vs branch-bound staff isolation."""
    state = MockPeerState()
    state.register_token(
        "cust",
        role_name="CUSTOMER",
        permissions_bitmask=ROLE_BITMASKS["CUSTOMER"],
        branch_id=None,
    )
    state.register_token(
        "mgr",
        role_name="MANAGER",
        permissions_bitmask=ROLE_BITMASKS["MANAGER"],
        branch_id="b1",
    )
    async with httpx.AsyncClient(
        base_url="http://auth.test",
        transport=state.auth_transport(),
    ) as http_client:
        guard = AuthGuard(UserAuthClient(base_url="http://auth.test", client=http_client))
        with pytest.raises(HTTPException) as unauth:
            await guard.verify(_make_request(None))
        assert unauth.value.status_code == 401

        with pytest.raises(HTTPException) as no_perm:
            await guard.require_permission(_make_request("access_token=cust"), INVENTORY_MAN)
        assert no_perm.value.status_code == 403

        with pytest.raises(HTTPException) as no_any:
            await guard.require_any_permission(
                _make_request("access_token=cust"),
                [INVENTORY_MAN, INVENTORY_PRICE_WRITE],
            )
        assert no_any.value.status_code == 403

        claims = await guard.require_permission(_make_request("access_token=mgr"), INVENTORY_MAN)
        guard.enforce_branch_scope(claims, "b1")
        with pytest.raises(HTTPException) as wrong_branch:
            guard.enforce_branch_scope(claims, "b2")
        assert wrong_branch.value.status_code == 403


@pytest.mark.unit
@pytest.mark.asyncio
async def test_restaurant_client_validates_branches_and_menu_items() -> None:
    """Verify RestaurantClient returns DTOs on 200, raises 404 on missing, translates 500."""

    def _handler(request: httpx.Request) -> httpx.Response:
        if request.url.path == "/api/v1/branches/b1":
            return httpx.Response(
                200,
                json={
                    "id": "b1",
                    "restaurant_id": "r1",
                    "name": "D1",
                    "is_serving": True,
                },
            )
        if request.url.path == "/api/v1/branches/missing":
            return httpx.Response(404, json={"detail": "not found"})
        if request.url.path == "/api/v1/menu-items/d1":
            return httpx.Response(200, json={"id": "d1", "name": "Mala", "price": "100"})
        if request.url.path == "/api/v1/menu-items/missing":
            return httpx.Response(404, json={"detail": "not found"})
        return httpx.Response(503, json={"detail": "down"})

    async with httpx.AsyncClient(
        base_url="http://restaurant.test",
        transport=httpx.MockTransport(_handler),
    ) as http_client:
        client = RestaurantClient(base_url="http://restaurant.test", client=http_client)
        assert (await client.get_branch("b1")).name == "D1"
        assert (await client.get_menu_item("d1")).name == "Mala"

        with pytest.raises(HTTPException) as b404:
            await client.get_branch("missing")
        assert b404.value.status_code == 404

        with pytest.raises(HTTPException) as d404:
            await client.get_menu_item("missing")
        assert d404.value.status_code == 404

        with pytest.raises(HTTPException) as b503:
            await client.get_branch("err")
        assert b503.value.status_code in (502, 503)

        with pytest.raises(HTTPException) as d503:
            await client.get_menu_item("err")
        assert d503.value.status_code in (502, 503)


@pytest.mark.unit
@pytest.mark.asyncio
async def test_payment_client_detects_unclear_payments_and_errors() -> None:
    """Verify PaymentClient identifies PAYMENT_PENDING/RECONCILING vs settled/empty/error."""

    def _handler(request: httpx.Request) -> httpx.Response:
        oid = request.url.params.get("order_id")
        if oid == "o-unclear":
            return httpx.Response(
                200, json=[{"id": "p1", "order_id": oid, "status": "RECONCILING"}]
            )
        if oid == "o-paid":
            return httpx.Response(200, json=[{"id": "p1", "order_id": oid, "status": "SUCCEEDED"}])
        if oid == "o-nonlist":
            return httpx.Response(200, json={"bad": True})
        return httpx.Response(500, json={"detail": "boom"})

    async with httpx.AsyncClient(
        base_url="http://payment.test",
        transport=httpx.MockTransport(_handler),
    ) as http_client:
        client = PaymentClient(base_url="http://payment.test", client=http_client)
        assert await client.is_payment_unclear("o-unclear") is True
        assert await client.is_payment_unclear("o-paid") is False
        assert await client.is_payment_unclear("o-nonlist") is False

        with pytest.raises(HTTPException) as err:
            await client.is_payment_unclear("o-err")
        assert err.value.status_code in (502, 503)
