# SOA Final - Restaurant Management Microservices

Hệ thống quản lý nhà hàng dựa trên kiến trúc Microservices (SOA), sử dụng **FastAPI**, **fastapi-controllers**, **RBAC Bitmask** và **pydantic-settings**. Tiêu chuẩn bắt buộc: **Mypy strict**, **Ruff lint/format**, **pytest unit + integration** và **coverage tối thiểu 80% từng service**. Frontend chỉ yêu cầu unit test, lint và type check; không yêu cầu coverage frontend. Xem [CONSTRAINTS.md](CONSTRAINTS.md) và [AGENTS.md](AGENTS.md).

> **Trạng thái hoàn thiện (Phase 1–7)**: 6 backend microservice nghiệp vụ (`user-auth`, `restaurant`, `order`, `inventory`, `payment`, `promotion`), `media-service` (hạ tầng lưu trữ/phân phối ảnh), `shared/`, `test-utils/` và `frontend/` (React 19 + TypeScript + Vite + Nginx API Gateway) đều đã hoàn thiện kiểm thử, typing và lint theo [CONSTRAINTS.md](CONSTRAINTS.md).

---

## 🏗️ Kiến trúc Microservices

Mọi lưu lượng client và Swagger UI đi qua cổng duy nhất **`http://localhost` (Nginx API Gateway, port `80`)** định tuyến tới 7 service API nội bộ (6 nghiệp vụ + Media) trên mạng Docker `soa-network`:

| Service | Internal / Gateway Route | Database | Mô tả |
| :--- | :--- | :--- | :--- |
| **user-auth-service** | `/api/v1/auth`, `/users`, `/admin` | `user_auth_db` | Xác thực HttpOnly cookie JWT, quản lý User/Role (RBAC Bitmask 16-bit) |
| **restaurant-service** | `/api/v1/restaurants`, `/branches`, `/menu-items`, `/tables`, `/table-sessions`, `/reviews`, `/service-calls` | `restaurant_db` | Nhà hàng, chi nhánh, bàn/khu vực, phiên QR, thực đơn/SOP, yêu cầu bàn, đánh giá |
| **order-service** | `/api/v1/orders`, `/order-items` | `order_db` | Đơn hàng theo đợt, chi tiết món, quote, trạng thái và tiến độ bếp KDS |
| **inventory-service** | `/api/v1/warehouses`, `/ingredients`, `/stock`, `/recipes`, `/receipts`, `/stocktakes`, `/holds`, `/shelf-life`, `/waste-disposals`, `/suppliers`, `/purchase-orders` | `inventory_db` | Nguyên liệu, kho mặc định, NCC & PO, bảng giá, BOM, Date/BTP/tem nhiệt, xuất hủy, kiểm kê, holds |
| **payment-service** | `/api/v1/payments` | `payment_db` | Thanh toán đơn lẻ & gộp phiên bàn, tiền tip (Tip Pool), `sepay.vn`, biên nhận |
| **promotion-service** | `/api/v1/vouchers`, `/campaigns`, `/promotions`, `/voucher-holds`, `/reports` | `promotion_db` | Chiến dịch, voucher, giữ lượt ưu đãi và tầng tổng hợp báo cáo chỉ đọc |
| **media-service** | `/api/v1/media`, `/media` (Imgproxy) | MinIO bucket `restaurant-media` | Upload/xóa đối tượng ảnh, cấp `object_key` và phân phối ảnh qua Imgproxy |

**Nguyên tắc**: *Database per Service* - Mỗi service sở hữu database PostgreSQL riêng biệt, không chia sẻ schema vật lý.

Chi tiết triển khai gateway, RabbitMQ (`15672`), MinIO (`9000`, console `9001`), Imgproxy (`8085`), Prometheus (`9090`), Grafana (`3000`) và tunnel HTTPS (`ngrok` profile `public`) đối chiếu tại [services/docker-compose.yml](services/docker-compose.yml). Thiết kế bổ sung: [Kiến trúc](docs/ARCHITECTURE.md), [Triển khai và giám sát](docs/DEPLOYMENT_MONITORING.md), [Tích hợp và bảo mật](docs/INTEGRATION_SECURITY.md), [Kế hoạch kiểm thử](docs/TEST_PLAN.md), [Runbook demo](docs/DEMO_RUNBOOK.md).

### Sơ đồ kiến trúc và thiết kế

Các sơ đồ dưới đây là đặc tả PlantUML, không áp dụng styling. [Xem toàn bộ nguồn PlantUML](docs/diagrams/).

![Sơ đồ thành phần dịch vụ](docs/public/07-architecture/component-diagram.png)

#### Domain Class Diagram (theo service)

![User Auth Domain](docs/public/07-architecture/domain/user-service.png)
![Restaurant Domain](docs/public/07-architecture/domain/restaurant-service.png)
![Order Domain](docs/public/07-architecture/domain/order-service.png)
![Inventory Domain](docs/public/07-architecture/domain/inventory-service.png)
![Payment Domain](docs/public/07-architecture/domain/payment-service.png)
![Promotion Domain](docs/public/07-architecture/domain/promotion-service.png)

#### State Machine Diagrams

![Order State](docs/public/07-architecture/state-machines/order-state.png)
![Payment Attempt State](docs/public/07-architecture/state-machines/payment-attempt-state.png)
![Inventory Hold State](docs/public/07-architecture/state-machines/inventory-hold-state.png)

#### Layered Class Diagram (theo service)

![User Auth Layered](docs/public/07-architecture/layered/user-service.png)
![Restaurant Layered](docs/public/07-architecture/layered/restaurant-service.png)
![Order Layered](docs/public/07-architecture/layered/order-service.png)
![Inventory Layered](docs/public/07-architecture/layered/inventory-service.png)
![Payment Layered](docs/public/07-architecture/layered/payment-service.png)
![Promotion Layered](docs/public/07-architecture/layered/promotion-service.png)

![Choreography Flow](docs/public/07-architecture/choreography-flow.png)

![Deployment Topology](docs/public/07-architecture/deployment-diagram.png)

### ERD theo service

![User Auth ERD](docs/public/07-architecture/erd/user-service-erd.png)

![Restaurant ERD](docs/public/07-architecture/erd/restaurant-service-erd.png)

![Order ERD](docs/public/07-architecture/erd/order-service-erd.png)

![Inventory ERD](docs/public/07-architecture/erd/inventory-service-erd.png)

![Payment ERD](docs/public/07-architecture/erd/payment-service-erd.png)

![Promotion ERD](docs/public/07-architecture/erd/promotion-service-erd.png)

### Use-case diagrams

![Restaurant system](docs/public/04-use-cases/01-restaurant-system.png)

![User service](docs/public/04-use-cases/02-user-service.png)

![Restaurant service](docs/public/04-use-cases/03-restaurant-service.png)

![Inventory service](docs/public/04-use-cases/04-inventory-service.png)

![Order service](docs/public/04-use-cases/05-order-service.png)

![Payment service](docs/public/04-use-cases/06-payment-service.png)

![Promotion service](docs/public/04-use-cases/07-promotion-service.png)

---

## 📁 Cấu trúc Thư mục

```text
SOA_FINAL/
├── CONSTRAINTS.md              # Tiêu chuẩn kỹ thuật bắt buộc
├── AGENTS.md                   # Hướng dẫn cho coding agents
└── services/
    ├── pyproject.toml         # Chỉ cấu hình quality chung; không pip install
    ├── Dockerfile             # Cài runtime của service được chọn + shared
    ├── docker-compose.yml
    ├── shared/                # pyproject.toml riêng (soa-shared)
    ├── test-utils/            # pyproject.toml riêng (chỉ dev/test)
    ├── frontend/
    ├── user-auth-service/
    │   ├── pyproject.toml     # Runtime dependencies + dev extra riêng
    │   ├── app/
    │   │   ├── main.py
    │   │   ├── schemas/        # Pydantic Request/Response tách biệt
    │   │   └── routers/        # Class-based fastapi-controllers
    │   └── tests/              # Unit/Integration tests
    ├── restaurant-service/
    ├── media-service/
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

### Khởi chạy nhanh toàn bộ môi trường Demo (Master Script — Khuyến nghị)

Từ thư mục gốc `SOA_FINAL/`, chạy 1 lệnh duy nhất để kiểm tra Docker, dựng đầy đủ stack (7 API + 4 RabbitMQ worker + 6 DB + RabbitMQ + MinIO + Imgproxy + Frontend/Gateway + Prometheus + Grafana), chờ toàn bộ container `healthy`, seed dữ liệu & 6 tài khoản mẫu, và chạy kiểm tra khói (`verify_e2e.py`):

```bash
# Cross-platform (Windows / macOS / Linux)
python prepare_demo.py

# Windows PowerShell
.\prepare_demo.ps1

# Linux / macOS
./prepare_demo.sh
```

Các tùy chọn hữu ích:
- `python prepare_demo.py --fresh`: Xóa volume cũ (`docker compose down -v`) để khởi tạo dữ liệu demo sạch từ đầu.
- `python prepare_demo.py --no-build`: Khởi động nhanh không build lại image.
- `python prepare_demo.py --open`: Tự động mở trình duyệt tại <http://localhost/> sau khi sẵn sàng.

### Chạy thủ công với Docker Compose

```bash
# Build và khởi động topology đề xuất (6 service nghiệp vụ + database tương ứng, media-service, MinIO và Imgproxy; đối chiếu Compose thực tế)
docker compose -f services/docker-compose.yml up --build -d

# Xem logs
docker compose -f services/docker-compose.yml logs -f

# Dừng hệ thống
docker compose -f services/docker-compose.yml down
```

### Truy cập Ứng dụng, Swagger UI & Giám sát

Sau khi khởi động qua Docker Compose, truy cập qua cổng gateway và công cụ giám sát:

- Frontend UI & Gateway: <http://localhost/>
- Tài liệu API thống nhất (Swagger UI cho cả 7 service API): <http://localhost/docs>
- OpenAPI JSON (dùng nội bộ cho Swagger UI và sinh client): `/api/docs/{service}/openapi.json` với `{service}` là `user-auth`, `restaurant`, `order`, `inventory`, `payment`, `promotion`, `media`. Các trang Swagger HTML rời rạc không còn được phơi bày.
- Prometheus Targets & Metrics: <http://localhost:9090>
- Grafana Dashboard (`SOA Final Overview`): <http://localhost:3000>
- RabbitMQ Management: <http://localhost:15672>

Kiểm tra nhanh toàn bộ gateway, cookie auth và 12 Prometheus targets (7 API service + 4 worker + RabbitMQ) cùng metric samples và Grafana provisioning sau khi stack `healthy`:

```bash
python scripts/verify_e2e.py
```

---

## 🔐 Bitmask RBAC 16-bit - Phân quyền

Mỗi permission là một lũy thừa của 2 (bits 0–15; bits 12–15 dự phòng):

```python
USER_READ = 1 << 0              # 1
USER_WRITE = 1 << 1             # 2
MENU_MANAGE = 1 << 2            # 4
ORDER_CREATE = 1 << 3           # 8
ORDER_PROCESS = 1 << 4          # 16
INVENTORY_MAN = 1 << 5          # 32
PAYMENT_MAN = 1 << 6            # 64
PROMO_MANAGE = 1 << 7           # 128
INVENTORY_PRICE_WRITE = 1 << 8  # 256
SHELF_LIFE_CONFIG = 1 << 9      # 512
REPORT_VIEW = 1 << 10           # 1024
SUPPLIER_MANAGE = 1 << 11       # 2048
```

**Kiểm tra quyền**: `(user_bitmask & required_bit) == required_bit`

Thiết kế RBAC chuẩn hóa: `users.role_name : VARCHAR(50) <<FK>>` trỏ tới bảng tra cứu `user_role(role_name : VARCHAR(50) <<PK>>, role_bitmask : INTEGER)`; không lưu bitmask trực tiếp trên `users`. Ánh xạ UC/endpoint và chính sách token xem [Tích hợp và bảo mật](docs/INTEGRATION_SECURITY.md).

**Sử dụng trong endpoint**:

```python
@router.get("/users")
def get_users(
    current_user=Depends(RequireBitmaskPermission(Permissions.USER_READ)),
): ...
```

---

## 🧪 Cài đặt và kiểm tra backend

Mỗi service, `shared/` và `test-utils/` có `pyproject.toml` độc lập.
`services/pyproject.toml` chỉ cấu hình mypy/Ruff/pytest/coverage, **không cài đặt
bằng pip**, không chứa metadata/build backend hay dependencies chung.

Từ root repository, tạo môi trường riêng cho service được chọn (Python 3.11+):

```bash
python3 -m venv .venvs/user-auth-service
source .venvs/user-auth-service/bin/activate
pip install -e services/shared -e services/test-utils -e 'services/user-auth-service[dev]'
```

Không chạy `pip install -e services` hoặc `pip install -e .` từ thư mục
`services/`: `services/pyproject.toml` chỉ chứa cấu hình chất lượng, không có
metadata/build backend, và setuptools sẽ báo lỗi
`Multiple top-level packages discovered in a flat-layout: ['shared', 'frontend']`.
Chỉ cài từng manifest có metadata (`services/shared`, `services/test-utils` và
manifest của service được chọn) như lệnh trên.

Thay `user-auth-service` bằng service cần làm việc; không cài nhiều package
`app` vào cùng môi trường. Cài đồng thời các package local để pip giải quyết
`soa-shared` và `soa-test-utils` từ repository thay vì tìm trên package index.
Runtime chỉ cài shared + service, không dùng `[dev]` hay test-utils; Docker làm
đúng cách này. Các service yêu cầu SQLAlchemy 2.1+ và `psycopg[binary]`,
đúng driver mặc định của URL `postgresql://` hiện tại trong Compose.
JWT/bcrypt chỉ thuộc user-auth; mimesis thuộc các service có seed helper sử dụng nó.

Metadata, dependency và cấu hình công cụ Python chỉ được khai báo trong
`pyproject.toml`; không duy trì requirements hay cấu hình Python rời.

## 🔍 Quality gates cho từng service

Chạy riêng từ thư mục mỗi service (ví dụ `services/user-auth-service`).
Thay tên service và chạy lại đầy đủ cho các service bị ảnh hưởng; không chạy
chung các namespace `app` trong cùng một process:

```bash
cd services/user-auth-service
export PYTHONPATH="$PWD"
export MYPYPATH="$PWD:$PWD/..:$PWD/../test-utils"
mypy --config-file ../pyproject.toml app tests
ruff check --config ../pyproject.toml app tests
ruff format --check --config ../pyproject.toml app tests
pylint --rcfile=../pyproject.toml --ignore=.venv app tests
pytest -c ../pyproject.toml --collect-only --no-cov -m unit tests
pytest -c ../pyproject.toml --collect-only --no-cov -m integration tests
pytest -c ../pyproject.toml tests --cov=app --cov-config=../pyproject.toml --cov-report=term-missing --cov-report=xml:coverage.xml --cov-fail-under=80
```

Mỗi service phải có cả marker `@pytest.mark.unit` và
`@pytest.mark.integration` trên test/class/module phù hợp. Không có test
được chọn là lỗi, không được bỏ qua. Coverage đo toàn bộ `app/`, bao gồm
`app/helper.py` và các namespace module chưa import. Ngưỡng 80% áp dụng
cho tổng line + branch coverage của **từng service**, không gộp báo cáo.
Cấu hình trung tâm biến warning thành lỗi để phát hiện vấn đề sớm.

Từ root, kiểm tra riêng shared và test utilities trong môi trường khác:

```bash
python3 -m venv .venvs/shared
source .venvs/shared/bin/activate
pip install -e 'services/shared[dev]' -e 'services/test-utils[dev]'
export MYPYPATH="$PWD/services:$PWD/services/test-utils"
mypy --config-file services/pyproject.toml services/shared services/test-utils/test_utils services/test-utils/tests
ruff check --config services/pyproject.toml services/shared services/test-utils
ruff format --check --config services/pyproject.toml services/shared services/test-utils
pylint --rcfile=services/pyproject.toml --ignore=.venv services/shared services/test-utils/test_utils services/test-utils/tests
pytest -c services/pyproject.toml services/test-utils/tests --cov=test_utils --cov-config=services/pyproject.toml --cov-fail-under=80
```

Không dùng suppression diện rộng, bỏ source khỏi coverage, hạ threshold hoặc
`--follow-imports=silent` để che lỗi. Báo kết quả thực tế của từng gate;
chưa chạy hoặc còn lỗi không được xem là đạt. CI backend dùng matrix bảy
service, kiểm tra shared riêng và giữ báo cáo coverage riêng từng service.

---

## 📝 Các Quy tắc Phát triển

1. **Type Hints bắt buộc**: Tất cả hàm, method, attribute phải có type annotation (Mypy strict mode).
2. **Docstrings bắt buộc**: Mọi module, class, method, function phải có docstring chuẩn Google (Ruff).
3. **Không dùng `os`**: Cấu hình qua `pydantic_settings.BaseSettings`. Mọi giá trị cấu hình runtime do người dùng cung cấp phải khai báo trong `environment:` của `services/docker-compose.yml`; không dùng `.env*`, `env_file:`, hay cấu hình env trong code/script/tool config. Default tĩnh trong `BaseSettings` được phép cho dev/test.
4. **Schemas tách biệt**: Request/Response schemas nằm trong thư mục `schemas/`.
5. **OOP Controllers**: Endpoints viết bằng class với `fastapi_controllers`.
6. **Tests với Mock**: Sử dụng `unittest.mock` để mock database, external calls, JWT tokens.

---

## 💳 Kích hoạt Thanh toán Chuyển khoản VietQR — SePay (Tùy chọn)

> **Lưu ý:** Luồng **Thanh toán Tiền mặt** hoạt động sẵn không cần cấu hình thêm. Để bảo mật thông tin ngân hàng, file `.env` không được commit vào Git; nếu chưa khai báo biến SePay, `payment-service` chủ động chặn tạo mã VietQR (fail-closed) và từ chối mọi webhook không có `Authorization: Apikey` hợp lệ (HTTP `401`).

1. **Tạo file `.env` tại thư mục gốc dự án** (tham khảo [.env.example](.env.example)):
   ```env
   SEPAY_BANK_CODE=MB
   SEPAY_ACCOUNT_NUMBER=<SO_TAI_KHOAN_NGAN_HANG>
   SEPAY_ACCOUNT_NAME=<TEN_CHU_TAI_KHOAN>
   SEPAY_WEBHOOK_API_KEY=<CHUOI_API_KEY_WEBHOOK_SEPAY>
   ```
2. **Nạp lại `payment-service` và restart Nginx Gateway (`frontend`):**
   ```bash
   docker compose -f services/docker-compose.yml up -d --force-recreate payment-service payment-worker
   docker compose -f services/docker-compose.yml restart frontend
   ```
3. **Cấu hình Webhook trên SePay Dashboard** (khi triển khai domain công khai hoặc tunnel `ngrok`):
   - **Webhook URL:** `https://<domain>/api/v1/payments/webhooks/sepay`
   - **Xác thực:** Header `Authorization: Apikey <SEPAY_WEBHOOK_API_KEY>`
   - **Điều kiện:** Giao dịch tiền vào (`transferType: "in"`) khớp mã tham chiếu (VD: `LALC...`) và số tiền thanh toán.
   - *(Khi test cục bộ trên `http://localhost` không có domain công khai, mã VietQR vẫn hiển thị thật từ `qr.sepay.vn` và có thể gửi thử `POST http://localhost/api/v1/payments/webhooks/sepay` kèm header `Authorization: Apikey` để kiểm thử tự động chốt đơn & cập nhật báo cáo.)*

---

## 📚 Tài liệu Tham khảo

- [ERD & Data Models](docs/public/07-architecture/erd/)
- [Use Case Diagrams](docs/public/04-use-cases/00-system-overview.png)
- [Activity Diagrams](docs/public/05-activities/)
- [Kiến trúc](docs/ARCHITECTURE.md)
- [Triển khai và giám sát](docs/DEPLOYMENT_MONITORING.md)
- [Tích hợp và bảo mật](docs/INTEGRATION_SECURITY.md)
- [Kế hoạch kiểm thử](docs/TEST_PLAN.md)
- [Runbook demo](docs/DEMO_RUNBOOK.md)
- [Use Case Descriptions](docs/usecase/)
