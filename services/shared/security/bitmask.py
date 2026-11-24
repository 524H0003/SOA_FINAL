"""Module cung cấp cơ chế phân quyền Role-Based Access Control bằng Bitmask."""

from typing import Dict, Any
from fastapi import Depends, HTTPException, status, Request
from shared.clients.user_auth_client import UserAuthClient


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
    """Dependency kiểm tra quyền hạn dựa trên bitmask của người dùng.

    Dependency này gọi tới user-auth-service để xác thực cookie và lấy permissions_bitmask.

    Attributes:
        required_bits (int): Tổng các bit quyền yêu cầu để truy cập endpoint.
    """

    def __init__(self, required_bits: int) -> None:
        """Khởi tạo dependency với các bit quyền yêu cầu."""
        self.required_bits: int = required_bits

    def __call__(
        self,
        request: Request,
        auth_client: UserAuthClient = Depends(),
    ) -> Dict[str, Any]:
        """Xác thực người dùng thông qua cookie và kiểm tra quyền hạn bằng phép toán bitwise AND.

        Args:
            request (Request): FastAPI Request object để truy cập cookies.
            auth_client (UserAuthClient): Client để gọi user-auth-service.

        Returns:
            Dict[str, Any]: Payload chứa thông tin người dùng được lấy từ user-auth-service.

        Raises:
            HTTPException: Trả về lỗi 401 nếu không thể xác thực hoặc 403 nếu thiếu quyền.
        """
        cookies = request.cookies
        try:
            user_info: Dict[str, Any] = auth_client.get_current_user(cookies=cookies)
            user_bitmask: int = int(user_info.get("permissions_bitmask", 0))
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=f"Could not validate credentials: {str(e)}",
            )

        if (user_bitmask & self.required_bits) != self.required_bits:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Insufficient permissions (Bitmask check failed)"
            )
        return user_info