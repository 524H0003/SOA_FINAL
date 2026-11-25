"""Branch router providing CRUD operations for branches."""

from fastapi import Depends, HTTPException, status
from fastapi_controllers import delete, get, post, put, router
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.branch.branch_create_request import BranchCreateRequest
from app.schemas.branch.branch_response import BranchResponse
from app.schemas.branch.branch_update_request import BranchUpdateRequest
from app.services.branch.branch_service import get_branch_service


@router(prefix="/api/v1/branches")
class BranchController:
    """Branch controller for managing branch operations."""

    def __init__(self, db: Session = Depends(get_db)) -> None:
        """Initialize the branch controller."""
        self.branchService = get_branch_service(db)

    @post(
        "/",
        response_model=BranchResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Create New Branch",
    )
    async def create_branch(self, body: BranchCreateRequest) -> BranchResponse:
        """Create a new branch."""
        branch = self.branchService.create(body)
        return BranchResponse.model_validate(branch)

    @get(
        "/",
        response_model=list[BranchResponse],
        summary="Get All Branches",
    )
    async def get_branches(self, restaurant_id: str | None = None) -> list[BranchResponse]:
        """Retrieve all branches, optionally filtered by restaurant."""
        return [BranchResponse.model_validate(b) for b in self.branchService.get_all(restaurant_id)]

    @get(
        "/{branch_id}",
        response_model=BranchResponse,
        summary="Get Branch by ID",
    )
    async def get_branch(self, branch_id: str) -> BranchResponse:
        """Retrieve branch by ID."""
        branch = self.branchService.get_by_id(branch_id)
        if not branch:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Branch not found",
            )
        return BranchResponse.model_validate(branch)

    @put(
        "/{branch_id}",
        response_model=BranchResponse,
        summary="Update Branch",
    )
    async def update_branch(self, branch_id: str, body: BranchUpdateRequest) -> BranchResponse:
        """Update a branch."""
        branch = self.branchService.update(branch_id, body)
        if not branch:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Branch not found",
            )
        return BranchResponse.model_validate(branch)

    @delete(
        "/{branch_id}",
        status_code=status.HTTP_204_NO_CONTENT,
        summary="Delete Branch",
    )
    async def delete_branch(self, branch_id: str) -> None:
        """Delete a branch."""
        success = self.branchService.delete(branch_id)
        if not success:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Branch not found",
            )
