# Shared test utilities (development only)

`test-utils/` nằm ngang cấp `shared/`, không thuộc runtime production. Package
namespace `test_utils` không cần và không được có `__init__.py`.

## Sử dụng trong mỗi service

- Tạo/kích hoạt môi trường riêng cho service, rồi từ root cài
  `pip install -e services/shared -e services/test-utils -e 'services/user-auth-service[dev]'`
  (thay tên service tương ứng). Không cài nhiều namespace `app` chung môi trường.
  Mọi dependency nằm trong manifest riêng; `services/pyproject.toml` chỉ cấu hình
  quality, không phải package để cài. Không tạo cấu hình Python rời.
- Chọn tường minh cấu hình trung tâm `services/pyproject.toml`; chạy từng service
  trong process riêng với import root của service, `services/` và `test-utils/`.
  Xem lệnh đầy đủ trong `../../README.md`.
- Fixture function-scoped tạo `MemoryDatabase(Base.metadata).lifespan()` và yield
  database. Import tất cả model của service trước khi tạo schema.
- Dùng `database.session_factory()` cho session và `database.get_db` làm override.
- Dùng `service_client(app, get_db, database)` trong context manager để chạy thật
  startup/shutdown, tạo cookie jar mới và khôi phục dependency overrides khi kết thúc.
- **Quan trọng:** override FastAPI không thay database được gọi trực tiếp từ
  lifespan/CLI. Fixture của service phải dùng `monkeypatch` để trỏ `engine` và
  `SessionLocal` trong module database về memory database trước khi tạo client.
  Xem `../user-auth-service/tests/conftest.py` làm mẫu.

Mỗi test sở hữu một SQLite in-memory engine với `StaticPool` và
`check_same_thread=False`, dùng chung giữa thread pytest và TestClient. Session
đóng trước khi engine được dispose, kể cả khi test thất bại. Không cần Docker,
PostgreSQL, file database hay dữ liệu seed bên ngoài. Các test domain và auth
vẫn nằm trong service của chúng; thư viện này không import `app` của service.
SQLite không thay thế các bài integration test riêng cho hành vi PostgreSQL.

Không đưa package này vào Dockerfile/dependencies production.

## Quality gates

Từ root, trong môi trường riêng cho shared/test-utils:

```bash
python3 -m venv .venvs/shared
source .venvs/shared/bin/activate
pip install -e 'services/shared[dev]' -e 'services/test-utils[dev]'
export MYPYPATH="$PWD/services:$PWD/services/test-utils"
mypy --config-file services/pyproject.toml services/shared services/test-utils/test_utils services/test-utils/tests
ruff check --config services/pyproject.toml services/shared services/test-utils
ruff format --check --config services/pyproject.toml services/shared services/test-utils
pytest -c services/pyproject.toml services/test-utils/tests --cov=test_utils --cov-config=services/pyproject.toml --cov-fail-under=80
```

Không giả định các manifest kế thừa cấu hình. Mypy dùng namespace packages và
explicit package bases, không bỏ kiểm tra imports. Coverage utilities không được
cộng vào coverage của bất kỳ service nào. Mọi test mới phải có marker `unit` hoặc
`integration` đúng ý nghĩa; mỗi service phải có cả hai loại, coverage ít nhất 80%.
Các suite hiện có chưa được coi là đạt chỉ vì đã có cấu hình.

