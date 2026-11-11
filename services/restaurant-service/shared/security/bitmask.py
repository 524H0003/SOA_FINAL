"""Module cung cấp cơ chế bảo mật JWT và phân quyền Role-Based Access Control bằng Bitmask."""

from typing import Dict, Any
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
import jwt
from shared.config import settings

security: HTTPBearer = HTTPBearer()


class Permissions:
    """Lớp định nghĩa các hằng số quyền hạn (Permissions) dưới dạng bitmask (lũy thừa của 2)."""

    USER_READ: int = 1 << 0
    USER_WRITE: int = 1 << 1
    MENU_MANAGE: int = 1 << 2
    ORDER_CREATE: int = 1 << 3
    ORDER_PROCESS: int = 1 << 4
    INVENTORY_MAN: int = 1 << 5
    PAYMENT_MAN: int = 1 << 6
    PROMO_MANAGE: int = 1 << 7


class RequireBitmaskPermission:
    """Dependency kiểm tra quyền hạn dựa trên bitmask của token người dùng.

    Attributes:
        required_bits (int): Tổng các bit quyền yêu cầu để truy cập endpoint.
    """

    def __init__(self, required_bits: int) -> None:
        """Khởi tạo dependency với các bit quyền yêu cầu."""
        self.required_bits: int = required_bits

    def __call__(self, credentials: HTTPAuthorizationCredentials = Depends(security)) -> Dict[str, Any]:
        """Xác thực JWT token và kiểm tra quyền hạn bằng phép toán bitwise AND.

        Args:
            credentials (HTTPAuthorizationCredentials): Thông tin xác thực HTTP Bearer từ request header.

        Returns:
            Dict[str, Any]: Payload chứa thông tin người dùng được giải mã từ JWT token.

        Raises:
            HTTPException: Trả về lỗi 401 nếu token không hợp lệ hoặc 403 nếu thiếu quyền.
        """
        token: str = credentials.credentials
        try:
            payload: Dict[str, Any] = jwt.decode(
                token,
                settings.JWT_SECRET_KEY,
                algorithms=[settings.JWT_ALGORITHM]
            )
            user_bitmask: int = int(payload.get("permissions_bitmask", 0))
        except (jwt.PyJWTError, ValueError):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Could not validate credentials",
            )

        if (user_bitmask & self.required_bits) != self.required_bits:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Insufficient permissions (Bitmask check failed)"
            )
        return payload