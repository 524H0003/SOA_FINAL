"""Unit tests for DiscountCalculator and peer BaseClient adapters."""

from datetime import UTC, date, datetime, timedelta
from decimal import Decimal

import httpx
import pytest
from fastapi import HTTPException

from app.clients.inventory_client import InventoryClient
from app.clients.order_client import OrderClient
from app.clients.payment_client import PaymentClient
from app.models.campaign import Campaign
from app.models.discount_type import DiscountType
from app.services.voucher_hold.discount_calculator import DiscountCalculator


@pytest.mark.unit
def test_discount_calculator_percent_cap_fixed_and_vn_timezone() -> None:
    """Verify PERCENT cap, FIXED subtotal clamp, zero floor, and UTC+7 date conversion."""
    now = datetime.now(UTC)
    pct = Campaign(
        code="PCT20",
        name="20% capped at 30k",
        discount_type=DiscountType.PERCENT,
        discount_value=Decimal("20.00"),
        max_discount=Decimal("30000.00"),
        min_order_amount=Decimal("0.00"),
        starts_at=now - timedelta(days=1),
        ends_at=now + timedelta(days=1),
    )
    assert DiscountCalculator.calculate_discount(pct, Decimal("200000.00")) == Decimal("30000.00")
    assert DiscountCalculator.calculate_discount(pct, Decimal("100000.00")) == Decimal("20000.00")
    assert DiscountCalculator.calculate_discount(pct, Decimal("0.00")) == Decimal("0.00")

    fixed = Campaign(
        code="FIX80K",
        name="80k off",
        discount_type=DiscountType.FIXED_AMOUNT,
        discount_value=Decimal("80000.00"),
        max_discount=None,
        min_order_amount=Decimal("0.00"),
        starts_at=now - timedelta(days=1),
        ends_at=now + timedelta(days=1),
    )
    assert DiscountCalculator.calculate_discount(fixed, Decimal("50000.00")) == Decimal("50000.00")

    # 2026-05-01 18:00 UTC is 2026-05-02 01:00 Asia/Ho_Chi_Minh (UTC+7)
    naive_utc = datetime(2026, 5, 1, 18, 0, 0)
    assert DiscountCalculator.to_vn_date(naive_utc) == date(2026, 5, 2)


@pytest.mark.unit
@pytest.mark.asyncio
async def test_peer_clients_parse_and_translate_errors() -> None:
    """Verify OrderClient, InventoryClient, and PaymentClient list parsing and HTTP error paths."""

    def order_transport(req: httpx.Request) -> httpx.Response:
        if req.url.params.get("branch_id") == "bad":
            return httpx.Response(503, json={"detail": "down"})
        return httpx.Response(200, json={"unexpected": True})

    def inv_transport(req: httpx.Request) -> httpx.Response:
        if req.url.path == "/api/v1/recipes":
            return httpx.Response(500, json={"detail": "err"})
        return httpx.Response(200, json={"not_a_list": True})

    def pay_transport(req: httpx.Request) -> httpx.Response:
        if req.url.path == "/api/v1/payments/tips":
            return httpx.Response(
                200,
                json=[
                    {
                        "id": "t1",
                        "branch_id": "b1",
                        "amount": "15000.00",
                        "recorded_at": "2026-05-02T03:00:00Z",
                    }
                ],
            )
        return httpx.Response(
            200,
            json=[
                {
                    "id": "p1",
                    "order_id": "o1",
                    "amount": "200000.00",
                    "tip_amount": "0.00",
                    "status": "SUCCEEDED",
                    "created_at": "2026-05-02T03:00:00Z",
                }
            ],
        )

    async with (
        httpx.AsyncClient(transport=httpx.MockTransport(order_transport)) as o_http,
        httpx.AsyncClient(transport=httpx.MockTransport(inv_transport)) as i_http,
        httpx.AsyncClient(transport=httpx.MockTransport(pay_transport)) as p_http,
    ):
        oc = OrderClient(base_url="http://order-service", client=o_http)
        assert await oc.get_completed_orders("b1") == []
        with pytest.raises(HTTPException):
            await oc.get_completed_orders("bad")

        ic = InventoryClient(base_url="http://inventory-service", client=i_http)
        assert await ic.get_ingredient_prices("b1") == []
        with pytest.raises(HTTPException):
            await ic.get_active_recipes()

        pc = PaymentClient(base_url="http://payment-service", client=p_http)
        txs = await pc.get_succeeded_transactions(
            "b1",
            from_date=date(2026, 5, 1),
            to_date=date(2026, 5, 2),
        )
        assert len(txs) == 1
        tips = await pc.get_tip_records(
            "b1",
            from_date=date(2026, 5, 1),
            to_date=date(2026, 5, 2),
        )
        assert len(tips) == 1 and tips[0].amount == Decimal("15000.00")
