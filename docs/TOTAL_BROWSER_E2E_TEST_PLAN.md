# Kế Hoạch Kiểm Thử E2E Toàn Diện Tuyệt Đối (Ultimate Total Browser E2E Suite)

**Dự án:** Lẩu À la carte — Hệ thống Quản lý Nhà hàng Đa chi nhánh (`SOA_FINAL`)  
**Phiên bản nhánh:** `thienphu-fix`  
**Ngày lập:** 2026-12-02  
**Mục tiêu phủ 100%:** Kiểm chứng **100% mọi trang giao diện (20 routes)**, **mọi thao tác ghi dữ liệu (Create / Update / Toggle / Delete / Upload)** trong `RealRestaurantService`, **toàn bộ ma trận phân quyền 16-bit RBAC** (được phép & bị chặn), **toàn bộ luồng bất đồng bộ (Outbox / RabbitMQ / Workers)**, **lưu trữ ảnh (`media-service` + `imgproxy`)**, và **10/10 panel Grafana** — nhằm lôi ra mọi lỗi ngầm kiểu *Contract Drift (`HTTP 422`)* trước khi bảo vệ đồ án.

---

## 1. Bối cảnh & Hệ quả của lỗi Contract Drift (`HTTP 422`)

Lỗi `Request validation failed` xuất hiện khi bấm **"Lưu công thức & BOM"** tại `/kitchen/recipes` hoặc khi thêm nguyên liệu mới không phải là lỗi cá biệt, mà bắt nguồn từ **4 nguyên nhân hệ thống**:

1. **Pydantic `extra="forbid"` ở Backend:** Gần như toàn bộ schema `POST` / `PATCH` / `PUT` ở 6 microservices đều chặn trường lạ. Chỉ cần adapter ở Frontend gửi sai tên hoặc thừa **1 trường duy nhất**, API trả ngay **`HTTP 422 Request validation failed`**.
2. **Mock Unit Test (`vitest`) bị mù với lỗi schema:** Unit test mock phản hồi API nên chấp nhận mọi JSON gửi lên; lỗi chỉ lộ ra khi gọi backend thật trên trình duyệt.
3. **Toast chung che mất `details.fields`:** UI chỉ báo `"Request validation failed"` thay vì chỉ rõ tên trường bị từ chối.
4. **Rủi ro trực tiếp khi demo / bảo vệ đồ án:** Mọi nút Lưu chưa từng bấm thật trên trình duyệt đều có khả năng nổ `422` ngay trước mặt giảng viên và làm tăng vọt cột `validation error` trên Grafana.

---

## 2. Tiêu chuẩn PASS bắt buộc (5-Point Write/Mutate Gate)

Một ca kiểm thử thao tác ghi dữ liệu chỉ được đánh dấu **PASS** khi đạt đủ **cả 5 điều kiện**:
1. Request API chính trả **`HTTP 2xx`** (`200` / `201` / `204`), không `400` / `403` / `404` / `422` / `500`.
2. Giao diện hiện thông báo thành công rõ ràng (không báo toast lỗi).
3. Sau khi bấm **`F5` (hard reload)**, dữ liệu tạo/sửa **vẫn giữ nguyên** (khẳng định đã lưu bền xuống PostgreSQL).
4. **0 lỗi JavaScript Console** và **0 request `401` / `403` nền bất thường** trên tab Network.
5. Dọn sạch dữ liệu test sau khi hoàn tất.

---

## 3. Dữ liệu chuẩn bị & Ma trận Năng lực 6 Vai trò (16-bit RBAC)

### 3.1. Chạy Script Seed Dữ Liệu Nền (Idempotent)
```powershell
python scripts/seed_and_test_demo.py
# Nếu 6 tài khoản @hotpot.vn đã tồn tại:
python scripts/seed_and_test_demo.py --skip-bootstrap-accounts
```
- Tạo sẵn: **2 chi nhánh** (`Chi nhanh Quan 1`, `Chi nhanh Quan 7`), **6 bàn** (`B01..B05`, `VIP01`), **4 danh mục**, **8 món** đủ 3 trạm (`HOT_POT`, `COLD_PREP`, `BAR`), **2 kho**, **8 NVL** (có `Nam Kim Cham` tồn `4 < 5` để test cảnh báo thiếu hàng), **8 BOM**, **2 NCC**, **1 PO `PENDING`**, **3 quy chuẩn & 2 mẫu Shelf-life**, **3 voucher** (`HOTPOT20`, `GIAM50K`, `VIPPRIVATE`), **3 đánh giá**.

### 3.2. Tài khoản & Ma trận Quyền thực tế trên `thienphu-fix` (`Mật khẩu: DemoPass123!`)

| Vai trò | Email | Bitmask (`thienphu-fix`) | Các miền nghiệp vụ ĐƯỢC PHÉP trong UI | Ranh giới BỊ CẤM (`403` / Chặn) |
|---|---|---|---|---|
| **IT Admin** (`IT_ADMIN`) | `admin@hotpot.vn` | `4007` | Users & 16-bit RBAC (`/admin/users`), Chi nhánh (`/ops/branches`), Bàn (`/ops/tables`), Thực đơn (`/ops/catalog`), Công thức & BOM (`/kitchen/recipes`, `/ops/bom`), Kho & Bảng giá NVL (`/ops/inventory`), Kiểm soát Date & Hủy tem (`/ops/shelf-life`), Khuyến mãi (`/ops/promotions`), Báo cáo (`/ops/reports`), Preview khách (`/?preview=1`), `/docs` | Bán hàng POS (`ORDER_CREATE=8`), Xử lý KDS (`ORDER_PROCESS=16`), Thu tiền (`PAYMENT_MAN=64`), Tự xóa chính mình (`self-delete`) |
| **Quản lý** (`MANAGER`) | `manager.q1@hotpot.vn` | `3305` | Mở/đóng bàn & POS (`/ops/pos`, `/ops/tables`), KDS (`/kitchen`), Công thức & BOM (`/kitchen/recipes`, `/ops/bom`), Kho/NCC/PO/Kiểm kê/Xuất hủy (`/ops/inventory`), Duyệt hủy Date (`/ops/shelf-life`), Khuyến mãi (`/ops/promotions`), Báo cáo & CSV & Tip & Phản hồi (`/ops/reports`) | Quản lý User (`USER_WRITE=2`), Sửa/Tạo món & Chi nhánh (`MENU_MANAGE=4`), Sửa đơn giá NVL (`INVENTORY_PRICE_WRITE=256`), Cấu hình quy chuẩn/bố cục tem Date (`SHELF_LIFE_CONFIG=512`), Xử lý KDS `ORDER_PROCESS=16` |
| **Phục vụ / Thu ngân** (`WAITER_CASHIER`) | `waiter.q1@hotpot.vn` | `73` | Bán hàng POS (`/ops/pos`), Mở/đóng phiên bàn & Xử lý gọi nhân viên (`/ops/tables`), Xem KDS (`/kitchen` — chế độ theo dõi) | Users (`2`), Menu/Chi nhánh (`4`), Tick/Serve KDS (`16`), Kho (`32`), Khuyến mãi (`128`), Bảng giá NVL (`256`), Shelf-life (`512`), Báo cáo (`1024`), NCC/PO (`2048`) |
| **Nhân viên bếp** (`KITCHEN_KDS`) | `kitchen.q1@hotpot.vn` | `17` | Màn KDS dùng chung Bếp & Bar (`/kitchen`: `ready`, `serve`, `complete`), Xem Công thức & BOM (`/kitchen/recipes`), In & Báo hủy tem Date (`/kitchen/shelf-life`) | Users (`2`), Menu (`4`), POS & Mở/đóng bàn (`8`), Kho/Kiểm kê/PO (`32`, `2048`), Thu tiền (`64`), Khuyến mãi (`128`), Bảng giá (`256`), Duyệt hủy tem & Báo cáo (`1024`) |
| **Marketing** (`MARKETING`) | `marketing@hotpot.vn` | `129` | Khuyến mãi & Báo cáo hiệu quả chiến dịch (`/ops/promotions`), Xem trước trang khách (`/?preview=1`) | Toàn bộ POS, Bàn, KDS, Kho, NCC/PO, Giá NVL, Shelf-life, Báo cáo doanh thu, Users |
| **Khách hàng** (`CUSTOMER`) | `customer@hotpot.vn` *(hoặc QR bàn)* | `1` *(+ QR)* | Trang chủ (`/`), Menu công khai (`/menu`), Giỏ hàng, Quét/nhập QR bàn, Đặt món, Theo dõi & Thanh toán đơn (`/orders`), Gọi nhân viên, Gửi đánh giá | Toàn bộ trang `/ops/*`, `/kitchen/*`, `/admin/*` |

---

## 4. Bộ Kịch Bản Kiểm Thử Tổng Hợp (`T0` → `T10`)

### `T0` — Hạ tầng, OpenAPI `/docs`, Preview Mode & Tiện ích UI
- [ ] **Trang 404 (`[...all].tsx`):** Truy cập `/duong-dan-khong-ton-tai` → hiển thị giao diện 404 sạch, không crash React.
- [ ] **OpenAPI Hợp nhất (`/docs`):** Mở `http://localhost/docs` → xác nhận load đủ **7 tài liệu API** (`user-auth`, `restaurant`, `order`, `inventory`, `payment`, `promotion`, `media`) qua `/api/docs/*/openapi.json` trả **`200`** (không `404` / `500` / trắng màn hình).
- [ ] **Command Palette (`Ctrl+K`):** Ở backoffice, nhấn `Ctrl+K` → tìm kiếm nhanh & điều hướng tới màn hình khác mượt mà, không hiện trang bị khóa quyền.
- [ ] **Dark / Light Mode:** Bật/tắt chế độ sáng/tối trên giao diện, **`F5` hard reload** → giữ nguyên giao diện đã chọn (`localStorage`).
- [ ] **Trang `/ops/dashboard`:** Kiểm tra route `/ops/dashboard` (nếu truy cập trực tiếp) không lỗi JS.

---

### `T1` — Auth, Lưu phiên (`F5`), Đa chi nhánh & Kiểm tra Cấm chéo quyền
- [ ] **`/login`:** Chỉ hiển thị nhãn **`Email`** và placeholder `"Nhập email..."`.
- [ ] Đăng nhập & đăng xuất lần lượt đủ **6 tài khoản** `@hotpot.vn`; kiểm tra badge tên & vai trò đúng với từng account.
- [ ] **`F5` Hard Reload trên mọi route:** Test `F5` tại `/admin/users`, `/ops/branches`, `/ops/tables`, `/ops/catalog`, `/ops/inventory`, `/ops/shelf-life`, `/ops/bom`, `/ops/promotions`, `/ops/reports`, `/ops/pos`, `/kitchen`, `/kitchen/recipes`, `/kitchen/shelf-life` → **100% giữ nguyên phiên đăng nhập**, không bị đá về `/login`.
- [ ] **Chuyển Chi nhánh (`Chi nhanh Quan 1` ↔ `Chi nhanh Quan 7`):** Ở tài khoản đa chi nhánh (`admin@hotpot.vn`, `marketing@hotpot.vn`), chuyển sang `Chi nhanh Quan 7` → toast xác nhận + bàn/menu/tồn kho đổi theo Q7; chuyển lại Q1 → khôi phục đúng dữ liệu Q1.
- [ ] **Truy cập URL trái quyền:**
  - [ ] `waiter` vào trực tiếp `/admin/users`, `/ops/inventory`, `/ops/catalog`, `/ops/promotions` → bị chuyển hướng sạch, không gọi API `403` bừa bãi.
  - [ ] `kitchen` vào trực tiếp `/ops/pos`, `/ops/tables`, `/ops/inventory`, `/ops/reports` → bị chuyển hướng sạch.
  - [ ] `marketing` vào trực tiếp `/ops/pos`, `/ops/tables`, `/kitchen`, `/ops/inventory` → bị chuyển hướng sạch.
  - [ ] `customer` vào trực tiếp `/ops/pos`, `/admin/users` → chuyển về `/` hoặc `/login`.

---

### `T2` — IT Admin (`admin@hotpot.vn`) — Toàn bộ Năng lực Hệ thống
- [ ] **`/admin/users` (Tài khoản & 16-bit RBAC):**
  - [ ] Tạo mới tài khoản `test.rbac@hotpot.vn` (`201`) → hiện trong bảng sau `F5`.
  - [ ] **Sửa thông tin / vai trò / bitmask & Lưu** (`PATCH /api/v1/admin/users/{id}`) → **`200`**, giữ nguyên sau `F5`.
  - [ ] **Khóa tài khoản (`LOCKED` / `SUSPENDED`):** Bấm khóa → thử đăng nhập bằng `test.rbac@hotpot.vn` ở trình duyệt/tab khác phải **bị từ chối** (`401`/`403`).
  - [ ] **Mở khóa tài khoản (`ACTIVE`):** Bấm mở khóa → đăng nhập lại thành công.
  - [ ] Kiểm tra lọc theo từng vai trò (kể cả `Marketing`) & tìm kiếm theo tên/email.
  - [ ] Thử nút xóa chính mình (`admin@hotpot.vn`) bị vô hiệu hoặc trả `403`.
  - [ ] Xóa `test.rbac@hotpot.vn` (`204`) → biến mất sau `F5`.
- [ ] **`/ops/branches` (Quản lý Chi nhánh):**
  - [ ] **Tạo chi nhánh test** (`addBranch` → `201`) → hiện sau `F5`.
  - [ ] **Tạm ngưng / Kích hoạt chi nhánh** (`toggleBranchActive` → `200`).
  - [ ] **Xóa chi nhánh test** (`deleteBranch` → `200`/`204`) → biến mất sau `F5`.
- [ ] **`/ops/tables` (Quản lý Bàn & Khu vực):**
  - [ ] Tạo bàn `T2_TEST_B1` (`201`) → Sửa sức chứa `4 → 6` (`200`, dialog tự đóng).
  - [ ] **Đổi tên khu vực** (`renameTableArea` → `200`) → `F5` xác nhận đổi hàng loạt → đổi lại tên cũ.
  - [ ] Xem mã **QR bàn** & kiểm tra nút tải/copy link QR.
  - [ ] Chuyển trạng thái hoặc kiểm tra **Hủy giữ chỗ (`cancelTableReservation`)** nếu có bàn `RESERVED`.
  - [ ] Xóa `T2_TEST_B1` (`204`) → biến mất sau `F5`.
- [ ] **`/ops/catalog` (Thực đơn Món ăn):**
  - [ ] **Tạo món ăn mới** (`upsertMenuItem` → `201`), bao gồm **upload ảnh món (`Tải ảnh từ máy`)**, trạm chế biến, giá bán, badge, mô tả → kiểm tra món và ảnh hiển thị đúng trên `/menu` và `/ops/pos` sau `F5`.
  - [ ] **Sửa món ăn có sẵn / món test** (tên, giá, trạm) & Lưu (`200`).
  - [ ] **Bật / Tắt trạng thái còn món (`toggleMenuItemAvailability`)** → món tạm hết bị mờ/khóa chọn trên `/menu` và POS; bật lại.
  - [ ] Kiểm tra validation form rỗng / giá âm.
- [ ] **`/kitchen/recipes` & `/ops/bom` (Công thức & BOM — lỗi trong ảnh):**
  - [ ] Mở **`/kitchen/recipes`** → bấm tạo **"Tạo công thức món & BOM mới"**: nhập tên món, danh mục, trạm, giá, upload ảnh, chọn NVL định mức, các bước chế biến → bấm **"Lưu công thức & BOM"** → **`2xx` (tuyệt đối không `422 Request validation failed`)** → `F5` vẫn còn.
  - [ ] Mở **`/ops/bom`** → kiểm tra đồng bộ dữ liệu BOM, **chỉnh sửa định lượng BOM & các bước chế biến** của món test → bấm Lưu (`200`) → `F5` vẫn giữ nguyên.
  - [ ] Kiểm tra đặt món mới vừa tạo trên POS → không báo thiếu BOM, giữ đúng định mức kho.
- [ ] **`/ops/shelf-life` (Cấu hình Date & Hủy tem Admin):**
  - [ ] **Lưu quy chuẩn NVL mở nắp (`PUT /rules`)** (`200`).
  - [ ] **Tạo mới & Cập nhật Mẫu sơ chế (`PUT /prep-templates`)** (`200`).
  - [ ] **Lưu cấu hình Bố cục tem nhiệt (`PUT /label-config`)** (`200`) → `F5` xác nhận vẫn giữ nguyên.
  - [ ] **Hủy tem in nhầm bởi Admin (`cancelShelfLifeLabelByAdmin` → `DELETE /labels/{id}`)** trên 1 tem test tạo từ `T5` → **`200`/`204`**.
- [ ] **`/ops/inventory` — Tab `Bảng giá NVL`:**
  - [ ] **Cập nhật đơn giá vốn NVL (`PATCH /ingredients/{id}/price`)** (`200`) → xuất hiện dòng **Lịch sử thay đổi giá** có tên người sửa & thời gian → giữ nguyên sau `F5` → trả về đơn giá cũ.
- [ ] **`/?preview=1`:** Bấm `"Giao diện Khách"` trên sidebar → mở xem được giao diện khách hàng chuẩn.

---

### `T3` — Quản lý Chi nhánh (`manager.q1@hotpot.vn`) — Toàn bộ Năng lực Quản lý
- [ ] **`/ops/inventory` — Tab `Tồn kho`:**
  - [ ] Kiểm tra cảnh báo tồn thấp trên **`Nam Kim Cham`** (`4 kg < 5 kg`).
  - [ ] **Thêm kho mới (`addWarehouse`)** (`201`) → hiện trong danh sách kho sau `F5`.
  - [ ] **Thêm nguyên liệu mới (`addIngredient`)** (`201`) kèm tên, đơn vị, nhóm, ngưỡng cảnh báo, tồn đầu kỳ, hạn sử dụng → **không bị `422`** (`min_threshold`/`initial_quantity`) → hiện ở `Tồn kho`, `Bảng giá NVL`, `Shelf-life`, dropdown tạo BOM sau `F5`.
  - [ ] **Nhập bổ sung trực tiếp (`receiveStockBatch` → `POST /receipts`)** cho NVL mới → tồn tăng đúng số nhập, giữ sau `F5`.
  - [ ] Xác nhận Manager **bị chặn (`403` / vô hiệu nút)** khi thử **sửa đơn giá NVL** (thuộc quyền `INVENTORY_PRICE_WRITE` của Admin).
- [ ] **`/ops/inventory` — Tab `Nhập hàng NCC`:**
  - [ ] **Thêm Nhà cung cấp mới (`addSupplier`)** (`201`) → hiện trong bảng & dropdown PO sau `F5`.
  - [ ] **Tạo PO mới (`createPurchaseOrder`)** (`201`) → cột chi tiết hàng đặt & tổng tiền hiển thị đúng.
  - [ ] **Kiểm đếm & Nhập kho (`receivePurchaseOrder`)** trên PO `PENDING` (cả PO seed sẵn `Nam Kim Cham` hoặc PO vừa tạo) → nhập thực nhận & HSD → Lưu (`200`) → PO chuyển `RECEIVED`, tồn kho tăng đúng số thực nhận sau `F5`.
  - [ ] Tạo PO thứ 2 → **Hủy PO (`cancelPurchaseOrder`)** (`200`) → chuyển `CANCELLED`, tồn không đổi.
- [ ] **`/ops/inventory` — Tab `Kiểm kê cuối ngày`:**
  - [ ] Nhập số đếm thực tế khác sổ sách (test cả chênh lệch thiếu & đủ) → bấm **"Chốt kiểm kê cuối ngày"** (`finalizeEndOfDayStocktake`) → `CLOSED`, cập nhật bảng **Lịch sử kiểm kê**, giữ nguyên sau `F5`.
- [ ] **`/ops/inventory` — Tab `Xuất hủy / Hao hụt`:**
  - [ ] Tạo phiếu hủy hợp lệ (`recordWasteDisposal` → `201`) → tồn kho giảm tương ứng, hiện lịch sử hủy sau `F5`.
  - [ ] Thử hủy số lượng **lớn hơn tồn khả dụng** (khi đang có hold từ POS) → phải bị từ chối rõ ràng, không làm âm kho khả dụng.
- [ ] **`/ops/shelf-life`:**
  - [ ] **Duyệt hủy tem (`approveLabelDisposal`)** cho tem đang ở `PENDING_DISPOSAL` (tạo từ `T5`) → chuyển `DISPOSED` (`200`) và khấu trừ đúng tồn kho tương ứng.
  - [ ] Xác nhận Manager **không được cấu hình quy chuẩn / mẫu sơ chế / bố cục tem** (`SHELF_LIFE_CONFIG`).
- [ ] **`/ops/reports`:**
  - [ ] **`Doanh thu & Ma trận Cost`:** Đổi khoảng ngày lọc (`Hôm nay`, `Tuần`, `Tháng`, custom range) → số liệu doanh thu, giảm giá voucher, giá vốn BOM & `% Cost` khớp thực tế sau các đơn ở `T4`.
  - [ ] **Xuất Excel (CSV):** Bấm tải về → file `.csv` không rỗng, không lỗi encoding tiếng Việt.
  - [ ] **`Quỹ tiền Tip`:** Hiển thị đủ khoản tip `20.000 đ` (từ seed) + khoản tip mới từ `T4` (tách biệt hoàn toàn khỏi doanh thu món — `BR-023`).
  - [ ] **`Phản hồi khách hàng`:** Lọc theo `Tất cả`, `5 sao`, `4 sao`, `1 sao` và kiểm tra phân trang; xác nhận thấy đánh giá mới từ `T6`.
- [ ] **Quyền chéo hợp lệ của Manager (`3305`):**
  - [ ] Mở `/ops/promotions`: tạo/sửa/bật-tắt được chiến dịch nếu giao diện cho phép.
  - [ ] Mở `/kitchen`: xem được danh sách phiếu bếp.

---

### `T4` — Phục vụ / Thu ngân (`waiter.q1@hotpot.vn`) — POS, Multi-round, Voucher & Thanh toán
- [ ] **`/ops/tables`:**
  - [ ] Lọc khu vực (`Tất cả`, `Tang 1`, `Tang 2`, `VIP`).
  - [ ] Mở phiên trên 1 bàn trống (`openTableSession`, ví dụ `B03` → `Đang phục vụ`).
  - [ ] Xem mã QR bàn đang mở để dùng test sang `T6`.
- [ ] **`/ops/pos` — Multi-round & Hủy đơn:**
  - [ ] **Đợt 1:** Chọn món lẩu (`HOT_POT`) + số lượng + ghi chú bếp → bấm Gửi bếp (`201` + quote `200`).
  - [ ] **Đợt 2:** Thêm tiếp món nhúng (`COLD_PREP`) + đồ uống (`BAR`) → Gửi bếp lần 2 (`new_round`) → kiểm tra **tồn kho `Đang giữ` (`reserved`) tăng đúng tổng BOM cả 2 đợt**.
  - [ ] **Hủy đơn chưa thanh toán (`cancelOrder`):** Mở thêm 1 bàn khác (hoặc tạo 1 đơn mới chưa thanh toán) → bấm Hủy đơn (`200`) → kiểm tra hold kho & hold voucher được giải phóng, Grafana tăng `orders_cancelled_total`.
- [ ] **`/ops/pos` — Kiểm thử đủ mọi kịch bản Voucher:**
  - [ ] Nhập mã khi đơn **dưới `min_order_amount`** → phải báo lỗi từ chối đúng điều kiện tối thiểu.
  - [ ] Áp mã **`HOTPOT20`** (giảm 20%, tối đa `100.000 đ`).
  - [ ] Đổi sang mã **`GIAM50K`** (giảm cố định `50.000 đ` đơn từ `300.000 đ`).
  - [ ] Nhập tay mã độc quyền **`VIPPRIVATE`** (`is_public=false`, giảm 30%) → áp thành công đúng mức giảm.
- [ ] **`/ops/pos` — Thanh toán & Tip (`settleAndCloseSession` / `paySessionOrders`):**
  - [ ] Thử chọn phương thức **VietQR (`ONLINE_SEPAY`)** → xác nhận sinh được **mã QR + mã tham chiếu `LALC...`** và `attempts`/`settlement` trả `201`.
  - [ ] Thực hiện thanh toán **Tiền mặt (`PAID_CASH`) + nhập tiền Tip** (ví dụ `15.000 đ`) → xác nhận:
    - `POST /orders/{id}/requote` trả `200` (mang theo `voucher_code` thật).
    - `POST /payments/session-settlement` trả `201` (tách riêng `food_total` & `tip_amount`).
    - `POST /payments/cash` trả `200` (`SUCCEEDED`), không bị lỗi `422`/`500`.
- [ ] **Khóa đóng bàn an toàn (`UC-011`) & Gọi phục vụ (`UC-043`):**
  - [ ] Trước khi Bếp xử lý xong ở `T5`, bấm **"Trả bàn trống"** → bị chặn **`409`** kèm thông báo còn đơn chưa xong.
  - [ ] Sau khi `T5` hoàn tất KDS, bấm **"Trả bàn trống"** (`closeTableSession`) → **`200 CLOSED`**, bàn trở về `Bàn trống`.
  - [ ] Bấm hoàn tất yêu cầu **Gọi nhân viên** gửi từ `T6` (`resolveServiceCall` → `200`), giữ trạng thái đã xử lý sau `F5`.

---

### `T5` — Nhân viên bếp (`kitchen.q1@hotpot.vn`) — KDS dùng chung & Tem Shelf-life
- [ ] Xác nhận menu tài khoản hiển thị đúng nhãn **`Nhân viên bếp`** (không còn `Bếp / KDS`).
- [ ] **Xác nhận 0 lỗi `403` / `500`** trên Network khi tải `/kitchen`, `/kitchen/recipes`, `/kitchen/shelf-life`.
- [ ] **`/kitchen` (KDS dùng chung Bếp & Bar):**
  - [ ] Chờ worker xử lý xong đơn `T4` (~3–10 giây): đơn tự lên trạng thái `CONFIRMED` và xuất hiện ở tab `Đang cần làm`.
  - [ ] Kiểm tra bộ lọc 3 trạm: **`Tất cả`**, **`Bếp Nóng`**, **`Bếp Lạnh`**, **`Quầy Bar`** lọc đúng từng dòng món.
  - [ ] **Tick bật rồi tick tắt `is_ready`** trên 1 dòng món (`toggleOrderLineReady` → `200`) rồi tick hoàn tất tất cả các món.
  - [ ] Bấm **"Xong tất cả món"** (`advanceKitchenOrder` → `POST /serve` → **`200`**) → chuyển sang tab **`Chờ mang ra bàn`**.
  - [ ] Trong tab `Chờ mang ra bàn`, bấm **"Đã mang lên bàn"** (`deliverOrderLines` → `POST /complete` → **`200`**) → đơn sang `COMPLETED`, biến mất khỏi KDS.
- [ ] **`/kitchen/recipes`:** Xem được danh sách BOM và lọc theo trạm (và **bị chặn** tạo/sửa BOM vì thiếu `INVENTORY_MAN` / `MENU_MANAGE`).
- [ ] **`/kitchen/shelf-life` (In tem Date):**
  - [ ] **Mở gói NVL (`openIngredientPackage` — `RAW_OPENED`):** Chọn `Ba Chi Bo My`, nhập số lượng, in/lưu tem (`201`) → kiểm tra ngày hết hạn hiệu lực `min(HSD gốc, giờ mở + shelf_life_hours)` và giữ sau `F5`.
  - [ ] **Tạo tem Mẻ sơ chế (`createPrepBatchLabel` — `PREP_BATCH`):** Chọn mẫu sơ chế (ví dụ `Bo My Thai Lat`), tạo tem (`201`) → hiện trong danh sách tem `ACTIVE`.
  - [ ] **Báo hủy lô hết hạn (`reportLabelForDisposal`):** Chọn 1 tem `ACTIVE` → bấm báo hủy (`PENDING_DISPOSAL`, `200`) để Manager duyệt ở `T3` (và giữ 1 tem khác cho Admin hủy nhầm ở `T2`).

---

### `T6` — Khách hàng tự phục vụ (Ẩn danh + `customer@hotpot.vn` + QR Bàn)
- [ ] **Trang chủ `/` & Menu `/menu` (ẩn danh):**
  - [ ] `/` chỉ hiển thị các ưu đãi **Công khai** (`HOTPOT20`, `GIAM50K`) và **KHÔNG hiển thị** mã độc quyền `VIPPRIVATE`.
  - [ ] Copy được mã trên thẻ ưu đãi.
  - [ ] `/menu`: lọc theo từng danh mục (`Lau & Nhung`, `Thit & Hai San`, `Rau & Topping`, `Do Uong`), tìm kiếm theo từ khóa (`"Lau Thai"`), xem chi tiết món & badge, xác nhận món vừa tạo ở `T2` xuất hiện và món tạm hết ẩn/khóa chọn.
- [ ] **Quét / Gắn QR bàn (`resolveSessionByQrToken`):**
  - [ ] Mở URL kèm `?qr=<qr_token>` của bàn đang mở ở `T4` → tự nhận đúng chi nhánh & bàn đang ngồi, giữ trong `sessionStorage` sau `F5`.
  - [ ] Thử QR token sai/đã đóng → xử lý thông báo sạch, không crash.
- [ ] **Giỏ hàng & Đặt đơn qua QR:**
  - [ ] Thêm món (chọn modifier nếu có, tăng/giảm/xóa dòng trong giỏ), đặt đơn thành công → đơn hiện bên POS (`T4`).
- [ ] **Trang theo dõi & Thanh toán đơn (`/orders`):**
  - [ ] Mở `/orders` → xem đúng các đợt món đã gọi của bàn/khách.
  - [ ] Kiểm tra **ước tính/áp mã voucher (`evaluateVoucher`)** trên giao diện khách.
  - [ ] Test hủy đơn chưa thanh toán (nếu nút hiển thị) hoặc thanh toán đơn lẻ (`paySingleOrder`) / thanh toán phiên (`paySessionOrders`) bằng tiền mặt / VietQR QR.
  - [ ] Test **Gọi nhân viên (`createServiceCall`)** và **Gửi đánh giá (`submitCustomerReview`)** (chọn 1–5 sao, chủ đề `Food`/`Service`/`Atmosphere`, nội dung) → xác nhận hiện trong `Phản hồi khách hàng` của Manager (`T3`).
- [ ] **Đăng nhập `customer@hotpot.vn`:** Xem lại luồng khi có cookie tài khoản Customer, chắc chắn không truy cập được trang nhân viên.

---

### `T7` — Marketing (`marketing@hotpot.vn`) — Chiến dịch & Báo cáo Hiệu quả
- [ ] Xác nhận **0 lỗi `403`** trên Network khi vào `/ops/promotions` và `/?preview=1`.
- [ ] **`/ops/promotions` — Quản lý Chiến dịch:**
  - [ ] Tạo chiến dịch giảm **Phần trăm (`PERCENT`)** kèm trần tối đa (`max_discount`) và đơn tối thiểu (`201`).
  - [ ] Tạo chiến dịch giảm **Cố định (`FIXED_AMOUNT`)** (`201`).
  - [ ] Sửa chiến dịch (`upsertVoucher` → `200`).
  - [ ] **Tắt kích hoạt (`toggleVoucher`):** Tắt 1 mã công khai → kiểm tra trang chủ `/` ẩn mã đó ngay lập tức; bật lại → hiện lại.
  - [ ] Thử xóa mã **đã phát sinh lượt dùng** (ví dụ `HOTPOT20`) → kiểm tra backend/UI bảo vệ lịch sử sử dụng.
  - [ ] Xóa sạch các chiến dịch test chưa dùng (`deleteVoucher` → `204`) → biến mất sau `F5`.
- [ ] **`Báo cáo Hiệu quả Chiến dịch`:**
  - [ ] Xác nhận `HOTPOT20` (và `GIAM50K` / `VIPPRIVATE` nếu đã dùng ở `T4`) hiển thị đúng số **`Đã dùng / Phát hành > 0`**, số **`Còn lại` giảm tương ứng**, **`Tổng tiền đã giảm > 0 đ`**, và giữ nguyên sau `F5`.

---

### `T8` — Luồng Media (`media-service` + `imgproxy`)
- [ ] Trên `/ops/catalog` hoặc `/kitchen/recipes`, upload ảnh hợp lệ (`.png` / `.jpg` < giới hạn dung lượng):
  - [ ] `POST /api/v1/media` trả **`200`/`201`** với URL ảnh.
  - [ ] Ảnh render thực tế qua `/media/...` (`imgproxy`) trả **`HTTP 200`** (không `404` / ảnh vỡ) cả ngay lúc lưu lẫn sau `F5` và trên `/menu` công khai.
- [ ] Thử upload file sai định dạng (ví dụ `.txt` / `.exe`) → hệ thống chặn sạch với thông báo lỗi hợp lệ (`400`/`415`/`422`), không crash UI.

---

### `T9` — Ma trận Bảo mật, Dữ liệu Biên & Xử lý Lỗi (Negative Cases)
- [ ] **Ẩn danh sạch lỗi:** Toàn bộ thao tác ở `/`, `/menu`, `/login`, `/docs` khi chưa đăng nhập có **0 HTTP `401`**.
- [ ] **Webhook fail-closed (`SEC-01`):** `POST /api/v1/payments/webhooks/sepay` không có API key hợp lệ trả **`401`**.
- [ ] **Trùng dữ liệu (`409`):** Tạo bàn trùng mã bàn đang active, tạo voucher trùng mã đang active, tạo user trùng email/SĐT → UI hiển thị lỗi tiếng Việt/rõ ràng thay vì crash.
- [ ] **Kiểm tra dữ liệu âm / rỗng trên mọi modal:** Tên trống, số lượng `0` / `-1`, giá âm `-100`, SĐT sai định dạng VN → chặn ngay ở client hoặc hiển thị lỗi rõ ràng từ server.
- [ ] **Xóa mềm / Khóa:** User bị khóa không đăng nhập được; bàn đang mở phiên không cho bấm xóa trên UI.

---

### `T10` — Giám sát Prometheus (`:9090`) & Grafana (`:3000`)
- [ ] **Prometheus (`http://localhost:9090/targets`):** **12/12 targets UP**, `0 DOWN` (`user-auth`, `restaurant`, `order`, `inventory`, `payment`, `promotion`, `media`, 4 workers, `rabbitmq`).
- [ ] **Grafana (`SOA_FINAL — Microservices & Business Operations`, chọn `Last 15 minutes` / `Last 1 hour`):**
  - [ ] **Panel 1 (`Service Health`):** Tất cả **12/12 = `1`** (màu xanh).
  - [ ] **Panel 2 (`HTTP Request Rate`):** Phản ánh đầy đủ lưu lượng qua các service.
  - [ ] **Panel 3 (`HTTP Error Rate`):** **0 lỗi `500`** và **0 lỗi `422` bất ngờ** trong luồng chuẩn (chỉ thấy 4xx chủ đích ở `T9` nếu test).
  - [ ] **Panel 4 (`Latency p95 / p99`):** Mọi service nằm dưới ngưỡng SLA **`500ms` (`0.5s`)**.
  - [ ] **Panel 5 (`Order Funnel`):** Ghi nhận cả **`Confirmed`** và **`Cancelled`** (từ ca hủy đơn ở `T4`).
  - [ ] **Panel 6 (`Payment States & Reconciliation`):** Ghi nhận **`Succeeded`** (từ Cash ở `T4`) và `PENDING` (nếu mở VietQR chưa thanh toán).
  - [ ] **Panel 7 (`Protected Stock Holds & Aging`):** Ghi nhận hold hoạt động (`RESERVED` / `PAYMENT_PENDING` / aged seconds khi kết thúc đơn hoặc hủy đơn).
  - [ ] **Panel 8 (`Outbox Backlog, DLQ & Dedup`):** `Outbox Pending` tăng rồi rút sạch về **`0`**; **`DLQ Messages` không tăng thêm (`0` DLQ mới)**.
  - [ ] **Panel 9 (`Inventory Reconciliation & Vouchers`):** Có đủ dữ liệu tăng cho **`Stock Consumed`**, **`Stock Reconciled`** (`po_receipt`, `stocktake`, `disposal`) và **`Voucher Consumed`**.
  - [ ] **Panel 10 (`Service API Traffic by Route`):** Hiển thị chi tiết các route vừa thao tác.

---

## 5. Quy trình Khuyến nghị & Dọn dẹp Sau Kiểm Thử

1. **Bước 1 — Static Contract Audit toàn hệ thống (làm trước 1 lần):** Quét đối chiếu **tất cả** endpoint ghi dữ liệu trong `services/frontend/src/services/api/*.ts` và `services/frontend/src/services/real-service/*.ts` với từng schema Pydantic ở 6 backend services (đặc biệt các hàm chưa test ghi ở trên: `updateMenuBom` / `upsertMenuItem` ở `/kitchen/recipes`, `addIngredient`, `updateUserRbac`, `updateIngredientPrice`, `shelf-life` PUT/POST/DELETE, `branches` CRUD, `media` upload) → sửa đồng loạt trong 1 lượt.
2. **Bước 2 — Rebuild 1 lần & Chạy trọn `T0` → `T10`:** Rebuild các container có thay đổi, chạy lại `python scripts/seed_and_test_demo.py --skip-bootstrap-accounts`, rồi thực thi trọn `T0` → `T10` trên trình duyệt.
3. **Bước 3 — Dọn dẹp sau kiểm thử (Teardown):**
   - Xóa toàn bộ tài khoản, chi nhánh, bàn, món, NVL, kho, NCC, chiến dịch test đã tạo trong `T2`–`T8`.
   - Đảm bảo mọi bàn mở phục vụ trong quá trình test (`B01..B05`, `VIP01`) đều đã thanh toán, hoàn tất KDS và đóng về `Bàn trống`.
   - Kiểm tra giá NVL đã khôi phục về đơn giá demo ban đầu.
