"""Tests for Promotion application and reporting endpoints."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta
from typing import TYPE_CHECKING

import pytest
from fastapi.testclient import TestClient

pytestmark = pytest.mark.integration


class TestPromotionEndpoints:
    """Test promotion application and reporting."""

    def test_apply_promo_success(self, client: TestClient, sample_voucher: Voucher) -> None:
        """Test successfully applying a promotion code."""
        response = client.post(
            "/api/v1/promotions/apply",
            json={
                "code": sample_voucher.code,
                "order_amount": 200000,
                "checkout_id": "checkout-apply-1",
                "quote_version": 1,
            },
        )
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert data["discount_amount"] == "40000.00"  # 20% of 200000
        assert data["voucher_id"] == sample_voucher.id
        assert data["hold_id"] is not None
        assert data["message"] == "Promotion applied successfully"

    def test_apply_promo_invalid_code(self, client: TestClient) -> None:
        """Test applying an invalid promotion code."""
        response = client.post(
            "/api/v1/promotions/apply",
            json={
                "code": "INVALIDCODE",
                "order_amount": 200000,
                "checkout_id": "checkout-apply-2",
                "quote_version": 1,
            },
        )
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is False
        assert data["discount_amount"] == "0"
        assert "not found" in data["message"].lower() or "not eligible" in data["message"].lower()

    def test_apply_promo_below_min_order(self, client: TestClient, sample_voucher: Voucher) -> None:
        """Test applying a promo with order amount below minimum."""
        response = client.post(
            "/api/v1/promotions/apply",
            json={
                "code": sample_voucher.code,
                "order_amount": 50000,  # Below min_order_amount of 100000
                "checkout_id": "checkout-apply-3",
                "quote_version": 1,
            },
        )
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is False
        assert data["discount_amount"] == "0"
        assert "minimum" in data["message"].lower()

    def test_apply_promo_fixed_amount(self, client: TestClient, sample_campaign: Campaign) -> None:
        """Test applying a fixed amount voucher."""
        # Create a fixed amount voucher
        now = datetime.now(UTC)
        create_resp = client.post(
            "/api/v1/vouchers",
            json={
                "campaign_id": sample_campaign.id,
                "code": "FIXED50K",
                "name": "Fixed 50K Voucher",
                "discount_type": "fixed_amount",
                "discount_value": 50000,
                "valid_from": (now - timedelta(days=1)).isoformat(),
                "valid_until": (now + timedelta(days=30)).isoformat(),
            },
        )
        assert create_resp.status_code == 201

        response = client.post(
            "/api/v1/promotions/apply",
            json={
                "code": "FIXED50K",
                "order_amount": 200000,
                "checkout_id": "checkout-apply-4",
                "quote_version": 1,
            },
        )
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert data["discount_amount"] == "50000.00"

    def test_apply_promo_max_discount_limit(
        self, client: TestClient, sample_campaign: Campaign
    ) -> None:
        """Test applying a promo with max discount limit."""
        # Create a percentage voucher with max discount
        now = datetime.now(UTC)
        create_resp = client.post(
            "/api/v1/vouchers",
            json={
                "campaign_id": sample_campaign.id,
                "code": "MAXDISC",
                "name": "Max Discount Voucher",
                "discount_type": "percentage",
                "discount_value": 50,  # 50%
                "max_discount_amount": 30000,  # But max 30000
                "valid_from": (now - timedelta(days=1)).isoformat(),
                "valid_until": (now + timedelta(days=30)).isoformat(),
            },
        )
        assert create_resp.status_code == 201

        response = client.post(
            "/api/v1/promotions/apply",
            json={
                "code": "MAXDISC",
                "order_amount": 200000,  # 50% would be 100000, but max is 30000
                "checkout_id": "checkout-apply-5",
                "quote_version": 1,
            },
        )
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert data["discount_amount"] == "30000.00"  # Capped at max_discount_amount

    def test_confirm_hold(self, client: TestClient, sample_voucher: Voucher) -> None:
        """Test confirming a hold via promotion endpoint."""
        # First apply promo to create a hold
        apply_resp = client.post(
            "/api/v1/promotions/apply",
            json={
                "code": sample_voucher.code,
                "order_amount": 200000,
                "checkout_id": "checkout-confirm-promo",
                "quote_version": 1,
            },
        )
        hold_id = apply_resp.json()["hold_id"]

        response = client.post(
            f"/api/v1/promotions/holds/{hold_id}/confirm?checkout_id=checkout-confirm-promo"
        )
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert data["message"] == "Hold confirmed"

    def test_consume_hold(self, client: TestClient, sample_voucher: Voucher) -> None:
        """Test consuming a hold via promotion endpoint."""
        # First apply promo to create a hold
        apply_resp = client.post(
            "/api/v1/promotions/apply",
            json={
                "code": sample_voucher.code,
                "order_amount": 200000,
                "checkout_id": "checkout-consume-promo",
                "quote_version": 1,
            },
        )
        hold_id = apply_resp.json()["hold_id"]

        # Confirm first
        client.post(
            f"/api/v1/promotions/holds/{hold_id}/confirm?checkout_id=checkout-consume-promo"
        )

        # Then consume
        response = client.post(
            "/api/v1/promotions/holds/consume",
            json={"hold_id": hold_id, "checkout_id": "checkout-consume-promo"},
        )
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert data["message"] == "Hold consumed"

    def test_release_hold(self, client: TestClient, sample_voucher: Voucher) -> None:
        """Test releasing a hold via promotion endpoint."""
        # First apply promo to create a hold
        apply_resp = client.post(
            "/api/v1/promotions/apply",
            json={
                "code": sample_voucher.code,
                "order_amount": 200000,
                "checkout_id": "checkout-release-promo",
                "quote_version": 1,
            },
        )
        hold_id = apply_resp.json()["hold_id"]

        response = client.post(
            "/api/v1/promotions/holds/release",
            json={
                "hold_id": hold_id,
                "checkout_id": "checkout-release-promo",
                "reason": "Payment failed",
            },
        )
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert data["message"] == "Hold released"

    def test_get_usage_report(self, client: TestClient, sample_voucher: Voucher) -> None:
        """Test getting promotion usage report."""
        # Create some holds first
        now = datetime.now(UTC)
        for i in range(3):
            client.post(
                "/api/v1/voucher-holds",
                json={
                    "voucher_id": sample_voucher.id,
                    "order_id": f"order-report-{i}",
                    "checkout_id": f"checkout-report-{i}",
                    "quote_version": 1,
                    "expires_at": (now + timedelta(minutes=30)).isoformat(),
                },
            )

        response = client.post(
            "/api/v1/promotions/report",
            json={
                "voucher_id": sample_voucher.id,
                "date_from": (now - timedelta(days=1)).isoformat(),
                "date_to": (now + timedelta(days=1)).isoformat(),
            },
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) >= 1
        # Check voucher-level report
        voucher_report = next((r for r in data if r["voucher_id"] == sample_voucher.id), None)
        assert voucher_report is not None
        assert voucher_report["total_reserved"] >= 3

    def test_get_usage_report_campaign_level(
        self, client: TestClient, sample_campaign: Campaign, sample_voucher: Voucher
    ) -> None:
        """Test getting campaign-level promotion usage report."""
        response = client.post(
            "/api/v1/promotions/report",
            json={
                "campaign_id": sample_campaign.id,
                "date_from": (datetime.now(UTC) - timedelta(days=1)).isoformat(),
                "date_to": (datetime.now(UTC) + timedelta(days=1)).isoformat(),
            },
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        # First item should be campaign-level aggregate
        if len(data) > 0:
            campaign_report = data[0]
            assert campaign_report["campaign_id"] == sample_campaign.id
            assert campaign_report["voucher_id"] is None

    def test_expire_holds(self, client: TestClient, sample_voucher: Voucher) -> None:
        """Test expiring holds via promotion endpoint."""
        # Create an expired hold
        past = datetime.now(UTC) - timedelta(minutes=10)
        client.post(
            "/api/v1/voucher-holds",
            json={
                "voucher_id": sample_voucher.id,
                "order_id": "order-expire-promo",
                "checkout_id": "checkout-expire-promo",
                "quote_version": 1,
                "expires_at": past.isoformat(),
            },
        )

        response = client.post("/api/v1/promotions/expire-holds")
        assert response.status_code == 200
        data = response.json()
        assert data["expired_count"] >= 1


if TYPE_CHECKING:
    from app.models.campaign import Campaign
    from app.models.voucher import Voucher
