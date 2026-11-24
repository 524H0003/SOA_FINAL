# Runbook demo — SOA_FINAL

## 1. Mục đích

Runbook này hướng dẫn trình bày luồng nghiệp vụ chính, luồng lỗi/đối soát và cách đọc dashboard Grafana. Đây là kịch bản demo baseline; số liệu và tài khoản cần được chuẩn bị trong môi trường demo trước khi trình bày. Không dùng dữ liệu thật của khách hàng.

## 2. Chuẩn bị

### 2.1. Điều kiện trước demo

- Topology baseline trong [Triển khai và giám sát](DEPLOYMENT_MONITORING.md) đã được dựng: bảy service, bảy database, broker, Prometheus, Grafana, Nginx và public tunnel.
- `/health` của bảy service phản hồi qua mạng nội bộ và qua URL công khai.
- Prometheus thấy tất cả target `UP`; Grafana đã chọn datasource Prometheus.
- Dữ liệu mẫu được seed theo từng service bằng CLI/helper riêng của service đó.
- Đồng hồ hệ thống và múi giờ được thống nhất; thời gian hiển thị theo UTC hoặc múi giờ đã duyệt.

### 2.2. Tài khoản mẫu cần có

| Tài khoản | Vai trò | Dùng cho |
| --- | --- | --- |
| `demo.customer@example.test` | `CUSTOMER` (bitmask 0) | UC-001, UC-002, UC-007, UC-013–UC-017, UC-029, UC-035. |
| `demo.cashier@example.test` | `CASHIER` | UC-010–UC-012, UC-031, UC-032. |
| `demo.manager@example.test` | `MANAGER` | UC-008, UC-009, UC-019–UC-026, UC-034, UC-037, chốt sổ cuối ngày. |
| `demo.it@example.test` | `IT_ADMIN` | UC-005, UC-006, cấu hình hệ thống. |
| `demo.marketing@example.test` | `MARKETING` | UC-034, UC-035, UC-037. |
| `demo.kitchen@example.test` | `ORDER_MANAGER` | UC-018, UC-023. |

Mật khẩu demo do người trình bày đặt trong môi trường demo; không ghi vào tài liệu công khai.

### 2.3. Dữ liệu mẫu tối thiểu

- Một chi nhánh đang phục vụ, ít nhất hai bàn, một bàn có mã QR.
- Ba món có giá và BOM; một nguyên liệu có tồn khả dụng đủ cho hai đơn.
- Một chiến dịch voucher còn hiệu lực và một mã không hợp lệ để demo nhánh lỗi.
- sepay.vn sandbox là cổng demo mặc định và có thể trả thành công, thất bại và trễ/mâu thuẫn.

## 3. Luồng happy path

| Bước | Thao tác | Quan sát |
| --- | --- | --- |
| 1 | Đăng ký/đăng nhập `demo.customer` | Phiên được cấp; hồ sơ trả về không kèm credential. |
| 2 | Xem thực đơn và mở phiên bàn bằng `demo.cashier` | Món và giá từ Restaurant; bàn có một phiên hoạt động. |
| 3 | Thêm món vào đơn (UC-013) | Tổng tạm tính từ giá Restaurant. |
| 4 | Áp voucher hợp lệ (UC-035) | Giảm giá xuất hiện trong báo giá; lượt voucher ở trạng thái reserved. |
| 5 | Chốt đơn (UC-014) | Snapshot/quote có phiên bản; Inventory trả hold xác nhận. |
| 6 | Thanh toán trực tuyến (UC-029, UC-030) | Attempt được ghi với idempotency key; hold được bảo vệ. |
| 7 | Cổng trả `PaymentSucceeded` (UC-032) | Payment lưu kết quả; Inventory chuyển lượng giữ sang trạng thái chờ đối soát cuối ngày; Promotion chốt lượt. |
| 8 | Theo dõi đơn (UC-017) | Đơn chuyển `CONFIRMED` chỉ sau payment success và Inventory xác nhận chờ đối soát cuối ngày. |
| 9 | Bếp xử lý (UC-018) | Trạng thái tiến độ cập nhật; không trừ tồn lần hai. |
| 10 | Quản lý chốt sổ cuối ngày (UC-024) | `physical` giảm theo đối soát; phát `StockReconciled`. |
| 11 | Đóng phiên bàn (UC-012) | Điều kiện thanh toán và bếp hoàn tất được kiểm tra. |

Điểm nhấn khi giải thích: reserve không trừ tồn vật lý; `CONFIRMED` có điều kiện; physical stock chỉ giảm ở bước 10.

## 4. Luồng lỗi và bù trừ

### 4.1. Thanh toán thất bại rõ ràng

1. Tạo attempt mới cho đơn đã chốt.
2. Cổng trả `PaymentFailed` có chữ ký hợp lệ.
3. Quan sát: hold chưa consume được release; attempt ghi trạng thái failed; không phát `OrderConfirmed`.
4. Giải thích: nhiều attempt là retry theo BR-007, không phải chia nhỏ số tiền.

### 4.2. Kết quả tiền chưa rõ

1. Chọn cổng mô phỏng trả kết quả trễ hoặc mâu thuẫn.
2. Quan sát: Payment giữ `PAYMENT_PENDING`, phát `PaymentReconciliationRequired`.
3. Quan sát: Inventory và Promotion tiếp tục bảo vệ hold dù quá TTL gốc.
4. Giải thích BR-009: chưa rõ tiền không được coi là thất bại; không tự expire/release.
5. Thực hiện đối soát thủ công theo kết quả đã xác minh; chỉ consume hoặc release sau khi có kết quả cuối.

### 4.3. Voucher không hợp lệ

1. Áp mã hết hạn hoặc sai điều kiện tại bước 4 của happy path.
2. Quan sát: hệ thống bỏ mã theo BR-014 hoặc yêu cầu hủy checkout; giảm giá không áp dụng hai lần.
3. Giải thích: voucher cộng dồn không giới hạn theo thứ tự ưu tiên, nhưng vẫn kiểm tra điều kiện trước khóa giá.

### 4.4. Sự kiện trùng và DLQ

1. Phát lại một sự kiện có cùng `event_id`.
2. Quan sát `dedup_duplicates_total` tăng nhưng tổng, tồn và lượt voucher không đổi.
3. Gây lỗi consumer để sự kiện vào DLQ; quan sát `dlq_messages_total`.
4. Giải thích: ack sau commit; DLQ cần đối soát, không tự phát lại khi tiền chưa rõ.

### 4.5. Phân quyền

1. Dùng `demo.customer` gọi endpoint quản trị UC-005/UC-006.
2. Quan sát: từ chối theo BR-004; không tiết lộ dữ liệu tài khoản khác.
3. Dùng `demo.it@example.test` (IT_ADMIN) gán vai trò cho tài khoản mẫu; quan sát audit và hiệu lực trên phiên hiện tại.

## 5. Hướng dẫn xem Grafana

Mở dashboard theo [DEPLOYMENT_MONITORING.md](DEPLOYMENT_MONITORING.md) và trình bày theo thứ tự:

1. **Service health** — chỉ bảy service và broker `UP`.
2. **Request rate / Error rate / Latency p95** — chỉ luồng demo tạo ra request; giải thích ngưỡng 500ms của NFR-001.
3. **Order funnel** — chỉ các bước snapshot → hold → payment → consume → confirmed; đối chiếu với bước happy path.
4. **Payment state** — chỉ `payments_succeeded_total` tăng ở luồng happy path và `payment_reconciliation_required_total` tăng ở luồng lỗi 4.2.
5. **Hold aging** — chỉ hold được bảo vệ trong `PAYMENT_PENDING` không bị expire.
6. **Outbox/DLQ** — chỉ retry có kiểm soát và sự kiện vào DLQ ở luồng 4.4.
7. **Inventory reconciliation** — chỉ `stock_consumed_total` trong ngày và `stock_reconciled_total` sau chốt sổ.
8. **Email delivery** — chỉ email giao dịch được xếp hàng và gửi thành công/thất bại.

Dùng bộ lọc `service`, `env` và `window` để thu hẹp đúng thời điểm demo. Correlate một request bằng `X-Request-ID` giữa log, metric và event.

## 6. Kiểm tra truy cập công khai

1. Mở URL HTTPS từ public tunnel bằng trình duyệt hoặc `curl`.
2. Gọi `/health` qua URL công khai; kỳ vọng phản hồi thành công.
3. Thực hiện lại bước 1–3 của happy path qua URL công khai.
4. Xác nhận không truy cập trực tiếp được cổng database hoặc cổng nội bộ service.
5. Quan sát panel **Public access** trong Grafana; không có đột biến lỗi 5xx.

## 7. Câu hỏi thường gặp trong bảo vệ

| Câu hỏi | Ý trả lời ngắn |
| --- | --- |
| Vì sao tách Order và Payment? | Order sở hữu nội dung/quote; Payment sở hữu tiền. Tránh xung đột giá và thu tiền. |
| Vì sao không trừ tồn vật lý ngay? | Nghiệp vụ chỉ chốt physical khi Quản lý đối soát cuối ngày; trong ngày chỉ reserve/consume. |
| Khi nào đơn được `CONFIRMED`? | Khi payment thành công đáng tin cậy và Inventory xác nhận chờ đối soát cuối ngày. |
| Xử lý kết quả thanh toán trễ? | Giữ `PAYMENT_PENDING`, bảo vệ hold, phát đối soát; không suy diễn thất bại. |
| Có hoàn tiền không? | Không. Sai lệch đi qua đối soát theo phạm vi đã chốt. |
| Có thể thêm cổng thanh toán khác không? | Có. FR-044/BR-021 mô tả cấu hình và định tuyến provider; sepay.vn vẫn là cổng demo mặc định, provider khác nằm ở Extended/Deferred. |
| Vì sao có outbox và dedup? | Để bảo đảm phát sự kiện sau commit và chặn tác động kép khi retry/phát lại. |
| RBAC lưu bitmask ở đâu? | Trong bảng tra cứu `user_role`; `users` chỉ lưu `role_name` làm FK. |
| Email có phải service nghiệp vụ? | Không. Email là service hỗ trợ, không có UC riêng. |

## 8. Liên kết

- [Kiến trúc](ARCHITECTURE.md)
- [Triển khai và giám sát](DEPLOYMENT_MONITORING.md)
- [Tích hợp và bảo mật](INTEGRATION_SECURITY.md)
- [Kế hoạch kiểm thử](TEST_PLAN.md)
- [Tổng quan Use Case](USE_CASE.md)
