"""Restaurant router providing CRUD operations for restaurants."""

from typing import List
from fastapi import Depends, HTTPException, status
from sqlalchemy.orm import Session
from fastapi_controllers import router, get, post

from app.core.database import get_db
from app.schemas.restaurant_schemas import RestaurantResponse, RestaurantCreateRequest
from app.services.restaurant_service import get_restaurant_service

@router(prefix="/api/v1/restaurants")
class RestaurantController:
    def __init__(self, db: Session = Depends(get_db)):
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
        return restaurant

    @get(
        "/",
        response_model=List[RestaurantResponse],
        summary="Get All Restaurants",
    )
    async def get_restaurants(self) -> List[RestaurantResponse]:
        """Retrieve all restaurants."""
        return self.restaurantService.get_all()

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
        return restaurant