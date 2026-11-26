# Runbook demo — SOA_FINAL

## 1. Mục đích

Runbook này hướng dẫn trình bày luồng nghiệp vụ chính, luồng lỗi/đối soát và cách đọc dashboard Grafana theo bộ 41 Use Case (`UC-002`–`UC-042`) đã đồng bộ với giao diện Frontend. Không dùng dữ liệu thật của khách hàng.

## 2. Chuẩn bị

### 2.1. Điều kiện trước demo

- Topology baseline trong [Triển khai và giám sát](DEPLOYMENT_MONITORING.md) đã được dựng: Unified Web App (SPA), bảy service, bảy database, broker, Prometheus, Grafana, Nginx và public tunnel.
- `/health` của bảy service phản hồi qua mạng nội bộ và qua URL công khai.
- Prometheus thấy tất cả target `UP`; Grafana đã chọn datasource Prometheus.
- Dữ liệu mẫu được seed theo từng service bằng CLI/helper riêng của service đó.

### 2.2. Tài khoản mẫu cần có

Khách hàng (`ACT-01`) không cần đăng ký tài khoản; khách dùng trực tiếp Cổng Khách hàng qua mã QR tại bàn (`UC-007`, `UC-013`–`UC-017`, `UC-029`, `UC-030`, `UC-035`, `UC-042`). Các tài khoản nhân sự do Quản trị HTTT quản lý gồm:

| Tài khoản | Vai trò (Tác nhân) | Dùng cho |
| --- | --- | --- |
| `demo.staff@example.test` | `WAITER_CASHIER` (Nhân viên phục vụ — `ACT-02`) | `UC-002`–`UC-004`, `UC-010`–`UC-017`, `UC-031`, `UC-032`. |
| `demo.manager@example.test` | `MANAGER` (Quản lý — `ACT-03`) | `UC-002`–`UC-004`, bật/tắt trạng thái bán (`UC-009`), kho/BOM/kiểm kê/xuất hủy (`UC-019`–`UC-026`, `UC-040`), bảng giá (`UC-038`), ưu đãi (`UC-034`, `UC-037`), báo cáo & phản hồi (`UC-041`, `UC-042`). |
| `demo.it@example.test` | `IT_ADMIN` (Quản trị HTTT — `ACT-05`) | `UC-002`–`UC-006`, quản lý chi nhánh (`UC-008`), thực đơn/giá (`UC-009`), điều chỉnh bảng giá NVL (`UC-038`), quy chuẩn Date (`UC-039`), xem báo cáo & phản hồi (`UC-041`, `UC-042`). |
| `demo.marketing@example.test` | `MARKETING` (Nhân viên marketing — `ACT-04`) | `UC-002`–`UC-004`, `UC-034`, `UC-037`. |
| `demo.kitchen@example.test` | `KITCHEN_KDS` (Bếp KDS — `ACT-06`) | `UC-002`–`UC-004`, `UC-018` (xử lý KDS), `UC-023` (lấy nguyên liệu), `UC-039` (in tem Date). |

Mật khẩu demo do người trình bày đặt trong môi trường demo; không ghi vào tài liệu công khai.

### 2.3. Dữ liệu mẫu tối thiểu

- Một chi nhánh đang phục vụ kèm 1 kho mặc định (`UC-020`), ít nhất hai bàn có mã QR.
- Ba món có giá và BOM; nguyên liệu có đơn giá, tồn khả dụng và hạn sử dụng chính (`primaryExpiryDate`).
- Một chiến dịch voucher còn hiệu lực và một mã không hợp lệ để demo nhánh lỗi.
- sepay.vn sandbox là cổng demo mặc định.

## 3. Luồng happy path

| Bước | Thao tác | Quan sát |
| --- | --- | --- |
| 1 | Nhân viên phục vụ `demo.staff` đăng nhập (`UC-002`) và mở phiên bàn (`UC-011`) | Phiên cookie được cấp; bàn có 1 phiên hoạt động và tạo QR đặt món cho bàn. |
| 2 | Khách quét mã QR tại bàn xem thực đơn (`UC-007`) | Món, giá và trạng thái bán tải trực tiếp từ Restaurant Service (không cần đăng nhập). |
| 3 | Khách / Nhân viên phục vụ thêm món vào đơn (`UC-013`) | Tổng tạm tính theo giá Restaurant. |
| 4 | Áp voucher hợp lệ (`UC-035`) | Giảm giá xuất hiện trong báo giá; lượt voucher được giữ (`HELD`). |
| 5 | Chốt đơn & báo giá (`UC-014`) | Snapshot/quote có phiên bản; Inventory giữ nguyên liệu theo BOM (`RESERVED`). |
| 6 | Thanh toán trực tuyến (`UC-029`, `UC-030`) hoặc tiền mặt (`UC-031`) | Attempt được ghi với idempotency key; hold được bảo vệ sang `PAYMENT_PENDING`. |
| 7 | Xác nhận kết quả thanh toán (`UC-032`) | Phát `PaymentSucceeded`; Inventory chuyển giữ sang chờ chốt sổ; Promotion chốt lượt (`CONSUMED`). |
| 8 | Theo dõi đơn (`UC-017`) | Đơn chuyển `CONFIRMED` sau khi đủ `PaymentSucceeded` và `StockConsumed`. |
| 9 | Bếp KDS xử lý đơn (`UC-018`) | Bếp tick xong từng món hoặc `Xong tất cả món` → `SERVED` (báo Nhân viên phục vụ) → `COMPLETED`, không trừ tồn lần hai. |
| 10 | Quản lý kiểm kê chốt sổ cuối ngày (`UC-024`) | `physical` giảm theo đối soát; phát `StockReconciled`. |
| 11 | Đóng phiên bàn (`UC-012`) | Tất toán và bếp xong đều hợp lệ trước khi đóng phiên. |
| 12 | Khách hàng gửi phản hồi (`UC-042`) & Quản lý xem Báo cáo (`UC-041`, `UC-042`) | Phản hồi sao/bình luận hiển thị tại mục Báo cáo kèm Ma trận Doanh thu & Cost theo ngày. |

## 4. Luồng lỗi và bù trừ

### 4.1. Thanh toán thất bại rõ ràng

1. Tạo attempt mới cho đơn đã chốt.
2. Cổng trả `PaymentFailed` có chữ ký hợp lệ tại `UC-032`.
3. Quan sát: hold chưa consume được release; attempt ghi trạng thái `FAILED`; không phát `OrderConfirmed`.

### 4.2. Kết quả tiền chưa rõ

1. Mô phỏng cổng trả kết quả trễ hoặc mâu thuẫn.
2. Quan sát: Payment giữ `PAYMENT_PENDING` / `RECONCILING`, phát `PaymentReconciliationRequired`.
3. Quan sát: Inventory và Promotion tiếp tục bảo vệ hold dù quá TTL gốc (`BR-009`).
4. Thực hiện đối soát thủ công theo kết quả đã xác minh để consume hoặc release cuối.

### 4.3. Voucher không hợp lệ

1. Áp mã hết hạn hoặc sai điều kiện tại bước 4 của happy path.
2. Quan sát: hệ thống từ chối áp mã và hiển thị lý do rõ ràng, không áp giảm giá hai lần.

### 4.4. Sự kiện trùng và DLQ

1. Phát lại một sự kiện có cùng `event_id`.
2. Quan sát `dedup_duplicates_total` tăng nhưng tổng tiền, tồn kho và lượt voucher không đổi.
3. Gây lỗi consumer để sự kiện vào DLQ; quan sát `dlq_messages_total`.

### 4.5. Phân quyền và xóa mềm HTTT

1. Dùng `demo.staff` gọi endpoint quản trị `UC-005` / `UC-006` hoặc dùng `demo.manager` gọi endpoint tạo/sửa chi nhánh (`UC-008`) / sửa bảng giá NVL (`UC-038`).
2. Quan sát: hệ thống từ chối `403 Forbidden` theo `BR-004`.
3. Dùng `demo.it` (`IT_ADMIN`) tạo nhân sự mới (`UC-005`, sinh sự kiện onboarding email `UserCreated`), thử tự xóa chính mình (bị chặn `409`) và gán vai trò tại `UC-006`.

## 5. Hướng dẫn xem Grafana

Mở dashboard theo [DEPLOYMENT_MONITORING.md](DEPLOYMENT_MONITORING.md) và trình bày theo thứ tự:

1. **Service health** — 7 service và broker `UP`.
2. **Request rate / Error rate / Latency p95** — đối chiếu ngưỡng 500ms của NFR-001.
3. **Order funnel** — snapshot → hold → payment → consume → confirmed.
4. **Payment state** — theo dõi `PENDING_CASH`, `PAYMENT_PENDING`, `SUCCEEDED`, `FAILED`, `RECONCILING`.
5. **Hold aging** — hold được bảo vệ trong `PAYMENT_PENDING` không bị expire.
6. **Outbox/DLQ** — retry có kiểm soát và sự kiện DLQ.
7. **Inventory reconciliation** — `stock_consumed_total` trong ngày và `stock_reconciled_total` cuối ngày.
8. **Email delivery** — email onboarding nhân sự (`UC-005`) được xếp hàng và gửi qua Gmail SMTP.

## 6. Kiểm tra truy cập công khai

1. Mở URL HTTPS từ public tunnel bằng trình duyệt hoặc `curl`.
2. Gọi `/health` qua URL công khai; kỳ vọng phản hồi thành công.
3. Thực hiện lại luồng xem thực đơn và đặt món QR qua URL công khai.
4. Xác nhận không truy cập trực tiếp được cổng database hoặc cổng nội bộ service.
5. Quan sát panel **Public access** trong Grafana; không có đột biến lỗi 5xx.

## 7. Câu hỏi thường gặp trong bảo vệ

| Câu hỏi | Ý trả lời ngắn |
| --- | --- |
| Vì sao không có chức năng khách hàng tự đăng ký? | Khách dùng bữa gọi món trực tiếp bằng mã QR phiên bàn do Nhân viên phục vụ mở (`UC-011`); tài khoản nhân sự nội bộ do Quản trị HTTT cấp qua `UC-005`. |
| Vì sao tách Order và Payment? | Order sở hữu nội dung/quote; Payment sở hữu tiền. Tránh xung đột giá và thu tiền. |
| Vì sao không trừ tồn vật lý ngay? | Nghiệp vụ chỉ chốt physical khi Quản lý đối soát cuối ngày (`UC-024`) hoặc lập phiếu xuất hủy (`UC-040`). |
| Khi nào đơn được `CONFIRMED`? | Khi payment thành công đáng tin cậy và Inventory xác nhận chờ đối soát cuối ngày. |
| Xử lý kết quả thanh toán trễ? | Giữ `PAYMENT_PENDING`, bảo vệ hold, phát đối soát; không suy diễn thất bại. |
| Có hoàn tiền không? | Không. Sai lệch đi qua đối soát theo phạm vi đã chốt. |
| Email Service dùng làm gì? | Gửi email onboarding tài khoản nhân sự (`UC-005`) qua RabbitMQ và Gmail SMTP; là service hỗ trợ, không có UC nghiệp vụ riêng. |

## 8. Liên kết

- [Kiến trúc](ARCHITECTURE.md)
- [Triển khai và giám sát](DEPLOYMENT_MONITORING.md)
- [Tích hợp và bảo mật](INTEGRATION_SECURITY.md)
- [Kế hoạch kiểm thử](TEST_PLAN.md)
- [Tổng quan Use Case](USE_CASE.md)
