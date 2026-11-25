"""Tests for Voucher endpoints."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta
from typing import TYPE_CHECKING

import pytest
from fastapi.testclient import TestClient

pytestmark = pytest.mark.integration


class TestVoucherEndpoints:
    """Test voucher CRUD operations."""

    def test_create_voucher(self, client: TestClient, sample_campaign: Campaign) -> None:
        """Test creating a new voucher."""
        now = datetime.now(UTC)
        response = client.post(
            "/api/v1/vouchers",
            json={
                "campaign_id": sample_campaign.id,
                "code": "VOUCHER002",
                "name": "Test Voucher 2",
                "description": "Another test voucher",
                "discount_type": "percentage",
                "discount_value": 10,
                "min_order_amount": 50000,
                "max_discount_amount": 20000,
                "usage_limit": 50,
                "valid_from": (now - timedelta(days=1)).isoformat(),
                "valid_until": (now + timedelta(days=30)).isoformat(),
            },
        )
        assert response.status_code == 201
        data = response.json()
        assert data["code"] == "VOUCHER002"
        assert data["campaign_id"] == sample_campaign.id
        assert data["discount_type"] == "percentage"
        assert data["discount_value"] == "10.00"
        assert data["status"] == "active"
        assert "id" in data

    def test_create_voucher_invalid_campaign(self, client: TestClient) -> None:
        """Test creating a voucher with invalid campaign fails."""
        now = datetime.now(UTC)
        response = client.post(
            "/api/v1/vouchers",
            json={
                "campaign_id": "00000000-0000-0000-0000-000000000000",
                "code": "INVALID001",
                "name": "Invalid Voucher",
                "discount_type": "percentage",
                "discount_value": 10,
                "valid_from": (now - timedelta(days=1)).isoformat(),
                "valid_until": (now + timedelta(days=30)).isoformat(),
            },
        )
        assert response.status_code == 400

    def test_create_voucher_duplicate_code(
        self, client: TestClient, sample_voucher: Voucher
    ) -> None:
        """Test creating a voucher with duplicate code fails."""
        now = datetime.now(UTC)
        response = client.post(
            "/api/v1/vouchers",
            json={
                "campaign_id": sample_voucher.campaign_id,
                "code": sample_voucher.code,  # Duplicate code
                "name": "Duplicate Voucher",
                "discount_type": "percentage",
                "discount_value": 10,
                "valid_from": (now - timedelta(days=1)).isoformat(),
                "valid_until": (now + timedelta(days=30)).isoformat(),
            },
        )
        assert response.status_code == 422

    def test_list_vouchers(self, client: TestClient, sample_voucher: Voucher) -> None:
        """Test listing vouchers."""
        response = client.get("/api/v1/vouchers")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) >= 1
        assert any(v["id"] == sample_voucher.id for v in data)

    def test_list_vouchers_by_campaign(
        self, client: TestClient, sample_voucher: Voucher, sample_campaign: Campaign
    ) -> None:
        """Test listing vouchers filtered by campaign."""
        response = client.get(f"/api/v1/vouchers?campaign_id={sample_campaign.id}")
        assert response.status_code == 200
        data = response.json()
        assert all(v["campaign_id"] == sample_campaign.id for v in data)

    def test_list_active_vouchers(self, client: TestClient, sample_voucher: Voucher) -> None:
        """Test listing active vouchers."""
        response = client.get("/api/v1/vouchers/active")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert any(v["id"] == sample_voucher.id for v in data)
        assert all(v["status"] == "active" for v in data)

    def test_get_voucher(self, client: TestClient, sample_voucher: Voucher) -> None:
        """Test getting a voucher by ID."""
        response = client.get(f"/api/v1/vouchers/{sample_voucher.id}")
        assert response.status_code == 200
        data = response.json()
        assert data["id"] == sample_voucher.id
        assert data["code"] == sample_voucher.code

    def test_get_voucher_not_found(self, client: TestClient) -> None:
        """Test getting a non-existent voucher."""
        response = client.get("/api/v1/vouchers/00000000-0000-0000-0000-000000000000")
        assert response.status_code == 404

    def test_get_voucher_by_code(self, client: TestClient, sample_voucher: Voucher) -> None:
        """Test getting a voucher by code."""
        response = client.get(f"/api/v1/vouchers/code/{sample_voucher.code}")
        assert response.status_code == 200
        data = response.json()
        assert data["code"] == sample_voucher.code

    def test_update_voucher(self, client: TestClient, sample_voucher: Voucher) -> None:
        """Test updating a voucher."""
        response = client.put(
            f"/api/v1/vouchers/{sample_voucher.id}",
            json={
                "name": "Updated Voucher Name",
                "discount_value": 15,
                "max_discount_amount": 25000,
            },
        )
        assert response.status_code == 200
        data = response.json()
        assert data["name"] == "Updated Voucher Name"
        assert data["discount_value"] == "15.00"
        assert data["max_discount_amount"] == "25000.00"

    def test_delete_voucher(self, client: TestClient, sample_campaign: Campaign) -> None:
        """Test deleting a voucher."""
        # Create a voucher to delete
        now = datetime.now(UTC)
        create_resp = client.post(
            "/api/v1/vouchers",
            json={
                "campaign_id": sample_campaign.id,
                "code": "TODELETE",
                "name": "To Delete",
                "discount_type": "percentage",
                "discount_value": 10,
                "valid_from": (now - timedelta(days=1)).isoformat(),
                "valid_until": (now + timedelta(days=30)).isoformat(),
            },
        )
        voucher_id = create_resp.json()["id"]

        response = client.delete(f"/api/v1/vouchers/{voucher_id}")
        assert response.status_code == 204

        # Verify it's gone
        get_resp = client.get(f"/api/v1/vouchers/{voucher_id}")
        assert get_resp.status_code == 404


if TYPE_CHECKING:
    from app.models.campaign import Campaign
    from app.models.voucher import Voucher
