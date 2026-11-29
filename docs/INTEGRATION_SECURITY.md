# Tích hợp và bảo mật — SOA_FINAL

## 1. Phạm vi

Tài liệu định nghĩa hợp đồng REST, hợp đồng sự kiện và chính sách bảo mật ở mức thiết kế cho toàn bộ **44 Use Case (`UC-001`–`UC-005`, `UC-007`–`UC-045`, lược bỏ `UC-006`)** trên sáu service nghiệp vụ.

## 2. REST API catalog

Quy ước chung:

- Prefix phiên bản thống nhất: `/api/v1` cho tất cả sáu service.
- Định danh tài nguyên là UUID dạng chuỗi.
- Request và response dùng JSON; thời gian dùng ISO-8601 UTC.
- Thao tác cập nhật một phần dùng `PATCH`; tạo mới dùng `POST`; xóa mềm dùng `DELETE`.
- Idempotency key gửi ở header `Idempotency-Key` cho thao tác tạo attempt, thanh toán gộp phiên bàn, giữ hold, nhận hàng PO và chốt kết quả.
- Correlation ID gửi ở header `X-Request-ID` và lan truyền qua log, event và metric.

| Service | Endpoint | UC | Mục đích |
| --- | --- | --- | --- |
| User Auth | `POST /api/v1/auth/register` | *(Lược bỏ)* | Endpoint backend dự phòng (khách hàng dùng phiên QR bàn ẩn danh, không đăng ký tài khoản). |
| User Auth | `POST /api/v1/auth/login` | UC-001 | Đăng nhập nhân sự và cấp phiên cookie HttpOnly. |
| User Auth | `POST /api/v1/auth/refresh` | UC-001, UC-002 | Xoay vòng refresh cookie và gia hạn phiên hợp lệ. |
| User Auth | `POST /api/v1/auth/logout` | UC-002 | Thu hồi phiên hiện tại qua `revoked_at` và xóa cookie. |
| User Auth | `GET /api/v1/users/me` | UC-003 | Xem hồ sơ tài khoản đang đăng nhập. |
| User Auth | `PUT /api/v1/users/me` | UC-003 | Khách hàng tự cập nhật hồ sơ (họ tên, SĐT, ngày sinh); trả `403` với nhân sự. |
| User Auth | `GET /api/v1/admin/permissions/catalog` | UC-005 | Danh mục 16-bit RBAC và vai trò mẫu. |
| User Auth | `GET /api/v1/admin/users` | UC-004 | Quản trị Hệ thống xem danh sách tài khoản nhân sự. |
| User Auth | `POST /api/v1/admin/users` | UC-004 | Quản trị Hệ thống tạo tài khoản nhân sự gắn chi nhánh. |
| User Auth | `PATCH /api/v1/admin/users/{userId}` | UC-004 | Quản trị Hệ thống sửa thông tin hoặc khóa/mở khóa tài khoản nhân sự. |
| User Auth | `DELETE /api/v1/admin/users/{userId}` | UC-004 | Quản trị Hệ thống xóa mềm tài khoản nhân sự (chặn tự xóa và xóa Quản trị Hệ thống cuối cùng). |
| User Auth | `POST /api/v1/admin/users/{userId}/role` | UC-005 | Gán hoặc thu hồi vai trò theo RBAC Bitmask 16-bit. |
| Restaurant | `GET /api/v1/restaurants` | UC-007 | Xem danh sách nhà hàng. |
| Restaurant | `GET /api/v1/restaurants/{restaurantId}` | UC-007 | Xem chi tiết nhà hàng. |
| Restaurant | `GET /api/v1/restaurants/{restaurantId}/menu?branch_id={branchId}` | UC-007 | Xem thực đơn công khai theo chi nhánh (kèm ảnh, nhãn nổi bật, phân khu, modifiers). |
| Restaurant | `GET /api/v1/branches` | UC-007 | Xem danh sách chi nhánh. |
| Restaurant | `GET /api/v1/branches/{branchId}` | UC-008 | Xem chi tiết chi nhánh. |
| Restaurant | `POST /api/v1/branches` | UC-008 | Quản trị Hệ thống tạo chi nhánh. |
| Restaurant | `PATCH /api/v1/branches/{branchId}` | UC-008 | Quản trị Hệ thống sửa hoặc bật/tắt chi nhánh. |
| Restaurant | `GET /api/v1/menu-items/{itemId}` | UC-007, UC-009 | Xem chi tiết món (gồm modifiers và hướng dẫn SOP). |
| Restaurant | `POST /api/v1/menu-items` | UC-009 | Quản trị Hệ thống tạo món, giá, nhãn nổi bật, phân khu bếp và SOP. |
| Restaurant | `PATCH /api/v1/menu-items/{itemId}` | UC-009 | Quản trị Hệ thống sửa món/giá/SOP; Quản lý bật/tắt trạng thái bán. |
| Restaurant | `GET /api/v1/branches/{branchId}/tables` | UC-010 | Xem danh sách bàn, khu vực bàn và trạng thái phiên theo chi nhánh. |
| Restaurant | `POST /api/v1/tables` | UC-010 | Quản trị Hệ thống (`MENU_MANAGE`) tạo bàn, khu vực bàn (`area_name`) và mã QR. |
| Restaurant | `PATCH /api/v1/tables/{tableId}` | UC-010 | Quản trị Hệ thống (`MENU_MANAGE`) sửa cấu trúc bàn/mã QR; Nhân viên phục vụ (`ORDER_CREATE`) cập nhật trạng thái vận hành/đặt bàn `RESERVED`. |
| Restaurant | `PATCH /api/v1/branches/{branchId}/table-areas` | UC-010 | Quản trị Hệ thống (`MENU_MANAGE`) đổi tên đồng loạt khu vực bàn trong chi nhánh. |
| Restaurant | `POST /api/v1/table-sessions/open` | UC-011 | Mở phiên bàn, sinh `qr_token` chống IDOR và khởi tạo `round_count`. |
| Restaurant | `POST /api/v1/table-sessions/close` | UC-012 | Đóng phiên bàn khi đủ điều kiện tất toán và bếp xong. |
| Restaurant | `POST /api/v1/reviews` | UC-042 | Khách hàng gửi đánh giá sao 1–5 kèm chủ đề và nhận xét. |
| Restaurant | `GET /api/v1/reviews?branch_id={branchId}&rating={star}` | UC-042 | Quản lý và Quản trị Hệ thống xem danh sách và thống kê đánh giá theo chi nhánh. |
| Restaurant | `POST /api/v1/service-calls` | UC-044 | Khách hàng tại phiên QR gửi yêu cầu phục vụ tại bàn. |
| Restaurant | `GET /api/v1/service-calls?branch_id={branchId}&resolved={bool}` | UC-044 | Nhân viên phục vụ xem danh sách yêu cầu phục vụ theo chi nhánh. |
| Restaurant | `PATCH /api/v1/service-calls/{callId}/resolve` | UC-044 | Nhân viên phục vụ đánh dấu đã xử lý yêu cầu phục vụ tại bàn. |
| Order | `POST /api/v1/orders/items` | UC-013 | Thêm dòng món vào đơn theo đợt (`round_number`), kèm modifier và ghi chú. |
| Order | `PATCH /api/v1/orders/items/{itemId}` | UC-013 | Sửa số lượng, modifier hoặc ghi chú dòng món khi đơn chưa khóa. |
| Order | `DELETE /api/v1/orders/items/{itemId}` | UC-013 | Xóa dòng món khỏi đơn chưa khóa. |
| Order | `POST /api/v1/orders/quote` | UC-014 | Chốt snapshot món/giá và lập báo giá có phiên bản. |
| Order | `POST /api/v1/orders/{orderId}/requote` | UC-015 | Chỉnh sửa đơn chưa khóa và báo giá lại kèm thay thế hold an toàn. |
| Order | `PATCH /api/v1/orders/{orderId}` | UC-015 | Cập nhật thông tin đơn khi chưa khóa thanh toán. |
| Order | `POST /api/v1/orders/{orderId}/cancel` | UC-016 | Hủy đơn chưa thu tiền và yêu cầu giải phóng hold chưa tiêu thụ. |
| Order | `GET /api/v1/orders/{orderId}` | UC-017 | Xem chi tiết đơn, đợt gọi món và trạng thái tiền/tồn. |
| Order | `GET /api/v1/orders?user_id={userId}&session_id={sessionId}&status={status}` | UC-017 | Lọc đơn theo người dùng, phiên bàn hoặc trạng thái. |
| Order | `GET /api/v1/orders/kitchen?branch_id={branchId}&station={station}` | UC-018 | Bếp KDS lấy danh sách đơn cần chế biến lọc theo chi nhánh và phân khu (`HOT_POT`, `COLD_PREP`, `BAR`). |
| Order | `PATCH /api/v1/orders/{orderId}/lines/{lineIndex}/ready` | UC-018 | Bếp KDS đánh dấu hoàn thành từng dòng món (`is_ready`). |
| Order | `POST /api/v1/orders/{orderId}/serve` | UC-018 | Chuyển đơn sang `SERVED` và phát thông báo sẵn sàng phục vụ. |
| Order | `POST /api/v1/orders/{orderId}/complete` | UC-018 | Nhân viên phục vụ xác nhận hoàn tất đơn (`COMPLETED`). |
| Inventory | `POST /api/v1/ingredients` | UC-019 | Tạo nguyên liệu (nhóm hàng, `min_threshold`, `opened_shelf_life_hours`), gán kho mặc định, ràng buộc HSD khi `physical > 0`. |
| Inventory | `PATCH /api/v1/ingredients/{ingredientId}` | UC-019 | Cập nhật thông tin nguyên liệu và ngưỡng tồn thấp. |
| Inventory | `GET /api/v1/warehouses/default?branch_id={branchId}` | UC-020 | Lấy kho mặc định chi nhánh (1 chi nhánh = 1 kho mặc định). |
| Inventory | `POST /api/v1/warehouses` | UC-020 | Khai báo kho chi nhánh. |
| Inventory | `POST /api/v1/recipes` | UC-021 | Thiết lập hoặc tạo phiên bản mới cho định mức BOM món. |
| Inventory | `GET /api/v1/recipes?menu_item_id={menuItemId}` | UC-021 | Xem định mức BOM theo món. |
| Inventory | `POST /api/v1/receipts` | UC-022 | Ghi nhận phiếu nhập hàng trực tiếp kèm nguồn, lô và HSD. |
| Inventory | `POST /api/v1/stock-issues` | UC-023 | Tạo phiếu xuất kho hoặc ghi nhận lấy nguyên liệu. |
| Inventory | `POST /api/v1/stock-issues/{issueId}/confirm` | UC-023 | Xác nhận thực xuất/lấy nguyên liệu không trừ tồn hai lần. |
| Inventory | `GET /api/v1/stocktakes?branch_id={branchId}` | UC-024 | Xem lịch sử biên bản kiểm kê và chốt sổ cuối ngày. |
| Inventory | `POST /api/v1/stocktakes` | UC-024 | Tạo phiếu kiểm kê theo mốc sổ sách. |
| Inventory | `POST /api/v1/stocktakes/{stockTakeId}/counts` | UC-024 | Ghi số lượng thực đếm kiểm kê. |
| Inventory | `POST /api/v1/stocktakes/{stockTakeId}/close` | UC-024 | Chốt sổ cuối ngày, giảm physical stock và lưu lịch sử kiểm kê. |
| Inventory | `POST /api/v1/stock-adjustments` | UC-025 | Lập và áp dụng điều chỉnh sai lệch tồn đã duyệt. |
| Inventory | `GET /api/v1/stock?branch_id={branchId}&q={keyword}&low_stock_only={bool}` | UC-026 | Tra cứu tồn vật lý, đang giữ, khả dụng và lọc cảnh báo tồn thấp (`available <= min_threshold`). |
| Inventory | `POST /api/v1/holds` | UC-027 | Giữ nguyên liệu theo BOM nguyên tử, có TTL và chống trùng. |
| Inventory | `POST /api/v1/holds/{holdId}/consume` | UC-028 | Tiêu thụ hold sau khi thanh toán thành công đáng tin cậy. |
| Inventory | `POST /api/v1/holds/{holdId}/release` | UC-028 | Giải phóng hold chưa tiêu thụ khi thanh toán thất bại hoặc hủy đơn. |
| Inventory | `PATCH /api/v1/ingredients/{ingredientId}/price` | UC-038 | Quản trị Hệ thống điều chỉnh đơn giá NVL và ghi `IngredientPriceHistory`. |
| Inventory | `GET /api/v1/ingredients/prices?branch_id={branchId}` | UC-038 | Quản lý và Quản trị Hệ thống xem bảng giá NVL và lịch sử biến động giá. |
| Inventory | `PUT /api/v1/shelf-life/rules` | UC-039 | Quản trị Hệ thống cấu hình quy chuẩn Date NVL (`ShelfLifeRule`). |
| Inventory | `PUT /api/v1/shelf-life/prep-templates` | UC-039 | Quản trị Hệ thống tạo hoặc cập nhật mẫu bán thành phẩm sơ chế (`PrepTemplate`). |
| Inventory | `PUT /api/v1/shelf-life/label-config` | UC-039 | Quản trị Hệ thống cấu hình bố cục mẫu tem nhiệt (`LabelTemplateConfig`). |
| Inventory | `GET /api/v1/shelf-life/items?branch_id={branchId}&mode={mode}` | UC-039 | Tra cứu danh mục NVL/BTP và tem Date đang theo dõi. |
| Inventory | `POST /api/v1/shelf-life/labels` | UC-039 | Bếp KDS tạo và in tem Date (`RAW_OPENED` hoặc `PREP_BATCH`). |
| Inventory | `POST /api/v1/shelf-life/labels/{labelId}/report-disposal` | UC-039 | Bếp KDS báo hủy lô hết hạn (`ACTIVE` → `PENDING_DISPOSAL`). |
| Inventory | `POST /api/v1/shelf-life/labels/{labelId}/approve-disposal` | UC-039 | Quản lý duyệt hủy lô hết hạn (`PENDING_DISPOSAL` → `DISPOSED`), trừ physical stock và ghi ledger. |
| Inventory | `DELETE /api/v1/shelf-life/labels/{labelId}` | UC-039 | Quản trị Hệ thống hủy tem in nhầm có ghi audit. |
| Inventory | `POST /api/v1/waste-disposals` | UC-040 | Quản lý lập phiếu xuất hủy / hao hụt kho theo nhóm lý do. |
| Inventory | `GET /api/v1/suppliers` | UC-043 | Xem danh sách nhà cung cấp ký hợp đồng. |
| Inventory | `POST /api/v1/suppliers` | UC-043 | Tạo hoặc cập nhật hồ sơ nhà cung cấp. |
| Inventory | `GET /api/v1/purchase-orders?branch_id={branchId}&status={status}` | UC-043 | Xem danh sách đơn đặt hàng nhập kho theo chi nhánh và trạng thái. |
| Inventory | `POST /api/v1/purchase-orders` | UC-043 | Tạo đơn đặt hàng nhập kho (`PENDING`) kèm các dòng NVL và đơn giá thỏa thuận. |
| Inventory | `POST /api/v1/purchase-orders/{poId}/receive` | UC-043 | Xác nhận kiểm đếm nhận hàng PO (`PENDING` → `RECEIVED`), ghi phiếu nhập và tăng tồn. |
| Inventory | `POST /api/v1/purchase-orders/{poId}/cancel` | UC-043 | Hủy đơn đặt hàng PO đang chờ (`PENDING` → `CANCELLED`). |
| Payment | `POST /api/v1/payments/attempts` | UC-029 | Tạo lần thử thu đơn lẻ; body gồm `order_id`, `payment_method` và `provider` tùy chọn. |
| Payment | `POST /api/v1/payments/online` | UC-030 | Khởi tạo thanh toán trực tuyến qua cổng cấu hình (`sepay.vn` sinh VietQR và mã tham chiếu). |
| Payment | `POST /api/v1/payments/webhooks/sepay` | UC-030, UC-032 | Nhận webhook chuyển khoản `sepay.vn` xác thực `Authorization: Apikey <key>` (fail-closed). |
| Payment | `POST /api/v1/payments/cash` | UC-031 | Nhân viên phục vụ xác nhận thu tiền mặt tại quầy. |
| Payment | `POST /api/v1/payments/results` | UC-032 | Ghi nhận bằng chứng đối soát thủ công hoặc callback provider dùng HMAC và chốt kết quả cuối. |
| Payment | `GET /api/v1/payments/transactions?order_id={oid}&from={date}&to={date}&status={status}` | UC-033 | Tra cứu giao dịch theo đơn, khoảng ngày và trạng thái. |
| Payment | `GET /api/v1/payments/transactions/{attemptId}/receipt` | UC-033 | Xem biên nhận chi tiết của giao dịch đã `SUCCEEDED`. |
| Payment | `GET /api/v1/payments/reconciliation-history?from={date}&to={date}` | UC-032 | Xem lịch sử đối soát các giao dịch kết quả trễ/chưa rõ. |
| Payment | `POST /api/v1/payments/session-settlement` | UC-045 | Thanh toán gộp toàn bộ đợt đơn chưa thanh toán của một phiên bàn, tùy chọn `tip_amount >= 0` và `close_session`. |
| Payment | `GET /api/v1/payments/tips?branch_id={branchId}&from={date}&to={date}` | UC-045, UC-041 | Tra cứu sổ cái tiền tip tách biệt doanh thu phục vụ Quỹ Tip Pool. |
| Promotion | `POST /api/v1/campaigns` | UC-034 | Tạo chiến dịch ưu đãi. |
| Promotion | `PATCH /api/v1/campaigns/{campaignId}` | UC-034 | Cập nhật cấu hình chiến dịch. |
| Promotion | `GET /api/v1/campaigns/{campaignId}` | UC-034 | Xem chi tiết chiến dịch. |
| Promotion | `POST /api/v1/campaigns/{campaignId}/end` | UC-034 | Kết thúc chiến dịch ưu đãi. |
| Promotion | `POST /api/v1/vouchers` | UC-034 | Tạo mã voucher mới (kèm `is_public`, `branch_id`, `max_discount_amount`). |
| Promotion | `PATCH /api/v1/vouchers/{voucherId}` | UC-034 | Cập nhật hoặc bật/tắt mã voucher. |
| Promotion | `POST /api/v1/promotions/apply` | UC-035 | Áp mã ưu đãi vào báo giá (kiểm tra điều kiện, không giảm hai lần). |
| Promotion | `POST /api/v1/voucher-holds` | UC-036 | Giữ lượt voucher nguyên tử theo `quote_version`. |
| Promotion | `POST /api/v1/voucher-holds/{holdId}/consume` | UC-036 | Chốt tiêu thụ lượt voucher sau khi thanh toán thành công. |
| Promotion | `POST /api/v1/voucher-holds/{holdId}/release` | UC-036 | Giải phóng lượt voucher chưa tiêu thụ. |
| Promotion | `GET /api/v1/promotions/usage-report?campaign_ids={ids}&order_id={oid}&from={date}&to={date}` | UC-037 | Báo cáo số lượt `HELD`, `CONSUMED`, `RELEASED` và tổng giảm giá theo kỳ. |
| Promotion | `GET /api/v1/reports/revenue-cost-matrix?branch_id={branchId}&from={date}&to={date}` | UC-041 | Tầng báo cáo chỉ đọc tổng hợp Doanh thu thuần, giảm giá voucher, Giá vốn BOM, Lợi nhuận gộp và Quỹ Tip Pool theo ngày. |

> **Lưu ý định tuyến gateway:** Toàn bộ `/api/v1/admin/*` thuộc độc quyền `user-auth-service`; các thao tác quản trị chi nhánh và thực đơn của `restaurant-service` dùng trực tiếp `/api/v1/branches` và `/api/v1/menu-items` kèm kiểm tra quyền `MENU_MANAGE` để tránh xung đột định tuyến giữa các service.

### 2.1. Payment gateway resolution

Payment chọn cấu hình active theo `payment_method`, `provider` (khi được chỉ định) và `priority`; `sepay.vn` là mặc định demo. Mỗi cấu hình gồm `gateway_config_id`, `provider`, `payment_method`, `supported_currency`, `webhook_secret_ref`, `auth_scheme` (`API_KEY` cho `sepay.vn` hoặc `HMAC_SHA256` cho provider hỗ trợ chữ ký body), `priority` và `active`. Không trả secret trong API.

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
- Vi phạm ràng buộc duy nhất (email/SĐT/mã trùng) trả `409 Conflict`.

## 3. Hợp đồng sự kiện

### 3.1. Envelope

```json
{
  "event_id": "UUID",
  "event_type": "PaymentSucceeded",
  "version": 1,
  "timestamp": "2026-11-28T10:00:00Z",
  "correlation_id": "UUID",
  "causation_id": "UUID",
  "producer": "payment-service",
  "payload": {}
}
```

- `event_id` là định danh idempotency của sự kiện.
- Consumer ghi `processed_events` trong cùng giao dịch với thay đổi nghiệp vụ; ack sau commit.

### 3.2. Topic và luồng

| Topic / Exchange | Producer | Consumer chính | Sự kiện |
| --- | --- | --- | --- |
| `order.events` | Order | Inventory, Promotion, Payment, Restaurant | `OrderQuoteLocked`, `OrderConfirmed`, `OrderCancelled`, `OrderReady` |
| `inventory.events` | Inventory | Order, Payment | `StockReserved`, `StockConsumed`, `StockHoldReleased`, `StockReconciled` |
| `payment.events` | Payment | Order, Inventory, Promotion, Restaurant | `PaymentEvidenceReceived`, `PaymentSucceeded`, `PaymentFailed`, `PaymentReconciliationRequired` |
| `promotion.events` | Promotion | Order, Payment | `VoucherReserved`, `VoucherConsumed`, `VoucherHoldReleased` |
| `dlq.events` | Broker / Consumer | Operator đối soát | Sự kiện vượt ngưỡng retry |

### 3.3. Retry, DLQ và đối soát

- Retry theo backoff có jitter; giới hạn số lần thử và tổng thời gian.
- Sự kiện vượt ngưỡng retry vào DLQ kèm lý do và số lần thử.
- Không tự phát lại DLQ khi tiền chưa rõ; bắt buộc đối soát theo `BR-009`.

## 4. RBAC: Bitmask 16-bit và ánh xạ vai trò

Bảng tra cứu `user_role` lưu ánh xạ vai trò và `role_bitmask` theo chuẩn **RBAC Bitmask 16-bit (bits 0–15)**. `users.role_name : VARCHAR(50) <<FK>>` trỏ tới `user_role.role_name`. Kiểm tra quyền: `(role_bitmask & required_bit) == required_bit`.

### 4.1. Bảng cờ quyền 16-bit chuẩn hóa

| Bit | Giá trị | Mã quyền | Mô tả phạm vi |
| :---: | :---: | :--- | :--- |
| `1 << 0` | `1` | `USER_READ` | Đọc hồ sơ tài khoản cá nhân và danh mục cơ bản. |
| `1 << 1` | `2` | `USER_WRITE` | Tạo, sửa, khóa, xóa mềm tài khoản nhân sự và gán vai trò. |
| `1 << 2` | `4` | `MENU_MANAGE` | Quản lý chi nhánh, danh mục, món, giá, nhãn nổi bật và SOP. |
| `1 << 3` | `8` | `ORDER_CREATE` | Quản lý bàn/khu vực, mở/đóng phiên, tạo đơn và xử lý yêu cầu bàn. |
| `1 << 4` | `16` | `ORDER_PROCESS` | Xử lý đơn trên KDS theo phân khu, tick dòng món và in tem Date bếp. |
| `1 << 5` | `32` | `INVENTORY_MAN` | Quản lý nguyên liệu, kho mặc định, BOM, nhập/xuất, kiểm kê, duyệt hủy Date và xuất hủy. |
| `1 << 6` | `64` | `PAYMENT_MAN` | Xác nhận thu tiền mặt, thanh toán gộp phiên bàn và đối soát giao dịch. |
| `1 << 7` | `128` | `PROMO_MANAGE` | Quản lý chiến dịch, voucher và xem báo cáo sử dụng ưu đãi. |
| `1 << 8` | `256` | `INVENTORY_PRICE_WRITE` | Điều chỉnh đơn giá nguyên vật liệu và ghi lịch sử giá (`UC-038`). |
| `1 << 9` | `512` | `SHELF_LIFE_CONFIG` | Cấu hình quy chuẩn Date, mẫu BTP sơ chế, mẫu tem nhiệt và hủy tem lỗi (`UC-039`). |
| `1 << 10` | `1024` | `REPORT_VIEW` | Xem Báo cáo Doanh thu, Ma trận Giá vốn, Quỹ Tip Pool (`UC-041`) và đánh giá khách hàng (`UC-042`). |
| `1 << 11` | `2048` | `SUPPLIER_MANAGE` | Quản lý nhà cung cấp và đơn đặt hàng nhập kho PO (`UC-043`). |
| `12–15` | — | *(Dự phòng)* | Dành cho mở rộng phân quyền tương lai. |

### 4.2. Ánh xạ vai trò mẫu (`user_role`)

| Vai trò | Tác nhân tương ứng | Bitmask 16-bit | Quyền tiêu biểu |
| --- | --- | :---: | --- |
| `CUSTOMER` | Khách hàng (`ACT-01`) | `1` (`USER_READ`) | Gọi món qua phiên QR bàn ẩn danh, xem thực đơn, gửi yêu cầu bàn (`UC-044`), thanh toán kèm tip (`UC-045`) và gửi đánh giá (`UC-042`). |
| `WAITER_CASHIER` | Nhân viên phục vụ (`ACT-02`) | `73` (`1\|8\|64`) | Vận hành sơ đồ bàn (xem sơ đồ, trạng thái đặt bàn), mở/đóng phiên bàn, xử lý yêu cầu bàn (`UC-044`), hỗ trợ đơn, thu tiền mặt và tất toán gộp phiên bàn (`UC-010`–`UC-017`, `UC-031`, `UC-045`). |
| `KITCHEN_KDS` | Nhân viên bếp (`ACT-06`) | `17` (`1\|16`) | Xử lý đơn trên màn hình TV KDS chung cho cả Bếp và Bar (`UC-018`), lấy nguyên liệu (`UC-023`), in tem Date và báo hủy lô hết hạn (`UC-039`). |
| `MARKETING` | Nhân viên marketing (`ACT-04`) | `129` (`1\|128`) | Quản lý chiến dịch, voucher công khai/riêng tư và xem báo cáo sử dụng ưu đãi (`UC-034`, `UC-037`). |
| `MANAGER` | Quản lý (`ACT-03`) | `3177` (`1\|8\|32\|64\|1024\|2048`) | Bật/tắt trạng thái bán món chi nhánh (`UC-009`), vận hành bàn/POS (`UC-010`–`UC-017`, `UC-031`, `UC-045`), quản lý kho/NVL/BOM/kiểm kê/duyệt hủy Date/xuất hủy (`UC-019`–`UC-026`, `UC-039`, `UC-040`), nhà cung cấp & PO (`UC-043`), xem bảng giá (`UC-038`), báo cáo & đánh giá (`UC-041`, `UC-042`). |
| `IT_ADMIN` | Quản trị Hệ thống (`ACT-05`) | `775` (`1\|2\|4\|256\|512`) | Quản trị nhân sự & phân quyền (`UC-004`, `UC-005`), chi nhánh mở rộng (`UC-008`), thực đơn & SOP (`UC-009`), cấu hình bàn & khu vực bàn (`UC-010`), điều chỉnh bảng giá NVL (`UC-038`), cấu hình quy chuẩn Date/BTP/mẫu tem & hủy tem lỗi (`UC-039`). |

### 4.3. UC / Endpoint → Permission

| UC | Permission tối thiểu | Phạm vi bổ sung |
| --- | --- | --- |
| UC-001 | Công khai | Đăng nhập nhân sự (`ACT-02`–`ACT-06`); chịu giới hạn rate limit theo IP và tài khoản. |
| UC-002, UC-003 | Phiên hợp lệ + `USER_READ` | Đăng xuất và đọc hồ sơ tài khoản nhân sự (`403` nếu nhân sự gọi `PUT /users/me`). |
| UC-004, UC-005 | `USER_WRITE` (`ACT-05`) | Chặn tự xóa, chặn xóa Quản trị Hệ thống cuối cùng, chặn tự nâng quyền; ghi audit. |
| UC-007 | Không yêu cầu | Thực đơn công khai theo chi nhánh. |
| UC-008 | `MENU_MANAGE` (`ACT-05`) | *(Mở rộng sau)* Quản trị Hệ thống tạo/sửa/bật-tắt chi nhánh; mặc định vận hành 1 nhà hàng đơn lẻ. |
| UC-009 | `MENU_MANAGE` (`ACT-05`) / bật-tắt bán (`ACT-03`) | Quản trị Hệ thống quản lý món/giá/SOP; Quản lý chỉ bật/tắt trạng thái bán chi nhánh mình. |
| UC-010 | `ORDER_CREATE` (`ACT-02`) / `MENU_MANAGE` (`ACT-05`) | Phục vụ (`ORDER_CREATE`) xem sơ đồ và đổi trạng thái vận hành/đặt bàn theo `branch_id`; Quản trị Hệ thống (`MENU_MANAGE`) tạo/xóa/sửa cấu trúc bàn, tái tạo QR và đổi tên khu vực bàn. |
| UC-011, UC-012 | `ORDER_CREATE` (`ACT-02`) | Mở và đóng phiên phục vụ bàn theo phạm vi `branch_id`. |
| UC-013–UC-017 | Phiên bàn QR (`qr_token`) hoặc `ORDER_CREATE` | Khách gọi món theo phiên bàn hợp lệ; Nhân viên phục vụ hỗ trợ theo chi nhánh. |
| UC-018 | `ORDER_PROCESS` (`ACT-06`) | Bếp KDS lọc và xử lý đơn theo chi nhánh và phân khu. |
| UC-019–UC-026 | `INVENTORY_MAN` | Theo kho mặc định của chi nhánh được phép. |
| UC-027, UC-028 | Service-to-service | Order Service / Payment Service gọi giữ và chốt hold. |
| UC-029, UC-030, UC-033 | Phiên bàn / Ownership | Khách hàng hoặc Nhân viên phục vụ theo phạm vi đơn/phiên. |
| UC-031, UC-032 | `PAYMENT_MAN` hoặc webhook xác thực | Thu tiền mặt/đối soát yêu cầu `PAYMENT_MAN`; webhook xác thực `Apikey` fail-closed hoặc HMAC. |
| UC-034, UC-037 | `PROMO_MANAGE` (`ACT-04`) | Nhân viên marketing quản lý chiến dịch, voucher và xem báo cáo sử dụng ưu đãi. |
| UC-035, UC-036 | Phiên checkout hợp lệ | Áp mã và giữ lượt voucher theo quote. |
| UC-038 | `INVENTORY_PRICE_WRITE` (`ACT-05`) / `INVENTORY_MAN` đọc (`ACT-03`) | Quản trị Hệ thống sửa giá NVL; Quản lý xem bảng giá chỉ đọc. |
| UC-039 | `SHELF_LIFE_CONFIG` (`ACT-05`), `ORDER_PROCESS` in/báo hủy (`ACT-06`), `INVENTORY_MAN` duyệt hủy (`ACT-03`) | Tách bạch cấu hình, thao tác bếp và phê duyệt trừ tồn vật lý. |
| UC-040 | `INVENTORY_MAN` (`ACT-03`) | Quản lý lập phiếu xuất hủy NVL theo chi nhánh. |
| UC-041 | `REPORT_VIEW` (`ACT-03`, `ACT-05`) | Quản lý và Quản trị Hệ thống xem Báo cáo Doanh thu, Ma trận Giá vốn & Quỹ Tip Pool. |
| UC-042 | Công khai khi gửi (`ACT-01`) / `REPORT_VIEW` khi xem (`ACT-03`, `ACT-05`) | Khách gửi đánh giá tại `/api/v1/reviews`; Quản lý và Quản trị Hệ thống xem tổng hợp. |
| UC-043 | `SUPPLIER_MANAGE` (`ACT-03`, `ACT-05`) | Quản lý và Quản trị Hệ thống quản lý nhà cung cấp và đơn đặt hàng PO. |
| UC-044 | Phiên bàn QR (`ACT-01`) / `ORDER_CREATE` xử lý (`ACT-02`) | Khách gửi yêu cầu theo phiên QR hợp lệ; Nhân viên phục vụ tiếp nhận và đóng yêu cầu. |
| UC-045 | Phiên bàn QR (`ACT-01`) hoặc `PAYMENT_MAN` (`ACT-02`) | Tất toán gộp phiên bàn kèm tip; đóng phiên tự động yêu cầu kiểm tra đủ điều kiện `UC-012`. |

## 5. Cookie, phiên và truyền tải

- Cookie HttpOnly/Secure/SameSite là cơ chế xác thực duy nhất cho người dùng đăng nhập và giao tiếp nội bộ. Không dùng Bearer token trong `localStorage`.
- Refresh rotation: mỗi lần refresh tại `POST /api/v1/auth/refresh` phát cookie phiên mới và vô hiệu phiên cũ.
- Phiên lưu trong DB với `last_seen_at` cho sliding inactivity (5 phút không hoạt động) và `revoked_at` cho thu hồi ngay (khi logout, khóa hoặc xóa mềm tài khoản).
- Thay đổi vai trò tại `UC-005` có hiệu lực ngay trên các phiên hiện hành của người dùng.

## 6. Bảo vệ API và dữ liệu

| Cơ chế | Thiết kế |
| --- | --- |
| CORS | Danh sách origin được phê duyệt tường minh; cấm wildcard (`*`) cho request kèm credential/cookie. |
| Rate limit | Giới hạn theo IP và tài khoản cho đăng ký, đăng nhập, refresh và thanh toán. |
| Xác thực webhook | `sepay.vn` xác thực header `Authorization: Apikey <key>` bằng `hmac.compare_digest` theo chế độ **fail-closed** (từ chối mọi request khi khóa chưa cấu hình), đối chiếu `accountNumber` và chống replay theo `transaction_id`; các provider khác hỗ trợ chữ ký HMAC-SHA256 trên raw body và timestamp. |
| Concurrency locking | Khóa bi quan (`SELECT ... FOR UPDATE`) và optimistic lock theo `version` cho quote, stock hold, voucher hold, nhận hàng PO và chốt thanh toán. |
| Input validation | Schema validation chặt chẽ cho mọi request; từ chối field không xác định và số lượng/số tiền âm. |
| Secret handling | Secret, API key và thông tin tài khoản ngân hàng chỉ nạp từ secret store hoặc biến môi trường; cấm lưu khóa thật hoặc dữ liệu cá nhân trong repository. |
| Audit | Ghi người thao tác, thời điểm, đối tượng và lý do cho `UC-004`, `UC-005`, `UC-025`, `UC-031`, `UC-032`, `UC-038`, `UC-039`, `UC-040`, `UC-043`, `UC-045`. |
| Non-disclosure | Tài nguyên ngoài phạm vi quyền trả `404`/`403`, không tiết lộ dữ liệu người khác. |

## 7. Liên kết

- [Kiến trúc](ARCHITECTURE.md)
- [Triển khai và giám sát](DEPLOYMENT_MONITORING.md)
- [Kế hoạch kiểm thử](TEST_PLAN.md)
- [Runbook demo](DEMO_RUNBOOK.md)
