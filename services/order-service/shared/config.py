"""Module định nghĩa cấu hình hệ thống sử dụng pydantic-settings.

Không sử dụng thư viện os, tất cả biến môi trường được quản lý qua BaseSettings.
"""

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Lớp chứa các thiết lập cấu hình toàn cục cho microservices.

    Attributes:
        PROJECT_NAME (str): Tên định danh của dự án microservices.
        DATABASE_URL (str): Chuỗi kết nối cơ sở dữ liệu PostgreSQL.
        JWT_SECRET_KEY (str): Khóa bí mật dùng để ký và giải mã JWT token.
        JWT_ALGORITHM (str): Thuật toán mã hóa JWT (mặc định HS256).
        JWT_ACCESS_TOKEN_EXPIRE_MINUTES (int): Thời gian hết hạn của token tính bằng phút.
    """

    PROJECT_NAME: str = "Restaurant Microservices"
    DATABASE_URL: str = "postgresql+psycopg2://postgres:postgres@localhost:5432/restaurant_db"
    JWT_SECRET_KEY: str = "super-secret-jwt-key"
    JWT_ALGORITHM: str = "HS256"
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = 60

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )


settings: Settings = Settings()