"""Integration test for UC-024 GAP-003: adjustment rejected when stocktake not CLOSED."""

import pytest
from fastapi.testclient import TestClient


@pytest.mark.integration
def test_uc024_adjustment_rejected_when_stocktake_not_closed(
    client: TestClient,
    seeded_inv: dict[str, str],
) -> None:
    """UC-024 GAP-003: adjustment must be rejected when referenced stocktake is not CLOSED."""
    b1 = seeded_inv["branch_1_id"]
    beef_id = seeded_inv["beef_id"]

    st = client.post(
        "/api/v1/stocktakes",
        json={"branch_id": b1, "summary": "Open stocktake"},
        headers={"Cookie": "access_token=manager_b1"},
    )
    assert st.status_code == 201
    st_id = st.json()["id"]
    assert st.json()["status"] == "OPEN"

    beef_stock = client.get(
        "/api/v1/stock",
        params={"branch_id": b1, "q": "US Beef"},
        headers={"Cookie": "access_token=manager_b1"},
    ).json()["items"][0]
    current_ver = beef_stock["version"]

    resp = client.post(
        "/api/v1/stock-adjustments",
        json={
            "branch_id": b1,
            "stocktake_id": st_id,
            "ingredient_id": beef_id,
            "counted_quantity": "19.0",
            "expected_version": current_ver,
            "approval_ref": "APR-GAP003",
            "reason": "Should be rejected while stocktake is OPEN",
        },
        headers={"Cookie": "access_token=manager_b1"},
    )
    assert resp.status_code == 409
    assert resp.json()["error"]["code"] == "STOCKTAKE_NOT_CLOSED"
