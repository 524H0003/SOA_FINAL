"""Serializers that convert persisted entities into public API responses."""

from app.core.config import settings
from app.core.media_url import format_media_url
from app.models.branch import Branch
from app.models.menu_item import MenuItem
from app.models.restaurant import Restaurant
from app.schemas.branch.branch_response import BranchResponse
from app.schemas.menu_item.menu_item_modifier_response import MenuItemModifierResponse
from app.schemas.menu_item.menu_item_response import MenuItemResponse
from app.schemas.restaurant.restaurant_detail_response import RestaurantDetailResponse
from app.schemas.restaurant.restaurant_response import RestaurantResponse


def serialize_restaurant(record: Restaurant) -> RestaurantResponse:
    """Serialize a restaurant with a public media URL derived from its image key."""
    return RestaurantResponse(
        id=record.id,
        name=record.name,
        description=record.description,
        image_url=format_media_url(
            record.image_key,
            settings.MEDIA_BASE_URL,
            settings.MINIO_BUCKET,
        ),
        is_active=record.is_active,
        created_at=record.created_at,
        updated_at=record.updated_at,
    )


def serialize_restaurant_detail(
    record: Restaurant,
    branches: list[Branch],
) -> RestaurantDetailResponse:
    """Serialize a restaurant and its branches with a derived public media URL."""
    return RestaurantDetailResponse(
        id=record.id,
        name=record.name,
        description=record.description,
        image_url=format_media_url(
            record.image_key,
            settings.MEDIA_BASE_URL,
            settings.MINIO_BUCKET,
        ),
        is_active=record.is_active,
        created_at=record.created_at,
        updated_at=record.updated_at,
        branches=[BranchResponse.model_validate(branch) for branch in branches],
    )


def serialize_menu_item(item: MenuItem) -> MenuItemResponse:
    """Serialize a menu item with a public media URL derived from its image key."""
    return MenuItemResponse(
        id=item.id,
        category_id=item.category_id,
        name=item.name,
        description=item.description,
        station=item.station,
        price=item.price,
        prep_time_minutes=item.prep_time_minutes,
        image_url=format_media_url(
            item.image_key,
            settings.MEDIA_BASE_URL,
            settings.MINIO_BUCKET,
        ),
        badge=item.badge,
        recipe_steps=list(item.recipe_steps),
        state=item.state,
        is_available=item.is_available,
        version=item.version,
        modifiers=[
            MenuItemModifierResponse.model_validate(mod)
            for mod in item.modifiers
            if not mod.is_deleted
        ],
        created_at=item.created_at,
        updated_at=item.updated_at,
    )
