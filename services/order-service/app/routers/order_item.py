"""Order item router providing CRUD operations for order items."""

from typing import List
from fastapi import Depends, HTTPException, status
from sqlalchemy.orm import Session
from fastapi_controllers import router, get, post

from app.core.database import get_db
from app.schemas.order_schemas import OrderItemResponse, OrderItemCreateRequest
from app.services.order_service import get_order_item_service

@router(prefix="/api/v1/order-items")
class OrderItemController:
    def __init__(self, db: Session = Depends(get_db)):
        self.orderItemService = get_order_item_service(db)

    @post(
        "/",
        response_model=OrderItemResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Create New Order Item",
    )
    async def create_order_item(self, body: OrderItemCreateRequest, order_id: str) -> OrderItemResponse:
        """Create a new order item."""
        item = self.orderItemService.create(body, order_id)
        return item

    @get(
        "/",
        response_model=List[OrderItemResponse],
        summary="Get All Order Items",
    )
    async def get_order_items(self) -> List[OrderItemResponse]:
        """Retrieve all order items."""
        return self.orderItemService.get_all()

    @get(
        "/{item_id}",
        response_model=OrderItemResponse,
        summary="Get Order Item by ID",
    )
    async def get_order_item(self, item_id: str) -> OrderItemResponse:
        """Retrieve order item by ID."""
        item = self.orderItemService.get_by_id(item_id)
        if not item:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Order item not found",
            )
        return item