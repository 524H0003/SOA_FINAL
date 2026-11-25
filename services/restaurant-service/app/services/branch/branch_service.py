"""Database CRUD operations for Branch service."""

from sqlalchemy.orm import Session

from app.models.branch import Branch
from app.models.branch_status import BranchStatus
from app.schemas.branch.branch_create_request import BranchCreateRequest
from app.schemas.branch.branch_update_request import BranchUpdateRequest


class BranchService:
    """Service for branch CRUD operations."""

    def __init__(self, db: Session) -> None:
        """Initialize the branch service."""
        self.db = db

    def get_by_id(self, branch_id: str) -> Branch | None:
        """Retrieve branch by ID."""
        return self.db.query(Branch).filter(Branch.id == branch_id).first()

    def get_all(self, restaurant_id: str | None = None) -> list[Branch]:
        """Retrieve all branches, optionally filtered by restaurant."""
        query = self.db.query(Branch)
        if restaurant_id:
            query = query.filter(Branch.restaurant_id == restaurant_id)
        return query.all()

    def create(self, data: BranchCreateRequest) -> Branch:
        """Create a new branch."""
        branch = Branch(
            name=data.name,
            address=data.address,
            phone=data.phone,
            restaurant_id=data.restaurant_id,
        )
        self.db.add(branch)
        self.db.commit()
        self.db.refresh(branch)
        return branch

    def update(self, branch_id: str, data: BranchUpdateRequest) -> Branch | None:
        """Update a branch."""
        branch = self.get_by_id(branch_id)
        if not branch:
            return None
        if data.name is not None:
            branch.name = data.name
        if data.address is not None:
            branch.address = data.address
        if data.phone is not None:
            branch.phone = data.phone
        if data.status is not None:
            branch.status = BranchStatus(data.status)
        self.db.commit()
        self.db.refresh(branch)
        return branch

    def delete(self, branch_id: str) -> bool:
        """Delete a branch."""
        branch = self.get_by_id(branch_id)
        if not branch:
            return False
        self.db.delete(branch)
        self.db.commit()
        return True


def get_branch_service(db: Session) -> BranchService:
    """Dependency to get BranchService instance."""
    return BranchService(db)
