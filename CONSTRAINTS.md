# Quy tắc ràng buộc dự án (Project Constraints)

Khi làm việc trong dự án này, mọi thành viên phải tuân thủ các quy tắc dưới đây. Việc vi phạm các quy tắc này sẽ dẫn đến các gate checks (mypy, Ruff, pytest, coverage, frontend tests, validation scripts) thất bại trong CI/CD và không được merge code.

---

## Mục lục (Table of Contents)

1. [Cấu trúc Service và Quản lý Dependencies](#1-cấu-trúc-service-và-quản-lý-dependencies)
   - [1.1. Quản lý cấu hình và dependencies Python (bắt buộc)](#11-quản-lý-cấu-hình-và-dependencies-python-bắt-buộc)
   - [1.2. Kiểm tra kiểu-static nghiêm ngặt](#12-kiểm-trà-kiểu-tĩnh-nghiêm-ngặt)
   - [1.3. Linter và định dạng](#13-linter-và-định-dạng)
   - [1.4. Pytest và coverage tối thiểu 80% từng service](#14-pytest-và-coverage-tối-thiểu-80%-từng-service)
   - [1.5. Điều kiện hoàn thành và quy trình bắt buộc](#15-điều-kiện-hoàn-thành-và-quy-trình-bắt-buộc)
2. [Docker & Infrastructure](#2-docker--infrastructure)
3. [Code Style & Architecture](#3-code-style--architecture)
4. [CLI & Utilities](#4-cli--utilities)
5. [Healthcheck](#5-healthcheck)
6. [Pydantic Settings](#6-pydantic-settings)
7. [SQLAlchemy](#7-sqlalchemy)
8. [fastapi-controller](#8-fastapi-controller)
9. [Inter-service Communication (HTTP Clients)](#9-inter-service-communication-http-clients)
10. [File Structure](#10-file-structure)
11. [Shared Test Utilities](#11-shared-test-utilities)
12. [Frontend & Components](#12-frontend--components)
13. [Quy chuẩn tài liệu Use Case](#13-quy-chuẩn-tài-liệu-use-case)
    - [13.1. Quy tắc chung](#131-quy-tắc-chung)
    - [13.2. Quy ước bảng Use Case](#132-quy-ước-bảng-use-case)
    - [13.3. Quy ước đặt tên](#133-quy-ước-đặt-tên)
    - [13.4. Tính nhất quán giữa các tài liệu](#134-tính-nhất-quan-giữa-các-tài-liệu)
    - [13.5. Kiểm tra trước khi hoàn thành](#135-kiểm-trà-trước-khi-hoàn-thành)
    - [13.6. Giới hạn phạm vi](#136-giới-hạn-phạm-vi)
    - [13.7. Cập nhật instructions/rules](#137-cập-nhật-instructionsrules)
    - [13.8. Nội dung thiết kế độc lập với mã nguồn hiện tại](#138-nội-dung-thiết-kế-độc-lập-với-mã-nguồn-hiện-tại)
    - [13.9. Quy chuẩn bảng Use Case Description (14 trường)](#139-quy-chuẩn-bảng-use-case-description-14-trường)
14. [Quy chuẩn sơ đồ PlantUML và tài liệu minh họa](#14-quy-chuẩn-sơ-plantuml-và-tài-liệu-minh-họa)
    - [14.1. Renderer Java và mapping source–output](#141-renderer-java-và-mapping-sourceoutput)
    - [14.2. Cấm sử dụng lệnh note trong file PlantUML](#142-cấm-sử-dụng-lệnh-note-trong-file-plantuml)

---

## 1. Cấu trúc Service và Quản lý Dependencies

- Mỗi service phải nằm trong thư mục riêng tại `services/`, có `app/`, `tests/` và `pyproject.toml` riêng.
- Dùng Dockerfile chung `services/Dockerfile`. Mỗi `services/<service>/pyproject.toml` quản lý metadata và dependencies của service đó; `services/pyproject.toml` chỉ dùng làm cấu hình kiểm tra chất lượng chung.
- Không để code dùng chung ở cấp độ root nếu không cần thiết; ưu tiên đưa vào từng service hoặc thư viện dùng chung được quản lý chặt chẽ.

### 1.1. Quản lý cấu hình và dependencies Python (bắt buộc)

- `pyproject.toml` là nguồn cấu hình duy nhất cho metadata, dependencies runtime/dev/test và công cụ Python. Không tạo hoặc sử dụng `requirements.txt`, `setup.py`, `setup.cfg`, `.flake8`, `mypy.ini`, `pytest.ini`, `ruff.toml` hay cấu hình Python rời khác.
- Mỗi service bắt buộc có `services/<service>/pyproject.toml` riêng, chỉ khai báo dependencies trực tiếp cần cho service đó và tách dependencies runtime khỏi dev/test. Không cài toàn bộ dependencies của các service khác vào cùng image hoặc môi trường kiểm thử của service.
- `services/pyproject.toml` chỉ chứa cấu hình kiểm tra chất lượng dùng chung cho mypy, Ruff, pytest và coverage; không khai báo metadata/build backend hay danh sách dependencies runtime/dev/test chung để cài đặt các service.
- Các package độc lập như `services/shared/` và `services/test-utils/` phải có `pyproject.toml` riêng để quản lý metadata và dependencies của chính package. Service sử dụng shared thông qua package này, không sao chép danh sách dependencies của shared vào manifest service.
- Docker chỉ cài package của service được chọn và các runtime dependencies cần thiết của nó, bao gồm shared khi sử dụng. CI cài thêm dev/test dependencies từ manifest tương ứng, kiểm tra từng service trong môi trường cô lập; không duy trì danh sách dependencies song song trong Docker/CI.
- `test-utils` chỉ là dependency phát triển/kiểm thử, không cài vào production.
- Không giả định cấu hình của các manifest tự kế thừa. Lệnh kiểm tra phải chọn `services/pyproject.toml` tường minh bằng `--config-file` (mypy), `--config` (Ruff), `-c` (pytest) và `--cov-config` (coverage), không sao chép hoặc làm yếu các ngưỡng chất lượng trong manifest từng service.
- Quy tắc này áp dụng cho Python; không thay thế `package.json`/pnpm, TypeScript, Docker Compose hoặc cấu hình hạ tầng bắt buộc của frontend.

### 1.2. Kiểm tra kiểu-static nghiêm ngặt

- Bắt buộc `[tool.mypy] strict = true`. Tất cả hàm, phương thức (kể cả `__init__` trả `None`), tham số, biến, thuộc tính và hằng phải có type hints rõ ràng; áp dụng cả runtime, seed helper, shared và tests.
- Không dùng `Any` tùy tiện, `ignore_missing_imports` diện rộng, hoặc `# type: ignore` để che lỗi. Ưu tiên kiểu cụ thể, generic, `TypedDict`, `Protocol`, union hoặc stub đúng kiểu.
- Ngoại lệ bất khả kháng tại biên thư viện phải giới hạn đúng vị trí/mã lỗi, có giải trình kỹ thuật và hướng khắc phục trong code/PR. Không vô hiệu hóa kiểm tra cho cả service.
- Mypy strict không tự chứng minh mọi biến đã có annotation; người viết và reviewer vẫn phải kiểm tra yêu cầu này.

### 1.3. Linter và định dạng

- Dùng Ruff, cấu hình trong `[tool.ruff]` và `[tool.ruff.lint]`: cú pháp, PEP 8, import, type annotations, docstrings, bug risks, độ phức tạp McCabe tối đa 10 và bảo mật.
- Trước khi hoàn thành phải đạt `ruff check` và `ruff format --check`, không còn warning/error. Không tắt toàn cục các quy tắc để làm xanh kiểm tra.
- Ngoại lệ hẹp duy nhất cấu hình sẵn: `S101` cho `tests/**` vì pytest dùng `assert`. Các ngoại lệ mới phải có giải trình cụ thể, không che lỗi bảo mật production.

### 1.4. Pytest và coverage tối thiểu 80% từng service

- Cả bảy service phải có unit test và integration test bằng pytest, phân loại bằng marker `unit`/`integration`; kiểm tra happy path, edge cases, lỗi, xác thực/phân quyền và rollback khi phù hợp.
- Cấu hình pytest/pytest-cov/coverage trong `pyproject.toml`, dùng `--strict-config`, `--strict-markers` và `--cov-fail-under=80`.
- Đo toàn bộ `app/` của từng service, kể cả module chưa import và seed helper. Do không có `__init__.py`, coverage phải bật `include_namespace_packages = true`.
- Chạy từng service trong process riêng vì cùng namespace `app`. Không cộng gộp coverage giữa các service, không lấy coverage shared/test-utils bù cho service thiếu test, không dùng omit/no-cover hoặc test giả để đạt ngưỡng.
- CI phải thất bại nếu thiếu tests, thiếu một loại test, collection lỗi hoặc coverage dưới 80%; SQLite integration không thay thế kiểm tra riêng cho hành vi PostgreSQL.

### 1.5. Điều kiện hoàn thành và quy trình bắt buộc

- Đọc tài liệu này trước mọi thay đổi; chạy mypy, Ruff check/format và pytest coverage cho mỗi service bị ảnh hưởng, cùng kiểm tra shared/test-utils khi liên quan. Lệnh chuẩn và cách cô lập namespace được ghi trong `README.md` và CI.
- Không báo hoàn thành chất lượng nếu bất kỳ gate nào chưa đạt. Báo lệnh, exit code, coverage từng service, lỗi có sẵn và giới hạn môi trường một cách trung thực; không dùng cờ bỏ qua lỗi hoặc giảm ngưỡng.
- Khi triển khai cấu hình này, sáu service ngoài user-auth chưa có suite test; code cũ còn cần sửa typing/lint. Cấu hình bắt buộc không đồng nghĩa mã hiện tại đã đạt; các thiếu sót phải được xử lý trước khi CI xanh.

---

## 2. Docker & Infrastructure

- Mọi database phải được định nghĩa trong `docker-compose.yml` với `healthcheck` đi kèm.
- Các service phải sử dụng `depends_on` với điều kiện `service_healthy` để đảm bảo database đã sẵn sàng trước khi service khởi động.
- Sử dụng biến môi trường thông qua **Pydantic Settings** (`BaseSettings`).
- **Mặc định các service xuất cổng 80 (EXPOSE 80 trong Dockerfile, CMD uvicorn --port 80)**.
- **Kết nối giữa các service và database thông qua tên service được đặt trong docker-compose.yml** (ví dụ: `user-auth-db:5432`, `restaurant-db:5432`).
- Database cũng xuất cổng mặc định 5432 trong container.

---

## 3. Code Style & Architecture

- **Type Strict**: Mọi file Python phải có type hints đầy đủ (sử dụng `mypy` để kiểm tra).
- **OOP**: Bắt buộc sử dụng `fastapi-controller` để định nghĩa các route theo phong cách hướng đối tượng.
- **Database**: Sử dụng **SQLAlchemy ORM**. Cấu hình phải linh hoạt để hỗ trợ cả PostgreSQL (production) và SQLite (development/testing).
- **Base Entity**: Mọi SQLAlchemy entity/model phải kế thừa `BaseEntity` từ `services/shared/base_entity.py`. `BaseEntity` bắt buộc cung cấp khóa chính `id` dạng chuỗi UUIDv4 được tạo tự động, cùng các trường `created_at` và `updated_at` dùng thời gian UTC. Entity không được tự khai báo lại các trường dùng chung này nếu không có lý do thiết kế được ghi rõ.

---

## 4. CLI & Utilities

- Mỗi service phải cung cấp một hàm helper hoặc script CLI để tạo dữ liệu mẫu (seed data) phục vụ phát triển và kiểm thử.

---

## 5. Healthcheck

- Mọi service API phải có endpoint `/health` và được cấu hình `healthcheck` trong `docker-compose.yml`.

---

## 6. Pydantic Settings

- Không sử dụng `os.environ` trực tiếp. Tất cả biến môi trường phải được quản lý qua `pydantic_settings.BaseSettings`.

---

## 7. SQLAlchemy

- Sử dụng SQLAlchemy ORM cho tất cả các thao tác database.
- Hỗ trợ cả PostgreSQL và SQLite thông qua `DATABASE_URL`.

---

## 8. fastapi-controller

- Sử dụng `fastapi_controllers` để tạo controllers theo phong cách OOP.
- Mỗi controller là một class với các phương thức tương ứng các HTTP methods.

---

## 9. Inter-service Communication (HTTP Clients)

- **Mô hình Client-Gateway**: Mọi giao tiếp HTTP giữa các service phải thông qua các lớp Client kế thừa từ `BaseClient` (được định nghĩa trong `services/shared/clients/base.py`).
- **Cấu trúc Client**:
  - `BaseClient`: Chứa logic xử lý `httpx.Client`, timeout, và xử lý lỗi tập trung (HTTPStatusError, Timeout, ConnectionError).
  - `ServiceClient`: Mỗi service cần có các class client riêng (ví dụ: `UserAuthClient`, `OrderClient`) để đóng gói các endpoint cụ thể.
- **Quy tắc thực hiện**:
  - Không gọi `httpx` hoặc `requests` trực tiếp trong các `Router` hoặc `Service` logic.
  - Các Client phải hỗ trợ truyền `cookies` (để xác thực) và `headers` cần thiết.
  - Mọi lỗi từ service upstream phải được bắt và chuyển đổi thành `HTTPException` phù hợp với ngữ cảnh của service hiện tại.

---

## 10. File Structure

- Không được tạo file `__init__.py` trong bất kỳ thư mục nào của dự án.

---

## 11. Shared Test Utilities

- Các tiện ích kiểm thử dùng chung giữa nhiều service phải đặt trong `services/test-utils/`, ngang cấp với `services/shared/`; không đặt trong `services/shared/`.
- `services/test-utils/` chỉ phục vụ môi trường phát triển/kiểm thử, không được trở thành dependency runtime của service production.
- Trước khi thêm helper/fixture dùng chung, kiểm tra và tái sử dụng tiện ích hiện có để tránh lặp code.
- Test utilities phải có type hints đầy đủ, không tạo `__init__.py`, và chỉ phụ thuộc vào công cụ kiểm thử hoặc thư viện dùng trong test.
- Mỗi service vẫn sở hữu test cases đặc trưng cho API/domain của mình; chỉ fixture và helper tổng quát mới chuyển vào thư mục dùng chung.

---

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
- **Nginx**: Sử dụng Nginx để phục frontend và làm reverse proxy cho các API service.
- **Testing**: Mọi code frontend phải có unit test với yêu cầu coverage tối thiểu 80%.

---

## 13. Quy chuẩn tài liệu Use Case

### 13.1. Quy tắc chung

- Khi tạo hoặc cập nhật tài liệu Use Case, sử dụng format Markdown thống nhất; không tự động chuyển đổi sơ đồ hoặc tài liệu ở định dạng khác sang Markdown nếu không được yêu cầu.
- Ưu tiên tái sử dụng template hiện có trong dự án. Giữ nguyên tên cột, thứ tự cột, cấu trúc và các trường bắt buộc của template; không tự ý thêm hoặc loại bỏ cấu trúc, trường hay thông tin đã được quy định.
- Giữ nhất quán cách đặt tên, định dạng, thuật ngữ và ID. Nếu chưa có template hoặc convention đủ rõ, yêu cầu người dùng xác nhận cấu trúc cần dùng; không tự suy diễn hoặc tạo thêm template.

### 13.2. Quy ước bảng Use Case

- Mỗi bảng phải có tiêu đề rõ ràng, header cho tất cả các cột và Markdown separator row hợp lệ.
- Mỗi dòng đại diện cho một bản ghi; nội dung từng cột phải đúng ý nghĩa header và đúng thứ tự cột, không gộp thông tin không liên quan vào cùng một cột.
- Chỉ sử dụng bảng Markdown, không sử dụng HTML table. Các bảng cùng loại phải có cấu trúc nhất quán giữa các tài liệu, theo cùng template.

### 13.3. Quy ước đặt tên

- Sử dụng thuật ngữ chuyên ngành nhất quán. Tên Use Case nên theo cấu trúc Verb + Object (Động từ + Đối tượng), không dùng tên chung chung hoặc khó hiểu.
- ID phải duy nhất theo convention hiện có của dự án; không tự ý thay đổi ID đã tồn tại khi nội dung nghiệp vụ không đổi. Tham chiếu lại cùng một Use Case ở tài liệu khác không được coi là một bản ghi Use Case mới hoặc ID trùng lặp.
- Việc tạo, đổi hoặc xóa mã chỉ thực hiện khi có phê duyệt rõ ràng. Mã mới lấy số kế tiếp trong từng họ mã; khi xóa mã, xóa mọi dấu vết của mã đó và dồn số các mã sau đó để giữ đánh số liên tục.
- Không tự ý đổi tên hiện có nếu việc đổi tên làm thay đổi ý nghĩa nghiệp vụ hoặc phá vỡ tham chiếu.

### 13.4. Tính nhất quán giữa các tài liệu

- Trước khi tạo hoặc cập nhật, kiểm tra các tài liệu Markdown liên quan và template hiện có để bảo đảm cùng quy chuẩn; không tạo nhiều template khác nhau cho cùng một loại tài liệu.
- Khi cập nhật nội dung, giữ nguyên cấu trúc và format hiện tại nếu không được yêu cầu thay đổi. Nếu format hiện tại mâu thuẫn với template hoặc quy chuẩn, chỉ rõ mâu thuẫn và yêu cầu xác nhận trước khi thay đổi cấu trúc.
- Không phá vỡ liên kết, tham chiếu hoặc ID giữa các tài liệu; không tự ý loại bỏ thông tin đã được quy định.
- Khi tạo, đổi hoặc xóa mã, cập nhật đồng thời mọi tài liệu Markdown, sơ đồ `.puml` và hình ảnh liên quan. Kiểm tra từng tham chiếu cũ và mới trước khi hoàn tất.

### 13.5. Kiểm tra trước khi hoàn thành

- Kiểm tra cú pháp Markdown hợp lệ và mọi bảng cùng loại tuân thủ cùng convention.
- Kiểm tra đủ cột bắt buộc, đúng tên và thứ tự header; dữ liệu đúng thứ tự, không thiếu ô hoặc đặt nội dung sai cột.
- Kiểm tra không có ID bị gán cho nhiều Use Case khác nhau; kiểm tra đánh số liên tục và tham chiếu nhất quán giữa các tài liệu.
- Rà soát diff để bảo đảm không có thay đổi format ngoài ý muốn hoặc thay đổi ngoài phạm vi yêu cầu.

### 13.6. Giới hạn phạm vi

- Các quy tắc này chỉ chuẩn hóa cách trình bày và cấu trúc tài liệu, không cho phép tự động thay đổi logic hoặc nội dung nghiệp vụ.
- Không tự động phân tích nghiệp vụ, thiết kế hệ thống, đề xuất kiến trúc, tạo mới Use Case, suy diễn yêu cầu nghiệp vụ hoặc tạo thêm tài liệu thiết kế. Chỉ thực hiện các công việc này khi có yêu cầu cụ thể từ người dùng.
- Yêu cầu cập nhật instructions/rules không đồng nghĩa với yêu cầu tạo hoặc sửa tài liệu Use Case, sơ đồ hay mã nguồn.

### 13.7. Cập nhật instructions/rules

- Ưu tiên bổ sung vào file instructions/rules hiện có thay vì tạo file mới; không xóa hoặc ghi đè các quy định cũ không liên quan.
- Nếu có mâu thuẫn, chỉ điều chỉnh phần cần thiết và tiếp tục tuân thủ chính sách kỹ thuật trong `CONSTRAINTS.md`.
- Sau khi cập nhật, xác nhận file đã thay đổi và tóm tắt các quy tắc được bổ sung.

### 13.8. Nội dung thiết kế độc lập với mã nguồn hiện tại

- Tài liệu Use Case, sơ đồ và các tài liệu thiết kế khác **chỉ mô tả mục tiêu, hành vi, quy tắc nghiệp vụ và cấu trúc kiến trúc**, không đề cập hiện trạng mã nguồn, endpoint, schema, kết quả kiểm thử hoặc đánh giá triển khai.
- Không ghi nhận, đối chiếu hoặc so sánh với hiện trạng triển khai (implementation status), không sử dụng các cụm như "đã triển khai", "chưa triển khai", "hiện tại đang dùng", "không phù hợp với code".
- Không tự động suy ra yêu cầu thiết kế từ mã nguồn hiện tại; thiết kế là đề xuất độc lập, cần được phê duyệt riêng trước khi dùng làm điều kiện nghiệm thu.
- Khi cần truy vấn mã nguồn để kiểm tra tính khả thi, phải ghi rõ là truy vấn khảo sát và không lồng ghép kết quả vào tài liệu thiết kế chính.
- Các chính sách chưa được phê duyệt phải giữ thẻ **TBD**; không tự điền ngưỡng, tiền tệ, thời gian, quyền hay quy trình cụ thể dựa trên hiện trạng hệ thống.
- Tài liệu thiết kế không thay thế phê duyệt nghiệp vụ, nghiệm thu hệ thống hay báo cáo chất lượng; nó là cơ sở để lập kế hoạch và thống nhất ý định thiết kế.

### 13.9. Quy chuẩn bảng Use Case Description (14 trường)

- Mỗi Use Case phải được trình bày dưới dạng **bảng Markdown 2 cột** (`Trường thông tin` | `Nội dung chi tiết`) với **đầy đủ 14 trường chuẩn** dưới đây, theo thứ tự:
  1. **Use Case ID** — mã UC theo convention UC-XXX-001, giữ nguyên giữa các tài liệu.
  2. **Use Case Name** — theo cấu trúc Verb + Object (Động từ + Đối tượng).
  3. **Version / Status** — phiên bản và trạng thái (ví dụ: `v1.0 — Draft`).
  4. **Priority** — mức độ ưu tiên (High/Medium/Low).
  5. **Primary Actor** — tác nhân chính thực hiện.
  6. **Secondary Actors** — tác nhân phụ / hệ thống liên kết.
  7. **Brief Description** — tóm tắt mục tiêu của UC.
  8. **Trigger** — sự kiện kích hoạt UC.
  9. **Preconditions** — danh sách điều kiện tiên quyết.
  10. **Postconditions (Success)** — trạng thái sau khi thành công.
  11. **Basic Flow** — các bước luồng chính, đánh số `1, 2, 3...`.
  12. **Alternative Flows** — các nhánh rẽ thay thế, tham chiếu đúng số bước ở Basic Flow (ví dụ: `3a`, `3a.1`, `5a`).
  13. **Exception Flows** — các luồng xử lý lỗi, tham chiếu đúng số bước ở Basic Flow (ví dụ: `3a`, `3a.1`, `5a`).
  14. **Business Rules (BR)** — các quy tắc nghiệp vụ áp dụng.
- Yêu cầu phi chức năng (NFR) được tập trung tại tài liệu tổng quan Use Case; bảng đặc tả Use Case không lặp lại NFR.
- **Văn phong kỹ thuật:** Sử dụng câu chủ động, rõ ràng, chỉ rõ chủ thể thực hiện hành động (ví dụ: "Người dùng nhập...", "Hệ thống kiểm tra..."). Không dùng từ ngữ mơ hồ như "v.v.", "có thể", "tùy trường hợp".
- **Chống bịa đặt (Anti-Hallucination):** Chỉ suy luận các luồng dựa trên logic phần mềm tiêu chuẩn. Nếu thiếu quy tắc nghiệp vụ (Business Rules) quan trọng, phải đánh dấu `[CẦN BA XÁC NHẬN]` ngay tại vị trí đó; không tự điền ngưỡng, tiền tệ, thời gian, quyền hay quy trình cụ thể nếu chưa được phê duyệt.
- **Tính nhất quán:** Các UC cùng loại phải có cấu trúc bảng nhất quán. Mọi họ mã thiết kế và kiểm thử (`UC`, `AF`, `EF`, `BR`, `FR`, `ACT`, `NFR`, `AC`, `TC`) chỉ được tạo, đổi hoặc xóa khi có phê duyệt rõ ràng; mã mới lấy số kế tiếp, mã bị xóa phải được dồn số và xóa dấu vết. Mọi thay đổi mã phải cập nhật đồng thời các tài liệu và sơ đồ liên quan.
- Quy chuẩn này **thay thế** các quy ước fully dressed use case cũ trong tài liệu service; không làm thay đổi nội dung nghiệp vụ hoặc ý nghĩa mã đã tồn tại khi chưa có phê duyệt.

---

## 14. Quy chuẩn sơ đồ PlantUML và tài liệu minh họa

Để đảm bảo các tài liệu thiết kế, kiến trúc và minh họa hệ thống luôn được chuẩn hóa, nhất quán, dễ cập nhật và dễ truy cập, mọi thành viên dự án **bắt buộc** phải tuân thủ các quy chuẩn dưới đây regarding file PlantUML (.puml) và hình ảnh minh họa (.png):

- **Quy tắc lưu trữ file nguồn (.puml)**:
  - tất cả các file PlantUML nguồn (`.puml`) phải được lưu trữ trong thư mục `docs/diagrams/` với các thư mục con phân loại theo loại sơ đồ.
- **Yêu cầu xuất bản và vị trí lưu trữ file kết quả (.png)**:
  - **Bắt buộc render file kết quả**: Đối với các sơ đồ kiến trúc, thiết kế và quy hoạch đã được phê duyệt, file nguồn `.puml` **bắt buộc phải được render** thành file hình ảnh định dạng PNG (`.png`).
  - **Vị trí xuất bản bắt buộc**: Các file hình ảnh PNG kết quả **phải được sao chép hoặc xuất bản vào thư mục `docs/public/`** để làm tài liệu tham khảo trực quan cho các nhà phát triển, kiến trúc sư và các bên liên quan.
  - **Đặt tên nhất quán**: File PNG phải được đặt tên rõ ràng, tương thích và dễ liên kết với file `.puml` nguồn tương ứng (ví dụ: `domain-class-diagram.puml` render thành `domain_class_diagram.png` hoặc `domain-class-diagram.png`).
- **Các loại sơ đồ bắt buộc phải có trong `docs/public/`**:
  - **Sơ đồ lớp domain (Domain Class Diagram)** — `domain_class_diagram.png`: Mô tả các thực thể, thuộc tính và mối quan hệ giữa các domain model.
  - **Sơ đồ ERD theo từng service (Database-per-Service ERD)** — `database_per_service_erd.png`: Mô tả cấu trúc cơ sở dữ liệu của từng service độc lập.
  - **Sơ đồ thành phần dịch vụ (Service Component Diagram)** — `service_component_diagram.png`: Mô tả các thành phần dịch vụ, database, message broker và các mối liên hệ.
  - **Sơ đồ trạng thái (State Machine Diagram)** — `order_payment_state_machine.png`: Mô tả các trạng thái và chuyển tiếp trạng thái của các đối tượng nghiệp vụ (ví dụ: Order và Payment).
  - **Sơ đồ trình tự (Sequence Diagram)** — `checkout_payment_sequence.png`: Mô tả các tương tác giữa các service trong một use case cụ thể (ví dụ: Checkout).
  - **Sơ đồ thiết kế class (Design Class Diagram)** — `order_payment_design_class.png`: Mô tả chi tiết thiết kế class cho các service liên quan (ví dụ: Order và Payment).

### 14.1. Renderer Java và mapping source–output

- Mọi file nguồn `.puml` phải nằm dưới `docs/diagrams/`; không đặt source diagram trong `docs/public/`.
- Phải render toàn bộ file `.puml` dưới `docs/diagrams/` bằng renderer Java tại `scripts/plantuml-renderer/PlantUmlRenderer.java`.
- Mapping canonical bắt buộc giữ nguyên đường dẫn tương đối và basename: `docs/diagrams/<path>/<name>.puml` phải tạo `docs/public/<path>/<name>.png`.
- Không đổi dấu gạch ngang thành dấu gạch dưới và không tạo alias flat tại `docs/public/`; các tên PNG dạng underscore chỉ được duy trì nếu có source tương ứng theo mapping canonical.
- Renderer phải xác định repository root từ cấu trúc thư mục, không được hard-code đường dẫn máy phát triển.
- Renderer phải chạy non-interactive qua `ProcessBuilder`, báo lỗi và trả exit code khác 0 khi thiếu source, PNG thiếu/rỗng, PlantUML lỗi cú pháp, Java, PlantUML JAR hoặc Graphviz (`dot`).
- PlantUML JAR được cung cấp qua `PLANTUML_JAR` hoặc `--plantuml-jar PATH`, không đưa dependency này vào runtime của service. Phiên bản JAR sử dụng trong CI phải được cố định và ghi rõ nguồn, license và checksum trong tài liệu tooling.
- Chỉ PNG được xuất bản vào `docs/public/`; không commit file tạm, log, cache hoặc output ở ngoài mapping canonical.
- Trước khi merge, phải chạy kiểm tra tương đương: `javac --release 17 scripts/plantuml-renderer/PlantUmlRenderer.java` và `java -cp scripts/plantuml-renderer PlantUmlRenderer --check`.
- CI phải compile renderer và kiểm tra mapping source–PNG; thay đổi làm thiếu hoặc tạo output không đúng mapping phải làm CI thất bại.

### 14.2. Cấm sử dụng lệnh note trong file PlantUML

- **Tuyệt đối không được sử dụng lệnh `note` hoặc `end note`** trong bất kỳ file `.puml` nào.
- Mọi giải thích, ràng buộc nghiệp vụ, ghi chú kỹ thuật, quy tắc trạng thái, quy tắc hold/consume, idempotency, cross-service reference, v.v. **phải được viết trong tài liệu Markdown** (ví dụ: `CONSTRAINTS.md`, `README.md`, tài liệu Use Case, tài liệu kiến trúc) hoặc trong các quy chuẩn riêng biệt, **không được đặt trong source sơ đồ PlantUML**.
- Sơ đồ PlantUML chỉ được chứa: định nghĩa entity/class/actor, thuộc tính, phương thức, quan hệ (kế thừa, liên kết, phụ thuộc, tổng hợp), stereotype, package, namespace, title, legend, skinparam, và các chỉ thị layout. Không được chứa khối ghi chú tự do (`note right of ...`, `note left of ...`, `note top of ...`, `note bottom of ...`, `note "..." as N1`, v.v.).
- Nếu cần minh họa ràng buộc phức tạp, hãy dùng tài liệu Markdown đi kèm hoặc sơ đồ riêng (ví dụ: state machine, sequence) thay vì nhúng note vào ERD/class diagram.
- Vi phạm quy tắc này sẽ khiến CI thất bại tại bước kiểm tra PlantUML source.
