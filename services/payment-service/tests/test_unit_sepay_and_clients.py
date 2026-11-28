"""Unit tests for fail-closed SePay verification, PaymentHelper, and peer BaseClients."""

from datetime import date, datetime
from decimal import Decimal

import httpx
import pytest
from fastapi import HTTPException

from app.clients.inventory_client import InventoryClient
from app.clients.order_client import OrderClient
from app.clients.promotion_client import PromotionClient
from app.clients.restaurant_client import RestaurantClient
from app.core.config import settings
from app.schemas.payment.sepay_webhook_payload import SepayWebhookPayload
from app.services.payment.payment_helper import PaymentHelper
from app.services.payment.sepay_service import SepayService


@pytest.mark.unit
def test_sepay_verify_webhook_auth_strictly_fail_closed(monkeypatch: pytest.MonkeyPatch) -> None:
    """Verify webhook auth rejects blank config, missing header, and wrong key (UC-030 4a)."""
    monkeypatch.setattr(settings, "SEPAY_WEBHOOK_API_KEY", "")
    assert SepayService.verify_webhook_auth("Apikey anything") is False
    assert SepayService.verify_webhook_auth(None) is False

    monkeypatch.setattr(settings, "SEPAY_WEBHOOK_API_KEY", "live_secret_123")
    assert SepayService.verify_webhook_auth(None) is False
    assert SepayService.verify_webhook_auth("Bearer live_secret_123") is False
    assert SepayService.verify_webhook_auth("Apikey wrong") is False
    assert SepayService.verify_webhook_auth("Apikey live_secret_123") is True


@pytest.mark.unit
def test_sepay_reference_extraction_and_helper_utilities(monkeypatch: pytest.MonkeyPatch) -> None:
    """Verify LALC reference regex extraction, VietQR URL, and UTC+7 calendar date helper."""
    payload = SepayWebhookPayload(
        id=101,
        gateway="MBBank",
        transactionDate="2026-05-10 12:00:00",
        accountNumber="0123456789",
        content="CK thanh toan lalc12345abcde ban 1",
        transferType="in",
        transferAmount=Decimal("200000"),
    )
    assert SepayService.extract_reference_code(payload) == "LALC12345ABCDE"

    no_ref = payload.model_copy(update={"content": "Random transfer", "description": ""})
    assert SepayService.extract_reference_code(no_ref) is None

    monkeypatch.setattr(settings, "SEPAY_BANK_CODE", "MB")
    monkeypatch.setattr(settings, "SEPAY_ACCOUNT_NUMBER", "999888")
    url = PaymentHelper.build_sepay_qr_url("LALC12345ABCDE", Decimal("250000.00"))
    assert "acc=999888" in url and "amount=250000" in url and "des=LALC12345ABCDE" in url
    assert PaymentHelper.to_vn_date(datetime(2026, 5, 1, 18, 0, 0)) == date(2026, 5, 2)


@pytest.mark.unit
@pytest.mark.asyncio
async def test_peer_clients_error_translation() -> None:
    """Verify OrderClient, RestaurantClient, InventoryClient, and PromotionClient error paths."""

    def err_404(_: httpx.Request) -> httpx.Response:
        return httpx.Response(404, json={"detail": "Not found"})

    def err_409(_: httpx.Request) -> httpx.Response:
        return httpx.Response(409, json={"detail": "Conflict"})

    def err_503(_: httpx.Request) -> httpx.Response:
        return httpx.Response(503, json={"detail": "Unavailable"})

    async with (
        httpx.AsyncClient(transport=httpx.MockTransport(err_404)) as h404,
        httpx.AsyncClient(transport=httpx.MockTransport(err_409)) as h409,
        httpx.AsyncClient(transport=httpx.MockTransport(err_503)) as h503,
    ):
        oc = OrderClient(base_url="http://order-service", client=h404)
        with pytest.raises(HTTPException) as e404:
            await oc.get_order("missing")
        assert e404.value.status_code == 404

        oc_lock = OrderClient(base_url="http://order-service", client=h409)
        with pytest.raises(HTTPException) as e409:
            await oc_lock.lock_for_payment("ord-1", quote_version=2)
        assert e409.value.status_code == 409

        ic = InventoryClient(base_url="http://inventory-service", client=h409)
        with pytest.raises(HTTPException) as ie:
            await ic.protect_hold("h1", order_id="o1")
        assert ie.value.status_code == 409

        pc = PromotionClient(base_url="http://promotion-service", client=h409)
        with pytest.raises(HTTPException) as pe:
            await pc.protect_voucher_hold("vh1")
        assert pe.value.status_code == 409

        rc = RestaurantClient(base_url="http://restaurant-service", client=h503)
        closed, warning = await rc.close_session("s1")
        assert closed is False and warning is not None
