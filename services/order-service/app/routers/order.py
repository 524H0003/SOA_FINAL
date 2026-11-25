"""Order router providing CRUD operations for orders."""

from fastapi import Depends, HTTPException, status
from fastapi_controllers import delete, get, post, put, router
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.order_status import OrderStatus
from app.schemas.order.order_response import OrderResponse
from app.schemas.order.order_schemas import OrderCreateRequest
from app.schemas.order.order_status_update_request import OrderStatusUpdateRequest
from app.services.order.order_service import get_order_service


@router(prefix="/api/v1/orders")
class OrderController:
    """Order controller for managing order operations."""

    def __init__(self, db: Session = Depends(get_db)) -> None:
        """Initialize the order controller."""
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
        return OrderResponse.model_validate(order)

    @get(
        "/",
        response_model=list[OrderResponse],
        summary="Get All Orders",
    )
    async def get_orders(self) -> list[OrderResponse]:
        """Retrieve all orders."""
        return [OrderResponse.model_validate(o) for o in self.orderService.get_all()]

    @get(
        "/user/{user_id}",
        response_model=list[OrderResponse],
        summary="Get Orders by User ID",
    )
    async def get_orders_by_user(self, user_id: str) -> list[OrderResponse]:
        """Retrieve orders by user ID."""
        return [OrderResponse.model_validate(o) for o in self.orderService.get_by_user_id(user_id)]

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
        return OrderResponse.model_validate(order)

    @put(
        "/{order_id}/status",
        response_model=OrderResponse,
        summary="Update Order Status",
    )
    async def update_order_status(
        self, order_id: str, body: OrderStatusUpdateRequest
    ) -> OrderResponse:
        """Update order status."""
        # Validate status before creating enum
        valid_statuses = [s.value for s in OrderStatus]
        if body.status not in valid_statuses:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail="Invalid order status",
            )
        order_status = OrderStatus(body.status)
        order = self.orderService.update_status(order_id, order_status)
        if not order:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Order not found",
            )
        return OrderResponse.model_validate(order)

    @delete(
        "/{order_id}",
        status_code=status.HTTP_204_NO_CONTENT,
        summary="Delete Order",
    )
    async def delete_order(self, order_id: str) -> None:
        """Delete an order by ID."""
        deleted = self.orderService.delete(order_id)
        if not deleted:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Order not found",
            )
