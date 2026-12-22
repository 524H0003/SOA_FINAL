"""Integration tests for UC-036 usage report, UC-040 Reporting Facade, consumer, and helper."""

from datetime import UTC, datetime, timedelta
from decimal import Decimal
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from shared.events.envelope import EventEnvelope
from shared.outbox.deduplicating_consumer import DeduplicatingConsumer
from sqlalchemy.orm import Session

from app import helper
from app.consumers.promotion_event_consumer import PromotionEventConsumer
from app.models.campaign import Campaign
from app.models.discount_type import DiscountType
from app.models.event_outbox import EventOutbox
from app.models.processed_event import ProcessedEvent
from app.models.voucher_hold import VoucherHold
from app.models.voucher_hold_status import VoucherHoldStatus
from app.models.voucher_usage import VoucherUsage
from tests.mock_peer_state import MockPeerState


@pytest.mark.integration
def test_uc036_usage_report_and_uc040_revenue_cost_tip_matrix(
    client: TestClient,
    db_session: Session,
    peer_state: MockPeerState,
) -> None:
    """Verify UC-036 report and UC-040 BOM cost, net revenue, gross profit, and separated tips."""
    now = datetime(2026, 5, 10, 5, 0, 0, tzinfo=UTC)  # 2026-05-10 12:00 VN
    camp = Campaign(
        code="MAT10",
        name="Matrix Promo",
        branch_id="b1",
        discount_type=DiscountType.FIXED_AMOUNT,
        discount_value=Decimal("20000.00"),
        min_order_amount=Decimal("0.00"),
        starts_at=now - timedelta(days=5),
        ends_at=now + timedelta(days=5),
        is_public=True,
        is_active=True,
        is_deleted=False,
    )
    db_session.add(camp)
    db_session.flush()
    db_session.add_all(
        [
            VoucherHold(
                campaign_id=camp.id,
                order_id="ord-held",
                quote_version=1,
                status=VoucherHoldStatus.HELD,
                discount_amount=Decimal("20000.00"),
                expires_at=now + timedelta(minutes=15),
                created_at=now,
            ),
            VoucherHold(
                campaign_id=camp.id,
                order_id="ord-rel",
                quote_version=1,
                status=VoucherHoldStatus.RELEASED,
                discount_amount=Decimal("20000.00"),
                expires_at=now + timedelta(minutes=15),
                created_at=now,
            ),
            VoucherUsage(
                campaign_id=camp.id,
                order_id="ord-done",
                discount_applied=Decimal("20000.00"),
                used_at=now,
            ),
        ]
    )
    db_session.commit()

    # UC-036: customer forbidden -> 403; reversed range -> 400; marketing gets exact counts
    assert (
        client.get(
            "/api/v1/promotions/usage-report?from=2026-05-10&to=2026-05-10",
            headers={"Cookie": "access_token=tok_customer"},
        ).status_code
        == 403
    )
    mkt = {"Cookie": "access_token=tok_marketing"}
    assert (
        client.get(
            "/api/v1/promotions/usage-report?from=2026-05-12&to=2026-05-10",
            headers=mkt,
        ).status_code
        == 400
    )
    rep = client.get(
        f"/api/v1/promotions/usage-report?from=2026-05-10&to=2026-05-10&campaign_id={camp.id}",
        headers=mkt,
    )
    assert rep.status_code == 200
    assert rep.json()["total_held"] == 1
    assert rep.json()["total_consumed"] == 1
    assert rep.json()["total_released"] == 1
    assert Decimal(rep.json()["total_discount_applied"]) == Decimal("20000.00")

    # UC-040: 1 completed order: 2x dish-mala * 1.5 factor -> BOM cost = 150,000 VND
    peer_state.completed_orders = [
        {
            "id": "ord-done",
            "branch_id": "b1",
            "status": "COMPLETED",
            "subtotal_amount": "440000.00",
            "discount_amount": "20000.00",
            "tax_amount": "33600.00",
            "total_amount": "453600.00",
            "items": [
                {
                    "menu_item_id": "dish-mala",
                    "quantity": 2,
                    "quantity_factor": "1.50",
                    "unit_price": "220000.00",
                }
            ],
            "created_at": "2026-05-10T05:00:00Z",
            "updated_at": "2026-05-10T05:30:00Z",
        }
    ]
    peer_state.tip_records = [
        {
            "id": "tip-1",
            "branch_id": "b1",
            "amount": "30000.00",
            "recorded_at": "2026-05-10T05:30:00Z",
        }
    ]

    # Marketing lacks REPORT_VIEW -> 403; Manager b1 succeeds
    assert (
        client.get(
            "/api/v1/reports/revenue-cost-matrix?branch_id=b1&from=2026-05-10&to=2026-05-11",
            headers=mkt,
        ).status_code
        == 403
    )
    mgr = {"Cookie": "access_token=tok_manager"}
    # Manager b1 cannot read b2 -> 403
    assert (
        client.get(
            "/api/v1/reports/revenue-cost-matrix?branch_id=b2&from=2026-05-10&to=2026-05-11",
            headers=mgr,
        ).status_code
        == 403
    )
    matrix = client.get(
        "/api/v1/reports/revenue-cost-matrix?branch_id=b1&from=2026-05-10&to=2026-05-11",
        headers=mgr,
    )
    assert matrix.status_code == 200
    body = matrix.json()
    assert Decimal(body["total_food_revenue"]) == Decimal("440000.00")
    assert Decimal(body["total_voucher_discount_cost"]) == Decimal("20000.00")
    assert Decimal(body["total_net_revenue"]) == Decimal("420000.00")
    assert Decimal(body["total_bom_ingredient_cost"]) == Decimal("150000.00")
    assert Decimal(body["total_gross_profit"]) == Decimal("270000.00")
    # Tip pool strictly separated from food/net revenue (BR-023)
    assert Decimal(body["total_tip_pool"]) == Decimal("30000.00")
    assert len(body["daily_rows"]) == 2
    assert body["daily_rows"][1]["order_count"] == 0


@pytest.mark.integration
def test_promotion_event_consumer_and_helper_seed(db_session: Session) -> None:
    """Verify PaymentSucceeded/PaymentFailed deduplicated consumption and idempotent demo seed."""
    now = datetime.now(UTC)
    camp = Campaign(
        code="EVT10",
        name="Event Promo",
        discount_type=DiscountType.FIXED_AMOUNT,
        discount_value=Decimal("10000.00"),
        min_order_amount=Decimal("0.00"),
        starts_at=now - timedelta(days=1),
        ends_at=now + timedelta(days=1),
    )
    db_session.add(camp)
    db_session.flush()
    h1 = VoucherHold(
        campaign_id=camp.id,
        order_id="ord-pay-ok",
        quote_version=1,
        status=VoucherHoldStatus.PAYMENT_PENDING,
        discount_amount=Decimal("10000.00"),
        expires_at=now + timedelta(minutes=15),
    )
    h2 = VoucherHold(
        campaign_id=camp.id,
        order_id="ord-pay-fail",
        quote_version=1,
        status=VoucherHoldStatus.PAYMENT_PENDING,
        discount_amount=Decimal("10000.00"),
        expires_at=now + timedelta(minutes=15),
    )
    db_session.add_all([h1, h2])
    db_session.commit()

    consumer = DeduplicatingConsumer(
        PromotionEventConsumer(),
        consumer_name="promotion-service",
        model=ProcessedEvent,
    )
    ev_ok = EventEnvelope(
        event_id=uuid4(),
        event_type="PaymentSucceeded",
        producer="payment-service",
        payload={"order_id": "ord-pay-ok"},
    )
    assert consumer.process(ev_ok, db_session) is True
    db_session.commit()
    assert consumer.process(ev_ok, db_session) is False

    ev_fail = EventEnvelope(
        event_id=uuid4(),
        event_type="PaymentFailed",
        producer="payment-service",
        payload={"order_id": "ord-pay-fail"},
    )
    assert consumer.process(ev_fail, db_session) is True
    db_session.commit()

    h1_after = db_session.query(VoucherHold).filter(VoucherHold.id == h1.id).one()
    h2_after = db_session.query(VoucherHold).filter(VoucherHold.id == h2.id).one()
    assert h1_after.status == VoucherHoldStatus.CONSUMED
    assert h2_after.status == VoucherHoldStatus.RELEASED
    outbox_types = {e.event_type for e in db_session.query(EventOutbox).all()}
    assert {"VoucherConsumed", "VoucherHoldReleased"}.issubset(outbox_types)

    # CLI helper idempotency
    assert helper.seed_demo_campaigns() is True
    assert helper.seed_demo_campaigns() is False
    helper.main(["--seed-demo"])
    with pytest.raises(SystemExit) as err:
        helper.main([])
    assert err.value.code == 2
