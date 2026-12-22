"""WarehouseService for UC-019 with MAIN/KITCHEN hierarchy."""

from decimal import Decimal

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.clients.restaurant_client import RestaurantClient
from app.models.hold_status import HoldStatus
from app.models.stock import Stock
from app.models.stock_hold import StockHold
from app.models.warehouse import Warehouse
from app.models.warehouse_type import WarehouseType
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

    def get_main_warehouse(self, branch_id: str) -> Warehouse:
        """Return the MAIN warehouse for a branch or raise 404."""
        warehouse = (
            self.db.query(Warehouse)
            .filter(
                Warehouse.branch_id == branch_id,
                Warehouse.warehouse_type == WarehouseType.MAIN,
                Warehouse.is_active.is_(True),
                Warehouse.is_deleted.is_(False),
            )
            .first()
        )
        if warehouse is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={
                    "code": "MAIN_WAREHOUSE_NOT_FOUND",
                    "message": f"MAIN warehouse not configured for branch '{branch_id}'",
                },
            )
        return warehouse

    def get_zone_warehouses(self, branch_id: str) -> list[Warehouse]:
        """Return all active non-deleted ZONE warehouses for a branch."""
        return (
            self.db.query(Warehouse)
            .filter(
                Warehouse.branch_id == branch_id,
                Warehouse.warehouse_type == WarehouseType.ZONE,
                Warehouse.is_active.is_(True),
                Warehouse.is_deleted.is_(False),
            )
            .order_by(Warehouse.created_at.asc())
            .all()
        )

    def get_zone_warehouse(self, branch_id: str) -> Warehouse:
        """Return the primary active ZONE warehouse (e.g. Kitchen/Bar) for a branch or raise 404."""
        warehouse = (
            self.db.query(Warehouse)
            .filter(
                Warehouse.branch_id == branch_id,
                Warehouse.warehouse_type == WarehouseType.ZONE,
                Warehouse.is_active.is_(True),
                Warehouse.is_deleted.is_(False),
            )
            .order_by(Warehouse.created_at.asc())
            .first()
        )
        if warehouse is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={
                    "code": "ZONE_WAREHOUSE_NOT_FOUND",
                    "message": f"ZONE warehouse not configured for branch '{branch_id}'",
                },
            )
        return warehouse

    def get_kitchen_warehouse(self, branch_id: str) -> Warehouse:
        """Backward-compatible alias returning the primary ZONE warehouse."""
        return self.get_zone_warehouse(branch_id)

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
                    [
                        HoldStatus.RESERVED,
                        HoldStatus.PAYMENT_PENDING,
                        HoldStatus.RECONCILING,
                    ]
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

    def _validate_warehouse_hierarchy(
        self,
        branch_id: str,
        warehouse_type: WarehouseType,
        parent_warehouse_id: str | None,
        exclude_warehouse_id: str | None = None,
    ) -> None:
        """Validate MAIN/KITCHEN hierarchy constraints."""
        # Check MAIN warehouse uniqueness per branch
        if warehouse_type == WarehouseType.MAIN:
            query = self.db.query(Warehouse).filter(
                Warehouse.branch_id == branch_id,
                Warehouse.warehouse_type == WarehouseType.MAIN,
                Warehouse.is_deleted.is_(False),
            )
            if exclude_warehouse_id is not None:
                query = query.filter(Warehouse.id != exclude_warehouse_id)
            if query.first() is not None:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail={
                        "code": "MAIN_WAREHOUSE_EXISTS",
                        "message": "Branch already has a MAIN warehouse",
                    },
                )
            # MAIN warehouse cannot have a parent
            if parent_warehouse_id is not None:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail={
                        "code": "INVALID_PARENT_WAREHOUSE",
                        "message": "MAIN warehouse cannot have a parent warehouse",
                    },
                )

        # Operational child warehouses (ZONE: Kitchen/Bar) must have a parent MAIN warehouse
        if warehouse_type == WarehouseType.ZONE:
            if parent_warehouse_id is None:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail={
                        "code": "PARENT_WAREHOUSE_REQUIRED",
                        "message": "ZONE warehouse must have a parent MAIN warehouse",
                    },
                )
            parent = self.get_by_id(parent_warehouse_id)
            if parent is None:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail={
                        "code": "PARENT_WAREHOUSE_NOT_FOUND",
                        "message": "Parent warehouse not found",
                    },
                )
            if parent.branch_id != branch_id:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail={
                        "code": "PARENT_WAREHOUSE_BRANCH_MISMATCH",
                        "message": "Parent warehouse must belong to the same branch",
                    },
                )
            if parent.warehouse_type != WarehouseType.MAIN:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail={
                        "code": "PARENT_MUST_BE_MAIN",
                        "message": "Parent warehouse must be of type MAIN",
                    },
                )

    async def create(
        self,
        data: WarehouseCreateRequest,
        *,
        cookies: dict[str, str] | None = None,
        request_id: str | None = None,
    ) -> Warehouse:
        """Verify branch via Restaurant Service and create a branch warehouse (UC-019)."""
        await self.restaurant_client.get_branch(
            data.branch_id,
            cookies=cookies,
            request_id=request_id,
        )

        # Validate hierarchy constraints
        self._validate_warehouse_hierarchy(
            data.branch_id,
            data.warehouse_type,
            data.parent_warehouse_id,
        )

        # Only MAIN warehouse can be default
        if data.warehouse_type == WarehouseType.ZONE and data.is_default:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={
                    "code": "ZONE_CANNOT_BE_DEFAULT",
                    "message": "ZONE warehouse cannot be the default warehouse",
                },
            )

        if data.is_default:
            self._ensure_no_other_default(data.branch_id)

        warehouse = Warehouse(
            branch_id=data.branch_id,
            name=data.name,
            warehouse_type=data.warehouse_type,
            parent_warehouse_id=data.parent_warehouse_id,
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
                detail={
                    "code": "WAREHOUSE_NOT_FOUND",
                    "message": "Warehouse not found",
                },
            )

        # Validate hierarchy constraints if warehouse_type or parent_warehouse_id is changing
        new_type = (
            data.warehouse_type if data.warehouse_type is not None else warehouse.warehouse_type
        )
        new_parent = (
            data.parent_warehouse_id
            if data.parent_warehouse_id is not None
            else warehouse.parent_warehouse_id
        )

        self._validate_update_constraints(warehouse, data, new_type, new_parent)

        if data.name is not None:
            warehouse.name = data.name
        if data.warehouse_type is not None:
            warehouse.warehouse_type = data.warehouse_type
        if data.parent_warehouse_id is not None:
            warehouse.parent_warehouse_id = data.parent_warehouse_id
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

    def _validate_update_constraints(
        self,
        warehouse: Warehouse,
        data: WarehouseUpdateRequest,
        new_type: WarehouseType,
        new_parent: str | None,
    ) -> None:
        """Validate hierarchy, default, and inventory constraints for updates."""
        if data.warehouse_type is not None or data.parent_warehouse_id is not None:
            self._validate_warehouse_hierarchy(
                warehouse.branch_id,
                new_type,
                new_parent,
                exclude_warehouse_id=warehouse.id,
            )

        if new_type == WarehouseType.ZONE and data.is_default is True:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={
                    "code": "ZONE_CANNOT_BE_DEFAULT",
                    "message": "ZONE warehouse cannot be the default warehouse",
                },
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

    def soft_delete(self, warehouse_id: str) -> None:
        """Soft-delete a warehouse when zero stock and zero open holds remain (BR-017)."""
        warehouse = self.get_by_id(warehouse_id)
        if warehouse is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={
                    "code": "WAREHOUSE_NOT_FOUND",
                    "message": "Warehouse not found",
                },
            )
        if self._has_blocking_inventory(warehouse.id):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "WAREHOUSE_IN_USE",
                    "message": "Cannot delete warehouse with stock or open holds",
                },
            )
        # Check if this is a MAIN warehouse with child ZONE warehouses
        if warehouse.warehouse_type == WarehouseType.MAIN:
            children = (
                self.db.query(Warehouse)
                .filter(
                    Warehouse.parent_warehouse_id == warehouse.id,
                    Warehouse.is_deleted.is_(False),
                )
                .first()
            )
            if children is not None:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail={
                        "code": "MAIN_HAS_CHILDREN",
                        "message": "Cannot delete MAIN warehouse with active ZONE children",
                    },
                )

        warehouse.is_deleted = True
        warehouse.is_active = False
        warehouse.is_default = False
        self.db.commit()
