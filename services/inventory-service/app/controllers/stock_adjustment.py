"""Stock Adjustment controller providing CRUD operations for stock adjustments."""

from fastapi import Depends, HTTPException, Query, status
from fastapi_controllers import get, post, router
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.stock.stock_adjustment_create_request import StockAdjustmentCreateRequest
from app.schemas.stock.stock_adjustment_response import StockAdjustmentResponse
from app.services.stock.stock_adjustment_service import StockAdjustmentService


@router(prefix="/stock-adjustments", tags=["Stock Adjustments"])
class StockAdjustmentController:
    """Stock Adjustment controller for managing stock adjustment operations."""

    def __init__(self, db: Session = Depends(get_db)) -> None:
        """Initialize the stock adjustment controller."""
        self.stockAdjustmentService = StockAdjustmentService(db)

    @post(
        "",
        response_model=StockAdjustmentResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Create New Stock Adjustment",
    )
    def create_stock_adjustment(
        self, request: StockAdjustmentCreateRequest
    ) -> StockAdjustmentResponse:
        """Create a new stock adjustment."""
        adjustment = self.stockAdjustmentService.create_stock_adjustment(request)
        return StockAdjustmentResponse.model_validate(adjustment)

    @get(
        "",
        response_model=list[StockAdjustmentResponse],
        summary="List All Stock Adjustments",
    )
    def list_stock_adjustments(
        self,
        skip: int = Query(0, ge=0),
        limit: int = Query(100, ge=1, le=1000),
    ) -> list[StockAdjustmentResponse]:
        """List all stock adjustments."""
        adjustments = self.stockAdjustmentService.list_stock_adjustments(skip, limit)
        return [StockAdjustmentResponse.model_validate(a) for a in adjustments]

    @get(
        "/{adjustment_id}",
        response_model=StockAdjustmentResponse,
        summary="Get Stock Adjustment by ID",
    )
    def get_stock_adjustment(self, adjustment_id: str) -> StockAdjustmentResponse:
        """Get stock adjustment by ID."""
        adjustment = self.stockAdjustmentService.get_stock_adjustment(adjustment_id)
        if not adjustment:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Stock adjustment not found"
            )
        return StockAdjustmentResponse.model_validate(adjustment)
