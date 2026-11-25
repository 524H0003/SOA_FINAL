"""Stock Receipt controller providing CRUD operations for stock receipts."""

from fastapi import Depends, HTTPException, Query, status
from fastapi_controllers import get, post, router
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.stock.stock_receipt_create_request import StockReceiptCreateRequest
from app.schemas.stock.stock_receipt_response import StockReceiptResponse
from app.services.stock.stock_receipt_service import StockReceiptService


@router(prefix="/stock-receipts", tags=["Stock Receipts"])
class StockReceiptController:
    """Stock Receipt controller for managing stock receipt operations."""

    def __init__(self, db: Session = Depends(get_db)) -> None:
        """Initialize the stock receipt controller."""
        self.stockReceiptService = StockReceiptService(db)

    @post(
        "",
        response_model=StockReceiptResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Create New Stock Receipt",
    )
    def create_stock_receipt(self, request: StockReceiptCreateRequest) -> StockReceiptResponse:
        """Create a new stock receipt."""
        receipt = self.stockReceiptService.create_stock_receipt(request)
        return StockReceiptResponse.model_validate(receipt)

    @get(
        "",
        response_model=list[StockReceiptResponse],
        summary="List All Stock Receipts",
    )
    def list_stock_receipts(
        self,
        skip: int = Query(0, ge=0),
        limit: int = Query(100, ge=1, le=1000),
    ) -> list[StockReceiptResponse]:
        """List all stock receipts."""
        receipts = self.stockReceiptService.list_stock_receipts(skip, limit)
        return [StockReceiptResponse.model_validate(r) for r in receipts]

    @get(
        "/{receipt_id}",
        response_model=StockReceiptResponse,
        summary="Get Stock Receipt by ID",
    )
    def get_stock_receipt(self, receipt_id: str) -> StockReceiptResponse:
        """Get stock receipt by ID."""
        receipt = self.stockReceiptService.get_stock_receipt(receipt_id)
        if not receipt:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Stock receipt not found"
            )
        return StockReceiptResponse.model_validate(receipt)
