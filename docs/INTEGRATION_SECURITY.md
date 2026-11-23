# Tích hợp và bảo mật — SOA_FINAL

## 1. Phạm vi

Tài liệu định nghĩa hợp đồng REST, hợp đồng sự kiện và chính sách bảo mật ở mức thiết kế. Các tên endpoint và topic dưới đây là danh mục baseline thiết kế để lập kế hoạch kiểm thử và demo; không phải khẳng định cấu hình triển khai hiện tại.

## 2. REST API catalog

Quy ước chung:

- Prefix phiên bản: `/api/v1`.
- Định danh tài nguyên là UUID dạng chuỗi.
- Request và response dùng JSON; thời gian dùng ISO-8601 UTC.
- Idempotency key được gửi ở header `Idempotency-Key` cho thao tác tạo attempt, giữ hold và chốt kết quả.
- Correlation ID được gửi ở header `X-Request-ID` và lan truyền qua log, event và metric.

| Service | Endpoint | UC | Mục đích |
| --- | --- | --- | --- |
| User Auth | `POST /api/v1/auth/register` | UC-001 | Đăng ký tài khoản. |
| User Auth | `POST /api/v1/auth/login` | UC-002 | Đăng nhập và cấp phiên. |
| User Auth | `POST /api/v1/auth/logout` | UC-003 | Thu hồi phiên. |
| User Auth | `GET/PATCH /api/v1/users/me` | UC-004 | Xem và cập nhật hồ sơ. |
| User Auth | `GET/POST/PATCH /api/v1/admin/users` | UC-005 | Quản trị tài khoản. |
| User Auth | `POST /api/v1/admin/users/{id}/role` | UC-006 | Gán hoặc thu hồi vai trò. |
| Restaurant | `GET /api/v1/branches`, `GET /api/v1/menus` | UC-007 | Xem chi nhánh và thực đơn. |
| Restaurant | `POST/PATCH /api/v1/admin/branches` | UC-008 | Quản lý chi nhánh. |
| Restaurant | `POST/PATCH /api/v1/admin/menu-items` | UC-009 | Quản lý món và trạng thái bán. |
| Restaurant | `POST/PATCH /api/v1/tables` | UC-010 | Quản lý bàn. |
| Restaurant | `POST /api/v1/table-sessions/open` | UC-011 | Mở phiên bàn. |
| Restaurant | `POST /api/v1/table-sessions/close` | UC-012 | Đóng phiên bàn. |
| Order | `POST /api/v1/orders/items` | UC-013 | Chuẩn bị đơn. |
| Order | `POST /api/v1/orders/quote` | UC-014 | Chốt snapshot và báo giá. |
| Order | `POST /api/v1/orders/{id}/requote` | UC-015 | Chỉnh sửa và báo giá lại. |
| Order | `POST /api/v1/orders/{id}/cancel` | UC-016 | Hủy đơn chưa thu tiền. |
| Order | `GET /api/v1/orders/{id}` | UC-017 | Theo dõi đơn. |
| Order | `POST /api/v1/orders/{id}/kitchen` | UC-018 | Cập nhật công việc bếp. |
| Inventory | `POST /api/v1/ingredients`, `POST /api/v1/warehouses` | UC-019, UC-020 | Quản lý nguyên liệu và kho. |
| Inventory | `POST /api/v1/recipes` | UC-021 | Quản lý BOM. |
| Inventory | `POST /api/v1/receipts` | UC-022 | Nhận hàng và ghi nguồn. |
| Inventory | `POST /api/v1/stock-issues` | UC-023 | Xuất và lấy nguyên liệu. |
| Inventory | `POST /api/v1/stocktakes` | UC-024 | Kiểm kê và chốt sổ. |
| Inventory | `POST /api/v1/stock-adjustments` | UC-025 | Điều chỉnh sai lệch. |
| Inventory | `GET /api/v1/stock` | UC-026 | Tra cứu tồn. |
| Inventory | `POST /api/v1/holds` | UC-027 | Giữ nguyên liệu. |
| Inventory | `POST /api/v1/holds/{id}/consume`, `POST /api/v1/holds/{id}/release` | UC-028 | Chốt hoặc giải phóng hold. |
| Payment | `POST /api/v1/payments/attempts` | UC-029 | Tạo lần thử thu; body gồm `payment_method` và `provider` tùy chọn. |
| Payment | `POST /api/v1/payments/online` | UC-030 | Thanh toán trực tuyến; response gồm `provider` và `gateway_config_id` đã chọn. |
| Payment | `POST /api/v1/payments/cash` | UC-031 | Xác nhận tiền mặt. |
| Payment | `POST /api/v1/payments/results` | UC-032 | Ghi nhận kết quả có xác minh; payload gồm `provider`, `gateway_config_id` và chứng cứ riêng của provider. |
| Payment | `GET /api/v1/payments/transactions` | UC-033 | Tra cứu giao dịch và biên nhận. |
| Promotion | `POST/PATCH /api/v1/campaigns`, `POST/PATCH /api/v1/vouchers` | UC-034 | Quản lý chiến dịch và voucher. |
| Promotion | `POST /api/v1/promotions/apply` | UC-035 | Áp mã vào báo giá. |
| Promotion | `POST /api/v1/voucher-holds/{id}/consume`, `POST /api/v1/voucher-holds/{id}/release` | UC-036 | Chốt hoặc giải phóng lượt. |
| Promotion | `GET /api/v1/promotions/usage-report` | UC-037 | Báo cáo sử dụng ưu đãi. |
| Email | `POST /api/v1/email/send` | Không có UC nghiệp vụ | Nhận yêu cầu gửi email từ service khác. |

### 2.1. Payment gateway resolution

Payment chọn cấu hình active theo `payment_method`, `provider` (nếu có) và `priority`; sepay.vn là mặc định demo. Mỗi cấu hình gồm `gateway_config_id`, `provider`, `payment_method`, `supported_currency`, `webhook_secret_ref`, `priority` và `active`. Không trả secret trong API. Mọi attempt, result và sự kiện payment lưu `provider` cùng `gateway_config_id` để đối soát; chứng cứ webhook không dùng chung giữa provider.

### 2.2. Error envelope

```json
{
  "error": {
    "code": "HOLD_CONFLICT",
    "message": "Hold cannot be released after consumption.",
    "request_id": "0f8fad5b-d9cb-469f-a165-70867728950e",
    "details": {}
  }
}
```

Quy ước:

- `code` là mã máy ổn định, không chứa dữ liệu nhạy cảm.
- `message` an toàn để hiển thị; lỗi hệ thống không trả stack trace.
- `request_id` trùng `X-Request-ID` để correlate log và metric.
- `details` chỉ chứa trường được phép tiết lộ theo phạm vi người dùng.

## 3. Hợp đồng sự kiện

### 3.1. Envelope

```json
{
  "event_id": "UUID",
  "event_type": "PaymentSucceeded",
  "version": 1,
  "timestamp": "2026-11-22T10:00:00Z",
  "correlation_id": "UUID",
  "causation_id": "UUID",
  "producer": "payment-service",
  "payload": {}
}
```

- `event_id` là định danh idempotency của sự kiện.
- `version` cho phép consumer xử lý tương thích.
- `correlation_id` nối toàn bộ luồng nghiệp vụ; `causation_id` nối sự kiện gây ra sự kiện hiện tại.
- Consumer ghi `processed_events` trong cùng giao dịch với thay đổi nghiệp vụ; ack sau commit.

### 3.2. Topic và luồng

| Topic/Exchange | Producer | Consumer chính | Sự kiện |
| --- | --- | --- | --- |
| `order.events` | Order | Inventory, Promotion, Payment, Email | `OrderQuoteLocked`, `OrderConfirmed`, `OrderCancelled` |
| `inventory.events` | Inventory | Order, Payment, Email | `StockReserved`, `StockConsumed`, `StockHoldReleased`, `StockReconciled` |
| `payment.events` | Payment | Order, Inventory, Promotion, Email | `PaymentEvidenceReceived`, `PaymentSucceeded`, `PaymentFailed`, `PaymentReconciliationRequired`; payload có `provider` và `gateway_config_id` |
| `promotion.events` | Promotion | Order, Payment, Email | `VoucherReserved`, `VoucherConsumed`, `VoucherHoldReleased` |
| `email.events` | Email | Không có nghiệp vụ | `EmailSent`, `EmailDeliveryFailed` |
| `dlq.events` | Broker/consumer | Operator đối soát | Sự kiện vượt retry |

### 3.3. Retry, DLQ và đối soát

- Retry theo backoff có jitter; giới hạn số lần thử và tổng thời gian.
- Sự kiện vượt ngưỡng retry vào DLQ kèm lý do và số lần thử.
- Không tự phát lại DLQ khi tiền chưa rõ; phải đối soát theo BR-009.
- Outbox được quét và publish lại; dedup chặn tác động kép.

## 4. RBAC: Role → Bitmask

Bảng tra cứu `user_role` có đúng hai trường:

| Trường | Kiểu | Ý nghĩa |
| --- | --- | --- |
| `role_name` | `VARCHAR(50) <<PK>>` | Tên vai trò công việc. |
| `role_bitmask` | `INTEGER` | Bitmask quyền tương ứng. |

`users.role_name : VARCHAR(50) <<FK>>` trỏ tới `user_role.role_name`. Không lưu bitmask trực tiếp trên `users`. Khi cần kiểm tra quyền, service đọc bitmask từ bảng tra cứu hoặc từ claims được User Auth phát ra trong phiên.

| Vai trò | Bitmask baseline | Quyền tiêu biểu |
| --- | --- | --- |
| `CUSTOMER` | `0` | Khách tự phục vụ theo phiên xác thực và ownership; không có quyền nghiệp vụ nội bộ. |
| `CASHIER` | `USER_READ + ORDER_CREATE + ORDER_PROCESS + PAYMENT_MAN` | Bàn, đơn, thu tiền mặt. |
| `MANAGER` | `USER_READ + MENU_MANAGE + INVENTORY_MAN + PAYMENT_MAN + PROMO_MANAGE` | Vận hành nhà hàng, kho, ưu đãi. |
| `MARKETING` | `USER_READ + PROMO_MANAGE` | Chiến dịch, voucher, báo cáo ưu đãi. |
| `ORDER_MANAGER` | `USER_READ + ORDER_PROCESS + INVENTORY_MAN` | Công việc bếp và lấy nguyên liệu. |
| `IT_ADMIN` | `USER_READ + USER_WRITE + MENU_MANAGE` | Quản trị tài khoản, cấu hình hệ thống; không phải actor chính của UC-008/UC-009. |

Bitmask trên là ánh xạ baseline thiết kế cho phạm vi đồ án; không thay đổi mã vai trò khi mở rộng quyền.

### 4.1. UC/Endpoint → Permission

| UC | Permission tối thiểu | Phạm vi bổ sung |
| --- | --- | --- |
| UC-001 | Không yêu cầu | Không tự cấp quyền nghiệp vụ. |
| UC-002, UC-003, UC-004 | Phiên hợp lệ | Chủ thể của hồ sơ. |
| UC-005, UC-006 | `USER_WRITE` | Không tự nâng quyền; ghi audit. |
| UC-007 | Không yêu cầu hoặc phiên hợp lệ | Theo chính sách công bố thực đơn. |
| UC-008, UC-009 | `MENU_MANAGE` | ACT-03/Quản lý; chi nhánh được phép. |
| UC-010–UC-012 | `ORDER_CREATE` | ACT-02/Thu ngân; chi nhánh/phạm vi bàn. |
| UC-013–UC-017 | Phiên hợp lệ + ownership | Khách tự phục vụ theo chủ đơn; nhân viên theo phạm vi phục vụ với quyền riêng. |
| UC-018 | `ORDER_PROCESS` | Chi nhánh bếp được phép. |
| UC-019–UC-026 | `INVENTORY_MAN` | Kho được phép. |
| UC-027, UC-028 | `ORDER_CREATE` hoặc `INVENTORY_MAN` | Theo ranh giới service gọi. |
| UC-029, UC-030, UC-033 | Phiên hợp lệ + ownership | Khách tự phục vụ theo chủ đơn; thu ngân hỗ trợ theo phạm vi. |
| UC-031, UC-032 | `PAYMENT_MAN` | Thu ngân hoặc cổng được xác minh. |
| UC-034, UC-037 | `PROMO_MANAGE` | ACT-04/Marketing; chiến dịch được phép. |
| UC-035, UC-036 | Phiên hợp lệ + ownership | Checkout hiện tại. |

## 5. Cookie, phiên và truyền tải

- Cookie HttpOnly/Secure/SameSite là cơ chế xác thực duy nhất được mô tả cho người dùng và cho luồng service nội bộ đã xác thực. Không dùng Bearer trong thiết kế này.
- Refresh rotation: mỗi lần refresh phát cookie phiên mới và vô hiệu phiên cũ; phát hiện dùng lại thì thu hồi cả chuỗi phiên.
- Phiên lưu trong DB với `last_seen` cho sliding inactivity và `revoked_at` cho thu hồi ngay. Không hoạt động quá 5 phút thì hết hạn; refresh có hiệu lực 60 ngày.
- Mọi service kiểm tra trạng thái phiên, phạm vi và quyền cần thiết trước khi thực hiện thao tác. Không trả giá trị cookie hoặc credential trong response.
- Thu hồi vai trò có hiệu lực trên phiên hiện tại theo UC-006; không chỉ ẩn chức năng trên giao diện.

## 6. Bảo vệ API và dữ liệu

| Cơ chế | Thiết kế |
| --- | --- |
| CORS | Danh sách origin được phê duyệt; không dùng wildcard cho request có credential. |
| Rate limit | Giới hạn theo IP và tài khoản cho đăng nhập, refresh, thanh toán và gửi email. |
| Webhook HMAC | Chữ ký HMAC trên raw body và timestamp theo cấu hình của từng provider; sepay.vn là provider demo mặc định. Chống replay theo provider, timestamp và định danh kết quả. |
| Concurrency locking | Optimistic lock theo `version` cho quote, hold và tồn; pessimistic/atomic update cho reserve và consume. |
| Input validation | Pydantic schema cho mọi request; từ chối field không xác định. |
| Secret handling | Secret chỉ nằm ở secret store/biến môi trường; không log token, mật khẩu hay payload nhạy cảm. |
| Audit | Ghi người thao tác, thời điểm, đối tượng và lý do cho UC-005, UC-006, UC-025, UC-031, UC-032. |
| Non-disclosure | Tài nguyên ngoài phạm vi trả `404`/`403` theo chính sách, không tiết lộ dữ liệu của người khác. |

## 7. Liên kết

- [Kiến trúc](ARCHITECTURE.md)
- [Triển khai và giám sát](DEPLOYMENT_MONITORING.md)
- [Kế hoạch kiểm thử](TEST_PLAN.md)
- [Runbook demo](DEMO_RUNBOOK.md)
