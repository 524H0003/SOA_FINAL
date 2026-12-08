"""ShelfLifeCatalogResponse schema for GET /api/v1/shelf-life/items (UC-038)."""

from pydantic import BaseModel

from app.schemas.shelf_life.label_template_config_response import (
    LabelTemplateConfigResponse,
)
from app.schemas.shelf_life.prep_template_response import PrepTemplateResponse
from app.schemas.shelf_life.shelf_life_label_response import ShelfLifeLabelResponse
from app.schemas.shelf_life.shelf_life_rule_response import ShelfLifeRuleResponse


class ShelfLifeCatalogResponse(BaseModel):
    """Aggregated shelf-life rules, prep templates, thermal layout, and active branch labels."""

    rules: list[ShelfLifeRuleResponse]
    prep_templates: list[PrepTemplateResponse]
    label_config: LabelTemplateConfigResponse | None = None
    labels: list[ShelfLifeLabelResponse]
