"""Integration tests for UC-009 tables, UC-010 session open, and UC-011 settlement close."""

import pytest
from fastapi.testclient import TestClient

from tests.mock_service_state import MockServiceState


@pytest.mark.integration
def test_uc009_tables_branch_scope_areas_and_operations(
    client: TestClient,
    seeded_env: dict[str, str],
) -> None:
    """Test UC-009 table CRUD, BR-004 branch scope, area rename, and TRANSFER/MERGE/SPLIT."""
    b1_id = seeded_env["branch_1_id"]
    t1_id = seeded_env["table_1_id"]
    t2_id = seeded_env["table_2_id"]

    assert (
        client.get(
            f"/api/v1/branches/{b1_id}/tables",
            headers={"Cookie": "access_token=waiter_b2"},
        ).status_code
        == 403
    )
    branch_tables = client.get(
        f"/api/v1/branches/{b1_id}/tables",
        headers={"Cookie": "access_token=waiter_b1"},
    )
    assert branch_tables.status_code == 200
    assert len(branch_tables.json()) == 2

    filtered = client.get(
        "/api/v1/tables",
        params={"area_name": "Main Hall", "status": "AVAILABLE"},
        headers={"Cookie": "access_token=waiter_b1"},
    )
    assert len(filtered.json()) == 2
    assert (
        client.get(
            f"/api/v1/tables/{t1_id}", headers={"Cookie": "access_token=waiter_b1"}
        ).status_code
        == 200
    )
    assert (
        client.get(
            "/api/v1/tables/missing", headers={"Cookie": "access_token=waiter_b1"}
        ).status_code
        == 404
    )

    assert (
        client.post(
            "/api/v1/tables",
            json={"branch_id": b1_id, "table_number": "T01", "capacity": 4},
            headers={"Cookie": "access_token=manager_b1"},
        ).status_code
        == 409
    )

    t3 = client.post(
        "/api/v1/tables",
        json={"branch_id": b1_id, "table_number": "T03", "area_name": "Main Hall", "capacity": 2},
        headers={"Cookie": "access_token=manager_b1"},
    )
    assert t3.status_code == 201
    t3_id = t3.json()["id"]
    old_qr = t3.json()["qr_token"]

    upd = client.patch(
        f"/api/v1/tables/{t3_id}",
        json={"status": "RESERVED", "capacity": 4, "regenerate_qr": True},
        headers={"Cookie": "access_token=waiter_b1"},
    )
    assert upd.status_code == 200
    assert upd.json()["status"] == "RESERVED"
    assert upd.json()["qr_token"] != old_qr

    cancel_res = client.patch(
        f"/api/v1/tables/{t3_id}",
        json={"status": "AVAILABLE"},
        headers={"Cookie": "access_token=waiter_b1"},
    )
    assert cancel_res.status_code == 200
    assert cancel_res.json()["status"] == "AVAILABLE"

    rename = client.patch(
        f"/api/v1/branches/{b1_id}/table-areas",
        json={"old_area_name": "Main Hall", "new_area_name": "Ground Floor"},
        headers={"Cookie": "access_token=manager_b1"},
    )
    assert rename.status_code == 200
    assert rename.json()["updated_count"] == 3

    opened = client.post(
        "/api/v1/table-sessions/open",
        json={"table_id": t1_id, "branch_id": b1_id},
        headers={"Cookie": "access_token=waiter_b1"},
    )
    assert opened.status_code == 201
    assert (
        client.patch(
            f"/api/v1/tables/{t1_id}",
            json={"table_number": "T99"},
            headers={"Cookie": "access_token=waiter_b1"},
        ).status_code
        == 409
    )
    assert (
        client.delete(
            f"/api/v1/tables/{t1_id}",
            headers={"Cookie": "access_token=manager_b1"},
        ).status_code
        == 409
    )

    transfer = client.post(
        "/api/v1/tables/operations",
        json={"table_id": t1_id, "target_table_id": t2_id, "operation_type": "TRANSFER"},
        headers={"Cookie": "access_token=waiter_b1"},
    )
    assert transfer.status_code == 201
    assert transfer.json()["operation_type"] == "TRANSFER"
    t1_after = client.get(
        f"/api/v1/tables/{t1_id}", headers={"Cookie": "access_token=waiter_b1"}
    ).json()
    t2_after = client.get(
        f"/api/v1/tables/{t2_id}", headers={"Cookie": "access_token=waiter_b1"}
    ).json()
    assert t1_after["status"] == "AVAILABLE"
    assert t2_after["status"] == "OCCUPIED"

    assert (
        client.post(
            "/api/v1/tables/operations",
            json={"table_id": t1_id, "target_table_id": t3_id, "operation_type": "TRANSFER"},
            headers={"Cookie": "access_token=waiter_b1"},
        ).status_code
        == 409
    )
    assert (
        client.post(
            "/api/v1/tables/operations",
            json={"table_id": t2_id, "target_table_id": t3_id, "operation_type": "MERGE"},
            headers={"Cookie": "access_token=waiter_b1"},
        ).status_code
        == 201
    )
    assert (
        client.delete(
            f"/api/v1/tables/{t3_id}",
            headers={"Cookie": "access_token=manager_b1"},
        ).status_code
        == 204
    )


@pytest.mark.integration
def test_uc010_and_uc011_table_session_open_close_settlement(
    client: TestClient,
    seeded_env: dict[str, str],
    mock_peers: MockServiceState,
) -> None:
    """Test UC-010 open/idempotent/guards and UC-011 Order+Payment settlement gate."""
    b1_id = seeded_env["branch_1_id"]
    b2_id = seeded_env["branch_2_id"]
    t1_id = seeded_env["table_1_id"]
    t2_id = seeded_env["table_2_id"]

    assert (
        client.post(
            "/api/v1/table-sessions/open",
            json={"table_id": t1_id, "branch_id": b2_id},
            headers={"Cookie": "access_token=waiter_b2"},
        ).status_code
        == 400
    )
    assert (
        client.post(
            "/api/v1/table-sessions/open",
            json={"table_id": "missing", "branch_id": b1_id},
            headers={"Cookie": "access_token=waiter_b1"},
        ).status_code
        == 404
    )

    assert (
        client.patch(
            f"/api/v1/tables/{t2_id}",
            json={"status": "OUT_OF_SERVICE"},
            headers={"Cookie": "access_token=waiter_b1"},
        ).status_code
        == 200
    )
    assert (
        client.post(
            "/api/v1/table-sessions/open",
            json={"table_id": t2_id, "branch_id": b1_id},
            headers={"Cookie": "access_token=waiter_b1"},
        ).status_code
        == 409
    )

    opened = client.post(
        "/api/v1/table-sessions/open",
        json={"table_id": t1_id, "branch_id": b1_id},
        headers={"Cookie": "access_token=waiter_b1"},
    )
    assert opened.status_code == 201
    ses = opened.json()
    ses_id = ses["id"]
    qr_token = ses["qr_token"]
    assert qr_token.startswith("ses_")
    assert ses["round_count"] == 0

    assert (
        client.post(
            "/api/v1/table-sessions/open",
            json={"table_id": t1_id, "branch_id": b1_id},
            headers={"Cookie": "access_token=waiter_b1"},
        ).status_code
        == 409
    )
    idem = client.post(
        "/api/v1/table-sessions/open",
        json={"table_id": t1_id, "branch_id": b1_id, "idempotent": True},
        headers={"Cookie": "access_token=waiter_b1"},
    )
    assert idem.status_code == 200
    assert idem.json()["id"] == ses_id

    public_lookup = client.get("/api/v1/table-sessions", params={"qr_token": qr_token})
    assert public_lookup.status_code == 200
    assert len(public_lookup.json()) == 1
    assert (
        client.get(
            f"/api/v1/table-sessions/{ses_id}",
            headers={"Cookie": "access_token=waiter_b1"},
        ).status_code
        == 200
    )
    assert (
        client.get(
            f"/api/v1/table-sessions/{ses_id}",
            headers={"Cookie": "access_token=waiter_b2"},
        ).status_code
        == 403
    )

    mock_peers.session_orders[ses_id] = [{"id": "ord-1", "status": "PREPARING"}]
    assert (
        client.post(
            "/api/v1/table-sessions/close",
            json={"session_id": ses_id},
            headers={"Cookie": "access_token=waiter_b1"},
        ).status_code
        == 409
    )

    mock_peers.session_orders[ses_id] = [
        {"id": "ord-1", "status": "COMPLETED"},
        {"id": "ord-2", "status": "CANCELLED"},
    ]
    mock_peers.order_payments["ord-1"] = [
        {"id": "pay-1", "order_id": "ord-1", "status": "PAYMENT_PENDING"}
    ]
    assert (
        client.post(
            "/api/v1/table-sessions/close",
            json={"session_id": ses_id},
            headers={"Cookie": "access_token=waiter_b1"},
        ).status_code
        == 409
    )

    mock_peers.order_payments["ord-1"] = [
        {"id": "pay-1", "order_id": "ord-1", "status": "SUCCEEDED"}
    ]
    closed = client.post(
        "/api/v1/table-sessions/close",
        json={"session_id": ses_id},
        headers={"Cookie": "access_token=waiter_b1"},
    )
    assert closed.status_code == 200
    assert closed.json()["status"] == "CLOSED"
    assert closed.json()["qr_token"].startswith("revoked_")
    t1_final = client.get(
        f"/api/v1/tables/{t1_id}", headers={"Cookie": "access_token=waiter_b1"}
    ).json()
    assert t1_final["status"] == "AVAILABLE"

    assert (
        client.post(
            "/api/v1/table-sessions/close",
            json={"session_id": ses_id},
            headers={"Cookie": "access_token=waiter_b1"},
        ).status_code
        == 409
    )
    assert (
        client.post(
            "/api/v1/table-sessions/close",
            json={"session_id": "missing"},
            headers={"Cookie": "access_token=waiter_b1"},
        ).status_code
        == 404
    )


@pytest.mark.integration
def test_uc011_close_session_allows_paid_served_order(
    client: TestClient,
    seeded_env: dict[str, str],
    mock_peers: MockServiceState,
) -> None:
    """Allow closing a table session when its served order already has payment_succeeded=True."""
    b1_id = seeded_env["branch_1_id"]
    t1_id = seeded_env["table_1_id"]

    opened = client.post(
        "/api/v1/table-sessions/open",
        json={"table_id": t1_id, "branch_id": b1_id},
        headers={"Cookie": "access_token=waiter_b1"},
    )
    assert opened.status_code == 201
    ses_id = opened.json()["id"]

    mock_peers.session_orders[ses_id] = [
        {"id": "ord-paid-served", "status": "SERVED", "payment_succeeded": True}
    ]
    closed = client.post(
        "/api/v1/table-sessions/close",
        json={"session_id": ses_id},
        headers={"Cookie": "access_token=waiter_b1"},
    )
    assert closed.status_code == 200
    assert closed.json()["status"] == "CLOSED"

    t1_final = client.get(
        f"/api/v1/tables/{t1_id}",
        headers={"Cookie": "access_token=waiter_b1"},
    )
    assert t1_final.status_code == 200
    assert t1_final.json()["status"] == "AVAILABLE"
