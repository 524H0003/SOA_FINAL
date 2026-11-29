"""HoldService implementing UC-027 atomic BOM holds and UC-028 lifecycle transitions."""

from datetime import UTC, datetime, timedelta
from decimal import Decimal
from uuid import uuid4

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.clients.payment_client import PaymentClient
from app.core.config import settings
from app.models.event_outbox import EventOutbox
from app.models.hold_status import HoldStatus
from app.models.stock import Stock
from app.models.stock_hold import StockHold
from app.schemas.hold.hold_action_request import HoldActionRequest
from app.schemas.hold.hold_create_request import HoldCreateRequest
from app.schemas.hold.hold_response import HoldResponse
from app.services.hold.hold_calculator import HoldCalculator
from app.services.warehouse.warehouse_service import WarehouseService


class HoldService:
    """Atomic checkout BOM hold lifecycle with idempotency, locking, and conditional expiry."""

    def __init__(
        self,
        db: Session,
        payment_client: PaymentClient | None = None,
    ) -> None:
        """Initialize HoldService with DB session and PaymentClient."""
        self.db = db
        self.warehouse_service = WarehouseService(db)
        self.payment_client = payment_client or PaymentClient()

    def _load_group(self, hold_id: str) -> list[StockHold]:
        """Fetch all non-deleted StockHold rows matching hold_group_id or row id."""
        holds = (
            self.db.query(StockHold)
            .filter(
                (StockHold.hold_group_id == hold_id) | (StockHold.id == hold_id),
                StockHold.is_deleted.is_(False),
            )
            .all()
        )
        if not holds:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "HOLD_NOT_FOUND", "message": "Stock hold not found"},
            )
        return holds

    def get_hold(self, hold_id: str) -> HoldResponse:
        """Return grouped hold details by hold_id."""
        return HoldCalculator.serialize_group(self._load_group(hold_id))

    def list_holds(
        self,
        *,
        order_id: str | None = None,
        branch_id: str | None = None,
    ) -> list[HoldResponse]:
        """List active grouped holds filtered by order_id or branch_id."""
        query = self.db.query(StockHold).filter(StockHold.is_deleted.is_(False))
        if order_id:
            query = query.filter(StockHold.reference_id == order_id)
        if branch_id:
            warehouse = self.warehouse_service.get_default_for_branch(branch_id)
            query = query.filter(StockHold.warehouse_id == warehouse.id)
        rows = query.order_by(StockHold.created_at.desc()).all()
        grouped: dict[str, list[StockHold]] = {}
        for row in rows:
            grouped.setdefault(row.hold_group_id, []).append(row)
        return [HoldCalculator.serialize_group(group) for group in grouped.values()]

    def _lock_required_stocks(
        self,
        warehouse_id: str,
        requirements: dict[str, Decimal],
    ) -> dict[str, Stock]:
        """Lock all required stock rows in deterministic order or rollback with 409."""
        locked_stocks: dict[str, Stock] = {}
        insufficient: list[dict[str, str]] = []
        for ing_id in sorted(requirements.keys()):
            req_qty = requirements[ing_id]
            stock = (
                self.db.query(Stock)
                .filter(
                    Stock.warehouse_id == warehouse_id,
                    Stock.ingredient_id == ing_id,
                    Stock.is_deleted.is_(False),
                )
                .with_for_update()
                .first()
            )
            avail = (stock.quantity_on_hand - stock.reserved_quantity) if stock else Decimal("0")
            if stock is None or avail < req_qty:
                insufficient.append(
                    {"ingredient_id": ing_id, "required": str(req_qty), "available": str(avail)}
                )
            else:
                locked_stocks[ing_id] = stock
        if insufficient:
            self.db.rollback()
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "INSUFFICIENT_STOCK",
                    "message": "Insufficient available ingredients to reserve order",
                    "details": {"insufficient_ingredients": insufficient},
                },
            )
        return locked_stocks

    def create_hold(
        self,
        data: HoldCreateRequest,
        *,
        idempotency_key: str | None = None,
    ) -> tuple[HoldResponse, bool]:
        """Atomically reserve BOM ingredients for checkout (UC-027); returns (resp, created)."""
        payload_hash = HoldCalculator.compute_payload_hash(data)
        if idempotency_key:
            existing = (
                self.db.query(StockHold)
                .filter(
                    StockHold.idempotency_key == idempotency_key,
                    StockHold.is_deleted.is_(False),
                )
                .all()
            )
            if existing:
                if existing[0].payload_hash != payload_hash:
                    raise HTTPException(
                        status_code=status.HTTP_409_CONFLICT,
                        detail={
                            "code": "IDEMPOTENCY_PAYLOAD_MISMATCH",
                            "message": "Idempotency-Key already used with a different payload",
                        },
                    )
                return HoldCalculator.serialize_group(existing), False

        warehouse = self.warehouse_service.get_default_for_branch(data.branch_id)
        requirements = HoldCalculator.calculate_requirements(self.db, data)
        locked_stocks = self._lock_required_stocks(warehouse.id, requirements)

        ttl = data.ttl_minutes or settings.HOLD_DEFAULT_TTL_MINUTES
        expires_at = datetime.now(UTC) + timedelta(minutes=ttl)
        group_id = str(uuid4())
        created_holds: list[StockHold] = []
        for ing_id, req_qty in requirements.items():
            stock = locked_stocks[ing_id]
            stock.reserved_quantity += req_qty
            hold = StockHold(
                hold_group_id=group_id,
                idempotency_key=idempotency_key,
                payload_hash=payload_hash,
                stock_id=stock.id,
                warehouse_id=warehouse.id,
                ingredient_id=ing_id,
                quantity=req_qty,
                hold_type="CHECKOUT",
                reference_type="ORDER",
                reference_id=data.order_id,
                quote_version=data.quote_version,
                status=HoldStatus.RESERVED,
                is_deleted=False,
                expires_at=expires_at,
            )
            self.db.add(hold)
            created_holds.append(hold)

        self.db.add(
            EventOutbox(
                aggregate_type="StockHold",
                aggregate_id=group_id,
                event_type="StockReserved",
                producer="inventory-service",
                payload={"hold_id": group_id, "order_id": data.order_id},
            )
        )
        self.db.commit()
        for h in created_holds:
            self.db.refresh(h)
        HoldCalculator.record_hold_metrics(
            self.db, created_holds, from_status=None, to_status=HoldStatus.RESERVED, now=now
        )
        return HoldCalculator.serialize_group(created_holds), True

    def protect_hold(self, hold_id: str, data: HoldActionRequest | None = None) -> HoldResponse:
        """Protect an active hold as PAYMENT_PENDING before charging customer (UC-028)."""
        holds = self._load_group(hold_id)
        now = datetime.now(UTC)
        changed = False
        for hold in holds:
            HoldCalculator.verify_guard(hold, data)
            if hold.status == HoldStatus.PAYMENT_PENDING:
                continue
            if (
                hold.status != HoldStatus.RESERVED
                or HoldCalculator.ensure_utc(hold.expires_at) <= now
            ):
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail={
                        "code": "HOLD_NOT_PROTECTABLE",
                        "message": "Hold is expired or not in RESERVED state",
                    },
                )
            hold.status = HoldStatus.PAYMENT_PENDING
            changed = True
        self.db.commit()
        if changed:
            HoldCalculator.record_hold_metrics(
                self.db,
                holds,
                from_status=HoldStatus.RESERVED,
                to_status=HoldStatus.PAYMENT_PENDING,
                now=now,
            )
        return HoldCalculator.serialize_group(holds)

    def consume_hold(self, hold_id: str, data: HoldActionRequest | None = None) -> HoldResponse:
        """Mark hold CONSUMED after verified payment and emit StockConsumed outbox (UC-028)."""
        holds = self._load_group(hold_id)
        now = datetime.now(UTC)
        prev_status = holds[0].status
        consumable = {HoldStatus.RESERVED, HoldStatus.PAYMENT_PENDING, HoldStatus.RECONCILING}
        changed = False
        for hold in holds:
            HoldCalculator.verify_guard(hold, data)
            if hold.status == HoldStatus.CONSUMED:
                continue
            if hold.status not in consumable:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail={
                        "code": "HOLD_CONFLICT",
                        "message": f"Cannot consume {hold.status} hold",
                    },
                )
            if (
                hold.status == HoldStatus.RESERVED
                and HoldCalculator.ensure_utc(hold.expires_at) <= now
            ):
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail={"code": "HOLD_EXPIRED", "message": "Reserved hold has expired"},
                )
            hold.status = HoldStatus.CONSUMED
            hold.consumed_at = now
            changed = True
        if changed:
            self.db.add(
                EventOutbox(
                    aggregate_type="StockHold",
                    aggregate_id=holds[0].hold_group_id,
                    event_type="StockConsumed",
                    producer="inventory-service",
                    payload={
                        "hold_id": holds[0].hold_group_id,
                        "order_id": holds[0].reference_id,
                    },
                )
            )
            self.db.commit()
            HoldCalculator.record_hold_metrics(
                self.db, holds, from_status=prev_status, to_status=HoldStatus.CONSUMED, now=now
            )
        return HoldCalculator.serialize_group(holds)

    def release_hold(self, hold_id: str, data: HoldActionRequest | None = None) -> HoldResponse:
        """Release an unconsumed hold, restore available stock, and emit StockHoldReleased."""
        holds = self._load_group(hold_id)
        now = datetime.now(UTC)
        prev_status = holds[0].status
        changed = False
        for hold in holds:
            HoldCalculator.verify_guard(hold, data)
            if hold.status == HoldStatus.CONSUMED:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail={
                        "code": "HOLD_CONFLICT",
                        "message": "Hold cannot be released after consumption",
                    },
                )
            if hold.status in {HoldStatus.RELEASED, HoldStatus.EXPIRED}:
                continue
            stock = self.db.query(Stock).filter(Stock.id == hold.stock_id).first()
            if stock is not None:
                stock.reserved_quantity = max(Decimal("0"), stock.reserved_quantity - hold.quantity)
            hold.status = HoldStatus.RELEASED
            hold.released_at = now
            changed = True
        if changed:
            self.db.add(
                EventOutbox(
                    aggregate_type="StockHold",
                    aggregate_id=holds[0].hold_group_id,
                    event_type="StockHoldReleased",
                    producer="inventory-service",
                    payload={
                        "hold_id": holds[0].hold_group_id,
                        "order_id": holds[0].reference_id,
                    },
                )
            )
            self.db.commit()
            HoldCalculator.record_hold_metrics(
                self.db, holds, from_status=prev_status, to_status=HoldStatus.RELEASED, now=now
            )
        return HoldCalculator.serialize_group(holds)

    async def expire_holds(
        self,
        *,
        cookies: dict[str, str] | None = None,
        request_id: str | None = None,
    ) -> dict[str, int]:
        """Conditionally expire overdue RESERVED holds, protecting unclear payments (BR-009)."""
        now = datetime.now(UTC)
        candidates = (
            self.db.query(StockHold)
            .filter(StockHold.status == HoldStatus.RESERVED, StockHold.is_deleted.is_(False))
            .all()
        )
        grouped: dict[str, list[StockHold]] = {}
        for row in candidates:
            if HoldCalculator.ensure_utc(row.expires_at) <= now:
                grouped.setdefault(row.hold_group_id, []).append(row)

        expired_count = 0
        protected_count = 0
        for group_holds in grouped.values():
            unclear = await self.payment_client.is_payment_unclear(
                group_holds[0].reference_id,
                cookies=cookies,
                request_id=request_id,
            )
            if unclear:
                for hold in group_holds:
                    hold.status = HoldStatus.PAYMENT_PENDING
                protected_count += 1
                HoldCalculator.record_hold_metrics(
                    self.db, group_holds, from_status=HoldStatus.RESERVED, to_status=HoldStatus.PAYMENT_PENDING, now=now
                )
            else:
                for hold in group_holds:
                    stock = self.db.query(Stock).filter(Stock.id == hold.stock_id).first()
                    if stock is not None:
                        stock.reserved_quantity = max(
                            Decimal("0"),
                            stock.reserved_quantity - hold.quantity,
                        )
                    hold.status = HoldStatus.EXPIRED
                    hold.released_at = now
                expired_count += 1
                HoldCalculator.record_hold_metrics(
                    self.db, group_holds, from_status=HoldStatus.RESERVED, to_status=HoldStatus.EXPIRED, now=now
                )
        self.db.commit()
        return {"expired_count": expired_count, "protected_count": protected_count}
