"""WarehouseService implementing UC-020 (1 branch = 1 default warehouse)."""

from decimal import Decimal

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.clients.restaurant_client import RestaurantClient
from app.models.hold_status import HoldStatus
from app.models.stock import Stock
from app.models.stock_hold import StockHold
from app.models.warehouse import Warehouse
from app.schemas.warehouse.warehouse_create_request import WarehouseCreateRequest
from app.schemas.warehouse.warehouse_update_request import WarehouseUpdateRequest


class WarehouseService:
    """Manages branch warehouses and enforces the single default warehouse invariant."""

    def __init__(
        self,
        db: Session,
        restaurant_client: RestaurantClient | None = None,
    ) -> None:
        """Initialize WarehouseService with DB session and RestaurantClient."""
        self.db = db
        self.restaurant_client = restaurant_client or RestaurantClient()

    def get_by_id(self, warehouse_id: str) -> Warehouse | None:
        """Return a non-deleted warehouse by UUID."""
        return (
            self.db.query(Warehouse)
            .filter(Warehouse.id == warehouse_id, Warehouse.is_deleted.is_(False))
            .first()
        )

    def get_default_for_branch(self, branch_id: str) -> Warehouse:
        """Return the active default warehouse for a branch or raise 404."""
        warehouse = (
            self.db.query(Warehouse)
            .filter(
                Warehouse.branch_id == branch_id,
                Warehouse.is_default.is_(True),
                Warehouse.is_active.is_(True),
                Warehouse.is_deleted.is_(False),
            )
            .first()
        )
        if warehouse is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={
                    "code": "DEFAULT_WAREHOUSE_NOT_FOUND",
                    "message": f"Default warehouse not configured for branch '{branch_id}'",
                },
            )
        return warehouse

    def list_warehouses(self, branch_id: str | None = None) -> list[Warehouse]:
        """List non-deleted warehouses optionally scoped to a branch."""
        query = self.db.query(Warehouse).filter(Warehouse.is_deleted.is_(False))
        if branch_id:
            query = query.filter(Warehouse.branch_id == branch_id)
        return query.order_by(Warehouse.branch_id.asc(), Warehouse.name.asc()).all()

    def _has_blocking_inventory(self, warehouse_id: str) -> bool:
        """Return True if warehouse holds positive stock or active reservations."""
        open_hold = (
            self.db.query(StockHold)
            .filter(
                StockHold.warehouse_id == warehouse_id,
                StockHold.status.in_(
                    [HoldStatus.RESERVED, HoldStatus.PAYMENT_PENDING, HoldStatus.RECONCILING]
                ),
                StockHold.is_deleted.is_(False),
            )
            .first()
        )
        if open_hold is not None:
            return True
        positive_stock = (
            self.db.query(Stock)
            .filter(
                Stock.warehouse_id == warehouse_id,
                Stock.quantity_on_hand > Decimal("0"),
                Stock.is_deleted.is_(False),
            )
            .first()
        )
        return positive_stock is not None

    def _ensure_no_other_default(
        self,
        branch_id: str,
        exclude_warehouse_id: str | None = None,
    ) -> None:
        """Raise 409 if the branch already has another active default warehouse."""
        query = self.db.query(Warehouse).filter(
            Warehouse.branch_id == branch_id,
            Warehouse.is_default.is_(True),
            Warehouse.is_deleted.is_(False),
        )
        if exclude_warehouse_id is not None:
            query = query.filter(Warehouse.id != exclude_warehouse_id)
        if query.first() is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "DEFAULT_WAREHOUSE_EXISTS",
                    "message": "Branch already has a default warehouse",
                },
            )

    async def create(
        self,
        data: WarehouseCreateRequest,
        *,
        cookies: dict[str, str] | None = None,
        request_id: str | None = None,
    ) -> Warehouse:
        """Verify branch via Restaurant Service and create a branch warehouse (UC-020)."""
        await self.restaurant_client.get_branch(
            data.branch_id,
            cookies=cookies,
            request_id=request_id,
        )
        if data.is_default:
            self._ensure_no_other_default(data.branch_id)
        warehouse = Warehouse(
            branch_id=data.branch_id,
            name=data.name,
            storage_type=data.storage_type,
            location=data.location,
            is_default=data.is_default,
            is_active=True,
            is_deleted=False,
        )
        self.db.add(warehouse)
        self.db.commit()
        self.db.refresh(warehouse)
        return warehouse

    def update(self, warehouse_id: str, data: WarehouseUpdateRequest) -> Warehouse:
        """Update warehouse metadata while protecting active stock/holds."""
        warehouse = self.get_by_id(warehouse_id)
        if warehouse is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "WAREHOUSE_NOT_FOUND", "message": "Warehouse not found"},
            )
        if data.is_active is False and self._has_blocking_inventory(warehouse.id):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "WAREHOUSE_IN_USE",
                    "message": "Cannot deactivate warehouse with stock or open holds",
                },
            )
        if data.is_default is True and not warehouse.is_default:
            self._ensure_no_other_default(warehouse.branch_id, warehouse.id)
        if data.name is not None:
            warehouse.name = data.name
        if data.storage_type is not None:
            warehouse.storage_type = data.storage_type
        if data.location is not None:
            warehouse.location = data.location
        if data.is_default is not None:
            warehouse.is_default = data.is_default
        if data.is_active is not None:
            warehouse.is_active = data.is_active
        self.db.commit()
        self.db.refresh(warehouse)
        return warehouse

    def soft_delete(self, warehouse_id: str) -> None:
        """Soft-delete a warehouse when zero stock and zero open holds remain (BR-017)."""
        warehouse = self.get_by_id(warehouse_id)
        if warehouse is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "WAREHOUSE_NOT_FOUND", "message": "Warehouse not found"},
            )
        if self._has_blocking_inventory(warehouse.id):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "WAREHOUSE_IN_USE",
                    "message": "Cannot delete warehouse with stock or open holds",
                },
            )
        warehouse.is_deleted = True
        warehouse.is_active = False
        warehouse.is_default = False
        self.db.commit()
