"""Regression tests for empty stocktake history and snapshots."""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models.stock import Stock
from app.models.stocktake import Stocktake


@pytest.mark.integration
def test_stocktake_history_is_read_only_and_empty_snapshots_are_rejected(
    client: TestClient,
    seeded_inv: dict[str, str],
    db_session: Session,
) -> None:
    """Viewing stocktake history does not create sessions or persist empty ones."""
    branch_id = seeded_inv["branch_1_id"]
    headers = {"Cookie": "access_token=manager_b1"}

    before = db_session.query(Stocktake).count()
    history = client.get(
        "/api/v1/stocktakes",
        params={"branch_id": branch_id},
        headers=headers,
    )
    assert history.status_code == 200
    assert history.json() == []
    assert db_session.query(Stocktake).count() == before

    for stock in db_session.query(Stock).all():
        stock.is_deleted = True
    db_session.commit()

    response = client.post(
        "/api/v1/stocktakes",
        json={"branch_id": branch_id, "summary": "Empty snapshot"},
        headers=headers,
    )
    assert response.status_code == 409
    assert response.json()["error"]["code"] == "STOCKTAKE_EMPTY_SNAPSHOT"
    assert db_session.query(Stocktake).count() == before
