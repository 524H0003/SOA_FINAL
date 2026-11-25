"""Tests for Voucher Hold endpoints."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta
from typing import TYPE_CHECKING

import pytest
from fastapi.testclient import TestClient

pytestmark = pytest.mark.integration


class TestVoucherHoldEndpoints:
    """Test voucher hold operations."""

    def test_create_hold(self, client: TestClient, sample_voucher: Voucher) -> None:
        """Test creating a new voucher hold."""
        now = datetime.now(UTC)
        checkout_id = "checkout-123"
        response = client.post(
            "/api/v1/voucher-holds",
            json={
                "voucher_id": sample_voucher.id,
                "order_id": "order-123",
                "checkout_id": checkout_id,
                "quote_version": 1,
                "expires_at": (now + timedelta(minutes=30)).isoformat(),
            },
        )
        assert response.status_code == 201
        data = response.json()
        assert data["voucher_id"] == sample_voucher.id
        assert data["checkout_id"] == checkout_id
        assert data["quote_version"] == 1
        assert data["status"] == "active"
        assert "id" in data

    def test_create_hold_idempotent(self, client: TestClient, sample_voucher: Voucher) -> None:
        """Test creating a hold with same checkout_id is idempotent."""
        now = datetime.now(UTC)
        checkout_id = "checkout-456"

        # First request
        response1 = client.post(
            "/api/v1/voucher-holds",
            json={
                "voucher_id": sample_voucher.id,
                "order_id": "order-456",
                "checkout_id": checkout_id,
                "quote_version": 1,
                "expires_at": (now + timedelta(minutes=30)).isoformat(),
            },
        )
        assert response1.status_code == 201
        hold_id_1 = response1.json()["id"]

        # Second request with same checkout_id
        response2 = client.post(
            "/api/v1/voucher-holds",
            json={
                "voucher_id": sample_voucher.id,
                "order_id": "order-456",
                "checkout_id": checkout_id,
                "quote_version": 1,
                "expires_at": (now + timedelta(minutes=30)).isoformat(),
            },
        )
        assert response2.status_code == 201
        hold_id_2 = response2.json()["id"]

        # Should return the same hold
        assert hold_id_1 == hold_id_2

    def test_list_holds(self, client: TestClient, sample_voucher: Voucher) -> None:
        """Test listing voucher holds."""
        # Create a hold first
        now = datetime.now(UTC)
        client.post(
            "/api/v1/voucher-holds",
            json={
                "voucher_id": sample_voucher.id,
                "order_id": "order-789",
                "checkout_id": "checkout-789",
                "quote_version": 1,
                "expires_at": (now + timedelta(minutes=30)).isoformat(),
            },
        )

        response = client.get("/api/v1/voucher-holds")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) >= 1

    def test_list_holds_by_voucher(self, client: TestClient, sample_voucher: Voucher) -> None:
        """Test listing holds filtered by voucher."""
        now = datetime.now(UTC)
        client.post(
            "/api/v1/voucher-holds",
            json={
                "voucher_id": sample_voucher.id,
                "order_id": "order-999",
                "checkout_id": "checkout-999",
                "quote_version": 1,
                "expires_at": (now + timedelta(minutes=30)).isoformat(),
            },
        )

        response = client.get(f"/api/v1/voucher-holds?voucher_id={sample_voucher.id}")
        assert response.status_code == 200
        data = response.json()
        assert all(h["voucher_id"] == sample_voucher.id for h in data)

    def test_get_hold(self, client: TestClient, sample_voucher: Voucher) -> None:
        """Test getting a hold by ID."""
        now = datetime.now(UTC)
        create_resp = client.post(
            "/api/v1/voucher-holds",
            json={
                "voucher_id": sample_voucher.id,
                "order_id": "order-get",
                "checkout_id": "checkout-get",
                "quote_version": 1,
                "expires_at": (now + timedelta(minutes=30)).isoformat(),
            },
        )
        hold_id = create_resp.json()["id"]

        response = client.get(f"/api/v1/voucher-holds/{hold_id}")
        assert response.status_code == 200
        data = response.json()
        assert data["id"] == hold_id

    def test_get_hold_not_found(self, client: TestClient) -> None:
        """Test getting a non-existent hold."""
        response = client.get("/api/v1/voucher-holds/00000000-0000-0000-0000-000000000000")
        assert response.status_code == 404

    def test_get_hold_by_checkout(self, client: TestClient, sample_voucher: Voucher) -> None:
        """Test getting a hold by checkout ID."""
        now = datetime.now(UTC)
        checkout_id = "checkout-by-checkout"
        client.post(
            "/api/v1/voucher-holds",
            json={
                "voucher_id": sample_voucher.id,
                "order_id": "order-checkout",
                "checkout_id": checkout_id,
                "quote_version": 1,
                "expires_at": (now + timedelta(minutes=30)).isoformat(),
            },
        )

        response = client.get(f"/api/v1/voucher-holds/checkout/{checkout_id}")
        assert response.status_code == 200
        data = response.json()
        assert data["checkout_id"] == checkout_id

    def test_confirm_hold(self, client: TestClient, sample_voucher: Voucher) -> None:
        """Test confirming a hold (transition to PAYMENT_PENDING)."""
        now = datetime.now(UTC)
        checkout_id = "checkout-confirm"
        create_resp = client.post(
            "/api/v1/voucher-holds",
            json={
                "voucher_id": sample_voucher.id,
                "order_id": "order-confirm",
                "checkout_id": checkout_id,
                "quote_version": 1,
                "expires_at": (now + timedelta(minutes=30)).isoformat(),
            },
        )
        hold_id = create_resp.json()["id"]

        response = client.post(f"/api/v1/voucher-holds/{hold_id}/confirm?checkout_id={checkout_id}")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "payment_pending"
        assert data["confirmed_at"] is not None

    def test_consume_hold(self, client: TestClient, sample_voucher: Voucher) -> None:
        """Test consuming a hold."""
        now = datetime.now(UTC)
        checkout_id = "checkout-consume"
        create_resp = client.post(
            "/api/v1/voucher-holds",
            json={
                "voucher_id": sample_voucher.id,
                "order_id": "order-consume",
                "checkout_id": checkout_id,
                "quote_version": 1,
                "expires_at": (now + timedelta(minutes=30)).isoformat(),
            },
        )
        hold_id = create_resp.json()["id"]

        # Confirm first
        client.post(f"/api/v1/voucher-holds/{hold_id}/confirm?checkout_id={checkout_id}")

        # Then consume
        response = client.post(
            "/api/v1/voucher-holds/consume",
            json={"hold_id": hold_id, "checkout_id": checkout_id},
        )
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "consumed"
        assert data["consumed_at"] is not None

    def test_release_hold(self, client: TestClient, sample_voucher: Voucher) -> None:
        """Test releasing a hold."""
        now = datetime.now(UTC)
        checkout_id = "checkout-release"
        create_resp = client.post(
            "/api/v1/voucher-holds",
            json={
                "voucher_id": sample_voucher.id,
                "order_id": "order-release",
                "checkout_id": checkout_id,
                "quote_version": 1,
                "expires_at": (now + timedelta(minutes=30)).isoformat(),
            },
        )
        hold_id = create_resp.json()["id"]

        response = client.post(
            "/api/v1/voucher-holds/release",
            json={
                "hold_id": hold_id,
                "checkout_id": checkout_id,
                "reason": "Payment failed",
            },
        )
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "released"
        assert data["released_at"] is not None
        assert data["notes"] == "Payment failed"

    def test_expire_holds(self, client: TestClient, sample_voucher: Voucher) -> None:
        """Test expiring old holds."""
        # Create an expired hold
        past = datetime.now(UTC) - timedelta(minutes=10)
        client.post(
            "/api/v1/voucher-holds",
            json={
                "voucher_id": sample_voucher.id,
                "order_id": "order-expired",
                "checkout_id": "checkout-expired",
                "quote_version": 1,
                "expires_at": past.isoformat(),
            },
        )

        response = client.post("/api/v1/voucher-holds/expire")
        assert response.status_code == 200
        data = response.json()
        assert data["expired_count"] >= 1


if TYPE_CHECKING:
    from app.models.voucher import Voucher
