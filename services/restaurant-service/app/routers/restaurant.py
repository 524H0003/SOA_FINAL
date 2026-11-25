"""Restaurant router providing CRUD operations for restaurants."""

from fastapi import Depends, HTTPException, status
from fastapi_controllers import delete, get, post, put, router
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.restaurant.restaurant_response import RestaurantResponse
from app.schemas.restaurant.restaurant_schemas import RestaurantCreateRequest
from app.schemas.restaurant.restaurant_update_request import RestaurantUpdateRequest
from app.services.restaurant.restaurant_service import get_restaurant_service


@router(prefix="/api/v1/restaurants")
class RestaurantController:
    """Restaurant controller for managing restaurant operations."""

    def __init__(self, db: Session = Depends(get_db)) -> None:
        """Initialize the restaurant controller."""
        self.restaurantService = get_restaurant_service(db)

    @post(
        "/",
        response_model=RestaurantResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Create New Restaurant",
    )
    async def create_restaurant(self, body: RestaurantCreateRequest) -> RestaurantResponse:
        """Create a new restaurant."""
        restaurant = self.restaurantService.create(body)
        return RestaurantResponse.model_validate(restaurant)

    @get(
        "/",
        response_model=list[RestaurantResponse],
        summary="Get All Restaurants",
    )
    async def get_restaurants(self) -> list[RestaurantResponse]:
        """Retrieve all restaurants."""
        return [RestaurantResponse.model_validate(r) for r in self.restaurantService.get_all()]

    @get(
        "/{restaurant_id}",
        response_model=RestaurantResponse,
        summary="Get Restaurant by ID",
    )
    async def get_restaurant(self, restaurant_id: str) -> RestaurantResponse:
        """Retrieve restaurant by ID."""
        restaurant = self.restaurantService.get_by_id(restaurant_id)
        if not restaurant:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Restaurant not found",
            )
        return RestaurantResponse.model_validate(restaurant)

    @put(
        "/{restaurant_id}",
        response_model=RestaurantResponse,
        summary="Update Restaurant",
    )
    async def update_restaurant(
        self, restaurant_id: str, body: RestaurantUpdateRequest
    ) -> RestaurantResponse:
        """Update a restaurant."""
        restaurant = self.restaurantService.update(restaurant_id, body)
        if not restaurant:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Restaurant not found",
            )
        return RestaurantResponse.model_validate(restaurant)

    @delete(
        "/{restaurant_id}",
        status_code=status.HTTP_204_NO_CONTENT,
        summary="Delete Restaurant",
    )
    async def delete_restaurant(self, restaurant_id: str) -> None:
        """Delete a restaurant."""
        success = self.restaurantService.delete(restaurant_id)
        if not success:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Restaurant not found",
            )
