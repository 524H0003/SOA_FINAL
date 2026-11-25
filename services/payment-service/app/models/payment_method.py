"""Payment method enumeration."""

import enum


class PaymentMethod(enum.StrEnum):
    """Payment method enumeration."""

    CASH = "cash"
    CARD = "card"
    BANK_TRANSFER = "bank_transfer"
    E_WALLET = "e_wallet"
