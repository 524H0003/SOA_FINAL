"""TableOperationType enumeration for table merge/transfer/split audit."""

from __future__ import annotations

import enum


class TableOperationType(enum.StrEnum):
    """Supported table restructuring operations."""

    MERGE = "MERGE"
    TRANSFER = "TRANSFER"
    SPLIT = "SPLIT"
