# Test Suite Toàn diện: `user-auth-service` & `restaurant-service`

Bộ Test Suite này được xây dựng dựa trên đặc tả Use Case ([user-service.md](../usecase/user-service.md), [restaurant-service.md](../usecase/restaurant-service.md)), các Sequence Diagrams (`docs/diagrams/06-sequences/01-user-service/` & `02-restaurant-service/`) và **đã đối chiếu 100% với mã nguồn thực tế** trên nhánh `thienphu-fix`.

Mục tiêu kiểm thử:
1. Bao phủ **100% quy trình nghiệp vụ và toàn bộ endpoints/tính năng** của `user-auth-service` và `restaurant-service`.
2. Phân biệt rạch ròi giữa **lỗi nghiệp vụ hợp lệ** (yêu cầu điều kiện tiên quyết theo rule) và **"lỗi dị" (freak bugs)** phát sinh từ lệch contract Frontend–Backend, `500`, hoặc noise ngầm.

---

## Phần A — Đối chiếu Tài liệu (Docs / Sequence Diagrams) vs. Code thực tế

Một số chi tiết trong tài liệu thiết kế đã **lỗi thời hoặc thiếu** so với code hiện tại. Khi kiểm thử, lấy cột **Code thực tế** làm chuẩn:

| Hạng mục | Tài liệu / Sequence Diagram | Code thực tế (`thienphu-fix`) |
|---|---|---|
| **Bitmask RBAC** | Một số tài liệu/nhánh cũ ghi `IT_ADMIN = 775`, `MANAGER = 3177` | [bitmask.py](../../services/shared/security/bitmask.py): `CUSTOMER=1`, `KITCHEN_KDS=17`, `WAITER_CASHIER=73`, `MARKETING=129`, `MANAGER=3305`, `IT_ADMIN=4007`. |
| **Tên Actor 6** | Docs ghi `Bếp / KDS` | UI chuẩn hóa thành **`Nhân viên bếp`** (backend role vẫn là `KITCHEN_KDS`). |
| **Login Email / SĐT** | `UC-001` ghi đăng nhập bằng Email hoặc SĐT | Backend `POST /api/v1/auth/login` hỗ trợ cả `email` lẫn `phone`, nhưng UI [login.tsx](../../services/frontend/src/pages/login.tsx) đã đơn giản hóa nhãn thành **`Email`**. |
| **Auth Endpoints ngoài Docs** | `docs/usecase/user-service.md` chỉ mô tả `UC-001`..`UC-005` | Code có thêm: `POST /api/v1/auth/refresh` (rotation + reuse detection), `GET /api/v1/auth/session-status` (public probe không trả `401`), `GET /api/v1/auth/verify`, CRUD `/api/v1/admin/roles`, `GET /api/v1/admin/users/{id}/sessions`, `DELETE /api/v1/admin/sessions/{id}`. |
| **Restaurant Endpoints ngoài Docs** | `docs/usecase/restaurant-service.md` chỉ mô tả `UC-006`..`UC-011`, `UC-041`, `UC-043` | Code có thêm: CRUD `/api/v1/restaurants` + `GET /api/v1/restaurants/{id}/menu`, CRUD `/api/v1/categories`, `GET/POST /api/v1/tax-configs`, `PATCH /api/v1/branches/{id}/table-areas` (đổi tên khu vực hàng loạt), `POST /api/v1/tables/operations` (`MERGE` / `TRANSFER` / `SPLIT`). |
| **Quyền `PATCH /menu-items/{id}`** | `UC-008` chỉ nói chung Quản lý bật/tắt món | [menu_item.py](../../services/restaurant-service/app/routers/menu_item.py#L76-L87): Cho phép `MENU_MANAGE` (IT Admin sửa toàn bộ) **hoặc** `INVENTORY_MAN` (Manager **chỉ** được bật/tắt `is_available`, sửa giá/tên sẽ bị chặn `403`). |

---

## Phần B — Quy tắc phân biệt Lỗi Nghiệp vụ Hợp lệ vs. "Lỗi Dị" (Freak Bugs)

### 1. Lỗi Nghiệp vụ Hợp lệ (Expected — Test PHẢI PASS khi nhận đúng mã lỗi)
- `401 Unauthorized`: Sai mật khẩu, tài khoản `SUSPENDED`/đã xóa, session đã logout/bị admin thu hồi, hết hạn inactivity (5 phút).
- `403 Forbidden`: Thiếu bit quyền trong 16-bit bitmask, vượt phạm vi chi nhánh (`branch_id` scope), Staff gọi `PUT /users/me`, Manager sửa giá món, Admin tự xóa chính mình hoặc tự leo thang quyền.
- `404 Not Found`: ID không tồn tại hoặc bản ghi đã soft-delete.
- `409 Conflict`: Trùng `email`/`phone`/`table_number`, đóng phiên bàn khi còn đơn chưa thanh toán (`SESSION_HAS_UNSETTLED_ORDERS`), tạm ngưng/xóa chi nhánh hoặc bàn đang có phiên `OPEN`, mở phiên cho bàn `OUT_OF_SERVICE` hoặc chi nhánh đã đóng, xóa/hạ quyền `IT_ADMIN` cuối cùng, xóa Role đang có user sử dụng.
- `422 Unprocessable Entity` (hợp lệ): Cố tình gửi giá âm (`price < 0`), `rating` ngoài `1..5`, thiếu trường bắt buộc trên API test tiêu cực.

### 2. "Lỗi Dị" (Freak Bugs — Bắt buộc FAIL & ghi nhận sửa ngay)
- **Mọi `500 Internal Server Error` / `502` / `504` / Network Timeout**.
- **`422 Request validation failed` khi thao tác hợp lệ trên UI** (do lệch tên trường giữa Frontend và Pydantic `ConfigDict(extra="forbid")` ở Backend).
- **Lỗi `401`/`403` chạy ngầm (console/network noise)** khi khách vãng lai hoặc nhân viên vừa vào trang.
- **Sai cấu trúc envelope dữ liệu** (UI đọc `res.data` như array nhưng backend trả object bọc `{ items: [...] }`, gây màn hình trắng hoặc không hiện dữ liệu).
- **Trạng thái không đồng bộ sau `F5`** (UI cập nhật lạc quan nhưng reload lại mất dữ liệu).

> [!NOTE]
> **Tình trạng 2 lệch contract Frontend–Backend đã phát hiện khi kiểm thử:**
> 1. **Sửa phân quyền / Khóa tài khoản trên `/admin/users` (`UA-08.2` — ĐÃ SỬA):** Trước đây [UserService.ts](../../services/frontend/src/services/real-service/UserService.ts#L45-L67) gửi `{ role_name, permissions_bitmask, is_active }` vào `PATCH /api/v1/admin/users/{id}` gây `422` (`extra="forbid"`). Hiện đã sửa sang gọi tách `POST /api/v1/admin/users/{id}/role` + `PATCH /api/v1/admin/users/{id}` với `{ status: "active" | "suspended" }`.
> 2. **UI Quản lý Chi nhánh (`/ops/branches` — Orphan Feature):** UI chi nhánh đã được gỡ bỏ khỏi luồng sử dụng (orphan); chỉ còn kiểm thử lớp Backend API `/api/v1/branches` (`RS-02.1`–`RS-02.4`) với trường `is_serving`. [BranchService.ts](../../services/frontend/src/services/real-service/BranchService.ts#L86-L88) hiện chưa dùng trong UI chính.

---

## Phần C — Test Suite Toàn diện: `user-auth-service` (`UA-01` → `UA-08`)

### `UA-01` — Đăng nhập & Bảo mật Cookie (`UC-001` — `POST /api/v1/auth/login`)
- **UA-01.1 (Happy — Email):** Đăng nhập đúng email & mật khẩu cho cả 6 vai trò (`customer`, `waiter`, `kitchen`, `marketing`, `manager`, `admin`) → `200 OK`, trả về `role_name`, `permissions_bitmask` đúng bảng bitmask, set HttpOnly cookies (`access_token`, `refresh_token`).
- **UA-01.2 (Happy — Phone Normalization - API):** Đăng nhập bằng `phone` dạng `090...` và `+8490...` → chuẩn hóa giống nhau, `200 OK`.
- **UA-01.3 (Business Error — Sai mật khẩu):** Sai password → `401`, không set cookie, không lộ thông tin email có tồn tại hay không.
- **UA-01.4 (Business Error — Tài khoản bị khóa/đã xóa):** Đăng nhập tài khoản `status = SUSPENDED` hoặc đã soft-delete → `401`.
- **UA-01.5 (Security — Rate Limiting):** Thử đăng nhập sai liên tiếp vượt ngưỡng giới hạn từ cùng IP/tài khoản → trả về `429 Too Many Requests` (không crash `500`).
- **UA-01.6 (UI Check):** Trang `/login` chỉ hiển thị nhãn `Email` (không còn `/ Số điện thoại`); nhập sai hiện thông báo lỗi gọn, không reload trang, không văng exception console.

### `UA-02` — Gia hạn phiên & Phát hiện tái sử dụng Token (`POST /api/v1/auth/refresh`)
- **UA-02.1 (Happy — Token Rotation):** Gọi `POST /api/v1/auth/refresh` với `refresh_token` hợp lệ → `200 OK`, cấp cặp `access_token` + `refresh_token` mới, vô hiệu hóa `refresh_token` cũ.
- **UA-02.2 (Security — Reuse Detection):** Cố tình gửi lại `refresh_token` **cũ đã bị rotate** → `401`, hệ thống phải **thu hồi toàn bộ phiên đang hoạt động** của user đó (`revoked_at` được ghi nhận); gọi `/users/me` bằng `access_token` mới nhất ngay sau đó cũng bị `401`.
- **UA-02.3 (Business Error — Thiếu/sai cookie):** Gọi `/refresh` không có cookie hoặc token rác → `401`.

### `UA-03` — Đăng xuất & Cô lập đa phiên (`UC-002` — `POST /api/v1/auth/logout`)
- **UA-03.1 (Happy):** Đăng xuất → `204` hoặc `200`, xóa HttpOnly cookies, đánh dấu `revoked_at` trong DB.
- **UA-03.2 (Idempotency):** Gọi `/logout` lần 2 khi không còn cookie → vẫn thành công sạch sẽ, không trả `500`.
- **UA-03.3 (Multi-session Isolation):** Đăng nhập cùng 1 tài khoản trên 2 trình duyệt/session A & B. Logout session A → session A gọi `/users/me` bị `401`, nhưng **session B vẫn hoạt động bình thường (`200`)**.

### `UA-04` — Kiểm tra phiên & Cửa sổ hoạt động (`GET /session-status`, `GET /verify`)
- **UA-04.1 (Public Probe — Zero `401` Noise):** Khi chưa đăng nhập (guest), gọi `GET /api/v1/auth/session-status` → trả **`200 OK`** với `{ authenticated: false }` (tuyệt đối không trả `401` gây đỏ Network tab).
- **UA-04.2 (Authenticated Probe):** Sau khi login, `GET /api/v1/auth/session-status` trả `200` với `{ authenticated: true, ... }` và `GET /api/v1/auth/verify` trả `200` với live claims (`sub`, `role_name`, `permissions_bitmask`, `branch_id`).
- **UA-04.3 (Live Revocation):** Admin thu hồi session (hoặc khóa user) → ngay lập tức `GET /verify` và mọi API downstream (như `/api/v1/branches`) trả `401` mà không cần chờ JWT hết hạn.
- **UA-04.4 (Sliding Inactivity 5 phút):** Để phiên không tương tác quá ngưỡng inactivity timeout → `GET /verify` trả `401`; ngược lại, tương tác đều đặn thì `last_seen_at` được gia hạn trượt.

### `UA-05` — Hồ sơ cá nhân (`UC-003` — `GET/PUT /api/v1/users/me`)
- **UA-05.1 (Happy — Read):** Mọi vai trò đều gọi được `GET /api/v1/users/me` → `200`, đúng `branch_id`, `role_name`, `permissions_bitmask`.
- **UA-05.2 (Happy — Customer Edit):** Đăng nhập `CUSTOMER`, gọi `PUT /api/v1/users/me` sửa `full_name`, `phone`, `date_of_birth` → `200`, reload `F5` vẫn giữ dữ liệu mới.
- **UA-05.3 (Business Error — Trùng SĐT):** Customer đổi `phone` sang SĐT của user khác → `409 Conflict`.
- **UA-05.4 (Business Error — Staff bị chặn tự sửa):** Đăng nhập `WAITER_CASHIER` / `MANAGER` / `IT_ADMIN` gọi `PUT /api/v1/users/me` → **`403 Forbidden`** (nhân viên chỉ được IT Admin sửa qua `/admin/users`).
- **UA-05.5 (Validation — Extra Field):** Gửi kèm `role_name` hoặc `permissions_bitmask` vào `PUT /api/v1/users/me` → `422` (chặn leo thang quyền qua mass-assignment).

### `UA-06` — Quản lý Tài khoản Nhân sự (`UC-004` — `/api/v1/admin/users`)
- **UA-06.1 (RBAC Guard):** Tất cả 5 vai trò không phải `IT_ADMIN` (`CUSTOMER`, `WAITER`, `KITCHEN`, `MARKETING`, `MANAGER`) gọi bất kỳ route `/api/v1/admin/*` nào → **`403 Forbidden`**.
- **UA-06.2 (List / Filter / Search):** `GET /api/v1/admin/users` lọc theo `role`, `branch_id`, `status`, `q` (tìm theo tên/email) → trả đúng danh sách, không hiện user đã soft-delete.
- **UA-06.3 (Create User):** `POST /api/v1/admin/users` tạo nhân viên mới (gắn `branch_id` hợp lệ) → `201 Created`. Tài khoản mới đăng nhập được ngay bằng mật khẩu vừa cấp.
- **UA-06.4 (Business Error — Trùng Email/SĐT):** Tạo user trùng email hoặc phone đã có → `409 Conflict`.
- **UA-06.5 (Update & Suspend):** `PATCH /api/v1/admin/users/{id}` đổi `full_name`, `branch_id`, `status = "suspended"` (lưu ý enum `UserStatus` dùng **chữ thường**: `"active"` / `"suspended"`) → `200`. **Kiểm tra hiệu lực tức thì:** phiên đang mở của user đó lập tức bị đá ra (`401`). Mở lại `status = "active"` → đăng nhập lại được.
- **UA-06.6 (Soft-delete & Safeguards):**
  - Xóa nhân viên thường → `204`, phiên đang mở bị thu hồi, không đăng nhập lại được.
  - Admin tự xóa chính mình (`DELETE /admin/users/{self_id}`) → **`403`**.
  - Xóa `IT_ADMIN` đang hoạt động cuối cùng trong hệ thống → **`409`**.

### `UA-07` — Phân quyền 16-bit RBAC, Quản lý Role & Phiên (`UC-005`)
- **UA-07.1 (Catalog):** `GET /api/v1/admin/permissions/catalog` → `200`, đủ các bit quyền chuẩn và đúng giá trị `1 << bit`.
- **UA-07.2 (Role CRUD):**
  - `GET /api/v1/admin/roles` → đủ 6 role hệ thống.
  - `POST /api/v1/admin/roles` tạo role tùy chỉnh (vd `SUPERVISOR_TEST` với bitmask `73`) → `201`.
  - `PATCH /api/v1/admin/roles/SUPERVISOR_TEST` cập nhật bitmask → `200`.
  - `DELETE /api/v1/admin/roles/WAITER_CASHIER` (đang có user giữ) → **`409 Conflict`**.
  - `DELETE /api/v1/admin/roles/SUPERVISOR_TEST` (không có user nào giữ) → `204`.
- **UA-07.3 (Assign Role & Live Sync):** `POST /api/v1/admin/users/{id}/role` đổi user từ `WAITER_CASHIER` sang `KITCHEN_KDS` → `200`. **Không cần logout**, user đó gọi `GET /api/v1/auth/verify` ngay lập tức thấy bitmask mới (`17`) và mất quyền `ORDER_CREATE`.
- **UA-07.4 (Safeguards):**
  - Hạ quyền `IT_ADMIN` cuối cùng xuống role thấp hơn → **`409`**.
  - Gán role có bit quyền cao hơn quyền hiện tại của actor (nếu test với custom admin) → **`403`**.
- **UA-07.5 (Session Management):** `GET /api/v1/admin/users/{id}/sessions` liệt kê đầy đủ các phiên; gọi `DELETE /api/v1/admin/sessions/{session_id}` → `204`, phiên bị thu hồi trả `401` ngay lập tức; thu hồi session ID không tồn tại → `404`.

### `UA-08` — Kiểm thử UI `/admin/users` (Bắt Freak Errors)
- **UA-08.1:** Tạo nhân sự mới từ modal trên `/admin/users` → thành công, hiện ngay trên bảng, `F5` không mất.
- **UA-08.2 (Edit RBAC & Lock Contract):** Mở panel **Phân quyền** / khóa tài khoản trên `/admin/users` và bấm **Lưu thay đổi phân quyền** → **Kiểm tra Network tab**: phải gọi lần lượt `POST /api/v1/admin/users/{id}/role` (`200`) và `PATCH /api/v1/admin/users/{id}` với `status` chữ thường (`200`), tuyệt đối không gửi thừa field gây `422`.
- **UA-08.3:** Xóa tài khoản thử nghiệm từ UI → biến mất khỏi bảng, `F5` không hiện lại.

---

## Phần D — Test Suite Toàn diện: `restaurant-service` (`RS-01` → `RS-10`)

### `RS-01` — Thương hiệu Nhà hàng & Cấu hình Thuế VAT (`/api/v1/restaurants`, `/api/v1/tax-configs`)
- **RS-01.1 (Public Read):** Khách vãng lai (không cookie) gọi `GET /api/v1/restaurants` và `GET /api/v1/restaurants/{id}` → `200`, trả kèm danh sách chi nhánh đang hoạt động. ID không tồn tại → `404`.
- **RS-01.2 (Restaurant CRUD — `MENU_MANAGE`):** `IT_ADMIN` tạo (`POST`), sửa (`PATCH`), xóa mềm (`DELETE`) một thương hiệu test → `201` / `200` / `204`. `MANAGER` / `WAITER` gọi → `403`.
- **RS-01.3 (Tax Config):** `GET /api/v1/tax-configs?branch_id={id}` (public cho Order service tính báo giá) → `200`. `IT_ADMIN` gọi `POST /api/v1/tax-configs` tạo cấu hình VAT mới (vd 8% hoặc 10%) → `201`; `MANAGER` gọi → `403`; gửi `tax_rate < 0` hoặc `> 100` → `422`.

### `RS-02` — Quản lý Chi nhánh (`UC-007` — `/api/v1/branches` — API Only; UI `/ops/branches` là Orphan Feature)
- **RS-02.1 (Read):** `GET /api/v1/branches` & `GET /api/v1/branches/{id}` → `200` (public cho trang chọn chi nhánh).
- **RS-02.2 (Create / Update — `MENU_MANAGE`):** `IT_ADMIN` tạo chi nhánh mới → `201`, sửa `name`/`address`/`phone` → `200`. `MANAGER`/`WAITER` gọi → `403`.
- **RS-02.3 (Business Rule — Tạm ngưng chi nhánh `is_serving=false`):**
  - Chi nhánh **đang có phiên bàn `OPEN`** → `PATCH /api/v1/branches/{id}` với `{ "is_serving": false }` phải bị chặn **`409 Conflict`**.
  - Chi nhánh **không có phiên `OPEN`** → `PATCH` `{ "is_serving": false }` thành công `200`, mở phiên bàn mới tại chi nhánh này bị chặn `409`. Bật lại `{ "is_serving": true }` → `200`.
- **RS-02.4 (Soft Delete):** Xóa chi nhánh đang có phiên `OPEN` → `409`. Xóa chi nhánh test trống → `204`.
- **RS-02.5 (UI Note — Orphan):** UI quản lý chi nhánh (`/ops/branches`) đã được gỡ bỏ khỏi luồng vận hành chính (orphan feature), chỉ giữ kiểm thử qua REST API ở `RS-02.1`–`RS-02.4`.

### `RS-03` — Danh mục món (`Categories` — `/api/v1/categories`)
- **RS-03.1 (Public Read):** `GET /api/v1/categories` và `GET /api/v1/categories/{id}` → `200`.
- **RS-03.2 (CRUD — `MENU_MANAGE`):** `IT_ADMIN` tạo, sửa tên/thứ tự hiển thị, xóa mềm danh mục test → `201`/`200`/`204`. Các vai trò khác → `403`.
- **RS-03.3 (Validation):** Tạo danh mục tên rỗng → `422`.

### `RS-04` — Xem Thực đơn Công khai & Chi tiết Món (`UC-006`)
- **RS-04.1 (Public Branch Menu):** Không cần login, gọi `GET /api/v1/restaurants/{restaurant_id}/menu?branch_id={branch_id}` → `200`, trả danh mục + các món khả dụng, đầy đủ `price`, `modifiers`, `image_url`, `badge`, `station`.
- **RS-04.2 (Filter & Search):** `GET /api/v1/menu-items` lọc theo `category_id`, `q`, `state`, `is_available` → trả đúng kết quả.
- **RS-04.3 (Dish Detail & SOP):** `GET /api/v1/menu-items/{id}` → `200`, trả kèm `modifiers` và `recipe_steps`. ID không tồn tại → `404`.
- **RS-04.4 (UI Check):** Trang khách `/menu` và trang QR bàn load đủ ảnh món (không ảnh vỡ `404`), đổi chi nhánh cập nhật menu sạch sẽ, không bắn `401` console.

### `RS-05` — Quản lý Thực đơn, Modifiers, Phiên bản & Ảnh Media (`UC-008`)
- **RS-05.1 (Create — `MENU_MANAGE`):** `IT_ADMIN` tạo món mới đầy đủ `category_id`, `name`, `price`, `station` (`HOT_POT` / `GRILL` / `COLD_BAR` / ...), `badge`, `recipe_steps`, `modifiers` (vd: Size L `price_delta=30000`, `quantity_factor=1.5`) → `201`, `version = 1`.
- **RS-05.2 (Media Upload & Delivery — `media-upload.puml` / `media-delivery.puml`):** Upload ảnh món ăn qua UI/media-service → nhận `image_key` / `image_url`, lưu vào món ăn, tải ảnh qua imgproxy/nginx hiển thị sắc nét (`200 OK`), không bị lỗi MIME hoặc `404`.
- **RS-05.3 (Update & Version Bump — `MENU_MANAGE`):** `IT_ADMIN` sửa giá món → `200`, kiểm tra `version` tăng lên (đảm bảo đơn hàng/báo giá cũ đã chốt giá không bị thay đổi giá hồi tố).
- **RS-05.4 (Manager Partial Update Rule):**
  - `MANAGER` (`INVENTORY_MAN`, không có `MENU_MANAGE`) gọi `PATCH /api/v1/menu-items/{id}` **chỉ gửi `{ "is_available": false }`** → **`200 OK`**, món chuyển hết hàng trên menu khách.
  - `MANAGER` gọi `PATCH /api/v1/menu-items/{id}` gửi kèm `{ "price": 1000 }` hoặc `{ "name": "Hack" }` → **`403 Forbidden`**.
- **RS-05.5 (Validation & Delete):**
  - `price < 0`, `prep_time_minutes < 0`, `category_id` không tồn tại → `422` / `404`.
  - `IT_ADMIN` gọi `DELETE /api/v1/menu-items/{id}` → `204`, món biến mất khỏi menu công khai. `MANAGER` gọi `DELETE` → `403`.
- **RS-05.6 (UI Check):** Trên `/ops/catalog` (và `/kitchen/recipes` khi tạo món kèm BOM): kiểm tra tạo món mới (hiện ngay trong bảng không cần `F5`) + sửa món + bật/tắt hết hàng + xóa món → **không nổ `422 Request validation failed`** (đặc biệt kiểm tra trường `station`, `badge`, `modifiers`, `image_url`).

### `RS-06` — Quản lý Bàn, Khu vực & Nghiệp vụ Gộp/Chuyển/Tách Bàn (`UC-009`)
- **RS-06.1 (Branch Scope Guard):** `WAITER_CASHIER` hoặc `MANAGER` thuộc Chi nhánh A gọi `GET /api/v1/branches/{branch_B}/tables` hoặc `POST/PATCH/DELETE /api/v1/tables` của Chi nhánh B → **`403 Forbidden`**. `IT_ADMIN` (`branch_id = null`) thao tác được mọi chi nhánh.
- **RS-06.2 (Table CRUD):**
  - Tạo bàn mới (`POST /api/v1/tables`) → `201`, trạng thái `AVAILABLE`.
  - Tạo trùng `table_number` trong cùng 1 chi nhánh → **`409 Conflict`**.
  - Sửa `area_name`, `capacity`, chuyển `AVAILABLE ↔ RESERVED ↔ OUT_OF_SERVICE`, hủy đặt bàn (`RESERVED → AVAILABLE`) qua `PATCH /api/v1/tables/{id}` → `200`.
- **RS-06.3 (Bulk Rename Area):** `PATCH /api/v1/branches/{id}/table-areas` đổi tên toàn bộ khu vực (vd `Tầng 1` → `Khu VIP 1`) → `200`, trả về `updated_count` chính xác, tất cả bàn thuộc khu đó đổi tên theo.
- **RS-06.4 (Table Operations — `POST /api/v1/tables/operations`):**
  - `WAITER_CASHIER` (`ORDER_CREATE`) thực hiện `MERGE`, `TRANSFER`, `SPLIT` trên bàn hợp lệ trong chi nhánh mình → `201 Created`, ghi nhận lịch sử thao tác (`operated_by`).
  - Thực hiện trên bàn không tồn tại → `404`; khác chi nhánh → `403`; điều kiện bàn không hợp lệ (vd chuyển sang bàn đang `OCCUPIED` hoặc `OUT_OF_SERVICE`) → `409`.
- **RS-06.5 (Delete Safeguard):** Xóa bàn đang có phiên `OPEN` (`OCCUPIED`) → **`409 Conflict`**. Xóa bàn `AVAILABLE` trống → `204`.

### `RS-07` — Mở Phiên Bàn & Anti-IDOR QR Token (`UC-010` — `POST /api/v1/table-sessions/open`)
- **RS-07.1 (Happy — Mở bàn trống):** `WAITER_CASHIER` mở phiên cho bàn `AVAILABLE` → `201`/`200`, trả về `session_id` và `qr_token` (opaque, không đoán được), trạng thái bàn chuyển sang `OCCUPIED`.
- **RS-07.2 (Happy — Bàn `RESERVED`):** Mở phiên cho bàn đang `RESERVED` → thành công, chuyển thành `OCCUPIED`.
- **RS-07.3 (Idempotency & Single Active Session Invariant):** Gọi `POST /table-sessions/open` lần 2 trên cùng bàn đang `OCCUPIED` → trả về đúng phiên `OPEN` hiện tại (`idempotent=true`, cùng `session_id` & `qr_token`), **tuyệt đối không tạo ra 2 phiên `OPEN` song song** trên cùng 1 bàn.
- **RS-07.4 (Business Errors):**
  - Mở phiên cho bàn `OUT_OF_SERVICE` → **`409`**.
  - Mở phiên tại chi nhánh đang `is_serving = false` → **`409`**.
  - Mở phiên cho bàn thuộc chi nhánh khác (Waiter/Manager) → **`403`**.
  - `CUSTOMER` / `KITCHEN_KDS` / `MARKETING` gọi mở phiên → **`403`**.

### `RS-08` — Đóng Phiên Bàn & Kiểm tra chéo Order/Payment (`UC-011` — `POST /api/v1/table-sessions/close`)
- **RS-08.1 (Happy — Phiên trống không có đơn):** Mở bàn rồi đóng ngay lập tức → `200`, `status = CLOSED`, `closed_at` có giá trị, bàn quay về `AVAILABLE`, `qr_token` bị vô hiệu hóa.
- **RS-08.2 (Cross-Service Precondition — Còn đơn chưa thanh toán):**
  - Tạo đơn hàng trên phiên bàn (chưa thanh toán/chưa hoàn tất) → gọi `POST /api/v1/table-sessions/close` → phải trả **`409 Conflict`** với mã lỗi `SESSION_HAS_UNSETTLED_ORDERS` và `details.blocking_order_ids` chứa đúng ID đơn đang chặn.
- **RS-08.3 (Happy — Sau khi thanh toán đủ):** Hoàn tất đơn + thanh toán đủ tiền (`PAID`) → gọi `POST /api/v1/table-sessions/close` → **`200 OK`**, bàn trở về `AVAILABLE`.
- **RS-08.4 (Post-Close Token Revocation):** Sau khi đóng phiên, dùng `qr_token` cũ để gọi phục vụ (`POST /service-calls`) hoặc đặt món → phải bị từ chối (`404`/`409`/`400`), không cho phép thao tác trên phiên đã đóng.
- **RS-08.5 (Double Close):** Gọi đóng lại phiên đã `CLOSED` → xử lý an toàn (trả `409` hoặc idempotent theo thiết kế, tuyệt đối không `500`).

### `RS-09` — Đánh giá Khách hàng (`UC-041` — `/api/v1/reviews`)
- **RS-09.1 (Public Submit — Happy):** Khách không cần đăng nhập gọi `POST /api/v1/reviews` với `rating = 5`, có `topic` & `comment` → `201`. Gửi đánh giá `rating = 4` với `comment` rỗng/null → vẫn `201`.
- **RS-09.2 (Validation):** Gửi `rating = 0` hoặc `rating = 6` → `422`.
- **RS-09.3 (Read Guard — `REPORT_VIEW`):**
  - `MANAGER` / `MARKETING` / `IT_ADMIN` gọi `GET /api/v1/reviews` → `200`, kiểm tra cấu trúc response (`items` + điểm trung bình `average_rating`).
  - `WAITER_CASHIER` / `KITCHEN_KDS` / `CUSTOMER` / Guest gọi `GET /api/v1/reviews` → `403` / `401`.
- **RS-09.4 (UI Check):** Trang báo cáo/đánh giá của Manager hiển thị đúng danh sách nhận xét vừa gửi (không bị lỗi unwrap object/array).

### `RS-10` — Gọi Phục vụ tại Bàn (`UC-043` — `/api/v1/service-calls`)
- **RS-10.1 (Public Create — Valid QR):** Khách đang ngồi bàn có `qr_token` hợp lệ gửi `POST /api/v1/service-calls` (vd: *"Xin thêm nước lẩu"*, *"Gọi thanh toán"*) → `201`.
- **RS-10.2 (Business Error — Invalid/Closed QR):** Gửi `qr_token` giả hoặc của phiên đã `CLOSED` → `404` / `409` / `400`.
- **RS-10.3 (Staff List & Branch Scope):** `WAITER_CASHIER` / `MANAGER` gọi `GET /api/v1/service-calls` → `200`, chỉ thấy yêu cầu của chi nhánh mình; có đầy đủ `table_number`, `request_type`, trạng thái `resolved`.
- **RS-10.4 (Resolve & Idempotency):** Staff gọi `PATCH /api/v1/service-calls/{id}/resolve` → `200`, chuyển sang đã xử lý. Gọi resolve lại lần 2 → idempotent hoặc báo đã xử lý gọn gàng (không `500`). Staff chi nhánh khác resolve → `403`.
- **RS-10.5 (UI Check):** Trên trang bàn POS (`/ops/tables`), thông báo gọi phục vụ hiện ra, bấm **"Đã hỗ trợ"** biến mất khỏi danh sách chờ và `F5` không hiện lại.

---

## Phần E — Kiểm tra Hạ tầng & Chéo (Cross-Cutting Smoke Checks)

Thực hiện nhanh cho cả 2 service:
1. **Health & Metrics:**
   - `GET /health` trên cả `user-auth-service` và `restaurant-service` → `200 OK`.
   - `GET /metrics` → trả định dạng Prometheus hợp lệ (không crash middleware).
2. **OpenAPI Docs:**
   - `GET /api/docs/user-auth/openapi.json` và `GET /api/docs/restaurant/openapi.json` → `200 OK`, schema sinh đủ không lỗi.
3. **Zero Background Error Noise:**
   - Mở DevTools Network khi đứng yên 30 giây ở `/login`, `/menu`, `/admin/users`, `/ops/catalog`, `/ops/tables` → **0 request `401` / `403` / `422` / `500` chạy ngầm**.
