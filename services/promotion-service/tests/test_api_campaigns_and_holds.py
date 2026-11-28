"""Integration tests for /health, /metrics, UC-034 campaigns, UC-035 apply, and UC-036 holds."""

from datetime import UTC, datetime, timedelta
from decimal import Decimal

import pytest
from fastapi.testclient import TestClient


@pytest.mark.integration
def test_health_metrics_and_uc034_campaign_voucher_lifecycle(client: TestClient) -> None:
    """Verify /health, /metrics, RBAC guards, campaign CRUD, validation, end, and soft delete."""
    assert client.get("/health").status_code == 200
    assert "http_requests_total" in client.get("/metrics").text

    now = datetime.now(UTC)
    payload = {
        "code": "SUMMER15",
        "name": "Summer 15% Off",
        "branch_id": "b1",
        "discount_type": "PERCENT",
        "discount_value": "15.00",
        "max_discount": "40000.00",
        "min_order_amount": "100000.00",
        "starts_at": (now - timedelta(hours=1)).isoformat(),
        "ends_at": (now + timedelta(days=7)).isoformat(),
        "usage_limit": 2,
        "priority": 10,
        "is_public": True,
    }
    # Customer cannot create -> 403; Anonymous -> 401
    assert client.post("/api/v1/campaigns", json=payload).status_code == 401
    assert (
        client.post(
            "/api/v1/campaigns",
            json=payload,
            headers={"Cookie": "access_token=tok_customer"},
        ).status_code
        == 403
    )

    # Marketing b1 creates public campaign & private voucher
    mkt = {"Cookie": "access_token=tok_marketing"}
    created = client.post("/api/v1/campaigns", json=payload, headers=mkt)
    assert created.status_code == 201
    camp_id = created.json()["id"]

    # Duplicate code -> 409; Reversed date -> 400; Percent > 100 -> 400
    assert client.post("/api/v1/campaigns", json=payload, headers=mkt).status_code == 409
    bad_dates = dict(payload, code="BADDT", ends_at=(now - timedelta(hours=2)).isoformat())
    assert client.post("/api/v1/campaigns", json=bad_dates, headers=mkt).status_code == 400
    bad_pct = dict(payload, code="BADPCT", discount_value="120.00")
    assert client.post("/api/v1/campaigns", json=bad_pct, headers=mkt).status_code == 400

    # Private voucher created via /api/v1/vouchers
    priv = client.post(
        "/api/v1/vouchers",
        json=dict(payload, code="PRIV50", is_public=False, discount_type="FIXED_AMOUNT"),
        headers=mkt,
    )
    assert priv.status_code == 201
    priv_id = priv.json()["id"]

    # Guest only sees public vouchers; marketing sees both
    pub_list = client.get("/api/v1/vouchers?branch_id=b1")
    assert [v["code"] for v in pub_list.json()] == ["SUMMER15"]
    staff_list = client.get("/api/v1/campaigns?branch_id=b1", headers=mkt)
    assert len(staff_list.json()) == 2

    # Update, end, and soft-delete
    upd = client.patch(
        f"/api/v1/campaigns/{camp_id}",
        json={"name": "Summer 15% Updated", "priority": 5},
        headers=mkt,
    )
    assert upd.status_code == 200 and upd.json()["version"] == 2
    assert client.get(f"/api/v1/campaigns/{camp_id}", headers=mkt).status_code == 200
    ended = client.post(f"/api/v1/campaigns/{camp_id}/end", headers=mkt)
    assert ended.status_code == 200 and ended.json()["is_active"] is False

    assert client.delete(f"/api/v1/vouchers/{priv_id}", headers=mkt).status_code == 204
    assert client.delete(f"/api/v1/campaigns/{camp_id}", headers=mkt).status_code == 204


@pytest.mark.integration
def test_uc035_apply_and_uc036_atomic_voucher_hold_lifecycle(client: TestClient) -> None:
    """Verify promo apply, atomic quota limit 409, idempotency, protect, consume, and release."""
    now = datetime.now(UTC)
    mkt = {"Cookie": "access_token=tok_marketing"}
    created = client.post(
        "/api/v1/campaigns",
        json={
            "code": "ONELEFT",
            "name": "Single Use 20%",
            "branch_id": "b1",
            "discount_type": "PERCENT",
            "discount_value": "20.00",
            "max_discount": "50000.00",
            "min_order_amount": "100000.00",
            "starts_at": (now - timedelta(hours=1)).isoformat(),
            "ends_at": (now + timedelta(days=5)).isoformat(),
            "usage_limit": 1,
            "is_public": True,
        },
        headers=mkt,
    )
    assert created.status_code == 201
    camp_id = created.json()["id"]

    # Below min_order -> eligible=False with reason
    low = client.post(
        "/api/v1/promotions/apply",
        json={"voucher_code": "ONELEFT", "order_subtotal": "50000.00", "branch_id": "b1"},
    )
    assert low.status_code == 200 and low.json()["eligible"] is False

    # Branch mismatch -> eligible=False
    wrong_branch = client.post(
        "/api/v1/promotions/apply",
        json={"voucher_code": "ONELEFT", "order_subtotal": "200000.00", "branch_id": "b2"},
    )
    assert wrong_branch.status_code == 200 and wrong_branch.json()["eligible"] is False

    # Valid apply preview + reserve=True -> creates hold
    applied = client.post(
        "/api/v1/promotions/apply",
        json={
            "voucher_code": "ONELEFT",
            "order_subtotal": "300000.00",
            "branch_id": "b1",
            "order_id": "ord-1",
            "quote_version": 1,
            "reserve": True,
        },
        headers={"Idempotency-Key": "hold-key-1"},
    )
    assert applied.status_code == 200
    assert applied.json()["eligible"] is True
    assert Decimal(applied.json()["discount_amount"]) == Decimal("50000.00")
    hold_id = applied.json()["hold_id"]
    assert hold_id is not None

    # Idempotent replay on POST /api/v1/voucher-holds returns 200 with same hold_id
    replay = client.post(
        "/api/v1/voucher-holds",
        json={
            "voucher_code": "ONELEFT",
            "order_id": "ord-1",
            "quote_version": 1,
            "branch_id": "b1",
            "order_subtotal": "300000.00",
        },
        headers={"Idempotency-Key": "hold-key-1"},
    )
    assert replay.status_code == 200 and replay.json()["hold_id"] == hold_id

    # Second concurrent order hits usage_limit=1 -> 409 Conflict
    second = client.post(
        "/api/v1/voucher-holds",
        json={
            "voucher_code": "ONELEFT",
            "order_id": "ord-2",
            "quote_version": 1,
            "branch_id": "b1",
            "order_subtotal": "300000.00",
        },
    )
    assert second.status_code == 409

    # Protect -> PAYMENT_PENDING, then consume -> CONSUMED, then refuse release -> 409
    assert client.post(f"/api/v1/voucher-holds/{hold_id}/protect").json()["status"] == (
        "PAYMENT_PENDING"
    )
    consumed = client.post(f"/api/v1/voucher-holds/{hold_id}/consume", json={"customer_id": "u1"})
    assert consumed.status_code == 200 and consumed.json()["status"] == "CONSUMED"
    assert client.post(f"/api/v1/voucher-holds/{hold_id}/release").status_code == 409

    # Updating usage_limit below committed (1) is rejected? Raise to 2, create & release hold 2
    assert (
        client.patch(
            f"/api/v1/campaigns/{camp_id}",
            json={"usage_limit": 2},
            headers=mkt,
        ).status_code
        == 200
    )
    h2 = client.post(
        "/api/v1/voucher-holds",
        json={
            "voucher_code": "ONELEFT",
            "order_id": "ord-2",
            "quote_version": 1,
            "branch_id": "b1",
            "order_subtotal": "200000.00",
        },
    )
    assert h2.status_code == 201
    h2_id = h2.json()["hold_id"]
    # Committed is now 2 -> lowering usage_limit to 1 fails with 409!
    assert (
        client.patch(
            f"/api/v1/campaigns/{camp_id}",
            json={"usage_limit": 1},
            headers=mkt,
        ).status_code
        == 409
    )
    # Release h2 restores quota
    rel = client.post(f"/api/v1/voucher-holds/{h2_id}/release", json={"reason": "cancelled"})
    assert rel.status_code == 200 and rel.json()["status"] == "RELEASED"
    assert len(client.get(f"/api/v1/voucher-holds?campaign_id={camp_id}").json()) == 2
    assert client.get(f"/api/v1/voucher-holds/{h2_id}").status_code == 200
