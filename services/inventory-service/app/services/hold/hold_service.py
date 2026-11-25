"""HoldService definition."""

from datetime import UTC, datetime

from sqlalchemy.orm import Session

from app.models.hold import Hold
from app.models.hold_status import HoldStatus
from app.models.inventory import Inventory
from app.models.inventory_ledger import InventoryLedger
from app.schemas.hold.hold_confirm_request import HoldConfirmRequest
from app.schemas.hold.hold_consume_request import HoldConsumeRequest
from app.schemas.hold.hold_create_request import HoldCreateRequest
from app.schemas.hold.hold_release_request import HoldReleaseRequest


class HoldService:
    """Service for hold operations."""

    def __init__(self, db: Session) -> None:
        """Initialize the service."""
        self.db = db

    def create_hold(self, request: HoldCreateRequest) -> Hold:
        """Create a new hold and reserve inventory."""
        # Reserve inventory
        inventory = (
            self.db.query(Inventory)
            .filter(
                Inventory.warehouse_id == request.warehouse_id,
                Inventory.ingredient_id == request.ingredient_id,
            )
            .first()
        )
        if not inventory:
            raise ValueError("Inventory not found")

        available = inventory.quantity - inventory.reserved_quantity
        if available < request.quantity_held:
            raise ValueError("Insufficient available quantity")

        inventory.reserved_quantity += request.quantity_held

        # Create hold
        hold = Hold(
            warehouse_id=request.warehouse_id,
            ingredient_id=request.ingredient_id,
            order_id=request.order_id,
            quantity_held=request.quantity_held,
            unit=request.unit,
            status=HoldStatus.ACTIVE,
            expires_at=request.expires_at,
        )
        self.db.add(hold)
        self.db.flush()  # Flush to get hold.id

        # Create ledger entry
        ledger = InventoryLedger(
            warehouse_id=request.warehouse_id,
            ingredient_id=request.ingredient_id,
            movement_type="hold",
            reference_type="hold",
            reference_id=hold.id,
            quantity_change=-request.quantity_held,
            quantity_before=available,
            quantity_after=available - request.quantity_held,
            unit=request.unit,
            notes=f"Hold for order {request.order_id}",
        )
        self.db.add(ledger)

        self.db.commit()
        self.db.refresh(hold)
        return hold

    def get_hold(self, hold_id: str) -> Hold | None:
        """Get hold by ID."""
        return self.db.query(Hold).filter(Hold.id == hold_id).first()

    def get_holds_by_order(self, order_id: str) -> list[Hold]:
        """Get all holds for an order."""
        return self.db.query(Hold).filter(Hold.order_id == order_id).all()

    def list_holds(self, skip: int = 0, limit: int = 100) -> list[Hold]:
        """List all holds with pagination."""
        return self.db.query(Hold).offset(skip).limit(limit).all()

    def confirm_hold(self, request: HoldConfirmRequest) -> Hold | None:
        """Confirm a hold (move to PAYMENT_PENDING)."""
        hold = self.get_hold(request.hold_id)
        if hold and hold.status == HoldStatus.ACTIVE:
            hold.status = HoldStatus.PAYMENT_PENDING
            hold.confirmed_at = datetime.now(UTC)
            self.db.commit()
            self.db.refresh(hold)
        return hold

    def release_hold(self, request: HoldReleaseRequest) -> Hold | None:
        """Release a hold and return reserved quantity."""
        hold = self.get_hold(request.hold_id)
        if hold and hold.status in [HoldStatus.ACTIVE, HoldStatus.PAYMENT_PENDING]:
            # Release reserved quantity
            inventory = (
                self.db.query(Inventory)
                .filter(
                    Inventory.warehouse_id == hold.warehouse_id,
                    Inventory.ingredient_id == hold.ingredient_id,
                )
                .first()
            )
            if inventory:
                inventory.reserved_quantity -= hold.quantity_held

            hold.status = HoldStatus.RELEASED
            hold.released_at = datetime.now(UTC)
            hold.notes = request.reason

            # Create ledger entry
            ledger = InventoryLedger(
                warehouse_id=hold.warehouse_id,
                ingredient_id=hold.ingredient_id,
                movement_type="release",
                reference_type="hold",
                reference_id=hold.id,
                quantity_change=hold.quantity_held,
                quantity_before=inventory.quantity - inventory.reserved_quantity
                if inventory
                else 0,
                quantity_after=inventory.quantity - inventory.reserved_quantity
                if inventory
                else hold.quantity_held,
                unit=hold.unit,
                notes=f"Released: {request.reason}",
            )
            self.db.add(ledger)

            self.db.commit()
            self.db.refresh(hold)
        return hold

    def consume_hold(self, request: HoldConsumeRequest) -> Hold | None:
        """Consume a hold (move to CONSUMED)."""
        hold = self.get_hold(request.hold_id)
        if hold and hold.status == HoldStatus.PAYMENT_PENDING:
            # Consume reserved quantity
            inventory = (
                self.db.query(Inventory)
                .filter(
                    Inventory.warehouse_id == hold.warehouse_id,
                    Inventory.ingredient_id == hold.ingredient_id,
                )
                .first()
            )
            if inventory:
                inventory.reserved_quantity -= hold.quantity_held
                inventory.quantity -= hold.quantity_held

            hold.status = HoldStatus.CONSUMED
            hold.consumed_at = datetime.now(UTC)

            # Create ledger entry
            ledger = InventoryLedger(
                warehouse_id=hold.warehouse_id,
                ingredient_id=hold.ingredient_id,
                movement_type="consume",
                reference_type="hold",
                reference_id=hold.id,
                quantity_change=-hold.quantity_held,
                quantity_before=inventory.quantity + hold.quantity_held
                if inventory
                else hold.quantity_held,
                quantity_after=inventory.quantity if inventory else 0,
                unit=hold.unit,
                notes=f"Consumed for order {hold.order_id}",
            )
            self.db.add(ledger)

            self.db.commit()
            self.db.refresh(hold)
        return hold

    def expire_holds(self) -> int:
        """Expire holds that have passed their expiry time."""
        now = datetime.now(UTC)
        expired_holds = (
            self.db.query(Hold)
            .filter(Hold.status == HoldStatus.ACTIVE, Hold.expires_at < now)
            .all()
        )
        count = 0
        for hold in expired_holds:
            # Release reserved quantity
            inventory = (
                self.db.query(Inventory)
                .filter(
                    Inventory.warehouse_id == hold.warehouse_id,
                    Inventory.ingredient_id == hold.ingredient_id,
                )
                .first()
            )
            if inventory:
                inventory.reserved_quantity -= hold.quantity_held

            hold.status = HoldStatus.EXPIRED
            hold.released_at = now

            # Create ledger entry
            ledger = InventoryLedger(
                warehouse_id=hold.warehouse_id,
                ingredient_id=hold.ingredient_id,
                movement_type="release",
                reference_type="hold",
                reference_id=hold.id,
                quantity_change=hold.quantity_held,
                quantity_before=inventory.quantity - inventory.reserved_quantity
                if inventory
                else 0,
                quantity_after=inventory.quantity - inventory.reserved_quantity
                if inventory
                else hold.quantity_held,
                unit=hold.unit,
                notes="Hold expired",
            )
            self.db.add(ledger)
            count += 1

        self.db.commit()
        return count
