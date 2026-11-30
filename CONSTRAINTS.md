# Quy tắc ràng buộc dự án (Project Constraints)

Tài liệu này là chính sách kỹ thuật có thẩm quyền của repository. Mọi thay đổi phải tuân thủ các quy tắc dưới đây; vi phạm làm gate checks (mypy, Ruff, pytest/coverage, frontend tests, validation scripts) thất bại và không được merge. Mọi câu hỏi nghiệp vụ hoặc kỹ thuật phải được giải quyết và chốt trong bước lập kế hoạch; tài liệu chỉ lưu quyết định đã chốt.

---

## Mục lục

1. [Quy trình và chất lượng bắt buộc](#1-quy-trình-và-chất-lượng-bắt-buộc)
2. [Cấu trúc service và dependencies](#2-cấu-trúc-service-và-dependencies)
3. [Hạ tầng và cấu hình runtime](#3-hạ-tầng-và-cấu-hình-runtime)
4. [Kiến trúc backend](#4-kiến-trúc-backend)
5. [Frontend](#5-frontend)
6. [Tài liệu Use Case](#6-tài-liệu-use-case)
   - [6.1. Quy chuẩn chung](#61-quy-chuẩn-chung)
   - [6.2. Bảng, tên và mã](#62-bảng-tên-và-mã)
   - [6.3. Đặc tả 14 trường](#63-đặc-tả-14-trường)
   - [6.4. Kiểm tra trước khi hoàn thành](#64-kiểm-tra-trước-khi-hoàn-thành)
7. [Sơ đồ PlantUML và hình ảnh](#7-sơ-đồ-plantuml-và-hình-ảnh)





---

## 1. Quy trình và chất lượng bắt buộc

- Đọc tài liệu này trước mọi thay đổi. Chạy đủ gate cho từng service bị ảnh hưởng; kiểm tra `shared` và `test-utils` khi liên quan. Lệnh chuẩn và cách cô lập namespace nằm trong `README.md` và `.github/workflows/ci.yml`.
- Mỗi service kiểm tra trong môi trường và process riêng (cùng namespace `app`). Chọn cấu hình tường minh: `mypy --config-file ../pyproject.toml`, `ruff check --config ../pyproject.toml`, `ruff format --check --config ../pyproject.toml`, `pytest -c ../pyproject.toml`, `--cov-config=../pyproject.toml`, `--cov-fail-under=80`. Không sao chép hoặc làm yếu ngưỡng trong manifest từng service.
- `[tool.mypy] strict = true`. Mọi hàm, phương thức (kể cả `__init__`), tham số, biến, thuộc tính và hằng phải có type hints rõ ràng, áp dụng cả runtime, seed helper, shared và tests. Cấm `Any` tùy tiện, `ignore_missing_imports` diện rộng và `# type: ignore` che lỗi; ưu tiên kiểu cụ thể, generic, `TypedDict`, `Protocol`, union hoặc stub đúng kiểu. Ngoại lệ tại biên thư viện phải hẹp đúng vị trí/mã lỗi, có giải trình trong code/PR; không vô hiệu hóa kiểm tra cả service.
- Ruff cấu hình trong `[tool.ruff]`/`[tool.ruff.lint]`: cú pháp, PEP 8, import, type annotations, docstrings, bug risks, McCabe tối đa 10, bảo mật. `ruff check` và `ruff format --check` phải sạch; không tắt quy tắc toàn cục. Ngoại lệ duy nhất: `S101` cho `tests/**`.
- **Cấm sử dụng code deprecated**: Không được dùng hàm, class, method, parameter, attribute hoặc module bị đánh dấu `@deprecated` hoặc có cảnh báo deprecation trong thư viện chuẩn, third-party hoặc code nội bộ. Ruff rule `PD011` (deprecated) và `PD012` (deprecated-class) phải được bật; vi phạm làm `ruff check` thất bại. Khi cần thay thế deprecated API, phải cập nhật trong cùng PR; không để code deprecated tồn tại.
- **Giới hạn độ dài file**: Mọi file code không được vượt quá **350 dòng**. File dài hơn phải được tách thành các module nhỏ hơn, mỗi module chịu trách nhiệm một domain rõ ràng. Quy tắc này được thực thi qua code review, CI scripts và pylint.
- Mỗi service đều có unit test và integration test, marker `unit`/`integration`, phủ happy path, edge cases, lỗi, xác thực/phân quyền và rollback khi phù hợp. Dùng `--strict-config`, `--strict-markers`, `--cov-fail-under=80`. Đo toàn bộ `app/`, kể cả module chưa import và seed helper; bật `include_namespace_packages = true` vì không có `__init__.py`. Không cộng gộp coverage giữa các service, không lấy coverage shared/test-utils bù, không dùng omit/no-cover hay test giả. SQLite integration không thay thế kiểm tra hành vi PostgreSQL.
- CI thất bại nếu thiếu test, thiếu một loại test, collection lỗi hoặc coverage dưới 80%. Không báo hoàn thành khi gate chưa đạt: báo trung thực lệnh đã chạy, exit code, coverage từng service, lỗi có sẵn và giới hạn môi trường. Cấm cờ bỏ qua lỗi, giảm ngưỡng; lỗi legacy không cho phép phát sinh vi phạm mới.

---

## 2. Cấu trúc service và dependencies

- Mỗi service nằm riêng tại `services/<service>/` với `app/`, `tests/`, `pyproject.toml`; dùng Dockerfile chung `services/Dockerfile`. Không đặt code dùng chung ở root khi không cần thiết.
- `pyproject.toml` là nguồn cấu hình duy nhất cho metadata và dependencies runtime/dev/test. Mỗi service chỉ khai báo dependency trực tiếp, tách runtime khỏi dev/test, không cài dependency của service khác. `services/pyproject.toml` chỉ chứa cấu hình chất lượng chung (mypy, Ruff, pytest, coverage), không metadata/build backend hay danh sách dependency.
- `services/shared/` và `services/test-utils/` có `pyproject.toml` riêng. Service dùng shared qua package này, không sao chép dependency của shared. `test-utils` chỉ dùng cho dev/test, không cài vào production; trước khi thêm helper dùng chung phải tái sử dụng helper hiện có.
- Docker cài đúng package service được chọn cùng runtime dependency cần thiết (kể cả shared). CI cài thêm dev/test dependency từ manifest tương ứng; không duy trì danh sách dependency song song trong Docker/CI.
- Cấm `requirements.txt`, `setup.py`, `setup.cfg`, `.flake8`, `mypy.ini`, `pytest.ini`, `ruff.toml` và mọi cấu hình Python rời. Cấm tạo `__init__.py` trong mọi thư mục.
- Mỗi service có helper hoặc CLI seed data phục vụ phát triển và kiểm thử.

---

## 3. Hạ tầng và cấu hình runtime

- Mọi database được định nghĩa trong `docker-compose.yml` kèm `healthcheck`; service dùng `depends_on` với điều kiện `service_healthy`.
- Mọi biến môi trường đi qua `pydantic_settings.BaseSettings`; cấm dùng `os.environ` trực tiếp.
- Mọi giá trị cấu hình runtime do người dùng cung cấp phải được khai báo trong khối `environment:` của `services/docker-compose.yml`. Không tạo/copy file `.env*` cho service, không dùng `env_file:`, không cấu hình biến môi trường trong code, Dockerfile, script hay file cấu hình công cụ. Giá trị mặc định trong `BaseSettings` được phép để dev/test; `ENV` toolchain của Dockerfile và `env:` của CI không phải cấu hình runtime ứng dụng và không thuộc phạm vi quy tắc này. Interpolation `${VAR:-default}` trong Compose được phép vì nơi khai báo vẫn là Compose.
- Service mặc định `EXPOSE 80` và chạy `uvicorn --port 80`. Database trong container dùng cổng 5432; kết nối qua tên service trong compose (ví dụ `user-auth-db:5432`, `restaurant-db:5432`).
- Mọi API có endpoint `/health` và được cấu hình `healthcheck` trong `docker-compose.yml`.

---

## 4. Kiến trúc backend

- Dùng SQLAlchemy ORM cho mọi thao tác database; `DATABASE_URL` hỗ trợ PostgreSQL (production) và SQLite (development/testing).
- Mọi entity kế thừa `BaseEntity` từ `services/shared/base_entity.py`: khóa chính `id` chuỗi UUIDv4 tự tạo, `created_at`/`updated_at` theo UTC. Entity không khai lại các trường dùng chung trừ khi có lý do thiết kế ghi rõ.
- Route theo OOP với `fastapi_controllers`; mỗi controller là class, mỗi phương thức tương ứng một HTTP method.
- HTTP liên service chỉ qua Client kế thừa `BaseClient` (`services/shared/clients/base.py`): quản lý `httpx.Client`, timeout và lỗi tập trung (`HTTPStatusError`, `Timeout`, `ConnectionError`). Mỗi service có `ServiceClient` riêng (ví dụ `UserAuthClient`, `OrderClient`), truyền `cookies` và `headers` cần thiết, chuyển lỗi upstream thành `HTTPException` phù hợp ngữ cảnh. Cấm gọi `httpx`/`requests` trực tiếp trong Router hoặc Service logic.
- **Mỗi class (model, schema, service, router/controller, helper) phải nằm trong file riêng biệt**; cấm tập trung nhiều class vào một file duy nhất. Cấu trúc thư mục tuân theo: `app/models/`, `app/schemas/`, `app/services/`, `app/routers/`, `app/core/`, `app/helpers/` (nếu có).
- **Tất cả câu lệnh `import` và `from ... import ...` phải nằm ở cấp độ module (top-level), không được đặt bên trong hàm, phương thức, class**. Các ngoại lệ được phép:
  - Trong hàm `init_db()` của `app/core/database.py` để đăng ký model với `Base.metadata` và tránh circular import (models import `Base` từ module này).
  - Trong block `if __name__ == "__main__":` (ví dụ: script seed data, CLI helper).
  - Trong block `if TYPE_CHECKING:` cho forward reference type hints.
- **Type Annotations and Forward References**:
  - Sử dụng `from __future__ import annotations` trong module cần forward reference (đặc biệt model SQLAlchemy ORM) để annotation được đánh giá dưới dạng chuỗi bởi Python, cho phép tham chiếu class định nghĩa sau hoặc import trong `TYPE_CHECKING`.
  - Sử dụng block `TYPE_CHECKING` cho các import chỉ cần thiết cho static type checking; không import runtime không cần thiết chỉ để phục vụ annotation.
  - **Cấm string annotation tường minh** (`"TypeName"`, `'TypeName'`) trong mọi annotation, kể cả `Mapped[list["Inventory"]]`. Viết `Mapped[list[Inventory]]` và để `from __future__ import annotations` xử lý việc trì hoãn đánh giá.
  - SQLAlchemy ORM (2.1+) resolve target của `relationship()` qua declarative class registry, không cần string annotation tường minh hay import runtime. Ví dụ:
    ```python
    from __future__ import annotations

    from typing import TYPE_CHECKING

    from sqlalchemy.orm import Mapped, relationship

    if TYPE_CHECKING:
        from app.models.inventory import Inventory


    class Warehouse(Base):
        inventory: Mapped[list[Inventory]] = relationship(back_populates="warehouse")
    ```
  - Không thêm ngoại lệ mới cho string annotation. Mọi forward reference phải dùng `from __future__ import annotations` kết hợp `TYPE_CHECKING`.
- Ruff rule `PLC0415` (import-outside-top-level) được bật để bắt buộc tuân thủ; ngoại lệ `init_db()` được cho phép qua `# noqa: PLC0415`.

---

## 5. Frontend

- Vite React với Vite Plugin Pages; quản lý dependency bằng **pnpm** (không npm/yarn); dùng shadcn/ui.
- Không dùng `className` trực tiếp; dùng style mặc định của component; gói logic vào class/hooks. Component chưa có phải cài qua `pnpm dlx shadcn@latest add <component-name>`.
- Chỉ TypeScript (`.ts`/`.tsx`); file config công cụ được phép `.js` khi công cụ không hỗ trợ `.ts`.
- Nginx phục frontend và làm reverse proxy API. Frontend phải có unit test; không yêu cầu đo coverage hay ngưỡng coverage cho frontend. Ngưỡng coverage 80% chỉ áp dụng cho backend.

---

## 6. Tài liệu Use Case

### 6.1. Quy chuẩn chung

- Dùng Markdown thống nhất, tái sử dụng template hiện có; giữ nguyên tên cột, thứ tự cột, cấu trúc và trường bắt buộc. Không tự chuyển đổi sơ đồ/tài liệu định dạng khác sang Markdown khi chưa được yêu cầu.
- Quy tắc này chỉ chuẩn hóa trình bày và cấu trúc. Không tự phân tích nghiệp vụ, thiết kế hệ thống, đề xuất kiến trúc, tạo Use Case hay tài liệu thiết kế mới; không tự đổi logic hoặc nội dung nghiệp vụ. Yêu cầu cập nhật instructions/rules không đồng nghĩa yêu cầu sửa Use Case, sơ đồ hay code.
- Mọi câu hỏi nghiệp vụ/kỹ thuật được giải quyết và chốt trong lập kế hoạch. Tài liệu chỉ ghi quyết định đã chốt. Khi thiếu quy tắc nghiệp vụ, chốt giá trị trong lập kế hoạch rồi ghi thẳng vào Business Rules; không tự điền ngưỡng, tiền tệ, thời gian, quyền hay quy trình.
- Thiết kế độc lập với mã nguồn: chỉ mô tả mục tiêu, hành vi, quy tắc nghiệp vụ và cấu trúc kiến trúc. Không đề cập hiện trạng code, endpoint, schema, kết quả kiểm thử hay đánh giá triển khai; không dùng “đã triển khai”, “chưa triển khai”, “hiện tại đang dùng”, “không phù hợp với code”. Truy vấn mã nguồn để khảo sát tính khả thi phải ghi rõ là khảo sát và không đưa vào tài liệu thiết kế chính.
- Ưu tiên bổ sung vào file instructions/rules hiện có; không xóa hay ghi đè quy định cũ không liên quan. Nếu mâu thuẫn, chỉ điều chỉnh phần cần thiết và tiếp tục tuân thủ chính sách kỹ thuật trong `CONSTRAINTS.md`. Sau khi cập nhật, xác nhận file đã đổi và tóm tắt quy tắc bổ sung.

- Tài liệu thiết kế không được nhắc tên/đường dẫn `CONSTRAINTS.md`, số mục, hay nội dung ràng buộc chất lượng (mypy, Ruff, pytest, coverage 80%, CI gate, type hints, cấu hình công cụ...). Quy tắc kỹ thuật phải được diễn đạt lại bằng ngôn ngữ thiết kế trung tính hoặc chuyển sang tài liệu kỹ thuật (README.md, AGENTS.md). Ngoại lệ duy nhất: nếu một ràng buộc kỹ thuật thực sự là business rule đã chốt trong lập kế hoạch, diễn đạt lại bằng ngôn ngữ nghiệp vụ, không dẫn nguồn file quy tắc.

### 6.2. Bảng, tên và mã

- Bảng Markdown có tiêu đề rõ ràng, header đầy đủ, separator hợp lệ; mỗi dòng là một bản ghi, nội dung đúng header và thứ tự cột. Không dùng HTML table; bảng cùng loại dùng cùng cấu trúc.
- Tên Use Case theo Verb + Object; thuật ngữ, định dạng và ID nhất quán. ID duy nhất theo convention `UC-XXX`; giữ ID cũ khi nghiệp vụ không đổi, tham chiếu ở tài liệu khác không tạo ID mới, không đổi tên làm thay đổi ý nghĩa hoặc phá vỡ tham chiếu.
- Mọi tạo/đổi/xóa mã được chốt trong lập kế hoạch. Mã mới lấy số kế tiếp trong từng họ (`UC`, `AF`, `EF`, `BR`, `FR`, `ACT`, `NFR`, `AC`, `TC`); khi xóa mã, xóa dấu vết và dồn số để đánh số liên tục. Cập nhật đồng thời mọi tài liệu Markdown, sơ đồ `.puml` và PNG liên quan; kiểm tra tham chiếu cũ và mới.

### 6.3. Đặc tả 14 trường

- Mỗi Use Case là bảng Markdown 2 cột (`Trường thông tin` | `Nội dung chi tiết`) với đúng 14 trường theo thứ tự:
  1. **Use Case ID** — mã UC theo convention UC-XXX, giữ nguyên giữa các tài liệu.
  2. **Use Case Name** — theo cấu trúc Verb + Object (Động từ + Đối tượng).
  3. **Version / Status** — phiên bản và trạng thái (ví dụ: `v1.0 — Draft`).
  4. **Priority** — mức độ ưu tiên (Cao/Trung bình/Thấp).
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
- Văn phong chủ động, rõ chủ thể hành động (“Người dùng nhập...”, “Hệ thống kiểm tra...”); không dùng “v.v.”, “có thể”, “tùy trường hợp”. Chỉ suy luận luồng từ logic phần mềm tiêu chuẩn.
- NFR chỉ tập trung tại tài liệu tổng quan Use Case; bảng đặc tả không lặp lại NFR. Quy chuẩn này thay thế quy ước fully dressed cũ trong tài liệu service; không làm thay đổi nội dung nghiệp vụ hay ý nghĩa mã đã tồn tại khi chưa có quyết định chốt trong lập kế hoạch.

### 6.4. Kiểm tra trước khi hoàn thành

- Markdown hợp lệ; bảng đúng tên/thứ tự header, đủ ô, dữ liệu đúng cột. ID không trùng, đánh số liên tục, tham chiếu nhất quán giữa tài liệu và sơ đồ. Rà soát diff để không có thay đổi format ngoài ý muốn hoặc ngoài phạm vi yêu cầu.

---

## 7. Sơ đồ PlantUML và hình ảnh

- Mọi source `.puml` nằm dưới `docs/diagrams/` theo thư mục con phân loại; không đặt source trong `docs/public/`. Render toàn bộ source bằng renderer Java `scripts/plantuml-renderer/PlantUmlRenderer.java`.
- Mapping canonical giữ nguyên đường dẫn tương đối và basename: `docs/diagrams/<path>/<name>.puml` → `docs/public/<path>/<name>.png`. Không đổi gạch ngang thành gạch dưới, không tạo alias flat; tên underscore chỉ hợp lệ khi có source tương ứng theo mapping. Chỉ PNG được commit vào `docs/public/`; không commit file tạm, log hay cache.
- Bắt buộc có trong `docs/public/`: các file PNG được render từ source `.puml` dưới `docs/diagrams/` với cùng đường dẫn tương đối và basename. Không tạo alias flat, không đổi gạch ngang thành gạch dưới.
- Renderer tự xác định repository root từ cấu trúc thư mục, chạy non-interactive qua `ProcessBuilder`, báo lỗi và trả exit code khác 0 khi thiếu source, PNG thiếu/rỗng, PlantUML lỗi cú pháp, thiếu Java, PlantUML JAR hoặc Graphviz (`dot`). JAR cung cấp qua `PLANTUML_JAR` hoặc `--plantuml-jar PATH`, không đưa vào runtime service; phiên bản CI phải cố định, ghi rõ nguồn, license và checksum trong tài liệu tooling.
- Trước khi merge chạy `javac --release 17 scripts/plantuml-renderer/PlantUmlRenderer.java` và `java -cp scripts/plantuml-renderer PlantUmlRenderer --check`. CI compile renderer, kiểm tra mapping source–PNG và `git diff --exit-code -- docs/public`; thiếu hoặc sai output làm CI thất bại.
- Cấm `note`, `end note` và mọi khối ghi chú trong `.puml`. Sơ đồ chỉ chứa định nghĩa entity/class/actor, thuộc tính, phương thức, quan hệ, stereotype, package, namespace, title, legend, skinparam và chỉ thị layout. Mọi giải thích, ràng buộc nghiệp vụ, ghi chú kỹ thuật, quy tắc trạng thái, hold/consume, idempotency hay cross-service reference viết trong tài liệu Markdown hoặc sơ đồ riêng. Vi phạm làm CI thất bại ở bước kiểm tra PlantUML source.
- Khi ghi endpoint trong sequence diagram (`.puml`), **chỉ được ghi method và path** (ví dụ: `POST /api/v1/orders/items`). **Cấm xuống dòng**, **cấm kèm header/cookie/body**, **cấm ghi chú thêm**. Tham số path (`{id}`) và query string (`?key=value`) được phép. Vi phạm làm CI thất bại ở bước kiểm tra PlantUML source.
