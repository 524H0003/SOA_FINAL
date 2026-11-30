# Sổ tay demo — SOA_FINAL

## 1. Mục đích

Sổ tay này hướng dẫn trình bày luồng nghiệp vụ chính, luồng lỗi/đối soát và cách đọc bảng điều khiển Grafana theo bộ **45 Use Case (`UC-001`–`UC-045`)**. Không dùng dữ liệu thật của khách hàng hoặc thông tin ngân hàng cá nhân trong tài liệu công khai.

## 2. Chuẩn bị

### 2.1. Điều kiện trước demo

- Cấu trúc cơ sở trong [Triển khai và giám sát](DEPLOYMENT_MONITORING.md) đã được dựng: Ứng dụng web thống nhất (SPA), **sáu service API**, **bốn tiến trình nền**, **sáu cơ sở dữ liệu**, RabbitMQ, Prometheus, Grafana, Nginx và `ngrok`.
- `/health` của sáu service API và bốn tiến trình nền phản hồi qua mạng nội bộ.
- Prometheus thấy toàn bộ **11 mục tiêu** (6 service API + 4 tiến trình nền + RabbitMQ) ở trạng thái `UP`; Grafana đã chọn nguồn dữ liệu Prometheus (UID `Prometheus`) và bảng điều khiển `soa-final-overview` đã được thiết lập.
- Dữ liệu mẫu được seed theo từng service bằng CLI/helper riêng của service đó.

### 2.2. Tài khoản mẫu cần có

Khách hàng (`ACT-01`) đăng ký tài khoản tự phục vụ (`UC-006`), sửa hồ sơ (`UC-003`) hoặc gọi món trực tiếp qua mã QR phiên bàn. Các tài khoản mẫu gồm:

| Tài khoản | Vai trò (Tác nhân) | Bitmask 16-bit | Dùng cho |
| --- | --- | :---: | --- |
| `demo.customer@example.test` | `CUSTOMER` (`ACT-01`) | `1` | `UC-001`–`UC-003`, `UC-006`, `UC-007`, `UC-013`–`UC-017`, `UC-029`, `UC-030`, `UC-035`, `UC-042`, `UC-044`, `UC-045`. |
| `demo.staff@example.test` | `WAITER_CASHIER` (`ACT-02`) | `73` | `UC-001`–`UC-003`, `UC-010`–`UC-017`, `UC-031`, `UC-032`, `UC-044`, `UC-045`. |
| `demo.manager@example.test` | `MANAGER` (`ACT-03`) | `3305` | `UC-001`–`UC-003`, bật/tắt trạng thái bán (`UC-009`), kho/BOM/kiểm kê/duyệt hủy hạn sử dụng/xuất hủy (`UC-019`–`UC-026`, `UC-039`, `UC-040`), NCC & PO (`UC-043`), bảng giá (`UC-038`), ưu đãi (`UC-034`, `UC-037`), báo cáo & đánh giá (`UC-041`, `UC-042`). |
| `demo.it@example.test` | `IT_ADMIN` (`ACT-05`) | `4007` | `UC-001`–`UC-005`, chi nhánh (`UC-008`), thực đơn & SOP (`UC-009`), điều chỉnh bảng giá NVL (`UC-038`), quy chuẩn hạn sử dụng/BTP/mẫu tem (`UC-039`), NCC & PO (`UC-043`), báo cáo & đánh giá (`UC-041`, `UC-042`). |
| `demo.marketing@example.test` | `MARKETING` (`ACT-04`) | `129` | `UC-001`–`UC-003`, `UC-034`, `UC-037`. |
| `demo.kitchen@example.test` | `KITCHEN_KDS` (`ACT-06`) | `17` | `UC-001`–`UC-003`, `UC-018` (xử lý KDS theo phân khu), `UC-023` (lấy nguyên liệu), `UC-039` (in tem hạn sử dụng và báo hủy lô hết hạn). |

Mật khẩu demo (tối thiểu 8 ký tự theo `BR-001`) do người trình bày đặt trong môi trường demo; không ghi vào tài liệu công khai.

### 2.3. Dữ liệu mẫu tối thiểu

- Một chi nhánh đang phục vụ kèm 1 kho mặc định (`UC-020`), các khu vực bàn (ví dụ Tầng 1, VIP) và ít nhất hai bàn có mã QR.
- Ba món có giá, phân khu bếp (`HOT_POT`, `COLD_PREP`, `BAR`), SOP và BOM; nguyên liệu có đơn giá, `min_threshold`, tồn khả dụng và `primary_expiry_date`.
- Một nhà cung cấp mẫu phục vụ demo lập và nhận PO (`UC-043`).
- Một chiến dịch mã ưu đãi còn hiệu lực (`is_public = true`) và một mã không hợp lệ để demo nhánh lỗi.
- `sepay.vn` sandbox là cổng demo mặc định, cấu hình khóa `SEPAY_WEBHOOK_API_KEY` qua biến môi trường.

## 3. Luồng thành công

| Bước | Thao tác | Quan sát |
| --- | --- | --- |
| 1 | Khách hàng tự đăng ký (`UC-006`) hoặc Nhân viên phục vụ `demo.staff` đăng nhập (`UC-001`) và mở phiên bàn (`UC-011`) | Phiên cookie HttpOnly được cấp; bàn có 1 phiên hoạt động kèm `qr_token` chống IDOR. |
| 2 | Khách quét mã QR tại bàn xem thực đơn (`UC-007`) và gửi một yêu cầu phục vụ tại bàn (`UC-044`) | Món, giá, nhãn nổi bật và trạng thái bán tải từ Restaurant Service; Nhân viên phục vụ nhận và đánh dấu đã xử lý yêu cầu bàn. |
| 3 | Khách / Nhân viên phục vụ thêm món vào đơn đợt 1 (`UC-013`) | Tổng tạm tính theo giá Restaurant kèm `round_number = 1`. |
| 4 | Áp mã ưu đãi hợp lệ (`UC-035`) | Giảm giá xuất hiện trong báo giá; lượt mã ưu đãi được giữ (`HELD`). |
| 5 | Chốt đơn & báo giá (`UC-014`) | Bản chụp/báo giá có phiên bản; Inventory giữ nguyên liệu theo BOM (`RESERVED`). |
| 6 | Thanh toán trực tuyến (`UC-029`, `UC-030`), tiền mặt (`UC-031`) hoặc thanh toán gộp phiên bàn kèm tiền tip (`UC-045`) | Lần thử được ghi với `idempotency_key`; giữ chỗ được bảo vệ sang `PAYMENT_PENDING`; tiền tip ghi riêng vào `tip_records`. |
| 7 | Xác nhận kết quả thanh toán (`UC-032`) | Webhook `sepay.vn` xác thực `Apikey` thành công, phát `PaymentSucceeded`; Inventory tiêu thụ giữ chỗ; Promotion chốt lượt (`CONSUMED`). |
| 8 | Theo dõi đơn (`UC-017`) | Đơn chuyển `CONFIRMED` sau khi đủ `PaymentSucceeded` và `StockConsumed`. |
| 9 | Bếp KDS xử lý đơn (`UC-018`) và in tem hạn sử dụng (`UC-039`) | Bếp lọc theo phân khu, đánh dấu từng dòng món `is_ready` → `SERVED` → `COMPLETED`, không trừ tồn lần hai; tem hạn sử dụng tính đúng `min(primary, secondary)`. |
| 10 | Quản lý nhận hàng PO (`UC-043`) và chốt sổ kiểm kê cuối ngày (`UC-024`) | Nhận hàng PO tăng tồn vật lý + ghi sổ cái; chốt sổ cuối ngày giảm tồn vật lý và phát `StockReconciled`; kiểm tra cảnh báo tồn thấp (`UC-026`). |
| 11 | Đóng phiên bàn (`UC-012`) | Tất toán và bếp xong đều hợp lệ trước khi đóng phiên. |
| 12 | Khách hàng gửi đánh giá (`UC-042` qua `/api/v1/reviews`) & Quản lý xem Báo cáo (`UC-041`, `UC-042`) | Đánh giá sao/chủ đề/nhận xét hiển thị tại mục Báo cáo kèm Ma trận Doanh thu, Giá vốn BOM và quỹ tiền tip tách biệt. |

## 4. Luồng lỗi và bù trừ

### 4.1. Thanh toán thất bại rõ ràng

1. Tạo attempt mới cho đơn đã chốt.
2. Cổng trả `PaymentFailed` hợp lệ tại `UC-032`.
3. Quan sát: giữ chỗ chưa tiêu thụ được giải phóng; lần thử ghi trạng thái `FAILED`; không phát `OrderConfirmed`.

### 4.2. Kết quả tiền chưa rõ

1. Mô phỏng cổng trả kết quả trễ hoặc mâu thuẫn.
2. Quan sát: Payment giữ `PAYMENT_PENDING` / `RECONCILING`, phát `PaymentReconciliationRequired`.
3. Quan sát: Inventory và Promotion tiếp tục bảo vệ giữ chỗ dù quá TTL gốc (`BR-009`).
4. Thực hiện đối soát thủ công theo kết quả đã xác minh để tiêu thụ hoặc giải phóng cuối.

### 4.3. Mã ưu đãi không hợp lệ và webhook sai khóa

1. Áp mã hết hạn hoặc sai điều kiện tại bước 4 của luồng thành công; hệ thống từ chối và giữ báo giá không giảm giá hai lần.
2. Gửi webhook `sepay.vn` thiếu header `Authorization: Apikey` hoặc sai khóa; hệ thống từ chối `401 Unauthorized` (từ chối mặc định theo `BR-021`).

### 4.4. Sự kiện trùng và DLQ

1. Phát lại một sự kiện có cùng `event_id`.
2. Quan sát `dedup_duplicates_total` tăng nhưng tổng tiền, tồn kho và lượt mã ưu đãi không đổi.
3. Gây lỗi bộ tiêu thụ để sự kiện vào DLQ; quan sát `dlq_messages_total`.

### 4.5. Phân quyền RBAC 16-bit và xóa mềm HTTT

1. Dùng `demo.staff` gọi endpoint quản trị `UC-004`/`UC-005` hoặc dùng `demo.manager` gọi `PATCH /api/v1/ingredients/{ingredientId}/price` (`UC-038`, cần `INVENTORY_PRICE_WRITE`) hoặc `PUT /api/v1/shelf-life/rules` (`UC-039`, cần `SHELF_LIFE_CONFIG`).
2. Quan sát: hệ thống từ chối `403 Forbidden` theo `BR-004`.
3. Dùng `demo.it` (`IT_ADMIN`) tạo nhân sự mới (`UC-004`), thử tự xóa chính mình (bị chặn `409 Conflict`) và gán vai trò tại `UC-005`.

## 5. Hướng dẫn xem Grafana

Mở bảng điều khiển theo [DEPLOYMENT_MONITORING.md](DEPLOYMENT_MONITORING.md) và trình bày theo thứ tự:

1. **Tình trạng service** — **6 service API + 4 tiến trình nền** và RabbitMQ ở trạng thái `UP` (tổng 11 mục tiêu).
2. **Tỷ lệ yêu cầu / Tỷ lệ lỗi / Độ trễ p95** — đối chiếu ngưỡng 500ms của `NFR-001`; chú giải hiển thị `job` + `path`.
3. **Phễu đơn hàng** — bản chụp → giữ chỗ → thanh toán → tiêu thụ → xác nhận (`orders_confirmed_total`, `orders_cancelled_total`).
4. **Trạng thái thanh toán** — theo dõi `PENDING_CASH`, `PAYMENT_PENDING`, `SUCCEEDED`, `FAILED`, `RECONCILING` (`payments_pending_total`, `payments_succeeded_total`, `payment_reconciliation_required_total`).
5. **Độ cũ của giữ chỗ** — giữ chỗ được bảo vệ trong `PAYMENT_PENDING` không bị hết hạn (`stock_holds_active`, `stock_holds_aged_seconds`).
6. **Outbox/DLQ** — thử lại có kiểm soát và sự kiện DLQ (`outbox_pending_total`, `dlq_messages_total`, `dedup_duplicates_total`).
7. **Đối soát tồn kho** — `stock_consumed_total` trong ngày và `stock_reconciled_total` cuối ngày / nhận PO.
8. **Lưu lượng API service theo tuyến** — lưu lượng theo service và mẫu tuyến.

## 6. Kiểm tra truy cập công khai

1. Mở URL HTTPS từ `ngrok` bằng trình duyệt hoặc `curl`.
2. Gọi `/health` qua URL công khai; kỳ vọng phản hồi thành công.
3. Thực hiện lại luồng xem thực đơn, gọi món QR và nhận webhook `sepay.vn` qua URL công khai.
4. Xác nhận không truy cập trực tiếp được cổng cơ sở dữ liệu hoặc cổng nội bộ service.
5. Quan sát bảng điều khiển **Truy cập công khai** trong Grafana; không có đột biến lỗi 5xx.

## 7. Câu hỏi thường gặp trong bảo vệ

| Câu hỏi | Ý trả lời ngắn |
| --- | --- |
| Khách hàng gọi món có bắt buộc đăng ký không? | Không bắt buộc. Khách hàng gọi món trực tiếp bằng mã QR phiên bàn (`UC-011`) hoặc tự đăng ký tài khoản (`UC-006`) để quản lý hồ sơ (`UC-003`). Tài khoản nhân sự do Quản trị HTTT cấp riêng (`UC-004`). |
| Vì sao mở rộng RBAC lên Bitmask 16-bit? | 8 bit nền tảng không đủ tách bạch quyền chỉnh bảng giá NVL (`INVENTORY_PRICE_WRITE`), cấu hình hạn sử dụng (`SHELF_LIFE_CONFIG`), xem báo cáo (`REPORT_VIEW`) và quản lý nhà cung cấp/PO (`SUPPLIER_MANAGE`). 16-bit giữ kiểm tra O(1) bằng phép `&` và còn 4 bit dự phòng. |
| Vì sao tách Order và Payment? | Order sở hữu nội dung/báo giá; Payment sở hữu giao dịch tiền và quỹ tiền tip. Tránh xung đột giữa định giá và xác nhận thu tiền. |
| Vì sao tiền tip không cộng vào doanh thu món ăn? | Tách `tip_records` khỏi doanh thu món ăn (`BR-023`) giúp tính chính xác tỷ lệ % giá vốn BOM trong Ma trận Giá vốn (`UC-041`) và minh bạch quỹ tiền tip cho nhân sự. |
| Vì sao không trừ tồn vật lý ngay khi bán? | Trong ngày đơn bán trừ `available` (`reserved`); `physical` chốt khi Quản lý kiểm kê cuối ngày (`UC-024`), duyệt hủy lô hết hạn (`UC-039`) hoặc xuất hủy (`UC-040`). |
| Khi nào đơn chuyển `CONFIRMED`? | Khi Payment xác nhận `PaymentSucceeded` đáng tin cậy và Inventory xác nhận `StockConsumed`. |
| Xử lý kết quả thanh toán trễ như thế nào? | Giữ `PAYMENT_PENDING`, bảo vệ giữ chỗ, phát đối soát; không suy diễn thất bại và không hoàn tiền. |

## 8. Liên kết

- [Kiến trúc](ARCHITECTURE.md)
- [Triển khai và giám sát](DEPLOYMENT_MONITORING.md)
- [Tích hợp và bảo mật](INTEGRATION_SECURITY.md)
- [Kế hoạch kiểm thử](TEST_PLAN.md)
- [Tổng quan Use Case](USE_CASE.md)
