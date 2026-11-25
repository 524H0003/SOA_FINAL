"""Tests for Campaign endpoints."""

import pytest
from decimal import Decimal
from datetime import datetime, timezone, timedelta
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session


class TestCampaignEndpoints:
    """Test campaign CRUD operations."""

    def test_create_campaign(self, client: TestClient):
        """Test creating a new campaign."""
        now = datetime.now(timezone.utc)
        response = client.post(
            "/api/v1/campaigns",
            json={
                "code": "NEW2024",
                "name": "New Campaign 2024",
                "description": "A new campaign",
                "discount_type": "percentage",
                "discount_value": 15,
                "min_order_amount": 50000,
                "max_discount_amount": 30000,
                "usage_limit": 500,
                "priority": 5,
                "valid_from": (now - timedelta(days=1)).isoformat(),
                "valid_until": (now + timedelta(days=30)).isoformat(),
            },
        )
        assert response.status_code == 201
        data = response.json()
        assert data["code"] == "NEW2024"
        assert data["name"] == "New Campaign 2024"
        assert data["discount_type"] == "percentage"
        assert data["discount_value"] == "15.00"
        assert data["status"] == "draft"
        assert "id" in data

    def test_create_campaign_duplicate_code(self, client: TestClient, sample_campaign):
        """Test creating a campaign with duplicate code fails."""
        now = datetime.now(timezone.utc)
        response = client.post(
            "/api/v1/campaigns",
            json={
                "code": sample_campaign.code,  # Duplicate code
                "name": "Another Campaign",
                "description": "Duplicate code test",
                "discount_type": "fixed_amount",
                "discount_value": 10000,
                "valid_from": (now - timedelta(days=1)).isoformat(),
                "valid_until": (now + timedelta(days=30)).isoformat(),
            },
        )
        assert response.status_code == 422  # Validation error for unique constraint

    def test_list_campaigns(self, client: TestClient, sample_campaign):
        """Test listing campaigns."""
        response = client.get("/api/v1/campaigns")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) >= 1
        assert any(c["id"] == sample_campaign.id for c in data)

    def test_list_campaigns_with_status_filter(self, client: TestClient, sample_campaign):
        """Test listing campaigns with status filter."""
        response = client.get("/api/v1/campaigns?status=draft")
        assert response.status_code == 200
        data = response.json()
        assert all(c["status"] == "draft" for c in data)

    def test_list_active_campaigns(self, client: TestClient, sample_campaign):
        """Test listing active campaigns."""
        # Activate the sample campaign first
        client.post(f"/api/v1/campaigns/{sample_campaign.id}/activate")
        response = client.get("/api/v1/campaigns/active")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert any(c["id"] == sample_campaign.id for c in data)
        assert all(c["status"] == "active" for c in data)

    def test_get_campaign(self, client: TestClient, sample_campaign):
        """Test getting a campaign by ID."""
        response = client.get(f"/api/v1/campaigns/{sample_campaign.id}")
        assert response.status_code == 200
        data = response.json()
        assert data["id"] == sample_campaign.id
        assert data["code"] == sample_campaign.code

    def test_get_campaign_not_found(self, client: TestClient):
        """Test getting a non-existent campaign."""
        response = client.get("/api/v1/campaigns/00000000-0000-0000-0000-000000000000")
        assert response.status_code == 404

    def test_get_campaign_by_code(self, client: TestClient, sample_campaign):
        """Test getting a campaign by code."""
        response = client.get(f"/api/v1/campaigns/code/{sample_campaign.code}")
        assert response.status_code == 200
        data = response.json()
        assert data["code"] == sample_campaign.code

    def test_update_campaign(self, client: TestClient, sample_campaign):
        """Test updating a campaign."""
        response = client.put(
            f"/api/v1/campaigns/{sample_campaign.id}",
            json={
                "name": "Updated Campaign Name",
                "discount_value": 25,
                "priority": 20,
            },
        )
        assert response.status_code == 200
        data = response.json()
        assert data["name"] == "Updated Campaign Name"
        assert data["discount_value"] == "25.00"
        assert data["priority"] == 20

    def test_activate_campaign(self, client: TestClient, sample_campaign):
        """Test activating a campaign."""
        response = client.post(f"/api/v1/campaigns/{sample_campaign.id}/activate")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "active"

    def test_pause_campaign(self, client: TestClient, sample_campaign):
        """Test pausing a campaign."""
        # First activate
        client.post(f"/api/v1/campaigns/{sample_campaign.id}/activate")
        response = client.post(f"/api/v1/campaigns/{sample_campaign.id}/pause")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "paused"

    def test_end_campaign(self, client: TestClient, sample_campaign):
        """Test ending a campaign."""
        client.post(f"/api/v1/campaigns/{sample_campaign.id}/activate")
        response = client.post(f"/api/v1/campaigns/{sample_campaign.id}/end")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "ended"

    def test_archive_campaign(self, client: TestClient, sample_campaign):
        """Test archiving a campaign (soft delete)."""
        response = client.post(f"/api/v1/campaigns/{sample_campaign.id}/archive")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "archived"

    def test_delete_campaign(self, client: TestClient):
        """Test deleting a campaign (hard delete)."""
        # Create a campaign to delete
        now = datetime.now(timezone.utc)
        create_resp = client.post(
            "/api/v1/campaigns",
            json={
                "code": "TODELETE",
                "name": "To Delete",
                "discount_type": "percentage",
                "discount_value": 10,
                "valid_from": (now - timedelta(days=1)).isoformat(),
                "valid_until": (now + timedelta(days=30)).isoformat(),
            },
        )
        campaign_id = create_resp.json()["id"]

        response = client.delete(f"/api/v1/campaigns/{campaign_id}")
        assert response.status_code == 204

        # Verify it's gone
        get_resp = client.get(f"/api/v1/campaigns/{campaign_id}")
        assert get_resp.status_code == 404