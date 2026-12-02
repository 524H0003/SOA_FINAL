# Kế Hoạch Kiểm Thử Toàn Diện Trên Trình Duyệt (Total Browser E2E Mutation Suite)

**Dự án:** Lẩu À la carte — Hệ thống Quản lý Nhà hàng Đa chi nhánh (`SOA_FINAL`)  
**Ngày lập:** 2026-12-02  
**Mục tiêu:** Rà soát và kiểm chứng **100% mọi thao tác ghi dữ liệu (Create / Update / Toggle / Delete)** qua giao diện thật trên trình duyệt cho toàn bộ 6 vai trò và hệ thống giám sát, loại bỏ hoàn toàn các lỗi `HTTP 422` âm thầm chưa bị unit test bắt được.

---

## 1. Bối cảnh & Hệ quả của lỗi Contract Drift (`HTTP 422`)

Trong quá trình test tay (ví dụ tại `/kitchen/recipes` khi bấm **"Lưu công thức & BOM"**, hoặc khi thêm nguyên liệu mới), hệ thống xuất hiện thông báo **`Request validation failed`** (`HTTP 422`). Đây là dấu hiệu của **lệch hợp đồng dữ liệu Frontend ↔ Backend (Contract Drift)** chứ không phải một lỗi đơn lẻ:

1. **Pydantic `extra="forbid"` ở Backend:** Hầu hết schema `POST`/`PATCH`/`PUT` trên cả 6 backend service đều bật `ConfigDict(extra="forbid")`. Chỉ cần adapter ở Frontend gửi thừa hoặc sai tên **1 trường** (ví dụ: gửi `permissions_bitmask` ở `admin/users`, gửi `min_stock_level` / `opening_quantity` ở `/ingredients`, gửi `staff_name` ở `/waste-disposals`, hoặc sai payload `/kitchen/recipes`), request lập tức bị `422`.
2. **Mock Unit Test (`vitest`) không phát hiện được:** Unit test frontend mock phản hồi API nên chấp nhận mọi payload gửi đi; thực tế gọi backend mới nổ lỗi.
3. **Thông báo lỗi chưa chỉ rõ trường sai:** Toast chung `"Request validation failed"` che mất `details.fields` từ backend, khiến người vận hành không phân biệt được lỗi nhập liệu hay lỗi code.
4. **Rủi ro khi demo / bảo vệ đồ án:** Bất kỳ form ghi dữ liệu nào chưa từng được bấm **Lưu** thật trên trình duyệt đều có nguy cơ lỗi `422` khi giảng viên yêu cầu thử thêm món, thêm NVL, sửa phân quyền hay in tem shelf-life, đồng thời đẩy đường `validation` trên Grafana Error Rate tăng cao.

---

## 2. Điều kiện & Dữ liệu chuẩn bị (Prerequisites)

### 2.1. Khởi tạo dữ liệu demo đầy đủ
Chạy script idempotent (không cần `docker compose down -v`):
```powershell
python scripts/seed_and_test_demo.py
# Hoặc nếu đã có 6 tài khoản @hotpot.vn:
python scripts/seed_and_test_demo.py --skip-bootstrap-accounts
```

### 2.2. Tài khoản kiểm thử (`Mật khẩu chung: DemoPass123!`)
| Vai trò | Role Code | Email | Phạm vi kiểm thử chính |
|---|---|---|---|
| **Quản trị Hệ thống** | `IT_ADMIN` | `admin@hotpot.vn` | Users/RBAC, Bàn, Danh mục món, Công thức/BOM, Quy chuẩn Shelf-life, Bảng giá NVL |
| **Quản lý Chi nhánh** | `MANAGER` | `manager.q1@hotpot.vn` | Kho, Nguyên liệu, NCC, PO, Kiểm kê, Xuất hủy, Duyệt hủy tem, Báo cáo, Đánh giá |
| **Phục vụ / Thu ngân** | `WAITER_CASHIER` | `waiter.q1@hotpot.vn` | Mở/đóng bàn, POS multi-round, Voucher, Hủy đơn, Tiền mặt/VietQR/Tip, Gọi phục vụ |
| **Nhân viên bếp** | `KITCHEN_KDS` | `kitchen.q1@hotpot.vn` | Màn KDS chung (Bếp & Bar), tick `is_ready`, `SERVED`, `COMPLETED`, in/hủy tem Shelf-life |
| **Marketing** | `MARKETING` | `marketing@hotpot.vn` | Tạo/sửa/bật-tắt/xóa chiến dịch, Báo cáo hiệu quả voucher |
| **Khách hàng** | `CUSTOMER` | `customer@hotpot.vn` *(hoặc QR bàn)* | Trang chủ, Menu công khai, Đặt món qua QR, Gọi nhân viên, Gửi đánh giá |

### 2.3. Địa chỉ hệ thống
- **Ứng dụng Web & API Gateway:** `http://localhost`
- **Prometheus Targets:** `http://localhost:9090/targets`
- **Grafana Dashboard:** `http://localhost:3000` (`admin` / `change_me_grafana`)

---

## 3. Tiêu chuẩn PASS bắt buộc cho mọi ca kiểm thử (Write/Mutate Gate)

Mỗi ca thao tác ghi dữ liệu chỉ được đánh dấu **PASS** khi thỏa đồng thời cả **5 điều kiện**:
1. Request chính thức trả về **`HTTP 2xx`** (`200` / `201` / `204`), tuyệt đối không `422` / `400` / `403` / `404` / `500`.
2. UI hiển thị thông báo thành công rõ ràng và cập nhật trạng thái ngay.
3. Sau khi bấm **`F5` (hard reload)**, dữ liệu vừa tạo/sửa **vẫn giữ nguyên** (lưu bền xuống PostgreSQL).
4. **0 lỗi JavaScript console** và **0 lỗi `401` / `403` nền** trên DevTools Network.
5. Dọn sạch dữ liệu test tạm sau khi kết thúc ca kiểm thử.

---

## 4. Bộ Kịch Bản Kiểm Thử Chi Tiết (`T1` → `T8`)

### `T1` — Auth, Phiên đăng nhập, Đa chi nhánh & Phân quyền chéo
- [ ] Giao diện `/login` chỉ hiển thị nhãn **`Email`** (không còn `Email / Số điện thoại`) và placeholder `"Nhập email..."`.
- [ ] Đăng nhập / đăng xuất thành công lần lượt đủ **6 tài khoản** `@hotpot.vn`.
- [ ] Kiểm tra DevTools Network trên `/`, `/menu`, `/login` khi chưa đăng nhập: **0 request `401`** (`/campaigns` trả `200`, không gọi `/tables`, `/table-sessions`, `/orders`, `/auth/refresh`).
- [ ] Test **`F5` hard reload** trên tất cả route backoffice (`/admin/users`, `/ops/tables`, `/ops/catalog`, `/ops/inventory`, `/ops/shelf-life`, `/ops/promotions`, `/ops/reports`, `/ops/pos`, `/kitchen`) → giữ nguyên phiên, không bị đá về `/login`.
- [ ] Chuyển chi nhánh **`Chi nhanh Quan 1` ↔ `Chi nhanh Quan 7`**: xác nhận bàn, menu, tồn kho cập nhật theo chi nhánh đang chọn.
- [ ] Kiểm tra truy cập chéo trái quyền: dùng tài khoản `Waiter` mở trực tiếp URL `/admin/users`, `/ops/inventory`; dùng `Kitchen` mở `/ops/pos`, `/ops/promotions` → bị chặn / tự điều hướng về trang hợp lệ, không rò rỉ thao tác ghi.

---

### `T2` — IT Admin (`admin@hotpot.vn`) — Toàn bộ Form Ghi Dữ Liệu
- [ ] **`/admin/users` (Tài khoản & 16-bit RBAC):**
  - [ ] Tạo mới tài khoản nhân viên (`201`) → hiển thị trong danh sách sau `F5`.
  - [ ] **Sửa vai trò / chỉnh bitmask 16-bit & Lưu** → xác nhận `200` và giữ nguyên sau `F5`.
  - [ ] **Khóa tài khoản test** → thử đăng nhập bằng tài khoản vừa khóa ở tab ẩn danh phải bị từ chối.
  - [ ] **Mở khóa tài khoản test** → đăng nhập lại được.
  - [ ] Lọc theo từng vai trò (bao gồm `Marketing`) và tìm kiếm theo tên/email.
  - [ ] Xóa tài khoản test (`204`) → biến mất sau `F5`.
- [ ] **`/ops/tables` (Quản lý bàn & Khu vực):**
  - [ ] Tạo bàn test (`201`) → sửa tên/sức chứa (`200`, dialog tự đóng gọn) → **Đổi tên khu vực** (`200`) → xem mã QR → hoàn tác tên khu vực & xóa bàn test (`204`).
- [ ] **`/ops/catalog` (Danh mục món ăn):**
  - [ ] **Tạo món ăn mới & Lưu** (`201`) → kiểm tra món mới hiển thị trên `/menu` công khai và `/ops/pos` sau `F5`.
  - [ ] **Sửa tên / giá / trạm chế biến món test & Lưu** (`200`).
  - [ ] **Bật / tắt trạng thái còn món (`is_available`)** → kiểm tra đồng bộ lên `/menu` và POS.
  - [ ] Xóa / dọn sạch món test sau khi kiểm tra.
- [ ] **`/kitchen/recipes` (Công thức & BOM — trọng tâm lỗi từ ảnh):**
  - [ ] Mở form **"Tạo công thức món & BOM mới"**, nhập đầy đủ tên món, danh mục, trạm, giá bán, nguyên liệu định mức → bấm **"Lưu công thức & BOM"** (`2xx`, **không nổ `422 Request validation failed`**).
  - [ ] Kiểm tra món + BOM mới xuất hiện trong danh sách sau `F5`, lên đơn thử được ở POS và giữ/trừ đúng định mức kho.
  - [ ] **Sửa BOM của món test** (đổi định lượng / thêm dòng nguyên liệu) → bấm Lưu (`200`) → xác nhận sau `F5`.
- [ ] **`/ops/shelf-life` (Cấu hình Hạn sử dụng):**
  - [ ] **Lưu quy chuẩn NVL mở nắp (`PUT /api/v1/shelf-life/rules`)** (`200`).
  - [ ] **Tạo / sửa Mẫu sơ chế BTP (`PUT /api/v1/shelf-life/prep-templates`)** (`200`).
  - [ ] **Lưu cấu hình bố cục tem nhiệt (`PUT /api/v1/shelf-life/label-config`)** (`200`) → `F5` xác nhận không mất cấu hình.
- [ ] **`/ops/inventory` — Tab `Bảng giá NVL`:**
  - [ ] **Cập nhật đơn giá vốn mới cho 1 NVL & Lưu** (`200`) → kiểm tra đơn giá mới và dòng **Lịch sử thay đổi giá** xuất hiện, giữ nguyên sau `F5` (khôi phục lại giá demo sau khi test).

---

### `T3` — Manager (`manager.q1@hotpot.vn`) — Kho, Nhập hàng, Kiểm kê, Shelf-life & Báo cáo
- [ ] **`/ops/inventory` — Tab `Tồn kho`:**
  - [ ] Kiểm tra cảnh báo tồn thấp trên nguyên liệu `Nam Kim Cham` (`4 kg < ngưỡng 5 kg`).
  - [ ] **Thêm kho mới** (`201`) và kiểm tra hiển thị trong danh sách kho sau `F5`.
  - [ ] **Thêm nguyên liệu mới & Lưu** (`201`) kèm đơn vị, ngưỡng cảnh báo, tồn đầu kỳ, hạn sử dụng → **không bị `422`**; kiểm tra xuất hiện ở `Tồn kho`, `Bảng giá NVL`, `Shelf-life` sau `F5`.
  - [ ] **Nhập bổ sung trực tiếp (`POST /receipts`)** cho NVL test → `Tồn vật lý` và `Khả dụng` tăng đúng số lượng nhập.
- [ ] **`/ops/inventory` — Tab `Nhập hàng NCC`:**
  - [ ] **Thêm nhà cung cấp mới** (`201`) → hiển thị trong danh sách sau `F5`.
  - [ ] Tạo đơn PO mới (`201`) → kiểm tra cột chi tiết hàng đặt & tổng tiền hiển thị đúng (không `0 đ`).
  - [ ] Mở **"Kiểm đếm & Nhập kho"** trên PO `PENDING` (hoặc PO mới tạo) → nhập số thực nhận → Lưu (`200`) → trạng thái sang `RECEIVED`, tồn kho tăng đúng số thực nhận.
  - [ ] Tạo PO thứ 2 → bấm **Hủy PO (`CANCELLED`)** (`200`) → tồn kho không thay đổi.
- [ ] **`/ops/inventory` — Tab `Kiểm kê cuối ngày`:**
  - [ ] Nhập số đếm thực tế có chênh lệch cho 1 NVL → bấm **"Chốt kiểm kê cuối ngày"** (`201` → `200` → `200`) → kiểm tra bảng **Lịch sử kiểm kê** cập nhật số dòng chênh lệch (`CLOSED`).
- [ ] **`/ops/inventory` — Tab `Xuất hủy / Hao hụt`:**
  - [ ] Tạo phiếu hủy số lượng nhỏ hơn tồn khả dụng (`201`) → tồn kho giảm tương ứng.
  - [ ] Thử tạo phiếu hủy **vượt quá tồn khả dụng** (đặc biệt khi đang có hold từ POS) → phải bị chặn với thông báo rõ ràng.
- [ ] **`/ops/shelf-life`:**
  - [ ] Duyệt hủy tem đang ở trạng thái **`PENDING_DISPOSAL`** (tạo từ bước `T5`) → chuyển sang **`DISPOSED`** (`200`) và trừ đúng lượng tồn kho tương ứng.
- [ ] **`/ops/reports`:**
  - [ ] Kiểm tra tab **`Doanh thu & Ma trận Cost`** cập nhật số liệu thực sau đơn ở `T4`.
  - [ ] Bấm **"Xuất Excel (CSV)"** → tải thành công file `.csv` không rỗng, mở ra đúng dữ liệu bảng.
  - [ ] Kiểm tra tab **`Quỹ tiền Tip`** hiển thị khoản tip thu được từ `T4` (và khoản tip `20.000 đ` từ script seed).
  - [ ] Kiểm tra tab **`Phản hồi khách hàng`**: test bộ lọc `Tất cả`, `5 sao`, `4 sao`...

---

### `T4` — Phục vụ / Thu ngân (`waiter.q1@hotpot.vn`) — POS, Multi-round, Voucher & Thanh toán
- [ ] Mở phiên trên 1 bàn trống (ví dụ `B03` → `Đang phục vụ`).
- [ ] **Đặt nhiều đợt (Multi-round):**
  - [ ] Gửi bếp **Đợt 1** (1 món lẩu `HOT_POT`).
  - [ ] Tiếp tục thêm món & gửi bếp **Đợt 2** (1 món nhúng `COLD_PREP` + 1 đồ uống `BAR`) → kiểm tra `Đang giữ (reserved)` của các NVL tương ứng tăng đúng theo BOM.
- [ ] **Hủy đơn chưa thanh toán:**
  - [ ] Tạo thêm 1 đơn nháp trên bàn khác (hoặc đợt mới) → bấm **Hủy đơn** (`200`) → kiểm tra hold kho được giải phóng về như cũ và Grafana tăng `orders_cancelled_total`.
- [ ] **Kiểm tra đủ 3 loại Voucher trên POS:**
  - [ ] Áp thử mã **`HOTPOT20`** (giảm 20%, tối đa `100.000 đ`).
  - [ ] Áp thử mã **`GIAM50K`** (giảm cố định `50.000 đ` từ `300.000 đ`).
  - [ ] Nhập tay mã độc quyền **`VIPPRIVATE`** (`is_public=false`, giảm 30%) → xác nhận áp được khi nhập đúng mã.
  - [ ] Thử áp mã cho đơn nhỏ hơn `min_order_amount` → phải báo lỗi hợp lệ.
- [ ] **Thanh toán Tiền mặt + Tip & VietQR:**
  - [ ] Test tạo thanh toán **VietQR (`ONLINE_SEPAY`)**: kiểm tra hiển thị QR và mã tham chiếu `LALC...` (hủy/chuyển sang tiền mặt nếu test local không bắn webhook thật).
  - [ ] Thanh toán **Tiền mặt (`PAID_CASH`) kèm tiền Tip** (ví dụ `15.000 đ`) → xác nhận `requote` (có `voucher_code`), `session-settlement` (`201`), `payments/cash` (`200`).
- [ ] **Khóa đóng bàn & Xử lý gọi phục vụ:**
  - [ ] Thử bấm **"Trả bàn trống"** khi KDS chưa hoàn tất đơn → phải chặn **`409`** kèm thông báo rõ.
  - [ ] Sau khi KDS hoàn tất ở `T5`, bấm **"Trả bàn trống"** → trả **`200`** và bàn trở về `Bàn trống`.
  - [ ] Xác nhận xử lý xong yêu cầu **Gọi nhân viên** tạo ở `T6`.

---

### `T5` — Nhân viên bếp (`kitchen.q1@hotpot.vn`) — KDS dùng chung & Tem Shelf-life
- [ ] Xác nhận menu tài khoản hiển thị đúng nhãn **`Nhân viên bếp`**, **0 lỗi `403`** trên Network.
- [ ] Trên `/kitchen`, xác nhận đơn `CONFIRMED` từ `T4` xuất hiện đầy đủ.
- [ ] Test bộ lọc 3 phân khu trên 1 màn hình KDS dùng chung: **`Tất cả`**, **`Bếp Nóng`**, **`Bếp Lạnh`**, **`Quầy Bar`**.
- [ ] Tick bật/tắt hoàn thành từng dòng món (`PATCH .../ready` → `200`).
- [ ] Bấm **"Xong tất cả món"** (`POST .../serve` → `200`) → chuyển sang tab **`Chờ mang ra bàn`** → bấm **"Đã mang lên bàn"** (`POST .../complete` → `200`).
- [ ] **`/kitchen/shelf-life` (Tem hạn sử dụng):**
  - [ ] **In / tạo mới tem NVL vừa mở (`RAW_OPENED`)** (`201`) → kiểm tra ngày hết hạn hiệu lực `min(HSD gốc, giờ mở + shelf_life_hours)`.
  - [ ] **In / tạo mới tem mẻ sơ chế (`PREP_BATCH`)** (`201`).
  - [ ] **Báo hủy 1 tem đang `ACTIVE`** → chuyển sang `PENDING_DISPOSAL` (`200`) để kiểm tra Manager duyệt ở `T3`.

---

### `T6` — Khách hàng tự phục vụ (Ẩn danh + QR Bàn)
- [ ] Trang chủ `/` (ẩn danh): hiển thị đúng 2 ưu đãi công khai (**`HOTPOT20`**, **`GIAM50K`**) và **không lộ** mã **`VIPPRIVATE`**.
- [ ] Mở link QR của 1 bàn đang mở → giao diện khách nhận diện đúng bàn/phiên bàn.
- [ ] Thêm món vào giỏ (chọn modifier/ghi chú bếp) → đặt đơn qua QR thành công → xuất hiện bên POS.
- [ ] Bấm **Gọi nhân viên** (ví dụ xin thêm nước lẩu / gọi thanh toán) → hiện sang màn Phục vụ.
- [ ] Gửi **Đánh giá 5 sao** kèm bình luận → hiển thị trong tab `Phản hồi khách hàng` của Quản lý.

---

### `T7` — Marketing (`marketing@hotpot.vn`) — Chiến dịch & Báo cáo Hiệu quả
- [ ] Xác nhận **0 lỗi `403`** trên Network.
- [ ] Tạo chiến dịch test loại **Phần trăm (`PERCENT`)** và loại **Giảm cố định (`FIXED_AMOUNT`)** (`201`).
- [ ] Sửa thông tin chiến dịch (`200`) → **Tắt kích hoạt (`is_active = false`)** → kiểm tra mã tắt biến mất khỏi trang chủ `/` → Bật lại.
- [ ] Vào tab **`Báo cáo Hiệu quả Chiến dịch`**: xác nhận mã đã dùng (từ `HOTPOT20` / `T4`) tăng đúng **`Đã dùng / Phát hành`** và **`Tổng tiền đã giảm`** (`> 0 đ`) và giữ nguyên sau `F5`.
- [ ] Xóa sạch các chiến dịch test (`204`).

---

### `T8` — Giám sát Prometheus (`:9090`) & Grafana (`:3000`)
- [ ] **Prometheus (`/targets`):** Đủ **12/12 targets UP**, `0 DOWN` (6 API services + 4 workers + `media-service` + `rabbitmq`).
- [ ] **Grafana (`SOA_FINAL — Microservices & Business Operations`, khung `Last 15 minutes` / `Last 1 hour`):**
  - [ ] **Panel 1 (`Service Health`):** 12/12 = `1`.
  - [ ] **Panel 2 (`HTTP Request Rate`):** Có lưu lượng ở các service vừa thao tác.
  - [ ] **Panel 3 (`HTTP Error Rate`):** **Không có** đường lỗi `422` hay `500` phát sinh trong suốt luồng test chuẩn.
  - [ ] **Panel 4 (`Latency p95 / p99`):** Toàn bộ nằm dưới ngưỡng SLA `500ms` (`0.5s`).
  - [ ] **Panel 5 (`Order Funnel`):** Có dữ liệu tăng ở cả **`Confirmed`** và **`Cancelled`**.
  - [ ] **Panel 6 (`Payment States & Reconciliation`):** Có dữ liệu **`Succeeded`**.
  - [ ] **Panel 7 (`Protected Stock Holds & Aging`):** Có dữ liệu hold nếu phát sinh bảo vệ hoặc giữ kho đang hoạt động.
  - [ ] **Panel 8 (`Outbox Backlog, DLQ & Dedup`):** `Outbox Pending` tăng nhẹ khi giao dịch rồi rút sạch về **`0`**; **`DLQ Messages` không tăng thêm (`0` DLQ mới)**.
  - [ ] **Panel 9 (`Inventory Reconciliation & Vouchers`):** Có dữ liệu tăng ở **`Stock Consumed`**, **`Stock Reconciled`** (`po_receipt`, `stocktake`, `disposal`) và **`Voucher Consumed`**.
  - [ ] **Panel 10 (`Service API Traffic by Route`):** Ghi nhận đầy đủ các route đã gọi.

---

## 5. Thứ tự triển khai xử lý & nghiệm thu khuyến nghị

1. **Bước 1 — Static Contract Audit (Frontend ↔ Backend):** Rà soát 100% mọi hàm gọi `POST` / `PATCH` / `PUT` / `DELETE` trong `services/frontend/src/services/` đối chiếu 1-1 với các schema Pydantic `extra="forbid"` ở cả 6 backend service để phát hiện và sửa gọn toàn bộ các chỗ lệch tên trường / thiếu trường trong **1 lần duy nhất** (bao gồm `/kitchen/recipes`, `/ingredients`, `/admin/users/{id}`, `/shelf-life`, v.v.).
2. **Bước 2 — Rebuild & Chạy Total Suite (`T1` → `T8`):** Rebuild các service/frontend có sửa đổi, sau đó chạy trọn bộ `T1` → `T8` trên trình duyệt thật và ghi nhận kết quả Pass/Fail kèm bằng chứng vào báo cáo nghiệm thu cuối cùng.
