"""Order item router providing CRUD operations for order items."""

from fastapi import Depends, HTTPException, status
from fastapi_controllers import delete, get, post, put, router
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.order_item.order_item_create_request import OrderItemCreateRequest
from app.schemas.order_item.order_item_response import OrderItemResponse
from app.schemas.order_item.order_item_update_request import OrderItemUpdateRequest
from app.services.order.order_service import get_order_item_service


@router(prefix="/api/v1/order-items")
class OrderItemController:
    """Order item controller for managing order item operations."""

    def __init__(self, db: Session = Depends(get_db)) -> None:
        """Initialize the order item controller."""
        self.orderItemService = get_order_item_service(db)

    @post(
        "/",
        response_model=OrderItemResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Create New Order Item",
    )
    async def create_order_item(
        self, body: OrderItemCreateRequest, order_id: str
    ) -> OrderItemResponse:
        """Create a new order item."""
        try:
            item = self.orderItemService.create(body, order_id)
        except ValueError as e:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=str(e),
            ) from None
        return OrderItemResponse.model_validate(item)

    @get(
        "/",
        response_model=list[OrderItemResponse],
        summary="Get All Order Items",
    )
    async def get_order_items(self) -> list[OrderItemResponse]:
        """Retrieve all order items."""
        return [OrderItemResponse.model_validate(i) for i in self.orderItemService.get_all()]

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
        return OrderItemResponse.model_validate(item)

    @get(
        "/order/{order_id}",
        response_model=list[OrderItemResponse],
        summary="Get Order Items by Order ID",
    )
    async def get_order_items_by_order_id(self, order_id: str) -> list[OrderItemResponse]:
        """Retrieve order items by order ID."""
        items = self.orderItemService.get_by_order_id(order_id)
        return [OrderItemResponse.model_validate(i) for i in items]

    @put(
        "/{item_id}",
        response_model=OrderItemResponse,
        summary="Update Order Item",
    )
    async def update_order_item(
        self, item_id: str, body: OrderItemUpdateRequest
    ) -> OrderItemResponse:
        """Update an order item."""
        item = self.orderItemService.update(item_id, body)
        if not item:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Order item not found",
            )
        return OrderItemResponse.model_validate(item)

    @delete(
        "/{item_id}",
        status_code=status.HTTP_204_NO_CONTENT,
        summary="Delete Order Item",
    )
    async def delete_order_item(self, item_id: str) -> None:
        """Delete an order item by ID."""
        deleted = self.orderItemService.delete(item_id)
        if not deleted:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Order item not found",
            )
