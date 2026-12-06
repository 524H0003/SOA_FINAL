"""TaxConfigService managing active branch VAT rates."""

from datetime import UTC, datetime

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.branch import Branch
from app.models.tax_config import TaxConfig
from app.schemas.tax_config.tax_config_create_request import TaxConfigCreateRequest


class TaxConfigService:
    """Manage effective tax rate configurations per branch."""

    def __init__(self, db: Session) -> None:
        """Initialize TaxConfigService with DB session."""
        self.db = db

    def list_configs(self, branch_id: str | None = None) -> list[TaxConfig]:
        """List non-deleted tax configurations optionally filtered by branch_id."""
        query = self.db.query(TaxConfig).filter(TaxConfig.is_deleted.is_(False))
        if branch_id:
            query = query.filter(TaxConfig.branch_id == branch_id)
        return query.order_by(TaxConfig.effective_from.desc()).all()

    def create(self, data: TaxConfigCreateRequest) -> TaxConfig:
        """Create a tax configuration for an existing branch."""
        branch = (
            self.db.query(Branch)
            .filter(Branch.id == data.branch_id, Branch.is_deleted.is_(False))
            .first()
        )
        if branch is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "BRANCH_NOT_FOUND", "message": "Branch not found"},
            )
        config = TaxConfig(
            branch_id=data.branch_id,
            tax_rate=data.tax_rate,
            effective_from=data.effective_from or datetime.now(UTC),
            effective_to=data.effective_to,
            is_active=data.is_active,
            is_deleted=False,
        )
        self.db.add(config)
        self.db.commit()
        self.db.refresh(config)
        return config
