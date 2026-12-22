"""Base settings fields shared by all microservices."""

from typing import ClassVar

from pydantic_settings import SettingsConfigDict


class BaseServiceSettings:
    """Plain field declarations shared by every service's BaseSettings class."""

    model_config: ClassVar[SettingsConfigDict] = SettingsConfigDict(extra="ignore")

    SSL: bool | None = False
    USER_AUTH_SERVICE_URL: str = "http://user-auth-service"
    RABBITMQ_URL: str = "amqp://soa_rabbit:change_me_rabbit@rabbitmq:5672/"
    EXCHANGE_NAME: str = "soa.events"
    DLQ_NAME: str = "dlq.events"
    OUTBOX_RELAY_INTERVAL_SECONDS: int = 10
    OUTBOX_BATCH_SIZE: int = 50
    METRICS_ENABLED: bool = True
    LOG_LEVEL: str = "INFO"
    CORS_ORIGINS: str = (
        "http://localhost,http://localhost:80,http://localhost:5173,"
        "http://127.0.0.1,http://127.0.0.1:5173"
    )
