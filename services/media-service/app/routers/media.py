"""MediaController exposing authenticated upload and delete endpoints."""

from app.core.auth_guard import AuthGuard, get_user_auth_client
from app.core.dependencies import get_media_service
from app.models.media_entity_type import MediaEntityType
from app.schemas.media_delete_response import MediaDeleteResponse
from app.schemas.media_upload_response import MediaUploadResponse
from app.services.media_service import MediaService
from fastapi import Depends, File, Form, Request, UploadFile, status
from fastapi_controllers import delete, post, router

from shared.clients.user_auth_client import UserAuthClient
from shared.security.bitmask import MENU_MANAGE


@router(prefix="/api/v1/media")
class MediaController:
    """Upload and delete restaurant media objects (MENU_MANAGE)."""

    def __init__(
        self,
        service: MediaService = Depends(get_media_service),
        auth_client: UserAuthClient = Depends(get_user_auth_client),
    ) -> None:
        """Initialize MediaController with its domain service and auth guard."""
        self.service = service
        self.auth = AuthGuard(auth_client)

    @post(
        "/upload",
        response_model=MediaUploadResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Upload Media Object",
    )
    async def upload_media(
        self,
        request: Request,
        file: UploadFile = File(...),
        entity_type: MediaEntityType = Form(MediaEntityType.MENU_ITEMS),
    ) -> MediaUploadResponse:
        """Store an image in MinIO and return its public delivery URL."""
        await self.auth.require_permission(request, MENU_MANAGE)
        return await self.service.upload(file, entity_type)

    @delete(
        "",
        response_model=MediaDeleteResponse,
        summary="Delete Media Object",
    )
    async def delete_media(
        self,
        request: Request,
        object_key: str,
    ) -> MediaDeleteResponse:
        """Delete a previously uploaded media object."""
        await self.auth.require_permission(request, MENU_MANAGE)
        return self.service.delete(object_key)
