"""StockQueryService implementing UC-025 stock visibility, low-stock alerts, and ledger."""

from datetime import date
from decimal import Decimal

from sqlalchemy.orm import Session

from app.models.ingredient import Ingredient
from app.models.stock import Stock
from app.models.stock_ledger import StockLedger
from app.models.warehouse import Warehouse
from app.models.warehouse_type import WarehouseType
from app.schemas.stock.stock_item_response import StockItemResponse
from app.schemas.stock.stock_query_response import StockQueryResponse
from app.services.warehouse.warehouse_service import WarehouseService


def get_or_create_stock(
    db: Session,
    warehouse_id: str,
    ingredient_id: str,
    *,
    expiry_date: date | None = None,
) -> Stock:
    """Fetch or create a non-deleted Stock balance row for (warehouse_id, ingredient_id)."""
    stock = (
        db.query(Stock)
        .filter(
            Stock.warehouse_id == warehouse_id,
            Stock.ingredient_id == ingredient_id,
            Stock.is_deleted.is_(False),
        )
        .first()
    )
    if stock is not None:
        return stock
    stock = Stock(
        warehouse_id=warehouse_id,
        ingredient_id=ingredient_id,
        quantity_on_hand=Decimal("0.0000"),
        reserved_quantity=Decimal("0.0000"),
        primary_expiry_date=expiry_date,
        version=1,
        is_deleted=False,
    )
    db.add(stock)
    db.flush()
    return stock


class StockQueryService:
    """Read-only stock balance and immutable ledger queries (UC-025)."""

    def __init__(self, db: Session) -> None:
        """Initialize StockQueryService with DB session."""
        self.db = db
        self.warehouse_service = WarehouseService(db)

    def query_stock(
        self,
        branch_id: str,
        *,
        keyword: str | None = None,
        low_stock_only: bool = False,
        warehouse_type: WarehouseType | None = None,
        warehouse_id: str | None = None,
    ) -> StockQueryResponse:
        """Return physical, reserved, available, and low-stock flags for a branch warehouse.

        If warehouse_id is provided, filters to that specific warehouse.
        If warehouse_type is provided, filters to matching warehouses of that type (MAIN or ZONE).
        Otherwise, uses the default warehouse for the branch.
        """
        if warehouse_id:
            warehouse = (
                self.db.query(Warehouse)
                .filter(
                    Warehouse.id == warehouse_id,
                    Warehouse.branch_id == branch_id,
                    Warehouse.is_active.is_(True),
                    Warehouse.is_deleted.is_(False),
                )
                .first()
            )
            if warehouse is None:
                raise ValueError(f"Warehouse '{warehouse_id}' not found for branch '{branch_id}'")
            wh_ids = [warehouse.id]
        elif warehouse_type:
            matching_warehouses = (
                self.db.query(Warehouse)
                .filter(
                    Warehouse.branch_id == branch_id,
                    Warehouse.warehouse_type == warehouse_type,
                    Warehouse.is_active.is_(True),
                    Warehouse.is_deleted.is_(False),
                )
                .all()
            )
            if not matching_warehouses:
                raise ValueError(
                    f"{warehouse_type.value} warehouse not found for branch '{branch_id}'"
                )
            warehouse = next(
                (w for w in matching_warehouses if w.is_default), matching_warehouses[0]
            )
            wh_ids = [w.id for w in matching_warehouses]
        else:
            warehouse = self.warehouse_service.get_default_for_branch(branch_id)
            wh_ids = [warehouse.id]

        rows = (
            self.db.query(Stock, Ingredient)
            .join(Ingredient, Stock.ingredient_id == Ingredient.id)
            .filter(
                Stock.warehouse_id.in_(wh_ids),
                Stock.is_deleted.is_(False),
                Ingredient.is_deleted.is_(False),
            )
            .order_by(Ingredient.name.asc())
            .all()
        )
        lowered = keyword.strip().lower() if keyword else None
        items: list[StockItemResponse] = []
        low_count = 0
        for stock, ingredient in rows:
            if (
                lowered
                and lowered not in ingredient.name.lower()
                and lowered not in ingredient.category.lower()
            ):
                continue
            available = stock.quantity_on_hand - stock.reserved_quantity
            is_low = available <= ingredient.min_threshold
            if is_low:
                low_count += 1
            if low_stock_only and not is_low:
                continue
            items.append(
                StockItemResponse(
                    stock_id=stock.id,
                    warehouse_id=stock.warehouse_id,
                    branch_id=branch_id,
                    ingredient_id=ingredient.id,
                    ingredient_name=ingredient.name,
                    category=ingredient.category,
                    unit=ingredient.unit,
                    physical=stock.quantity_on_hand,
                    reserved=stock.reserved_quantity,
                    available=available,
                    min_threshold=ingredient.min_threshold,
                    is_low_stock=is_low,
                    primary_expiry_date=stock.primary_expiry_date,
                    version=stock.version,
                    updated_at=stock.updated_at,
                )
            )
        return StockQueryResponse(
            branch_id=branch_id,
            warehouse_id=warehouse.id,
            total_items=len(items),
            low_stock_count=low_count,
            items=items,
        )

    def list_ledger(
        self,
        *,
        branch_id: str | None = None,
        ingredient_id: str | None = None,
        warehouse_type: WarehouseType | None = None,
        warehouse_id: str | None = None,
    ) -> list[StockLedger]:
        """Return immutable stock_ledger audit entries.

        Filtered by branch, ingredient, and warehouse type or specific warehouse.
        """
        query = self.db.query(StockLedger).filter(StockLedger.is_deleted.is_(False))
        if branch_id:
            if warehouse_id:
                warehouse = (
                    self.db.query(Warehouse)
                    .filter(
                        Warehouse.id == warehouse_id,
                        Warehouse.branch_id == branch_id,
                        Warehouse.is_active.is_(True),
                        Warehouse.is_deleted.is_(False),
                    )
                    .first()
                )
                if warehouse is None:
                    raise ValueError(
                        f"Warehouse '{warehouse_id}' not found for branch '{branch_id}'"
                    )
                wh_ids = [warehouse.id]
            elif warehouse_type:
                matching = (
                    self.db.query(Warehouse)
                    .filter(
                        Warehouse.branch_id == branch_id,
                        Warehouse.warehouse_type == warehouse_type,
                        Warehouse.is_active.is_(True),
                        Warehouse.is_deleted.is_(False),
                    )
                    .all()
                )
                if not matching:
                    raise ValueError(
                        f"{warehouse_type.value} warehouse not found for branch '{branch_id}'"
                    )
                wh_ids = [w.id for w in matching]
            else:
                warehouse = self.warehouse_service.get_default_for_branch(branch_id)
                wh_ids = [warehouse.id]
            query = query.filter(StockLedger.warehouse_id.in_(wh_ids))
        if ingredient_id:
            query = query.filter(StockLedger.ingredient_id == ingredient_id)
        return query.order_by(StockLedger.created_at.desc()).all()
