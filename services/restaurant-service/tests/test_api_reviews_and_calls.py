"""Integration tests for UC-041 customer reviews and UC-043 table service calls."""

import pytest
from fastapi.testclient import TestClient


@pytest.mark.integration
def test_uc041_reviews_submit_and_branch_analytics(
    client: TestClient,
    seeded_env: dict[str, str],
) -> None:
    """Test UC-041 public review submit, validation, REPORT_VIEW RBAC, and branch scope."""
    b1_id = seeded_env["branch_1_id"]
    b2_id = seeded_env["branch_2_id"]

    r1 = client.post(
        "/api/v1/reviews",
        json={
            "branch_id": b1_id,
            "table_number": "T01",
            "rating": 5,
            "topic": "Food Quality",
            "comment": "Amazing mala broth",
        },
    )
    assert r1.status_code == 201
    assert (
        client.post(
            "/api/v1/reviews",
            json={"branch_id": b1_id, "rating": 3, "topic": "Service"},
        ).status_code
        == 422
    )
    r2 = client.post(
        "/api/v1/reviews",
        json={
            "branch_id": b1_id,
            "rating": 3,
            "topic": "Service",
            "customer_name": "Nguyen Van A",
            "customer_phone": "0901234567",
        },
    )
    assert r2.status_code == 201
    assert (
        client.post(
            "/api/v1/reviews",
            json={"branch_id": "bad-branch", "rating": 4, "topic": "Food"},
        ).status_code
        == 400
    )

    assert (
        client.get("/api/v1/reviews", headers={"Cookie": "access_token=waiter_b1"}).status_code
        == 403
    )
    assert (
        client.get(
            "/api/v1/reviews",
            params={"branch_id": b2_id},
            headers={"Cookie": "access_token=manager_b1"},
        ).status_code
        == 403
    )
    summary = client.get("/api/v1/reviews", headers={"Cookie": "access_token=manager_b1"})
    assert summary.status_code == 200
    assert summary.json()["total"] == 2
    assert summary.json()["average_rating"] == 4.0

    filtered_summary = client.get(
        "/api/v1/reviews",
        params={"rating": 5},
        headers={"Cookie": "access_token=manager_b1"},
    )
    assert filtered_summary.json()["total"] == 1


@pytest.mark.integration
def test_uc043_service_calls_raise_list_and_resolve(
    client: TestClient,
    seeded_env: dict[str, str],
) -> None:
    """Test UC-043 QR-authenticated service call raise, list, branch isolation, and resolve."""
    b1_id = seeded_env["branch_1_id"]
    t1_id = seeded_env["table_1_id"]

    opened = client.post(
        "/api/v1/table-sessions/open",
        json={"table_id": t1_id, "branch_id": b1_id},
        headers={"Cookie": "access_token=waiter_b1"},
    )
    qr_token = opened.json()["qr_token"]

    call_resp = client.post(
        "/api/v1/service-calls",
        json={"qr_token": qr_token, "request_type": "REFILL_BROTH"},
    )
    assert call_resp.status_code == 201
    call_id = call_resp.json()["id"]
    assert call_resp.json()["resolved"] is False
    assert (
        client.post(
            "/api/v1/service-calls",
            json={"qr_token": "invalid-qr", "request_type": "CALL_WAITER"},
        ).status_code
        == 404
    )

    unresolved = client.get(
        "/api/v1/service-calls",
        params={"resolved": False},
        headers={"Cookie": "access_token=waiter_b1"},
    )
    assert unresolved.status_code == 200
    assert len(unresolved.json()) == 1

    assert (
        client.patch(
            f"/api/v1/service-calls/{call_id}/resolve",
            headers={"Cookie": "access_token=waiter_b2"},
        ).status_code
        == 403
    )
    resolved = client.patch(
        f"/api/v1/service-calls/{call_id}/resolve",
        headers={"Cookie": "access_token=waiter_b1"},
    )
    assert resolved.status_code == 200
    assert resolved.json()["resolved"] is True
    assert resolved.json()["resolved_by"] == "waiter-b1"

    resolved_again = client.patch(
        f"/api/v1/service-calls/{call_id}/resolve",
        headers={"Cookie": "access_token=waiter_b1"},
    )
    assert resolved_again.status_code == 200
    assert resolved_again.json()["resolved_at"] == resolved.json()["resolved_at"]
    assert (
        client.patch(
            "/api/v1/service-calls/missing/resolve",
            headers={"Cookie": "access_token=waiter_b1"},
        ).status_code
        == 404
    )
