"""PaymentMethod enumeration for Payment Service (UC-029..UC-031, UC-045)."""

from enum import StrEnum


class PaymentMethod(StrEnum):
    """Supported payment collection methods."""

    BANK_TRANSFER = "BANK_TRANSFER"
    ONLINE_SEPAY = "ONLINE_SEPAY"
    CASH = "CASH"
    E_WALLET = "E_WALLET"
