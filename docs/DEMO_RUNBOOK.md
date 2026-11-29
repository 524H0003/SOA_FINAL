# Runbook demo — SOA_FINAL

## 1. Mục đích

Runbook này hướng dẫn trình bày luồng nghiệp vụ chính, luồng lỗi/đối soát và cách đọc dashboard Grafana theo bộ **44 Use Case (`UC-001`–`UC-005`, `UC-007`–`UC-045`, lược bỏ `UC-006`)**. Không dùng dữ liệu thật của khách hàng hoặc thông tin ngân hàng cá nhân trong tài liệu công khai.

## 2. Chuẩn bị

### 2.1. Điều kiện trước demo

- Topology baseline trong [Triển khai và giám sát](DEPLOYMENT_MONITORING.md) đã được dựng: Unified Web App (SPA), **sáu service**, **sáu database**, RabbitMQ, Prometheus, Grafana, Nginx và `ngrok`.
- `/health` của sáu service phản hồi qua mạng nội bộ và qua URL HTTPS công khai.
- Prometheus thấy toàn bộ **7 target** (6 service + RabbitMQ) ở trạng thái `UP`; Grafana đã chọn datasource Prometheus.
- Dữ liệu mẫu được seed theo từng service bằng CLI/helper riêng của service đó.

### 2.2. Tài khoản mẫu cần có

Khách hàng (`ACT-01`) gọi món trực tiếp qua mã QR phiên bàn ẩn danh (`UC-011`–`UC-017`), không cần đăng ký hay đăng nhập tài khoản *(lược bỏ `UC-006`)*. Các tài khoản mẫu gồm:

| Tài khoản | Vai trò (Tác nhân) | Bitmask 16-bit | Dùng cho |
| --- | --- | :---: | --- |
| *(Không cần tài khoản — quét QR bàn)* | `CUSTOMER` (`ACT-01`) | `—` | `UC-007`, `UC-013`–`UC-017`, `UC-029`, `UC-030`, `UC-035`, `UC-042`, `UC-044`, `UC-045`. |
| `demo.staff@example.test` | `WAITER_CASHIER` (`ACT-02`) | `73` | `UC-001`–`UC-003`, `UC-010`–`UC-017`, `UC-031`, `UC-032`, `UC-044`, `UC-045`. |
| `demo.manager@example.test` | `MANAGER` (`ACT-03`) | `3305` | `UC-001`–`UC-003`, bật/tắt trạng thái bán (`UC-009`), kho/BOM/kiểm kê/duyệt hủy Date/xuất hủy (`UC-019`–`UC-026`, `UC-039`, `UC-040`), NCC & PO (`UC-043`), bảng giá (`UC-038`), ưu đãi (`UC-034`, `UC-037`), báo cáo & đánh giá (`UC-041`, `UC-042`). |
| `demo.it@example.test` | `IT_ADMIN` (`ACT-05`) | `4007` | `UC-001`–`UC-005`, chi nhánh (`UC-008`), thực đơn & SOP (`UC-009`), điều chỉnh bảng giá NVL (`UC-038`), quy chuẩn Date/BTP/mẫu tem (`UC-039`), NCC & PO (`UC-043`), báo cáo & đánh giá (`UC-041`, `UC-042`). |
| `demo.marketing@example.test` | `MARKETING` (`ACT-04`) | `129` | `UC-001`–`UC-003`, `UC-034`, `UC-037`. |
| `demo.kitchen@example.test` | `KITCHEN_KDS` (`ACT-06`) | `17` | `UC-001`–`UC-003`, `UC-018` (xử lý KDS theo phân khu), `UC-023` (lấy nguyên liệu), `UC-039` (in tem Date và báo hủy lô hết hạn). |

Mật khẩu demo (tối thiểu 8 ký tự theo `BR-001`) do người trình bày đặt trong môi trường demo; không ghi vào tài liệu công khai.

### 2.3. Dữ liệu mẫu tối thiểu

- Một chi nhánh đang phục vụ kèm 1 kho mặc định (`UC-020`), các khu vực bàn (ví dụ Tầng 1, VIP) và ít nhất hai bàn có mã QR.
- Ba món có giá, phân khu bếp (`HOT_POT`, `COLD_PREP`, `BAR`), SOP và BOM; nguyên liệu có đơn giá, `min_threshold`, tồn khả dụng và `primary_expiry_date`.
- Một nhà cung cấp mẫu phục vụ demo lập và nhận PO (`UC-043`).
- Một chiến dịch voucher còn hiệu lực (`is_public = true`) và một mã không hợp lệ để demo nhánh lỗi.
- `sepay.vn` sandbox là cổng demo mặc định, cấu hình khóa `SEPAY_WEBHOOK_API_KEY` qua biến môi trường.

## 3. Luồng happy path

| Bước | Thao tác | Quan sát |
| --- | --- | --- |
| 1 | Nhân viên phục vụ `demo.staff` đăng nhập (`UC-001`) và mở phiên bàn (`UC-011`) | Phiên cookie HttpOnly được cấp; bàn có 1 phiên hoạt động kèm `qr_token` chống IDOR cho khách gọi món ẩn danh. |
| 2 | Khách quét mã QR tại bàn xem thực đơn (`UC-007`) và gửi một yêu cầu phục vụ tại bàn (`UC-044`) | Món, giá, nhãn nổi bật và trạng thái bán tải từ Restaurant Service; Nhân viên phục vụ nhận và đánh dấu đã xử lý yêu cầu bàn. |
| 3 | Khách / Nhân viên phục vụ thêm món vào đơn đợt 1 (`UC-013`) | Tổng tạm tính theo giá Restaurant kèm `round_number = 1`. |
| 4 | Áp voucher hợp lệ (`UC-035`) | Giảm giá xuất hiện trong báo giá; lượt voucher được giữ (`HELD`). |
| 5 | Chốt đơn & báo giá (`UC-014`) | Snapshot/quote có phiên bản; Inventory giữ nguyên liệu theo BOM (`RESERVED`). |
| 6 | Thanh toán trực tuyến (`UC-029`, `UC-030`), tiền mặt (`UC-031`) hoặc thanh toán gộp phiên bàn kèm tiền tip (`UC-045`) | Attempt được ghi với `idempotency_key`; hold được bảo vệ sang `PAYMENT_PENDING`; tiền tip ghi riêng vào `tip_records`. |
| 7 | Xác nhận kết quả thanh toán (`UC-032`) | Webhook `sepay.vn` xác thực `Apikey` thành công, phát `PaymentSucceeded`; Inventory consume hold; Promotion chốt lượt (`CONSUMED`). |
| 8 | Theo dõi đơn (`UC-017`) | Đơn chuyển `CONFIRMED` sau khi đủ `PaymentSucceeded` và `StockConsumed`. |
| 9 | Bếp KDS xử lý đơn (`UC-018`) và in tem Date (`UC-039`) | Bếp lọc theo phân khu, tick từng dòng món `is_ready` → `SERVED` → `COMPLETED`, không trừ tồn lần hai; tem Date tính đúng `min(primary, secondary)`. |
| 10 | Quản lý nhận hàng PO (`UC-043`) và chốt sổ kiểm kê cuối ngày (`UC-024`) | Nhận hàng PO tăng physical + ghi ledger; chốt sổ cuối ngày giảm physical và phát `StockReconciled`; kiểm tra cảnh báo tồn thấp (`UC-026`). |
| 11 | Đóng phiên bàn (`UC-012`) | Tất toán và bếp xong đều hợp lệ trước khi đóng phiên. |
| 12 | Khách hàng gửi đánh giá (`UC-042` qua `/api/v1/reviews`) & Quản lý xem Báo cáo (`UC-041`, `UC-042`) | Đánh giá sao/chủ đề/nhận xét hiển thị tại mục Báo cáo kèm Ma trận Doanh thu, Giá vốn BOM và Quỹ Tip Pool tách biệt. |

## 4. Luồng lỗi và bù trừ

### 4.1. Thanh toán thất bại rõ ràng

1. Tạo attempt mới cho đơn đã chốt.
2. Cổng trả `PaymentFailed` hợp lệ tại `UC-032`.
3. Quan sát: hold chưa consume được release; attempt ghi trạng thái `FAILED`; không phát `OrderConfirmed`.

### 4.2. Kết quả tiền chưa rõ

1. Mô phỏng cổng trả kết quả trễ hoặc mâu thuẫn.
2. Quan sát: Payment giữ `PAYMENT_PENDING` / `RECONCILING`, phát `PaymentReconciliationRequired`.
3. Quan sát: Inventory và Promotion tiếp tục bảo vệ hold dù quá TTL gốc (`BR-009`).
4. Thực hiện đối soát thủ công theo kết quả đã xác minh để consume hoặc release cuối.

### 4.3. Voucher không hợp lệ và webhook sai khóa

1. Áp mã hết hạn hoặc sai điều kiện tại bước 4 của happy path; hệ thống từ chối và giữ quote không giảm giá hai lần.
2. Gửi webhook `sepay.vn` thiếu header `Authorization: Apikey` hoặc sai khóa; hệ thống từ chối `401 Unauthorized` (fail-closed theo `BR-021`).

### 4.4. Sự kiện trùng và DLQ

1. Phát lại một sự kiện có cùng `event_id`.
2. Quan sát `dedup_duplicates_total` tăng nhưng tổng tiền, tồn kho và lượt voucher không đổi.
3. Gây lỗi consumer để sự kiện vào DLQ; quan sát `dlq_messages_total`.

### 4.5. Phân quyền RBAC 16-bit và xóa mềm Quản trị Hệ thống

1. Dùng `demo.staff` gọi endpoint quản trị `UC-004`/`UC-005` hoặc dùng `demo.manager` gọi `PATCH /api/v1/ingredients/{id}/price` (`UC-038`, cần `INVENTORY_PRICE_WRITE`) hoặc `PUT /api/v1/shelf-life/rules` (`UC-039`, cần `SHELF_LIFE_CONFIG`).
2. Quan sát: hệ thống từ chối `403 Forbidden` theo `BR-004`.
3. Dùng `demo.it` (`IT_ADMIN`) tạo nhân sự mới (`UC-004`), thử tự xóa chính mình (bị chặn `409 Conflict`) và gán vai trò tại `UC-005`.

## 5. Hướng dẫn xem Grafana

Mở dashboard theo [DEPLOYMENT_MONITORING.md](DEPLOYMENT_MONITORING.md) và trình bày theo thứ tự:

1. **Service health** — **6 service** và RabbitMQ ở trạng thái `UP`.
2. **Request rate / Error rate / Latency p95** — đối chiếu ngưỡng 500ms của `NFR-001`.
3. **Order funnel** — snapshot → hold → payment → consume → confirmed.
4. **Payment state** — theo dõi `PENDING_CASH`, `PAYMENT_PENDING`, `SUCCEEDED`, `FAILED`, `RECONCILING`.
5. **Hold aging** — hold được bảo vệ trong `PAYMENT_PENDING` không bị expire.
6. **Outbox/DLQ** — retry có kiểm soát và sự kiện DLQ.
7. **Inventory reconciliation** — `stock_consumed_total` trong ngày và `stock_reconciled_total` cuối ngày / nhận PO.

## 6. Kiểm tra truy cập công khai

1. Mở URL HTTPS từ `ngrok` bằng trình duyệt hoặc `curl`.
2. Gọi `/health` qua URL công khai; kỳ vọng phản hồi thành công.
3. Thực hiện lại luồng xem thực đơn, gọi món QR và nhận webhook `sepay.vn` qua URL công khai.
4. Xác nhận không truy cập trực tiếp được cổng database hoặc cổng nội bộ service.
5. Quan sát panel **Public access** trong Grafana; không có đột biến lỗi 5xx.

## 7. Câu hỏi thường gặp trong bảo vệ

| Câu hỏi | Ý trả lời ngắn |
| --- | --- |
| Khách hàng gọi món có bắt buộc đăng ký không? | Không. Khách hàng gọi món trực tiếp bằng mã QR phiên bàn ẩn danh (`UC-011`) mà không cần đăng ký tài khoản *(lược bỏ `UC-006`)*. Tài khoản nhân sự do Quản trị Hệ thống cấp riêng (`UC-004`). |
| Vì sao mở rộng RBAC lên Bitmask 16-bit? | 8 bit nền tảng không đủ tách bạch quyền chỉnh bảng giá NVL (`INVENTORY_PRICE_WRITE`), cấu hình Date (`SHELF_LIFE_CONFIG`), xem báo cáo (`REPORT_VIEW`) và quản lý nhà cung cấp/PO (`SUPPLIER_MANAGE`). 16-bit giữ kiểm tra O(1) bằng phép `&` và còn 4 bit dự phòng. |
| Vì sao tách Order và Payment? | Order sở hữu nội dung/quote; Payment sở hữu giao dịch tiền và quỹ tip. Tránh xung đột giữa định giá và xác nhận thu tiền. |
| Vì sao tiền tip không cộng vào doanh thu món ăn? | Tách `tip_records` khỏi doanh thu món ăn (`BR-023`) giúp tính chính xác tỷ lệ % giá vốn BOM trong Ma trận Cost (`UC-041`) và minh bạch Quỹ Tip Pool cho nhân sự. |
| Vì sao không trừ tồn vật lý ngay khi bán? | Trong ngày đơn bán trừ `available` (`reserved`); `physical` chốt khi Quản lý kiểm kê cuối ngày (`UC-024`), duyệt hủy lô hết hạn (`UC-039`) hoặc xuất hủy (`UC-040`). |
| Khi nào đơn chuyển `CONFIRMED`? | Khi Payment xác nhận `PaymentSucceeded` đáng tin cậy và Inventory xác nhận `StockConsumed`. |
| Xử lý kết quả thanh toán trễ như thế nào? | Giữ `PAYMENT_PENDING`, bảo vệ hold, phát đối soát; không suy diễn thất bại và không hoàn tiền. |

## 8. Liên kết

- [Kiến trúc](ARCHITECTURE.md)
- [Triển khai và giám sát](DEPLOYMENT_MONITORING.md)
- [Tích hợp và bảo mật](INTEGRATION_SECURITY.md)
- [Kế hoạch kiểm thử](TEST_PLAN.md)
- [Tổng quan Use Case](USE_CASE.md)
