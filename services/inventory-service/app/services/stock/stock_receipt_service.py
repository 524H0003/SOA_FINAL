"""StockReceiptService implementing UC-021 idempotent inbound receiving and lot expiry."""

from datetime import UTC, datetime

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.ingredient import Ingredient
from app.models.stock_ledger import StockLedger
from app.models.stock_ledger_type import StockLedgerType
from app.models.stock_receipt import StockReceipt
from app.models.stock_receipt_line import StockReceiptLine
from app.schemas.stock.stock_receipt_create_request import StockReceiptCreateRequest
from app.schemas.stock.stock_receipt_line_response import StockReceiptLineResponse
from app.schemas.stock.stock_receipt_response import StockReceiptResponse
from app.services.recipe.recipe_service import convert_quantity
from app.services.stock.stock_query_service import get_or_create_stock
from app.services.warehouse.warehouse_service import WarehouseService


class StockReceiptService:
    """Records inbound stock receipts, lot expiry dates, and ledger credits atomically."""

    def __init__(self, db: Session) -> None:
        """Initialize StockReceiptService with DB session."""
        self.db = db
        self.warehouse_service = WarehouseService(db)

    def serialize(self, receipt: StockReceipt) -> StockReceiptResponse:
        """Serialize a StockReceipt header together with its lot lines."""
        lines = (
            self.db.query(StockReceiptLine)
            .filter(
                StockReceiptLine.receipt_id == receipt.id,
                StockReceiptLine.is_deleted.is_(False),
            )
            .all()
        )
        return StockReceiptResponse(
            id=receipt.id,
            document_no=receipt.document_no,
            purchase_order_id=receipt.purchase_order_id,
            supplier_ref=receipt.supplier_ref,
            warehouse_id=receipt.warehouse_id,
            received_by=receipt.received_by,
            received_at=receipt.received_at,
            lines=[StockReceiptLineResponse.model_validate(line) for line in lines],
        )

    def get_by_id(self, receipt_id: str) -> StockReceipt | None:
        """Return a non-deleted StockReceipt by UUID."""
        return (
            self.db.query(StockReceipt)
            .filter(StockReceipt.id == receipt_id, StockReceipt.is_deleted.is_(False))
            .first()
        )

    def list_receipts(self, branch_id: str | None = None) -> list[StockReceiptResponse]:
        """List non-deleted inbound receipts optionally filtered by branch."""
        query = self.db.query(StockReceipt).filter(StockReceipt.is_deleted.is_(False))
        if branch_id:
            warehouse = self.warehouse_service.get_default_for_branch(branch_id)
            query = query.filter(StockReceipt.warehouse_id == warehouse.id)
        receipts = query.order_by(StockReceipt.received_at.desc()).all()
        return [self.serialize(r) for r in receipts]

    def apply_receipt_in_tx(
        self,
        data: StockReceiptCreateRequest,
        *,
        warehouse_id: str,
        received_by: str,
        idempotency_key: str | None = None,
    ) -> StockReceipt:
        """Stage StockReceipt, lot lines, Stock increments, and StockLedger in active tx."""
        existing_doc = (
            self.db.query(StockReceipt)
            .filter(
                StockReceipt.document_no == data.document_no,
                StockReceipt.is_deleted.is_(False),
            )
            .first()
        )
        if existing_doc is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "RECEIPT_DOCUMENT_EXISTS",
                    "message": f"Receipt document '{data.document_no}' already exists",
                },
            )

        receipt = StockReceipt(
            document_no=data.document_no,
            idempotency_key=idempotency_key,
            purchase_order_id=data.purchase_order_id,
            supplier_ref=data.supplier_ref,
            warehouse_id=warehouse_id,
            received_by=received_by,
            received_at=datetime.now(UTC),
            is_deleted=False,
        )
        self.db.add(receipt)
        self.db.flush()

        for line in data.lines:
            ingredient = (
                self.db.query(Ingredient)
                .filter(
                    Ingredient.id == line.ingredient_id,
                    Ingredient.is_deleted.is_(False),
                )
                .first()
            )
            if ingredient is None:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail={
                        "code": "INGREDIENT_NOT_FOUND",
                        "message": f"Ingredient '{line.ingredient_id}' not found",
                    },
                )
            converted_qty = convert_quantity(line.received_qty, line.unit, ingredient.unit)
            self.db.add(
                StockReceiptLine(
                    receipt_id=receipt.id,
                    ingredient_id=ingredient.id,
                    lot_no=line.lot_no,
                    expiry_date=line.expiry_date,
                    received_qty=converted_qty,
                    unit=ingredient.unit,
                    supplier_sku=line.supplier_sku,
                    supplier_item_name=line.supplier_item_name,
                    is_deleted=False,
                )
            )
            stock = get_or_create_stock(
                self.db,
                warehouse_id,
                ingredient.id,
                expiry_date=line.expiry_date,
            )
            before = stock.quantity_on_hand
            stock.quantity_on_hand = before + converted_qty
            if stock.primary_expiry_date is None or line.expiry_date < stock.primary_expiry_date:
                stock.primary_expiry_date = line.expiry_date
            stock.version += 1
            self.db.add(
                StockLedger(
                    stock_id=stock.id,
                    warehouse_id=warehouse_id,
                    ingredient_id=ingredient.id,
                    change_type=StockLedgerType.INBOUND,
                    quantity_change=converted_qty,
                    balance_before=before,
                    balance_after=stock.quantity_on_hand,
                    reference_type="STOCK_RECEIPT",
                    reference_id=receipt.id,
                    actor_id=received_by,
                    reason=f"Receipt {data.document_no} lot {line.lot_no}",
                    supplier_sku=line.supplier_sku,
                    supplier_item_name=line.supplier_item_name,
                    is_deleted=False,
                )
            )
        return receipt

    def create_receipt(
        self,
        data: StockReceiptCreateRequest,
        *,
        received_by: str,
        idempotency_key: str | None = None,
    ) -> tuple[StockReceiptResponse, bool]:
        """Create an inbound receipt idempotently (UC-021).

        Returns (response, created). Validates that the target
        warehouse is MAIN type (only MAIN warehouses can
        receive inbound stock).
        """
        if idempotency_key:
            existing = (
                self.db.query(StockReceipt)
                .filter(
                    StockReceipt.idempotency_key == idempotency_key,
                    StockReceipt.is_deleted.is_(False),
                )
                .first()
            )
            if existing is not None:
                return self.serialize(existing), False

        warehouse = self.warehouse_service.get_main_warehouse(data.branch_id)
        receipt = self.apply_receipt_in_tx(
            data,
            warehouse_id=warehouse.id,
            received_by=received_by,
            idempotency_key=idempotency_key,
        )
        self.db.commit()
        self.db.refresh(receipt)
        return self.serialize(receipt), True
