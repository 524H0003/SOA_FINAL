"""SePay incoming webhook payload schema for UC-029."""

from decimal import Decimal

from pydantic import BaseModel


class SepayWebhookPayload(BaseModel):
    """Webhook JSON body sent by sepay.vn on bank transfer events."""

    id: int
    gateway: str
    transactionDate: str
    accountNumber: str
    code: str | None = None
    content: str
    transferType: str
    transferAmount: Decimal
    accumulated: Decimal | None = None
    subAccount: str | None = None
    referenceCode: str | None = None
    description: str = ""
