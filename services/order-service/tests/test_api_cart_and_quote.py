"""Integration tests for /health, /metrics, UC-012 cart, UC-013 quote, and UC-014 requote."""

from decimal import Decimal

import pytest
from fastapi.testclient import TestClient

from tests.mock_peer_state import MockPeerState


@pytest.mark.integration
def test_health_and_metrics_endpoints(
    client: TestClient,
    seeded_peers: MockPeerState,
) -> None:
    """Verify /health, /metrics, and low-cardinality Prometheus route template labels."""
    health = client.get("/health")
    assert health.status_code == 200
    assert health.json()["status"] == "healthy"

    created = client.post(
        "/api/v1/orders/items",
        json={"menu_item_id": "dish-tea", "quantity": 1},
        headers={"X-Session-Token": "qr_s1"},
    )
    assert created.status_code == 201
    oid = created.json()["id"]
    assert (
        client.get(f"/api/v1/orders/{oid}", headers={"X-Session-Token": "qr_s1"}).status_code == 200
    )

    metrics = client.get("/metrics")
    assert metrics.status_code == 200
    assert oid not in metrics.text
    assert "/api/v1/orders/{order_id}" in metrics.text


@pytest.mark.integration
def test_uc012_cart_rounds_modifiers_and_access_guards(
    client: TestClient,
    seeded_peers: MockPeerState,
) -> None:
    """Test UC-012 add/update/delete items, quantity=0 delete, round_number, and guards."""
    # Anonymous without cookie or QR -> 401
    assert (
        client.post(
            "/api/v1/orders/items", json={"menu_item_id": "dish-tea", "quantity": 1}
        ).status_code
        == 401
    )
    # Unavailable dish -> 400
    assert (
        client.post(
            "/api/v1/orders/items",
            json={"menu_item_id": "dish-soldout", "quantity": 1},
            headers={"X-Session-Token": "qr_s1"},
        ).status_code
        == 400
    )

    # Add dish-mala with Large Pot modifier (180000 + 40000 = 220000, factor 1.50)
    add1 = client.post(
        "/api/v1/orders/items",
        json={
            "menu_item_id": "dish-mala",
            "quantity": 1,
            "modifier_name": "Large Pot",
            "item_note": "Less oil",
        },
        headers={"X-Session-Token": "qr_s1"},
    )
    assert add1.status_code == 201
    order = add1.json()
    order_id = order["id"]
    item1_id = order["items"][0]["id"]
    assert order["round_number"] == 1
    assert Decimal(order["subtotal_amount"]) == Decimal("220000.00")
    assert Decimal(order["items"][0]["quantity_factor"]) == Decimal("1.50")

    # Add second item into same pending round
    add2 = client.post(
        "/api/v1/orders/items",
        json={"menu_item_id": "dish-tea", "quantity": 2},
        headers={"X-Session-Token": "qr_s1"},
    )
    assert add2.status_code == 201
    assert add2.json()["id"] == order_id
    assert Decimal(add2.json()["subtotal_amount"]) == Decimal("290000.00")
    item2_id = add2.json()["items"][1]["id"]

    # Cross-session QR cannot edit item1 -> 403
    assert (
        client.patch(
            f"/api/v1/orders/items/{item1_id}",
            json={"quantity": 2},
            headers={"X-Session-Token": "qr_s2"},
        ).status_code
        == 403
    )

    # Update item1 quantity=2, then remove item2 via quantity=0
    upd1 = client.patch(
        f"/api/v1/orders/items/{item1_id}",
        json={"quantity": 2, "item_note": "Extra spicy"},
        headers={"X-Session-Token": "qr_s1"},
    )
    assert upd1.status_code == 200
    assert Decimal(upd1.json()["subtotal_amount"]) == Decimal("510000.00")

    rm_zero = client.patch(
        f"/api/v1/orders/items/{item2_id}",
        json={"quantity": 0},
        headers={"X-Session-Token": "qr_s1"},
    )
    assert rm_zero.status_code == 200
    assert len(rm_zero.json()["items"]) == 1
    assert Decimal(rm_zero.json()["subtotal_amount"]) == Decimal("440000.00")

    # Start round 2 with new_round=True
    round2 = client.post(
        "/api/v1/orders/items",
        json={"menu_item_id": "dish-tea", "quantity": 1, "new_round": True},
        headers={"X-Session-Token": "qr_s1"},
    )
    assert round2.status_code == 201
    assert round2.json()["round_number"] == 2
    r2_item_id = round2.json()["items"][0]["id"]
    rm_del = client.delete(
        f"/api/v1/orders/items/{r2_item_id}",
        headers={"X-Session-Token": "qr_s1"},
    )
    assert rm_del.status_code == 200
    assert rm_del.json()["items"] == []


@pytest.mark.integration
def test_uc013_quote_with_voucher_compensation_and_uc014_safe_requote(
    client: TestClient,
    seeded_peers: MockPeerState,
) -> None:
    """Test UC-013 quote lock, price drift 409, voucher rollback, and UC-014 safe requote."""
    added = client.post(
        "/api/v1/orders/items",
        json={"menu_item_id": "dish-mala", "quantity": 1, "modifier_name": "Large Pot"},
        headers={"X-Session-Token": "qr_s1"},
    )
    order_id = added.json()["id"]

    # Invalid voucher rolls back newly created inventory hold and returns 400
    bad_voucher = client.post(
        "/api/v1/orders/quote",
        json={"order_id": order_id, "voucher_code": "EXPIRED99"},
        headers={"X-Session-Token": "qr_s1"},
    )
    assert bad_voucher.status_code == 400
    assert len(seeded_peers.released_stock_holds) == 1

    # Price drift triggers 409 QUOTE_NEEDS_REFRESH
    seeded_peers.menu_items["dish-mala"]["price"] = "195000.00"
    assert (
        client.post(
            "/api/v1/orders/quote",
            json={"order_id": order_id},
            headers={"X-Session-Token": "qr_s1"},
        ).status_code
        == 409
    )
    seeded_peers.menu_items["dish-mala"]["price"] = "180000.00"

    # Valid quote with SAVE20 (-20000): subtotal=220000, taxable=200000, tax(8%)=16000, total=216000
    quoted = client.post(
        "/api/v1/orders/quote",
        json={"order_id": order_id, "voucher_code": "SAVE20"},
        headers={"X-Session-Token": "qr_s1", "Idempotency-Key": "q-key-1"},
    )
    assert quoted.status_code == 200
    q_data = quoted.json()
    assert q_data["status"] == "INVENTORY_RESERVED"
    assert q_data["quote_version"] == 1
    assert Decimal(q_data["discount_amount"]) == Decimal("20000.00")
    assert Decimal(q_data["tax_amount"]) == Decimal("16000.00")
    assert Decimal(q_data["total_amount"]) == Decimal("216000.00")
    old_stock_hold = q_data["active_quote"]["hold_references"]["stock_hold_ids"][0]
    old_voucher_hold = q_data["active_quote"]["hold_references"]["voucher_hold_ids"][0]

    # Cart mutation blocked once quoted -> 409
    assert (
        client.post(
            "/api/v1/orders/items",
            json={"order_id": order_id, "menu_item_id": "dish-tea", "quantity": 1},
            headers={"X-Session-Token": "qr_s1"},
        ).status_code
        == 409
    )

    # UC-014: stale expected_quote_version -> 409; blocking payment -> 409
    assert (
        client.post(
            f"/api/v1/orders/{order_id}/requote",
            json={
                "items": [{"menu_item_id": "dish-tea", "quantity": 2}],
                "expected_quote_version": 99,
            },
            headers={"X-Session-Token": "qr_s1"},
        ).status_code
        == 409
    )
    seeded_peers.order_payments[order_id] = [
        {"id": "p1", "order_id": order_id, "status": "PAYMENT_PENDING"}
    ]
    assert (
        client.post(
            f"/api/v1/orders/{order_id}/requote",
            json={"items": [{"menu_item_id": "dish-tea", "quantity": 2}]},
            headers={"X-Session-Token": "qr_s1"},
        ).status_code
        == 409
    )
    seeded_peers.order_payments[order_id] = []

    # Insufficient stock on requote keeps old v1 holds & items intact
    seeded_peers.fail_inventory_create_status = 409
    assert (
        client.post(
            f"/api/v1/orders/{order_id}/requote",
            json={"items": [{"menu_item_id": "dish-tea", "quantity": 2}]},
            headers={"X-Session-Token": "qr_s1"},
        ).status_code
        == 409
    )
    seeded_peers.fail_inventory_create_status = None
    assert old_stock_hold not in seeded_peers.released_stock_holds

    # Successful PATCH priority + requote bumps version to 2 and releases old stock & voucher holds
    requoted = client.patch(
        f"/api/v1/orders/{order_id}",
        json={
            "priority": "HIGH",
            "items": [{"menu_item_id": "dish-tea", "quantity": 2}],
            "expected_quote_version": 1,
        },
        headers={"X-Session-Token": "qr_s1"},
    )
    assert requoted.status_code == 200
    assert requoted.json()["priority"] == "HIGH"
    assert requoted.json()["quote_version"] == 2
    assert Decimal(requoted.json()["subtotal_amount"]) == Decimal("70000.00")
    assert old_stock_hold in seeded_peers.released_stock_holds
    assert old_voucher_hold in seeded_peers.released_voucher_holds
