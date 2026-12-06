"""Isolated unit tests for schemas, state machine, AuthGuard, and peer HTTP clients."""

from decimal import Decimal

import httpx
import pytest
from fastapi import HTTPException
from pydantic import ValidationError
from shared.clients.user_auth_client import UserAuthClient
from shared.security.bitmask import MENU_MANAGE, ORDER_CREATE, ROLE_BITMASKS
from shared.security.user_claims import UserClaims
from starlette.requests import Request

from app.clients.order_client import OrderClient
from app.clients.payment_client import PaymentClient
from app.core.auth_guard import AuthGuard
from app.core.media_url import format_media_url, resolve_image_key
from app.models.kitchen_station import KitchenStation
from app.models.menu_item_state import MenuItemState
from app.schemas.branch.branch_create_request import BranchCreateRequest
from app.schemas.menu_item.menu_item_create_request import MenuItemCreateRequest
from app.schemas.review.review_create_request import ReviewCreateRequest
from app.schemas.table.table_create_request import TableCreateRequest
from app.schemas.tax_config.tax_config_create_request import TaxConfigCreateRequest
from app.services.menu_item.menu_item_service import MenuItemService
from tests.mock_service_state import MockServiceState


def _make_request(cookie_value: str | None = None) -> Request:
    """Build a minimal Starlette Request with optional Cookie header."""
    headers: list[tuple[bytes, bytes]] = []
    if cookie_value is not None:
        headers.append((b"cookie", cookie_value.encode("latin-1")))
    scope: dict[str, object] = {
        "type": "http",
        "method": "GET",
        "path": "/test",
        "headers": headers,
        "query_string": b"",
    }
    return Request(scope)


@pytest.mark.unit
def test_request_schemas_forbid_extra_and_enforce_bounds() -> None:
    """Validate extra='forbid' and numeric constraints across input schemas."""
    with pytest.raises(ValidationError):
        BranchCreateRequest.model_validate(
            {
                "restaurant_id": "r1",
                "name": "B1",
                "address": "Addr",
                "phone": "12345678",
                "unexpected": True,
            }
        )
    with pytest.raises(ValidationError):
        MenuItemCreateRequest(
            category_id="c1",
            name="Dish",
            station=KitchenStation.HOT_POT,
            price=Decimal("-1.00"),
            prep_time_minutes=5,
        )
    with pytest.raises(ValidationError):
        ReviewCreateRequest(branch_id="b1", rating=6, topic="Food")
    with pytest.raises(ValidationError):
        TableCreateRequest(branch_id="b1", table_number="T1", capacity=0)
    with pytest.raises(ValidationError):
        TaxConfigCreateRequest(branch_id="b1", tax_rate=Decimal("1.5000"))


@pytest.mark.unit
def test_media_url_helpers() -> None:
    """Verify media key precedence and public Imgproxy URL generation."""
    assert resolve_image_key("menu_items/2026/01/a.jpg", "legacy-url") == (
        "menu_items/2026/01/a.jpg"
    )
    assert resolve_image_key(None, "legacy-url") == "legacy-url"
    assert resolve_image_key(None, None) is None
    assert format_media_url(None, "http://localhost/media", "restaurant-media") is None
    assert format_media_url("  ", "http://localhost/media", "restaurant-media") is None
    assert format_media_url(
        "menu_items/2026/01/a.jpg",
        "http://localhost/media/",
        "restaurant-media",
    ) == ("http://localhost/media/insecure/plain/s3://restaurant-media/menu_items/2026/01/a.jpg")
    assert (
        format_media_url(
            "https://cdn.example.test/a.jpg",
            "http://localhost/media",
            "restaurant-media",
        )
        == "https://cdn.example.test/a.jpg"
    )


@pytest.mark.unit
def test_menu_item_state_transition_rules() -> None:
    """Validate menu-item-state.puml transitions including ARCHIVED terminal guard."""
    validate = MenuItemService._validate_state_transition
    validate(MenuItemState.DRAFT, MenuItemState.AVAILABLE)
    validate(MenuItemState.AVAILABLE, MenuItemState.UNAVAILABLE)
    validate(MenuItemState.UNAVAILABLE, MenuItemState.AVAILABLE)
    validate(MenuItemState.AVAILABLE, MenuItemState.ARCHIVED)
    validate(MenuItemState.AVAILABLE, MenuItemState.AVAILABLE)

    with pytest.raises(HTTPException) as exc:
        validate(MenuItemState.ARCHIVED, MenuItemState.AVAILABLE)
    assert exc.value.status_code == 409

    with pytest.raises(HTTPException) as exc2:
        validate(MenuItemState.DRAFT, MenuItemState.UNAVAILABLE)
    assert exc2.value.status_code == 409


@pytest.mark.unit
@pytest.mark.asyncio
async def test_auth_guard_checks_cookies_rbac_and_branch_scope() -> None:
    """Verify AuthGuard enforces 401 missing cookie, 403 RBAC, and BR-004 branch scope."""
    state = MockServiceState()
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
        branch_id="b-1",
    )
    async with httpx.AsyncClient(
        base_url="http://auth.test",
        transport=state.auth_transport(),
    ) as http_client:
        guard = AuthGuard(UserAuthClient(base_url="http://auth.test", client=http_client))

        with pytest.raises(HTTPException) as missing:
            await guard.verify(_make_request(None))
        assert missing.value.status_code == 401

        with pytest.raises(HTTPException) as denied:
            await guard.require_permission(_make_request("access_token=cust"), MENU_MANAGE)
        assert denied.value.status_code == 403

        with pytest.raises(HTTPException) as denied_any:
            await guard.require_any_permission(
                _make_request("access_token=cust"),
                [MENU_MANAGE, ORDER_CREATE],
            )
        assert denied_any.value.status_code == 403

        claims = await guard.require_any_permission(
            _make_request("access_token=mgr"),
            [MENU_MANAGE, ORDER_CREATE],
        )
        assert isinstance(claims, UserClaims)
        guard.enforce_branch_scope(claims, "b-1")
        with pytest.raises(HTTPException) as cross_branch:
            guard.enforce_branch_scope(claims, "b-2")
        assert cross_branch.value.status_code == 403


@pytest.mark.unit
@pytest.mark.asyncio
async def test_order_client_handles_lists_non_lists_and_errors() -> None:
    """Test OrderClient get_session_orders and has_active_branch_orders across edge cases."""

    def _ok_handler(request: httpx.Request) -> httpx.Response:
        if request.url.params.get("session_id") == "s-nonlist":
            return httpx.Response(200, json={"unexpected": True})
        if request.url.params.get("session_id") == "s-1":
            return httpx.Response(200, json=[{"id": "o1", "status": "PREPARING"}])
        if request.url.params.get("branch_id") == "b-active":
            return httpx.Response(
                200,
                json=[{"id": "o1", "status": "COMPLETED"}, {"id": "o2", "status": "CONFIRMED"}],
            )
        if request.url.params.get("branch_id") == "b-done":
            return httpx.Response(
                200,
                json=[{"id": "o1", "status": "COMPLETED"}, {"id": "o2", "status": "CANCELLED"}],
            )
        if request.url.params.get("branch_id") == "b-nonlist":
            return httpx.Response(200, json={"bad": 1})
        return httpx.Response(503, json={"detail": "down"})

    async with httpx.AsyncClient(
        base_url="http://order.test",
        transport=httpx.MockTransport(_ok_handler),
    ) as http_client:
        client = OrderClient(base_url="http://order.test", client=http_client)
        orders = await client.get_session_orders("s-1")
        assert len(orders) == 1
        assert orders[0].status == "PREPARING"
        assert await client.get_session_orders("s-nonlist") == []
        assert await client.has_active_branch_orders("b-active") is True
        assert await client.has_active_branch_orders("b-done") is False
        assert await client.has_active_branch_orders("b-nonlist") is False

        with pytest.raises(HTTPException) as err1:
            await client.get_session_orders("s-err")
        assert err1.value.status_code in (502, 503)

        with pytest.raises(HTTPException) as err2:
            await client.has_active_branch_orders("b-err")
        assert err2.value.status_code in (502, 503)


@pytest.mark.unit
@pytest.mark.asyncio
async def test_payment_client_settlement_rules_and_errors() -> None:
    """Test PaymentClient is_order_settled across SUCCEEDED, pending, reconciling, and error."""

    def _handler(request: httpx.Request) -> httpx.Response:
        oid = request.url.params.get("order_id")
        if oid == "o-paid":
            return httpx.Response(200, json=[{"id": "p1", "order_id": oid, "status": "SUCCEEDED"}])
        if oid == "o-pending":
            return httpx.Response(
                200,
                json=[
                    {"id": "p1", "order_id": oid, "status": "SUCCEEDED"},
                    {"id": "p2", "order_id": oid, "status": "RECONCILING"},
                ],
            )
        if oid == "o-empty":
            return httpx.Response(200, json=[])
        if oid == "o-nonlist":
            return httpx.Response(200, json={"not": "a list"})
        return httpx.Response(500, json={"detail": "boom"})

    async with httpx.AsyncClient(
        base_url="http://payment.test",
        transport=httpx.MockTransport(_handler),
    ) as http_client:
        client = PaymentClient(base_url="http://payment.test", client=http_client)
        assert await client.is_order_settled("o-paid") is True
        assert await client.is_order_settled("o-pending") is False
        assert await client.is_order_settled("o-empty") is False
        assert await client.is_order_settled("o-nonlist") is False

        with pytest.raises(HTTPException) as err:
            await client.is_order_settled("o-err")
        assert err.value.status_code in (502, 503)
