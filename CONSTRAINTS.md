# Quy tắc ràng buộc dự án (Project Constraints)

Khi làm việc trong dự án này, mọi thành viên phải tuân thủ các quy tắc sau:

## 1. Cấu trúc Service
- Mỗi service phải nằm trong thư mục riêng tại `services/`.
- Cấu trúc bắt buộc: `Dockerfile`, `requirements.txt`, và thư mục `app/`.
- Không để code dùng chung ở cấp độ root nếu không cần thiết; ưu tiên đưa vào từng service hoặc thư viện dùng chung được quản lý chặt chẽ.

## 2. Docker & Infrastructure
- Mọi database phải được định nghĩa trong `docker-compose.yml` với `healthcheck` đi kèm.
- Các service phải sử dụng `depends_on` với điều kiện `service_healthy` để đảm bảo database đã sẵn sàng trước khi service khởi động.
- Sử dụng biến môi trường thông qua **Pydantic Settings** (`BaseSettings`).
- **Mặc định các service xuất cổng 80 (EXPOSE 80 trong Dockerfile, CMD uvicorn --port 80)**.
- **Kết nối giữa các service và database thông qua tên service được đặt trong docker-compose.yml** (ví dụ: `user-auth-db:5432`, `restaurant-db:5432`).
- Database cũng xuất cổng mặc định 5432 trong container.

## 3. Code Style & Architecture
- **Type Strict**: Mọi file Python phải có type hints đầy đủ (sử dụng `mypy` để kiểm tra).
- **OOP**: Bắt buộc sử dụng `fastapi-controller` để định nghĩa các route theo phong cách hướng đối tượng.
- **Database**: Sử dụng **SQLAlchemy ORM**. Cấu hình phải linh hoạt để hỗ trợ cả PostgreSQL (production) và SQLite (development/testing).
- **Base Entity**: Mọi SQLAlchemy entity/model phải kế thừa `BaseEntity` từ `services/shared/base_entity.py`. `BaseEntity` bắt buộc cung cấp khóa chính `id` dạng chuỗi UUIDv4 được tạo tự động, cùng các trường `created_at` và `updated_at` dùng thời gian UTC. Entity không được tự khai báo lại các trường dùng chung này nếu không có lý do thiết kế được ghi rõ.

## 4. CLI & Utilities
- Mỗi service phải cung cấp một hàm helper hoặc script CLI để tạo dữ liệu mẫu (seed data) phục vụ phát triển và kiểm thử.

## 5. Healthcheck
- Mọi service API phải có endpoint `/health` và được cấu hình `healthcheck` trong `docker-compose.yml`.

## 6. Pydantic Settings
- Không sử dụng `os.environ` trực tiếp. Tất cả biến môi trường phải được quản lý qua `pydantic_settings.BaseSettings`.

## 7. SQLAlchemy
- Sử dụng SQLAlchemy ORM cho tất cả các thao tác database.
- Hỗ trợ cả PostgreSQL và SQLite thông qua `DATABASE_URL`.

## 8. fastapi-controller
- Sử dụng `fastapi_controllers` để tạo controllers theo phong cách OOP.
- Mỗi controller là một class với các phương thức tương ứng các HTTP methods.

## 9. Inter-service Communication (HTTP Clients)
- **Mô hình Client-Gateway**: Mọi giao tiếp HTTP giữa các service phải thông qua các lớp Client kế thừa từ `BaseClient` (được định nghĩa trong `services/shared/clients/base.py`).
- **Cấu trúc Client**:
    - `BaseClient`: Chứa logic xử lý `httpx.Client`, timeout, và xử lý lỗi tập trung (HTTPStatusError, Timeout, ConnectionError).
    - `ServiceClient`: Mỗi service cần có các class client riêng (ví dụ: `UserAuthClient`, `OrderClient`) để đóng gói các endpoint cụ thể.
- **Quy tắc thực hiện**:
    - Không gọi `httpx` hoặc `requests` trực tiếp trong các `Router` hoặc `Service` logic.
    - Các Client phải hỗ trợ truyền `cookies` (để xác thực) và `headers` cần thiết.
    - Mọi lỗi từ service upstream phải được bắt và chuyển đổi thành `HTTPException` phù hợp với ngữ cảnh của service hiện tại.

## 10. File Structure
- Không được tạo file `__init__.py` trong bất kỳ thư mục nào của dự án.

## 11. Shared Test Utilities
- Các tiện ích kiểm thử dùng chung giữa nhiều service phải đặt trong `services/test-utils/`, ngang cấp với `services/shared/`; không đặt trong `services/shared/`.
- `services/test-utils/` chỉ phục vụ môi trường phát triển/kiểm thử, không được trở thành dependency runtime của service production.
- Trước khi thêm helper/fixture dùng chung, kiểm tra và tái sử dụng tiện ích hiện có để tránh lặp code.
- Test utilities phải có type hints đầy đủ, không tạo `__init__.py`, và chỉ phụ thuộc vào công cụ kiểm thử hoặc thư viện dùng trong test.
- Mỗi service vẫn sở hữu test cases đặc thù cho API/domain của mình; chỉ fixture và helper tổng quát mới chuyển vào thư mục dùng chung.

## 12. Frontend & Components
- **Frontend Framework**: Sử dụng Vite React với Vite Plugin Pages để quản lý routing.
- **Package Manager**: Bắt buộc sử dụng **pnpm** để quản lý dependencies (không dùng npm hoặc yarn).
- **Component Library**: Sử dụng shadcn/ui.
- **Component Rules**:
    - Không sử dụng `className` trực tiếp.
    - Sử dụng các style mặc định từ component.
    - Đóng gói logic vào các class/hooks để duy trì nguyên tắc OOP.
    - Nếu component chưa tồn tại, bắt buộc cài đặt thông qua CLI của shadcn (`pnpm dlx shadcn@latest add <component-name>`).
- **TypeScript Only**: Bắt buộc sử dụng TypeScript cho tất cả file frontend. Không được sử dụng file `.js` hoặc `.jsx` (chỉ `.ts` và `.tsx`). Tuy nhiên, các file configuration của công cụ (như `eslint.config.js`, `vitest.config.ts`) được phép sử dụng `.js` nếu công cụ không hỗ trợ `.ts`.
- **Nginx**: Sử dụng Nginx để phục vụ frontend và làm reverse proxy cho các API service.
- **Testing**: Mọi code frontend phải có unit test với yêu cầu coverage tối thiểu 80%.
