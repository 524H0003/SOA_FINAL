"""Integration tests for UC-018 partial dish delivery (POST /orders/{id}/deliver)."""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models.order import Order
from app.models.order_status import OrderStatus
from tests.mock_peer_state import MockPeerState

KDS = {"Cookie": "access_token=kds_b1"}


def _confirmed_two_line_order(client: TestClient, db_session: Session) -> str:
    """Create a CONFIRMED order holding two dish lines."""
    add1 = client.post(
        "/api/v1/orders/items",
        json={"branch_id": "branch-1", "menu_item_id": "dish-mala", "quantity": 1},
        headers={"Cookie": "access_token=customer_1"},
    )
    order_id = add1.json()["id"]
    client.post(
        "/api/v1/orders/items",
        json={"order_id": order_id, "menu_item_id": "dish-tea", "quantity": 1},
        headers={"Cookie": "access_token=customer_1"},
    )
    row = db_session.query(Order).filter(Order.id == order_id).first()
    assert row is not None
    row.status = OrderStatus.CONFIRMED
    row.payment_succeeded = True
    row.stock_consumed = True
    db_session.commit()
    return order_id


@pytest.mark.integration
def test_uc018_partial_delivery_then_complete(
    client: TestClient,
    db_session: Session,
    seeded_peers: MockPeerState,
) -> None:
    """Deliver ready lines one by one; order completes after the last delivery."""
    order_id = _confirmed_two_line_order(client, db_session)
    url = f"/api/v1/orders/{order_id}"

    # Nothing ready yet -> cannot deliver
    assert client.post(f"{url}/deliver", json={"line_index": 0}, headers=KDS).status_code == 409

    client.patch(f"{url}/lines/0/ready", json={"is_ready": True}, headers=KDS)
    first = client.post(f"{url}/deliver", json={"line_index": 0}, headers=KDS)
    assert first.status_code == 200
    assert first.json()["status"] == "CONFIRMED"
    assert first.json()["items"][0]["status"] == "DELIVERED"

    # Delivered line cannot be toggled back; unready line cannot be delivered
    assert (
        client.patch(f"{url}/lines/0/ready", json={"is_ready": False}, headers=KDS).status_code
        == 409
    )
    assert client.post(f"{url}/deliver", json={"line_index": 1}, headers=KDS).status_code == 409
    assert client.post(f"{url}/deliver", json={"line_index": 9}, headers=KDS).status_code == 404

    client.patch(f"{url}/lines/1/ready", json={"is_ready": True}, headers=KDS)
    done = client.post(f"{url}/deliver", json={}, headers=KDS)
    assert done.status_code == 200
    assert done.json()["status"] == "COMPLETED"
    assert all(i["status"] == "DELIVERED" for i in done.json()["items"])

    # Waiter without ORDER_PROCESS cannot deliver
    assert (
        client.post(
            f"{url}/deliver",
            json={},
            headers={"Cookie": "access_token=customer_1"},
        ).status_code
        in (401, 403)
    )
