# SOA Final - Restaurant Management Microservices

Hệ thống quản lý nhà hàng dựa trên kiến trúc Microservices (SOA) được xây dựng với **FastAPI**, sử dụng **OOP Class-Based Views** (`fastapi-utils.cbv`), phân quyền **RBAC Bitmask**, và tuân thủ các tiêu chuẩn: **Strict Type Checking (Mypy)**, **Mandatory Docstrings (Flake8-docstrings)**, **pydantic-settings** (không dùng `os`), và **Unit Tests với Mock (pytest)**.

---

## 🏗️ Kiến trúc Microservices

| Service | Port | Database | Mô tả |
| :--- | :---: | :--- | :--- |
| **user-auth-service** | 8001 | user_auth_db | Xác thực JWT, quản lý User/Role/Permission (Bitmask RBAC) |
| **restaurant-service** | 8002 | restaurant_db | Nhà hàng, bàn ăn, Menu, Danh mục, Món ăn, Modifiers |
| **order-service** | 8003 | order_db | Đơn hàng, chi tiết món, trạng thái, ingredient picks |
| **inventory-service** | 8004 | inventory_db | Nguyên liệu, Recipes (BOM), Nhà cung cấp, Batches, Tồn kho |
| **payment-service** | 8005 | payment_db | Hóa đơn, Phương thức thanh toán, Giao dịch |
| **promotion-service** | 8006 | promotion_db | Khuyến mãi, Voucher, Điều kiện áp dụng, Lịch sử sử dụng |

**Nguyên tắc**: *Database per Service* - Mỗi service sở hữu database PostgreSQL riêng biệt, không chia sẻ schema vật lý.

---

## 📁 Cấu trúc Thư mục

```text
SOA_FINAL/
├── pyproject.toml              # Cấu hình Mypy, Flake8, Pytest, Ruff
├── docker-compose.yml          # Orchestration 6 services + 6 databases
├── .env.example                # Template biến môi trường
├── shared/                     # Thư viện dùng chung
│   ├── config.py               # Settings qua pydantic-settings (KHÔNG dùng os)
│   └── security/
│       └── bitmask.py          # Bitmask RBAC & JWT Dependency
└── services/
    ├── user-auth-service/
    │   ├── app/
    │   │   ├── main.py
    │   │   ├── schemas/        # Pydantic Request/Response tách biệt
    │   │   └── routers/        # OOP Class-Based Views (@cbv)
    │   ├── tests/              # Unit/Integration tests với mock
    │   ├── requirements.txt
    │   └── Dockerfile
    ├── restaurant-service/
    ├── order-service/
    ├── inventory-service/
    ├── payment-service/
    └── promotion-service/
```

---

## 🚀 Khởi chạy Hệ thống

### Yêu cầu

- Docker & Docker Compose
- Python 3.11+ (cho development local)

### Chạy với Docker Compose (Khuyến nghị)

```bash
# Build và khởi động tất cả 12 containers (6 services + 6 databases)
docker-compose up --build -d

# Xem logs
docker-compose logs -f

# Dừng hệ thống
docker-compose down
```

### Truy cập Swagger UI

Sau khi khởi động, truy cập tài liệu API tại:

- User & Auth: <http://localhost:8001/docs>
- Restaurant: <http://localhost:8002/docs>
- Order: <http://localhost:8003/docs>
- Inventory: <http://localhost:8004/docs>
- Payment: <http://localhost:8005/docs>
- Promotion: <http://localhost:8006/docs>

---

## 🔐 Bitmask RBAC - Phân quyền

Mỗi permission là một lũy thừa của 2 (bit):

```python
USER_READ     = 1 << 0   # 1
USER_WRITE    = 1 << 1   # 2
MENU_MANAGE   = 1 << 2   # 4
ORDER_CREATE  = 1 << 3   # 8
ORDER_PROCESS = 1 << 4   # 16
INVENTORY_MAN = 1 << 5   # 32
PAYMENT_MAN   = 1 << 6   # 64
PROMO_MANAGE  = 1 << 7   # 128
```

**Kiểm tra quyền**: `(user_bitmask & required_bit) == required_bit`

**Sử dụng trong endpoint**:

```python
@router.get("/users")
def get_users(current_user = Depends(RequireBitmaskPermission(Permissions.USER_READ))):
    ...
```

---

## 🧪 Chạy Tests

```bash
# Cài đặt dependencies dev
pip install -e ".[dev]"

# Chạy tests cho user-auth-service
cd services/user-auth-service
pytest -v

# Chạy tests toàn bộ project
pytest
```

---

## 🔍 Kiểm tra Code Quality

```bash
# Type checking (Strict mode)
mypy .

# Linting & Docstring checking
flake8 .

# Format & Lint với Ruff
ruff check .
ruff format .
```

---

## 📝 Các Quy tắc Phát triển

1. **Type Hints bắt buộc**: Tất cả hàm, method, attribute phải có type annotation (Mypy strict mode).
2. **Docstrings bắt buộc**: Mọi module, class, method, function phải có docstring chuẩn Google (Flake8-docstrings).
3. **Không dùng `os`**: Cấu hình qua `pydantic_settings.BaseSettings`.
4. **Schemas tách biệt**: Request/Response schemas nằm trong thư mục `schemas/`.
5. **OOP CBV**: Endpoints viết dưới dạng Class-Based View với `@cbv(router)`.
6. **Tests với Mock**: Sử dụng `unittest.mock` để mock database, external calls, JWT tokens.

---

## 📚 Tài liệu Tham khảo

- [ERD & Data Models](docs/erd.md)
- [Use Case Diagrams](docs/use-case-diagram.puml)
- [Activity Diagrams](docs/activity-diagrams/)
- [Use Case Descriptions](docs/uc-desc/)
