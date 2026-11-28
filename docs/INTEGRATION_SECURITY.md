# Tích hợp và bảo mật — SOA_FINAL

## 1. Phạm vi

Tài liệu định nghĩa hợp đồng REST, hợp đồng sự kiện và chính sách bảo mật ở mức thiết kế, đồng bộ hoàn toàn với 42 Use Case (`UC-001`–`UC-042`) và Frontend hiện tại.

## 2. REST API catalog

Quy ước chung:

- Prefix phiên bản: `/api/v1`.
- Định danh tài nguyên là UUID dạng chuỗi.
- Request và response dùng JSON; thời gian dùng ISO-8601 UTC.
- Idempotency key được gửi ở header `Idempotency-Key` cho thao tác tạo attempt, giữ hold và chốt kết quả.
- Correlation ID được gửi ở header `X-Request-ID` và lan truyền qua log, event và metric.

| Service | Endpoint | UC | Mục đích |
| --- | --- | --- | --- |
| User Auth | `POST /api/v1/auth/login` | UC-001 | Đăng nhập nhân sự và cấp phiên cookie. |
| User Auth | `POST /api/v1/auth/logout` | UC-002 | Thu hồi phiên hiện tại. |
| User Auth | `GET /api/v1/users/me` | UC-003 | Xem hồ sơ tài khoản đang đăng nhập (chỉ đọc). |
| User Auth | `PUT /api/v1/users/me` | UC-003 | Cập nhật hồ sơ cá nhân (khách hàng: họ tên, SĐT, ngày sinh). |
| User Auth | `GET /api/v1/admin/permissions/catalog` | UC-005 | Danh mục quyền cho gán vai trò. |
| User Auth | `POST /api/v1/admin/users` | UC-004 | Quản trị tạo tài khoản nhân sự. |
| User Auth | `PATCH /api/v1/admin/users/{userId}` | UC-004 | Quản trị sửa tài khoản nhân sự. |
| User Auth | `DELETE /api/v1/admin/users/{userId}` | UC-004 | Quản trị xóa mềm tài khoản nhân sự. |
| User Auth | `POST /api/v1/admin/users/{userId}/role` | UC-005 | Gán hoặc thu hồi vai trò theo RBAC Bitmask 8-bit. |
| Restaurant | `GET /api/v1/restaurants` | UC-007 | Xem danh sách nhà hàng. |
| Restaurant | `GET /api/v1/restaurants/{restaurantId}` | UC-007 | Xem chi tiết nhà hàng. |
| Restaurant | `GET /api/v1/restaurants/{restaurantId}/menu?branch_id={branchId}` | UC-007 | Xem thực đơn theo chi nhánh. |
| Restaurant | `GET /api/v1/branches` | UC-007 | Xem danh sách chi nhánh. |
| Restaurant | `GET /api/v1/branches/{branchId}` | UC-008 | Xem chi tiết chi nhánh. |
| Restaurant | `GET /api/v1/branches/{branchId}/tables` | UC-010 | Xem bàn theo chi nhánh. |
| Restaurant | `GET /api/v1/menus` | UC-007 | Xem thực đơn công khai. |
| Restaurant | `GET /api/v1/menu-items/{itemId}` | UC-007, UC-009 | Xem chi tiết món. |
| Restaurant | `POST /api/v1/admin/branches` | UC-008 | Quản trị tạo chi nhánh. |
| Restaurant | `PATCH /api/v1/admin/branches/{branchId}` | UC-008 | Quản trị sửa chi nhánh. |
| Restaurant | `POST /api/v1/admin/menu-items` | UC-009 | Quản trị tạo món/giá. |
| Restaurant | `PATCH /api/v1/admin/menu-items/{itemId}` | UC-009 | Quản trị sửa món/giá; Quản lý bật/tắt trạng thái bán. |
| Restaurant | `POST /api/v1/tables` | UC-010 | Tạo bàn và mã QR. |
| Restaurant | `PATCH /api/v1/tables/{tableId}` | UC-010 | Sửa bàn/mã QR. |
| Restaurant | `POST /api/v1/table-sessions/open` | UC-011 | Mở phiên bàn. |
| Restaurant | `POST /api/v1/table-sessions/close` | UC-012 | Đóng phiên bàn. |
| Restaurant | `POST /api/v1/reviews` | UC-042 | Khách hàng gửi đánh giá sao 1–5. |
| Restaurant | `GET /api/v1/reviews?branch_id={branchId}&rating={star}` | UC-042 | Quản lý / HTTT xem thống kê phản hồi theo chi nhánh. |
| Restaurant | `POST /api/v1/feedbacks` | UC-042 | Khách hàng gửi phản hồi. |
| Restaurant | `GET /api/v1/feedbacks` | UC-042 | Khách hàng xem phản hồi của mình. |
| Restaurant | `GET /api/v1/admin/feedbacks` | UC-042 | Quản lý / Quản trị HTTT xem phản hồi. |
| Order | `POST /api/v1/orders/items` | UC-013 | Chuẩn bị đơn (thêm/sửa/xóa dòng). |
| Order | `PATCH /api/v1/orders/items/{itemId}` | UC-013 | Sửa dòng đơn. |
| Order | `DELETE /api/v1/orders/items/{itemId}` | UC-013 | Xóa dòng đơn. |
| Order | `POST /api/v1/orders/quote` | UC-014 | Chốt snapshot và báo giá. |
| Order | `POST /api/v1/orders/{id}/requote` | UC-015 | Chỉnh sửa và báo giá lại. |
| Order | `PATCH /api/v1/orders/{orderId}` | UC-015 | Cập nhật đơn (chỉ khi chưa chốt). |
| Order | `POST /api/v1/orders/{id}/cancel` | UC-016 | Hủy đơn chưa thu tiền. |
| Order | `POST /api/v1/orders/{orderId}/cancel` | UC-016 | Hủy đơn chưa thu tiền (alias path param). |
| Order | `GET /api/v1/orders/{orderId}` | UC-017 | Theo dõi đơn (chi tiết). |
| Order | `GET /api/v1/orders?user_id={userId}&status={status}` | UC-017 | Lọc đơn theo người dùng/trạng thái. |
| Order | `POST /api/v1/orders/{orderId}/kitchen` | UC-018 | Bếp KDS tick xong từng món / hoàn tất phục vụ (`SERVED` → `COMPLETED`). |
| Order | `GET /api/v1/orders/kitchen?branch_id={branchId}` | UC-018 | Bếp KDS lấy danh sách đơn cần xử lý theo chi nhánh. |
| Order | `PATCH /api/v1/orders/{orderId}/lines/{lineIndex}/ready` | UC-018 | Bếp đánh dấu món sẵn sàng. |
| Order | `POST /api/v1/orders/{orderId}/serve` | UC-018 | Đánh dấu đã phục vụ (`SERVED`). |
| Order | `POST /api/v1/orders/{orderId}/complete` | UC-018 | Hoàn tất đơn (`COMPLETED`). |
| Inventory | `POST /api/v1/ingredients` | UC-019 | Tạo nguyên liệu, gán kho mặc định, ràng buộc HSD khi `physical > 0`. |
| Inventory | `PATCH /api/v1/ingredients` | UC-019 | Cập nhật nguyên liệu. |
| Inventory | `GET /api/v1/warehouses/default?branch_id={branchId}` | UC-020 | Lấy kho mặc định chi nhánh (1 chi nhánh = 1 kho mặc định). |
| Inventory | `POST /api/v1/warehouses` | UC-020 | Khai báo kho. |
| Inventory | `POST /api/v1/recipes` | UC-021 | Quản lý BOM. |
| Inventory | `GET /api/v1/recipes?menu_item_id={menuItemId}` | UC-021 | Xem BOM theo món. |
| Inventory | `POST /api/v1/receipts` | UC-022 | Nhận hàng và ghi nguồn. |
| Inventory | `POST /api/v1/stock-issues` | UC-023 | Xuất và lấy nguyên liệu. |
| Inventory | `POST /api/v1/stock-issues/{issueId}/confirm` | UC-023 | Xác nhận xuất kho (actual lines). |
| Inventory | `POST /api/v1/stocktakes` | UC-024 | Tạo phiếu kiểm kê. |
| Inventory | `POST /api/v1/stocktakes/{stockTakeId}/counts` | UC-024 | Ghi số lượng kiểm kê. |
| Inventory | `POST /api/v1/stocktakes/{stockTakeId}/close` | UC-024 | Chốt sổ cuối ngày. |
| Inventory | `POST /api/v1/stock-adjustments` | UC-025 | Điều chỉnh sai lệch (cần duyệt). |
| Inventory | `GET /api/v1/stock?branch_id={branchId}&q={keyword}` | UC-026 | Tra cứu tồn vật lý, đang giữ, khả dụng theo kho chi nhánh. |
| Inventory | `POST /api/v1/holds` | UC-027 | Giữ nguyên liệu theo BOM (reserve nguyên tử, TTL, chống trùng). |
| Inventory | `POST /api/v1/holds/{id}/consume` | UC-028 | Chốt hold sau khi tiền rõ. |
| Inventory | `POST /api/v1/holds/{id}/release` | UC-028 | Giải phóng hold chưa consume. |
| Inventory | `PATCH /api/v1/ingredients/{id}/price` | UC-038 | Quản trị HTTT điều chỉnh đơn giá NVL và lưu lịch sử giá. |
| Inventory | `GET /api/v1/ingredients/prices?branch_id={branchId}` | UC-038 | Xem bảng giá NVL theo chi nhánh. |
| Inventory | `PUT /api/v1/shelf-life/rules` | UC-039 | HTTT cấu hình quy chuẩn Date (`ShelfLifeRule`). |
| Inventory | `POST /api/v1/shelf-life/rules` | UC-039 | HTTT tạo quy chuẩn Date (`ShelfLifeRule`). |
| Inventory | `POST /api/v1/shelf-life/labels` | UC-039 | Bếp KDS in tem Date NVL/BTP (`ShelfLifeLabel`). |
| Inventory | `GET /api/v1/shelf-life/items?mode=NVL&#124;BTP` | UC-039 | Tra cứu mặt hàng cần in tem. |
| Inventory | `POST /api/v1/waste-disposals` | UC-040 | Quản lý lập phiếu xuất hủy / hao hụt kho. |
| Payment | `POST /api/v1/payments/attempts` | UC-029 | Tạo lần thử thu; body gồm `payment_method` và `provider` tùy chọn. |
| Payment | `POST /api/v1/payments/online` | UC-030 | Thanh toán trực tuyến; trả `provider` và `gateway_config_id`. |
| Payment | `POST /api/v1/payments/results?{gateway_params}` | UC-030 | Callback cổng thanh toán (sepay.vn webhook). |
| Payment | `POST /api/v1/payments/cash` | UC-031 | Nhân viên phục vụ xác nhận thu tiền mặt. |
| Payment | `POST /api/v1/payments/results` | UC-032 | Ghi nhận bằng chứng và xác nhận kết quả thanh toán. |
| Payment | `GET /api/v1/payments/transactions` | UC-033 | Tra cứu giao dịch và biên nhận. |
| Payment | `GET /api/v1/payments/transactions?order_id={oid}&from={date}&to={date}&status={status}` | UC-033 | Lọc giao dịch theo đơn/ngày/trạng thái. |
| Payment | `GET /api/v1/payments/transactions/{attemptId}/receipt` | UC-033 | Xem biên nhận chi tiết. |
| Payment | `GET /api/v1/payments/reconciliation-history` | UC-032 | Lịch sử đối soát tiền chưa rõ. |
| Payment | `GET /api/v1/payments/reconciliation-history?from={date}&to={date}` | UC-032 | Lịch sử đối soát tiền chưa rõ (có lọc ngày). |
| Promotion | `POST /api/v1/campaigns` | UC-034 | Tạo chiến dịch ưu đãi. |
| Promotion | `PATCH /api/v1/campaigns/{campaignId}` | UC-034 | Sửa chiến dịch. |
| Promotion | `GET /api/v1/campaigns/{campaignId}` | UC-034 | Xem chi tiết chiến dịch. |
| Promotion | `POST /api/v1/campaigns/{campaignId}/end` | UC-034 | Kết thúc chiến dịch. |
| Promotion | `POST/PATCH /api/v1/vouchers` | UC-034 | Quản lý voucher (tạo/sửa). |
| Promotion | `POST /api/v1/promotions/apply` | UC-035 | Áp mã vào báo giá (kiểm tra điều kiện, không áp dụng hai lần). |
| Promotion | `POST /api/v1/voucher-holds` | UC-036 | Giữ lượt voucher (không vượt hạn mức, cộng dồn theo ưu tiên). |
| Promotion | `POST /api/v1/voucher-holds/{id}/consume`, `POST /api/v1/voucher-holds/{id}/release` | UC-036 | Chốt hoặc giải phóng lượt voucher. |
| Promotion | `GET /api/v1/promotions/usage-report` | UC-037 | Báo cáo sử dụng ưu đãi (tổng quan). |
| Promotion | `GET /api/v1/promotions/usage-report?campaign_id={cid}&order_id={oid}` | UC-037 | Báo cáo sử dụng theo chiến dịch/đơn. |
| Promotion | `GET /api/v1/promotions/usage-report?campaign_ids={ids}&from={date}&to={date}` | UC-037 | Báo cáo sử dụng theo nhiều chiến dịch/khoảng ngày. |
| Promotion | `GET /api/v1/reports/revenue-cost-matrix` | UC-041 | Báo cáo Doanh thu & Ma trận Cost theo ngày. |
| Promotion | `GET /api/v1/reports/cogs-matrix` | UC-041 | Ma trận giá vốn (COGS) theo chi nhánh/ngày. |
| Promotion | `GET /api/v1/reports/cogs-matrix?branch_id={id}&from={from}&to={to}` | UC-041 | Ma trận giá vốn (COGS) theo chi nhánh/ngày (có lọc). |

### 2.1. Payment gateway resolution

Payment chọn cấu hình active theo `payment_method`, `provider` (nếu có) và `priority`; sepay.vn là mặc định demo. Mỗi cấu hình gồm `gateway_config_id`, `provider`, `payment_method`, `supported_currency`, `webhook_secret_ref`, `priority` và `active`. Không trả secret trong API.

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

- `code` là mã máy ổn định, không chứa dữ liệu nhạy cảm.
- `message` an toàn để hiển thị; lỗi hệ thống không trả stack trace.
- `request_id` trùng `X-Request-ID` để correlate log và metric.

## 3. Hợp đồng sự kiện

### 3.1. Envelope

```json
{
  "event_id": "UUID",
  "event_type": "PaymentSucceeded",
  "version": 1,
  "timestamp": "2026-11-26T10:00:00Z",
  "correlation_id": "UUID",
  "causation_id": "UUID",
  "producer": "payment-service",
  "payload": {}
}
```

- `event_id` là định danh idempotency của sự kiện.
- Consumer ghi `processed_events` trong cùng giao dịch với thay đổi nghiệp vụ; ack sau commit.

### 3.2. Topic và luồng

| Topic/Exchange | Producer | Consumer chính | Sự kiện |
| --- | --- | --- | --- |
| `order.events` | Order | Inventory, Promotion, Payment | `OrderQuoteLocked`, `OrderConfirmed`, `OrderCancelled` |
| `inventory.events` | Inventory | Order, Payment | `StockReserved`, `StockConsumed`, `StockHoldReleased`, `StockReconciled` |
| `payment.events` | Payment | Order, Inventory, Promotion | `PaymentEvidenceReceived`, `PaymentSucceeded`, `PaymentFailed`, `PaymentReconciliationRequired` |
| `promotion.events` | Promotion | Order, Payment | `VoucherReserved`, `VoucherConsumed`, `VoucherHoldReleased` |
| `dlq.events` | Broker/consumer | Operator đối soát | Sự kiện vượt retry |

### 3.3. Retry, DLQ và đối soát

- Retry theo backoff có jitter; giới hạn số lần thử và tổng thời gian.
- Sự kiện vượt ngưỡng retry vào DLQ kèm lý do và số lần thử.
- Không tự phát lại DLQ khi tiền chưa rõ; phải đối soát theo BR-009.

## 4. RBAC: Role → Bitmask

Bảng tra cứu `user_role` lưu ánh xạ vai trò và `role_bitmask` (RBAC Bitmask 8-bit). `users.role_name : VARCHAR(50) <<FK>>` trỏ tới `user_role.role_name`.

| Vai trò | Tác nhân tương ứng | Quyền tiêu biểu |
| --- | --- | --- |
| `CUSTOMER` | Khách hàng (`ACT-01`) | Khách gọi món qua phiên QR tại bàn, thanh toán và gửi đánh giá (`UC-042`); không cần đăng nhập. |
| `WAITER_CASHIER` | Nhân viên phục vụ (`ACT-02`) | Mở/đóng phiên bàn, quản lý bàn/QR, hỗ trợ gọi đơn, xác nhận thu tiền mặt (`UC-010`–`UC-017`, `UC-031`). |
| `MANAGER` | Quản lý (`ACT-03`) | Bật/tắt trạng thái bán món (`UC-009`), quản lý kho/NVL/BOM/kiểm kê/xuất hủy (`UC-019`–`UC-026`, `UC-040`), xem bảng giá (`UC-038`), ưu đãi (`UC-034`, `UC-037`), báo cáo & phản hồi (`UC-041`, `UC-042`). |
| `MARKETING` | Nhân viên marketing (`ACT-04`) | Chiến dịch, voucher, báo cáo sử dụng ưu đãi (`UC-034`, `UC-037`). |
| `KITCHEN_KDS` | Bếp (KDS) (`ACT-06`) | Xử lý đơn trên KDS (`UC-018`), lấy nguyên liệu (`UC-023`), tra cứu & in tem Date (`UC-039`). |
| `IT_ADMIN` | Quản trị HTTT (`ACT-05`) | Quản trị tài khoản nhân sự & phân quyền (`UC-005`, `UC-006`), quản lý chi nhánh (`UC-008`), thực đơn (`UC-009`), điều chỉnh bảng giá NVL (`UC-038`), cấu hình quy chuẩn Date (`UC-039`), xem tồn kho/ưu đãi/báo cáo/phản hồi. |
| `SERVICE_ORDER` | SYS-03 (Order Service) | Yêu cầu giữ chỗ, cung cấp bản chụp, đồng bộ trạng thái đơn & KDS (`UC-027`, `UC-028`, `UC-036`). |
| `SERVICE_INVENTORY` | SYS-04 (Inventory Service) | Giữ, giải phóng hoặc tiêu thụ nguyên liệu, lưu giá NVL, in tem Date và xuất hủy kho. |
| `SERVICE_PAYMENT` | SYS-05 (Payment Service) | Khởi tạo thu, xác minh kết quả, phát sự kiện (`UC-028`, `UC-032`, `UC-036`). |
| `SERVICE_PROMOTION` | SYS-06 (Promotion Service) | Tính giảm giá, giữ và chốt lượt ưu đãi, tổng hợp báo cáo. |
| `SERVICE_GATEWAY` | SYS-07 (Cổng thanh toán) | Trả kết quả xác minh theo cấu hình riêng. Hỗ trợ đối soát (`UC-032`). |
| `SERVICE_BROKER` | SYS-08 (Message Broker) | Chuyển và phát lại sự kiện. Không bảo đảm exactly-once nếu thiếu dedup. |

### 4.1. UC/Endpoint → Permission

| UC | Permission tối thiểu | Phạm vi bổ sung |
| --- | --- | --- |
| UC-002, UC-003, UC-004 | Phiên hợp lệ | Nhân sự đăng nhập; `UC-004` chỉ đọc hồ sơ của chính mình. |
| UC-005, UC-006 | `USER_WRITE` (`ACT-05`) | Chặn tự xóa, chặn xóa Quản trị HTTT cuối cùng, chặn tự nâng quyền; ghi audit. |
| UC-007 | Không yêu cầu | Công khai theo chi nhánh. |
| UC-008, UC-009 | `MENU_MANAGE` (`ACT-05`) / bật-tắt bán (`ACT-03`) | Quản trị HTTT quản lý chi nhánh & món/giá; Quản lý chỉ bật/tắt trạng thái bán. |
| UC-010–UC-012 | `ORDER_CREATE` (`ACT-02`) | Nhân viên phục vụ theo phạm vi chi nhánh. |
| UC-013–UC-017 | Phiên bàn QR hoặc `ORDER_CREATE` | Khách gọi món theo phiên bàn; Nhân viên phục vụ hỗ trợ theo chi nhánh. |
| UC-018 | `ORDER_PROCESS` (`ACT-06`) | Bếp KDS tại chi nhánh tương ứng. |
| UC-019–UC-026 | `INVENTORY_MAN` | Kho mặc định chi nhánh được phép. |
| UC-027, UC-028 | Service-to-service | SYS-03 (Order Service) / SYS-05 (Payment Service) gọi giữ và chốt hold. |
| UC-029, UC-030, UC-033 | Phiên bàn / Ownership | Khách hàng hoặc Nhân viên phục vụ theo phạm vi đơn. |
| UC-031, UC-032 | `PAYMENT_MAN` | Nhân viên phục vụ hoặc webhook cổng thanh toán hợp lệ (SYS-07). |
| UC-034, UC-037 | `PROMO_MANAGE` | Marketing, Quản lý hoặc Quản trị HTTT. |
| UC-035, UC-036 | Phiên checkout hợp lệ | Áp mã và giữ lượt voucher theo quote. |
| UC-038 | `INVENTORY_PRICE_WRITE` (`ACT-05`) / đọc (`ACT-03`) | Quản trị HTTT sửa giá NVL; Quản lý xem bảng giá. |
| UC-039 | `SHELF_LIFE_CONFIG` (`ACT-05`) / in tem (`ACT-06`) | HTTT cấu hình quy chuẩn Date; Bếp KDS in tem Date. |
| UC-040 | `INVENTORY_MAN` (`ACT-03`) | Quản lý lập phiếu xuất hủy NVL. |
| UC-041 | `REPORT_VIEW` (`ACT-03` / `ACT-05`) | Quản lý và Quản trị HTTT xem Ma trận Doanh thu & Cost. |
| UC-042 | Công khai khi gửi (`ACT-01`) / `REPORT_VIEW` khi xem (`ACT-03`, `ACT-05`) | Khách gửi đánh giá; Quản lý và HTTT xem tổng hợp. |

## 5. Cookie, phiên và truyền tải

- Cookie HttpOnly/Secure/SameSite là cơ chế xác thực duy nhất cho người dùng đăng nhập và dịch vụ nội bộ. Không dùng Bearer.
- Refresh rotation: mỗi lần refresh phát cookie phiên mới và vô hiệu phiên cũ.
- Phiên lưu trong DB với `last_seen_at` cho sliding inactivity (5 phút không hoạt động) và `revoked_at` cho thu hồi ngay (khi logout, khóa hoặc xóa mềm tài khoản).
- Thu hồi/thay đổi vai trò tại `UC-006` có hiệu lực trên phiên hiện tại ngay lập tức.

## 6. Bảo vệ API và dữ liệu

| Cơ chế | Thiết kế |
| --- | --- |
| CORS | Danh sách origin được phê duyệt; không dùng wildcard cho request có credential. |
| Rate limit | Giới hạn theo IP và tài khoản cho đăng nhập, refresh và thanh toán. |
| Webhook HMAC | Chữ ký HMAC trên raw body và timestamp theo từng provider (`sepay.vn` mặc định); chống replay. |
| Concurrency locking | Optimistic lock theo `version` cho quote, hold và tồn; atomic update cho reserve và consume. |
| Input validation | Pydantic schema cho mọi request; từ chối field không xác định. |
| Secret handling | Secret chỉ nằm ở secret store/biến môi trường; không log token, mật khẩu hay payload nhạy cảm. |
| Audit | Ghi người thao tác, thời điểm, đối tượng và lý do cho `UC-005`, `UC-006`, `UC-025`, `UC-031`, `UC-032`, `UC-038`, `UC-040`. |
| Non-disclosure | Tài nguyên ngoài phạm vi trả `404`/`403`, không tiết lộ dữ liệu người khác. |

## 7. Liên kết

- [Kiến trúc](ARCHITECTURE.md)
- [Triển khai và giám sát](DEPLOYMENT_MONITORING.md)
- [Kế hoạch kiểm thử](TEST_PLAN.md)
- [Runbook demo](DEMO_RUNBOOK.md)
