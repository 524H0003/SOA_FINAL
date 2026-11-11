"""Order router providing CRUD operations for orders."""

from typing import List
from fastapi import Depends, HTTPException, status
from sqlalchemy.orm import Session
from fastapi_controllers import router, get, post, put

from app.core.database import get_db
from app.schemas.order_schemas import OrderResponse, OrderCreateRequest
from app.services.order_service import get_order_service
from app.models.order import OrderStatus

@router(prefix="/api/v1/orders")
class OrderController:
    def __init__(self, db: Session = Depends(get_db)):
        self.orderService = get_order_service(db)

    @post(
        "/",
        response_model=OrderResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Create New Order",
    )
    async def create_order(self, body: OrderCreateRequest) -> OrderResponse:
        """Create a new order."""
        order = self.orderService.create(body)
        return order

    @get(
        "/",
        response_model=List[OrderResponse],
        summary="Get All Orders",
    )
    async def get_orders(self) -> List[OrderResponse]:
        """Retrieve all orders."""
        return self.orderService.get_all()

    @get(
        "/{order_id}",
        response_model=OrderResponse,
        summary="Get Order by ID",
    )
    async def get_order(self, order_id: str) -> OrderResponse:
        """Retrieve order by ID."""
        order = self.orderService.get_by_id(order_id)
        if not order:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Order not found",
            )
        return order

    @put(
        "/{order_id}/status",
        response_model=OrderResponse,
        summary="Update Order Status",
    )
    async def update_order_status(self, order_id: str, status: OrderStatus) -> OrderResponse:
        """Update order status."""
        order = self.orderService.update_status(order_id, status)
        if not order:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Order not found",
            )
        return order