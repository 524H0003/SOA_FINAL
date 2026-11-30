# Tích hợp và bảo mật — SOA_FINAL

## 1. Phạm vi

Tài liệu định nghĩa hợp đồng REST, hợp đồng sự kiện và chính sách bảo mật ở mức thiết kế cho toàn bộ **44 Use Case (`UC-001`–`UC-044`)** trên sáu service nghiệp vụ. Media Service là service hạ tầng hỗ trợ `UC-006` và `UC-008`.

## 2. Danh mục REST API

Quy ước chung:

- Tiền tố phiên bản thống nhất: `/api/v1` cho sáu service nghiệp vụ và Media Service.
- Định danh tài nguyên là UUID dạng chuỗi.
- Yêu cầu và phản hồi dùng JSON; thời gian dùng ISO-8601 UTC.
- Thao tác cập nhật một phần dùng `PATCH`; tạo mới dùng `POST`; xóa mềm dùng `DELETE`.
- Khóa idempotency gửi ở header `Idempotency-Key` cho thao tác tạo attempt, thanh toán gộp phiên bàn, giữ chỗ, nhận hàng PO và chốt kết quả.
- Mã tương quan gửi ở header `X-Request-ID` và lan truyền qua log, sự kiện và số liệu.

| Dịch vụ | Endpoint | UC | Mục đích |
| --- | --- | --- | --- |
| User Auth | `POST /api/v1/auth/login` | UC-001 | Đăng nhập khách hàng hoặc nhân sự và cấp phiên cookie HttpOnly. |
| User Auth | `POST /api/v1/auth/refresh` | UC-001, UC-002 | Xoay vòng refresh cookie và gia hạn phiên hợp lệ. |
| User Auth | `POST /api/v1/auth/logout` | UC-002 | Thu hồi phiên hiện tại qua `revoked_at` và xóa cookie. |
| User Auth | `GET /api/v1/users/me` | UC-003 | Xem hồ sơ tài khoản đang đăng nhập. |
| User Auth | `PUT /api/v1/users/me` | UC-003 | Khách hàng tự cập nhật hồ sơ (họ tên, SĐT, ngày sinh); trả `403` với nhân sự. |
| User Auth | `GET /api/v1/admin/permissions/catalog` | UC-005 | Danh mục 16-bit RBAC và vai trò mẫu. |
| User Auth | `GET /api/v1/admin/users` | UC-004 | Quản trị HTTT xem danh sách tài khoản nhân sự. |
| User Auth | `POST /api/v1/admin/users` | UC-004 | Quản trị HTTT tạo tài khoản nhân sự gắn chi nhánh. |
| User Auth | `PATCH /api/v1/admin/users/{userId}` | UC-004 | Quản trị HTTT sửa thông tin hoặc khóa/mở khóa tài khoản nhân sự. |
| User Auth | `DELETE /api/v1/admin/users/{userId}` | UC-004 | Quản trị HTTT xóa mềm tài khoản nhân sự (chặn tự xóa và xóa HTTT cuối cùng). |
| User Auth | `POST /api/v1/admin/users/{userId}/role` | UC-005 | Gán hoặc thu hồi vai trò theo RBAC Bitmask 16-bit. |
| Media | `POST /api/v1/media/upload` | UC-008 | Quản trị HTTT tải ảnh lên MinIO qua Media Service; nhận `object_key` và `public_url`. Yêu cầu `MENU_MANAGE`, multipart, phần mở rộng `jpg`/`jpeg`/`png`/`webp`, tối đa 5MB. |
| Media | `DELETE /api/v1/media` | UC-008 | Quản trị HTTT xóa đối tượng ảnh theo `object_key`. Yêu cầu `MENU_MANAGE`. |
| Restaurant | `GET /api/v1/restaurants` | UC-006 | Xem danh sách nhà hàng. |
| Restaurant | `GET /api/v1/restaurants/{restaurantId}` | UC-006 | Xem chi tiết nhà hàng. |
| Restaurant | `GET /api/v1/restaurants/{restaurantId}/menu?branch_id={branchId}` | UC-006 | Xem thực đơn công khai theo chi nhánh (kèm ảnh, nhãn nổi bật, phân khu, modifiers). |
| Restaurant | `GET /api/v1/branches` | UC-006 | Xem danh sách chi nhánh. |
| Restaurant | `GET /api/v1/branches/{branchId}` | UC-007 | Xem chi tiết chi nhánh. |
| Restaurant | `POST /api/v1/branches` | UC-007 | Quản trị HTTT tạo chi nhánh. |
| Restaurant | `PATCH /api/v1/branches/{branchId}` | UC-007 | Quản trị HTTT sửa hoặc bật/tắt chi nhánh. |
| Restaurant | `GET /api/v1/menu-items/{itemId}` | UC-006, UC-008 | Xem chi tiết món (gồm modifiers và hướng dẫn SOP). |
| Restaurant | `POST /api/v1/menu-items` | UC-008 | Quản trị HTTT tạo món, giá, nhãn nổi bật, phân khu bếp và SOP. |
| Restaurant | `PATCH /api/v1/menu-items/{itemId}` | UC-008 | Quản trị HTTT sửa món/giá/SOP; Quản lý bật/tắt trạng thái bán. |
| Restaurant | `DELETE /api/v1/menu-items/{itemId}` | UC-008 | Quản trị HTTT xóa mềm món, tăng `version` và bảo toàn bản chụp báo giá đã khóa. |
| Restaurant | `GET /api/v1/branches/{branchId}/tables` | UC-009 | Xem danh sách bàn, khu vực bàn và trạng thái phiên theo chi nhánh. |
| Restaurant | `POST /api/v1/tables` | UC-009 | Tạo bàn, khu vực bàn (`area_name`) và mã QR. |
| Restaurant | `PATCH /api/v1/tables/{tableId}` | UC-009 | Sửa thông tin bàn, mã QR hoặc hủy trạng thái đặt bàn `RESERVED`. |
| Restaurant | `PATCH /api/v1/branches/{branchId}/table-areas` | UC-009 | Đổi tên đồng loạt khu vực bàn trong chi nhánh. |
| Restaurant | `POST /api/v1/table-sessions/open` | UC-010 | Mở phiên bàn, sinh `qr_token` chống IDOR và khởi tạo `round_count`. |
| Restaurant | `POST /api/v1/table-sessions/close` | UC-011 | Đóng phiên bàn khi đủ điều kiện tất toán và bếp xong. |
| Restaurant | `POST /api/v1/reviews` | UC-041 | Khách hàng gửi đánh giá sao 1–5 kèm chủ đề và nhận xét. |
| Restaurant | `GET /api/v1/reviews?branch_id={branchId}&rating={star}` | UC-041 | Quản lý và Quản trị HTTT xem danh sách và thống kê đánh giá theo chi nhánh. |
| Restaurant | `POST /api/v1/service-calls` | UC-043 | Khách hàng tại phiên QR gửi yêu cầu phục vụ tại bàn. |
| Restaurant | `GET /api/v1/service-calls?branch_id={branchId}&resolved={bool}` | UC-043 | Nhân viên phục vụ xem danh sách yêu cầu phục vụ theo chi nhánh. |
| Restaurant | `PATCH /api/v1/service-calls/{callId}/resolve` | UC-043 | Nhân viên phục vụ đánh dấu đã xử lý yêu cầu phục vụ tại bàn. |
| Order | `POST /api/v1/orders/items` | UC-012 | Thêm dòng món vào đơn theo đợt (`round_number`), kèm tùy chọn món và ghi chú. |
| Order | `PATCH /api/v1/orders/items/{itemId}` | UC-012 | Sửa số lượng, tùy chọn món hoặc ghi chú dòng món khi đơn chưa khóa. |
| Order | `DELETE /api/v1/orders/items/{itemId}` | UC-012 | Xóa dòng món khỏi đơn chưa khóa. |
| Order | `POST /api/v1/orders/quote` | UC-013 | Chốt bản chụp món/giá và lập báo giá có phiên bản. |
| Order | `POST /api/v1/orders/{orderId}/requote` | UC-014 | Chỉnh sửa đơn chưa khóa và báo giá lại kèm thay thế giữ chỗ an toàn. |
| Order | `PATCH /api/v1/orders/{orderId}` | UC-014 | Cập nhật thông tin đơn khi chưa khóa thanh toán. |
| Order | `POST /api/v1/orders/{orderId}/cancel` | UC-015 | Hủy đơn chưa thu tiền và yêu cầu giải phóng giữ chỗ chưa tiêu thụ. |
| Order | `GET /api/v1/orders/{orderId}` | UC-016 | Xem chi tiết đơn, đợt gọi món và trạng thái tiền/tồn. |
| Order | `GET /api/v1/orders?user_id={userId}&session_id={sessionId}&status={status}` | UC-016 | Lọc đơn theo người dùng, phiên bàn hoặc trạng thái. |
| Order | `GET /api/v1/orders/kitchen?branch_id={branchId}&station={station}` | UC-017 | Bếp KDS lấy danh sách đơn cần chế biến lọc theo chi nhánh và phân khu (`HOT_POT`, `COLD_PREP`, `BAR`). |
| Order | `PATCH /api/v1/orders/{orderId}/lines/{lineIndex}/ready` | UC-017 | Bếp KDS đánh dấu hoàn thành từng dòng món (`is_ready`). |
| Order | `POST /api/v1/orders/{orderId}/serve` | UC-017 | Chuyển đơn sang `SERVED` và phát thông báo sẵn sàng phục vụ. |
| Order | `POST /api/v1/orders/{orderId}/complete` | UC-017 | Nhân viên phục vụ xác nhận hoàn tất đơn (`COMPLETED`). |
| Inventory | `POST /api/v1/ingredients` | UC-018 | Tạo nguyên liệu (nhóm hàng, `min_threshold`, `opened_shelf_life_hours`), gán kho mặc định, ràng buộc HSD khi `physical > 0`. |
| Inventory | `PATCH /api/v1/ingredients/{ingredientId}` | UC-018 | Cập nhật thông tin nguyên liệu và ngưỡng tồn thấp. |
| Inventory | `GET /api/v1/warehouses/default?branch_id={branchId}` | UC-019 | Lấy kho mặc định chi nhánh (1 chi nhánh = 1 kho mặc định). |
| Inventory | `POST /api/v1/warehouses` | UC-019 | Khai báo kho chi nhánh. |
| Inventory | `POST /api/v1/recipes` | UC-020 | Thiết lập hoặc tạo phiên bản mới cho định mức BOM món. |
| Inventory | `GET /api/v1/recipes?menu_item_id={menuItemId}` | UC-020 | Xem định mức BOM theo món. |
| Inventory | `POST /api/v1/receipts` | UC-021 | Ghi nhận phiếu nhập hàng trực tiếp kèm nguồn, lô và HSD. |
| Inventory | `POST /api/v1/stock-issues` | UC-022 | Tạo phiếu xuất kho hoặc ghi nhận lấy nguyên liệu. |
| Inventory | `POST /api/v1/stock-issues/{issueId}/confirm` | UC-022 | Xác nhận thực xuất/lấy nguyên liệu không trừ tồn hai lần. |
| Inventory | `GET /api/v1/stocktakes?branch_id={branchId}` | UC-023 | Xem lịch sử biên bản kiểm kê và chốt sổ cuối ngày. |
| Inventory | `POST /api/v1/stocktakes` | UC-023 | Tạo phiếu kiểm kê theo mốc sổ sách. |
| Inventory | `POST /api/v1/stocktakes/{stockTakeId}/counts` | UC-023 | Ghi số lượng thực đếm kiểm kê. |
| Inventory | `POST /api/v1/stocktakes/{stockTakeId}/close` | UC-023 | Chốt sổ cuối ngày, giảm physical stock và lưu lịch sử kiểm kê. |
| Inventory | `POST /api/v1/stock-adjustments` | UC-024 | Lập và áp dụng điều chỉnh sai lệch tồn đã duyệt. |
| Inventory | `GET /api/v1/stock?branch_id={branchId}&q={keyword}&low_stock_only={bool}` | UC-025 | Tra cứu tồn vật lý, đang giữ, khả dụng và lọc cảnh báo tồn thấp (`available <= min_threshold`). |
| Inventory | `POST /api/v1/holds` | UC-026 | Giữ nguyên liệu theo BOM nguyên tử, có TTL và chống trùng. |
| Inventory | `POST /api/v1/holds/{holdId}/consume` | UC-027 | Tiêu thụ giữ chỗ sau khi thanh toán thành công đáng tin cậy. |
| Inventory | `POST /api/v1/holds/{holdId}/release` | UC-027 | Giải phóng giữ chỗ chưa tiêu thụ khi thanh toán thất bại hoặc hủy đơn. |
| Inventory | `PATCH /api/v1/ingredients/{ingredientId}/price` | UC-037 | Quản trị HTTT điều chỉnh đơn giá NVL và ghi `IngredientPriceHistory`. |
| Inventory | `GET /api/v1/ingredients/prices?branch_id={branchId}` | UC-037 | Quản lý và Quản trị HTTT xem bảng giá NVL và lịch sử biến động giá. |
| Inventory | `PUT /api/v1/shelf-life/rules` | UC-038 | Quản trị HTTT cấu hình quy chuẩn hạn sử dụng NVL (`ShelfLifeRule`). |
| Inventory | `PUT /api/v1/shelf-life/prep-templates` | UC-038 | Quản trị HTTT tạo hoặc cập nhật mẫu bán thành phẩm sơ chế (`PrepTemplate`). |
| Inventory | `PUT /api/v1/shelf-life/label-config` | UC-038 | Quản trị HTTT cấu hình bố cục mẫu tem nhiệt (`LabelTemplateConfig`). |
| Inventory | `GET /api/v1/shelf-life/items?branch_id={branchId}&mode={mode}` | UC-038 | Tra cứu danh mục NVL/BTP và tem hạn sử dụng đang theo dõi. |
| Inventory | `POST /api/v1/shelf-life/labels` | UC-038 | Bếp KDS tạo và in tem hạn sử dụng (`RAW_OPENED` hoặc `PREP_BATCH`). |
| Inventory | `POST /api/v1/shelf-life/labels/{labelId}/report-disposal` | UC-038 | Bếp KDS báo hủy lô hết hạn (`ACTIVE` → `PENDING_DISPOSAL`). |
| Inventory | `POST /api/v1/shelf-life/labels/{labelId}/approve-disposal` | UC-038 | Quản lý duyệt hủy lô hết hạn (`PENDING_DISPOSAL` → `DISPOSED`), trừ physical stock và ghi sổ cái. |
| Inventory | `DELETE /api/v1/shelf-life/labels/{labelId}` | UC-038 | Quản trị HTTT hủy tem in nhầm có ghi kiểm toán. |
| Inventory | `POST /api/v1/waste-disposals` | UC-039 | Quản lý lập phiếu xuất hủy / hao hụt kho theo nhóm lý do. |
| Inventory | `GET /api/v1/suppliers` | UC-042 | Xem danh sách nhà cung cấp ký hợp đồng. |
| Inventory | `POST /api/v1/suppliers` | UC-042 | Tạo hoặc cập nhật hồ sơ nhà cung cấp. |
| Inventory | `GET /api/v1/purchase-orders?branch_id={branchId}&status={status}` | UC-042 | Xem danh sách đơn đặt hàng nhập kho theo chi nhánh và trạng thái. |
| Inventory | `POST /api/v1/purchase-orders` | UC-042 | Tạo đơn đặt hàng nhập kho (`PENDING`) kèm các dòng NVL và đơn giá thỏa thuận. |
| Inventory | `POST /api/v1/purchase-orders/{poId}/receive` | UC-042 | Xác nhận kiểm đếm nhận hàng PO (`PENDING` → `RECEIVED`), ghi phiếu nhập và tăng tồn. |
| Inventory | `POST /api/v1/purchase-orders/{poId}/cancel` | UC-042 | Hủy đơn đặt hàng PO đang chờ (`PENDING` → `CANCELLED`). |
| Payment | `POST /api/v1/payments/attempts` | UC-028 | Tạo lần thử thu đơn lẻ; body gồm `order_id`, `payment_method` và `provider` tùy chọn. |
| Payment | `POST /api/v1/payments/online` | UC-029 | Khởi tạo thanh toán trực tuyến qua cổng cấu hình (`sepay.vn` sinh VietQR và mã tham chiếu). |
| Payment | `POST /api/v1/payments/webhooks/sepay` | UC-029, UC-031 | Nhận webhook chuyển khoản `sepay.vn` xác thực `Authorization: Apikey <key>` (từ chối mặc định). |
| Payment | `POST /api/v1/payments/cash` | UC-030 | Nhân viên phục vụ xác nhận thu tiền mặt tại quầy. |
| Payment | `POST /api/v1/payments/results` | UC-031 | Ghi nhận bằng chứng đối soát thủ công hoặc callback cổng thanh toán dùng HMAC và chốt kết quả cuối. |
| Payment | `GET /api/v1/payments/transactions?order_id={oid}&from={date}&to={date}&status={status}` | UC-032 | Tra cứu giao dịch theo đơn, khoảng ngày và trạng thái. |
| Payment | `GET /api/v1/payments/transactions/{attemptId}/receipt` | UC-032 | Xem biên nhận chi tiết của giao dịch đã `SUCCEEDED`. |
| Payment | `GET /api/v1/payments/reconciliation-history?from={date}&to={date}` | UC-031 | Xem lịch sử đối soát các giao dịch kết quả trễ/chưa rõ. |
| Payment | `POST /api/v1/payments/session-settlement` | UC-044 | Thanh toán gộp toàn bộ đợt đơn chưa thanh toán của một phiên bàn, tùy chọn `tip_amount >= 0` và `close_session`. |
| Payment | `GET /api/v1/payments/tips?branch_id={branchId}&from={date}&to={date}` | UC-044, UC-040 | Tra cứu sổ cái tiền tip tách biệt doanh thu phục vụ quỹ tiền tip. |
| Promotion | `POST /api/v1/campaigns` | UC-033 | Tạo chiến dịch ưu đãi. |
| Promotion | `PATCH /api/v1/campaigns/{campaignId}` | UC-033 | Cập nhật cấu hình chiến dịch. |
| Promotion | `GET /api/v1/campaigns/{campaignId}` | UC-033 | Xem chi tiết chiến dịch. |
| Promotion | `POST /api/v1/campaigns/{campaignId}/end` | UC-033 | Kết thúc chiến dịch ưu đãi. |
| Promotion | `POST /api/v1/vouchers` | UC-033 | Tạo mã ưu đãi mới (kèm `is_public`, `branch_id`, `max_discount_amount`). |
| Promotion | `PATCH /api/v1/vouchers/{voucherId}` | UC-033 | Cập nhật hoặc bật/tắt mã ưu đãi. |
| Promotion | `POST /api/v1/promotions/apply` | UC-034 | Áp mã ưu đãi vào báo giá (kiểm tra điều kiện, không giảm hai lần). |
| Promotion | `POST /api/v1/voucher-holds` | UC-035 | Giữ lượt mã ưu đãi nguyên tử theo `quote_version`. |
| Promotion | `POST /api/v1/voucher-holds/{holdId}/consume` | UC-035 | Chốt tiêu thụ lượt mã ưu đãi sau khi thanh toán thành công. |
| Promotion | `POST /api/v1/voucher-holds/{holdId}/release` | UC-035 | Giải phóng lượt mã ưu đãi chưa tiêu thụ. |
| Promotion | `GET /api/v1/promotions/usage-report?campaign_ids={ids}&order_id={oid}&from={date}&to={date}` | UC-036 | Báo cáo số lượt `HELD`, `CONSUMED`, `RELEASED` và tổng giảm giá theo kỳ. |
| Promotion | `GET /api/v1/reports/revenue-cost-matrix?branch_id={branchId}&from={date}&to={date}` | UC-040 | Tầng báo cáo chỉ đọc tổng hợp Doanh thu thuần, giảm giá mã ưu đãi, Giá vốn BOM, Lợi nhuận gộp và quỹ tiền tip theo ngày. |

> **Lưu ý định tuyến cổng:** Toàn bộ `/api/v1/admin/*` thuộc độc quyền `user-auth-service`; các thao tác quản trị chi nhánh và thực đơn của `restaurant-service` dùng trực tiếp `/api/v1/branches` và `/api/v1/menu-items` kèm kiểm tra quyền `MENU_MANAGE` để tránh xung đột định tuyến giữa các service. Media Service dùng `/api/v1/media` cho upload/xóa; Nginx định tuyến `/media/insecure/plain/s3://restaurant-media/{object_key}` tới Imgproxy để phân phối ảnh công khai. Restaurant lưu `image_key` và trả `image_url` được tạo từ khóa đó.

### 2.1. Xác định cổng thanh toán

Payment chọn cấu hình đang hoạt động theo `payment_method`, `provider` (khi được chỉ định) và `priority`; `sepay.vn` là mặc định demo. Mỗi cấu hình gồm `gateway_config_id`, `provider`, `payment_method`, `supported_currency`, `webhook_secret_ref`, `auth_scheme` (`API_KEY` cho `sepay.vn` hoặc `HMAC_SHA256` cho cổng thanh toán hỗ trợ chữ ký body), `priority` và `active`. Không trả secret trong API.

### 2.2. Bao lỗi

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
- `message` an toàn để hiển thị; lỗi hệ thống không trả dấu vết ngăn xếp.
- `request_id` trùng `X-Request-ID` để đối chiếu log và số liệu.
- Vi phạm ràng buộc duy nhất (email/SĐT/mã trùng) trả `409 Conflict`.

## 3. Hợp đồng sự kiện

### 3.1. Bao tin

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

- `event_id` là định danh tính idempotent của sự kiện.
- Bộ tiêu thụ ghi `processed_events` trong cùng giao dịch với thay đổi nghiệp vụ; xác nhận sau khi cam kết.

### 3.2. Chủ đề và luồng

| Chủ đề / Trao đổi | Nhà sản xuất | Bộ tiêu thụ chính | Sự kiện |
| --- | --- | --- | --- |
| `order.events` | Order | Inventory, Promotion, Payment, Restaurant | `OrderQuoteLocked`, `OrderConfirmed`, `OrderCancelled`, `OrderReady` |
| `inventory.events` | Inventory | Order, Payment | `StockReserved`, `StockConsumed`, `StockHoldReleased`, `StockReconciled` |
| `payment.events` | Payment | Order, Inventory, Promotion, Restaurant | `PaymentEvidenceReceived`, `PaymentPending`, `PaymentSucceeded`, `PaymentFailed`, `PaymentReconciliationRequired` |
| `promotion.events` | Promotion | Order, Payment | `VoucherReserved`, `VoucherConsumed`, `VoucherHoldReleased` |
| `dlq.events` | Bộ trung chuyển / Bộ tiêu thụ | Nhân viên đối soát | Sự kiện vượt ngưỡng thử lại |

### 3.3. Thử lại, DLQ và đối soát

- Thử lại theo lùi lại có nhiễu; giới hạn số lần thử và tổng thời gian.
- Sự kiện vượt ngưỡng thử lại vào DLQ kèm lý do và số lần thử.
- Không tự phát lại DLQ khi tiền chưa rõ; bắt buộc đối soát theo `BR-009`.

## 4. RBAC: Bitmask 16-bit và ánh xạ vai trò

Bảng tra cứu `user_role` lưu ánh xạ vai trò và `role_bitmask` theo chuẩn **RBAC Bitmask 16-bit (bits 0–15)**. `users.role_name : VARCHAR(50) <<FK>>` trỏ tới `user_role.role_name`. Kiểm tra quyền: `(role_bitmask & required_bit) == required_bit`.

### 4.1. Bảng cờ quyền 16-bit chuẩn hóa

| Bit | Giá trị | Mã quyền | Mô tả phạm vi |
| :---: | :---: | :--- | :--- |
| `1 << 0` | `1` | `USER_READ` | Đọc hồ sơ tài khoản cá nhân và danh mục cơ bản. |
| `1 << 1` | `2` | `USER_WRITE` | Tạo, sửa, khóa, xóa mềm tài khoản nhân sự và gán vai trò. |
| `1 << 2` | `4` | `MENU_MANAGE` | Quản lý chi nhánh, danh mục, món, giá, nhãn nổi bật, SOP và đối tượng ảnh thực đơn. |
| `1 << 3` | `8` | `ORDER_CREATE` | Quản lý bàn/khu vực, mở/đóng phiên, tạo đơn và xử lý yêu cầu bàn. |
| `1 << 4` | `16` | `ORDER_PROCESS` | Xử lý đơn trên KDS theo phân khu, đánh dấu dòng món và in tem hạn sử dụng tại bếp. |
| `1 << 5` | `32` | `INVENTORY_MAN` | Quản lý nguyên liệu, kho mặc định, BOM, nhập/xuất, kiểm kê, duyệt hủy hạn sử dụng và xuất hủy. |
| `1 << 6` | `64` | `PAYMENT_MAN` | Xác nhận thu tiền mặt, thanh toán gộp phiên bàn và đối soát giao dịch. |
| `1 << 7` | `128` | `PROMO_MANAGE` | Quản lý chiến dịch, mã ưu đãi và xem báo cáo sử dụng ưu đãi. |
| `1 << 8` | `256` | `INVENTORY_PRICE_WRITE` | Điều chỉnh đơn giá nguyên vật liệu và ghi lịch sử giá (`UC-037`). |
| `1 << 9` | `512` | `SHELF_LIFE_CONFIG` | Cấu hình quy chuẩn hạn sử dụng, mẫu BTP sơ chế, mẫu tem nhiệt và hủy tem lỗi (`UC-038`). |
| `1 << 10` | `1024` | `REPORT_VIEW` | Xem Báo cáo Doanh thu, Ma trận Giá vốn, quỹ tiền tip (`UC-040`) và đánh giá khách hàng (`UC-041`). |
| `1 << 11` | `2048` | `SUPPLIER_MANAGE` | Quản lý nhà cung cấp và đơn đặt hàng nhập kho PO (`UC-042`). |
| `12–15` | — | *(Dự phòng)* | Dành cho mở rộng phân quyền tương lai. |

### 4.2. Ánh xạ vai trò mẫu (`user_role`)

| Vai trò | Tác nhân tương ứng | Bitmask 16-bit | Quyền tiêu biểu |
| --- | --- | :---: | --- |
| `CUSTOMER` | Khách hàng (`ACT-01`) | `1` (`USER_READ`) | Tự sửa hồ sơ (`UC-003`), xem thực đơn, gọi món QR, gửi yêu cầu bàn (`UC-043`), thanh toán kèm tip (`UC-044`) và gửi đánh giá (`UC-041`). |
| `WAITER_CASHIER` | Nhân viên phục vụ (`ACT-02`) | `73` (`1\|8\|64`) | Quản lý bàn/khu vực, mở/đóng phiên bàn, xử lý yêu cầu bàn (`UC-043`), hỗ trợ đơn, thu tiền mặt và tất toán gộp phiên bàn (`UC-009`–`UC-016`, `UC-030`, `UC-044`). |
| `KITCHEN_KDS` | Bếp / KDS (`ACT-06`) | `17` (`1\|16`) | Xử lý đơn KDS theo phân khu (`UC-017`), lấy nguyên liệu (`UC-022`), in tem hạn sử dụng và báo hủy lô hết hạn (`UC-038`). |
| `MARKETING` | Nhân viên marketing (`ACT-04`) | `129` (`1\|128`) | Quản lý chiến dịch, mã ưu đãi công khai/riêng tư và xem báo cáo sử dụng ưu đãi (`UC-033`, `UC-036`). |
| `MANAGER` | Quản lý (`ACT-03`) | `3305` (`1\|8\|32\|64\|128\|1024\|2048`) | Bật/tắt trạng thái bán món chi nhánh (`UC-008`), quản lý kho/NVL/BOM/kiểm kê/duyệt hủy hạn sử dụng/xuất hủy (`UC-018`–`UC-025`, `UC-038`, `UC-039`), nhà cung cấp & PO (`UC-042`), xem bảng giá (`UC-037`), ưu đãi (`UC-033`, `UC-036`), báo cáo & đánh giá (`UC-040`, `UC-041`). |
| `IT_ADMIN` | Quản trị HTTT (`ACT-05`) | `4007` (`1\|2\|4\|32\|128\|256\|512\|1024\|2048`) | Quản trị nhân sự & phân quyền (`UC-004`, `UC-005`), chi nhánh (`UC-007`), thực đơn & SOP (`UC-008`), điều chỉnh bảng giá NVL (`UC-037`), cấu hình quy chuẩn hạn sử dụng/BTP/mẫu tem & hủy tem lỗi (`UC-038`), quản lý NCC/PO, tồn kho, ưu đãi, báo cáo và đánh giá. |

### 4.3. UC / Endpoint → Quyền

| UC | Quyền tối thiểu | Phạm vi bổ sung |
| --- | --- | --- |
| UC-001 | Công khai | Chịu giới hạn rate limit theo IP và tài khoản. |
| UC-002, UC-003 | Phiên hợp lệ + `USER_READ` | `UC-003` cho phép `CUSTOMER` tự sửa hồ sơ; nhân sự chỉ đọc (`403` khi gọi `PUT`). |
| UC-004, UC-005 | `USER_WRITE` (`ACT-05`) | Chặn tự xóa, chặn xóa Quản trị HTTT cuối cùng, chặn tự nâng quyền; ghi kiểm toán. |
| UC-006 | Không yêu cầu | Thực đơn công khai theo chi nhánh. |
| UC-007 | `MENU_MANAGE` (`ACT-05`) | Quản trị HTTT tạo/sửa/bật-tắt chi nhánh. |
| UC-008 | `MENU_MANAGE` (`ACT-05`) / bật-tắt bán (`ACT-03`) | HTTT quản lý món/giá/SOP và tải lên/xóa ảnh thực đơn qua Media Service; Quản lý chỉ bật/tắt trạng thái bán chi nhánh mình. |
| UC-009–UC-011 | `ORDER_CREATE` (`ACT-02`) | Theo phạm vi `branch_id`; đổi tên khu vực bàn yêu cầu `ORDER_CREATE` hoặc `MENU_MANAGE`. |
| UC-012–UC-016 | Phiên bàn QR (`qr_token`) hoặc `ORDER_CREATE` | Khách gọi món theo phiên bàn hợp lệ; Nhân viên phục vụ hỗ trợ theo chi nhánh. |
| UC-017 | `ORDER_PROCESS` (`ACT-06`) | Bếp KDS lọc và xử lý đơn theo chi nhánh và phân khu. |
| UC-018–UC-025 | `INVENTORY_MAN` | Theo kho mặc định của chi nhánh được phép. |
| UC-026, UC-027 | Giữa các service | Order Service / Payment Service gọi giữ và chốt giữ chỗ. |
| UC-028, UC-029, UC-032 | Phiên bàn / Quyền sở hữu | Khách hàng hoặc Nhân viên phục vụ theo phạm vi đơn/phiên. |
| UC-030, UC-031 | `PAYMENT_MAN` hoặc webhook xác thực | Thu tiền mặt/đối soát yêu cầu `PAYMENT_MAN`; webhook xác thực `Apikey` từ chối mặc định hoặc HMAC. |
| UC-033, UC-036 | `PROMO_MANAGE` | Marketing, Quản lý hoặc Quản trị HTTT. |
| UC-034, UC-035 | Phiên khâu thanh toán hợp lệ | Áp mã và giữ lượt mã ưu đãi theo báo giá; giữ `PAYMENT_PENDING`, không tự hết hạn khi tiền chưa rõ theo `BR-009`. |
| UC-037 | `INVENTORY_PRICE_WRITE` (`ACT-05`) / `INVENTORY_MAN` đọc (`ACT-03`) | Quản trị HTTT sửa giá NVL; Quản lý xem bảng giá chỉ đọc. |
| UC-038 | `SHELF_LIFE_CONFIG` (`ACT-05`), `ORDER_PROCESS` in/báo hủy (`ACT-06`), `INVENTORY_MAN` duyệt hủy (`ACT-03`) | Tách bạch cấu hình, thao tác bếp và phê duyệt trừ tồn vật lý. |
| UC-039 | `INVENTORY_MAN` (`ACT-03`) | Quản lý lập phiếu xuất hủy NVL theo chi nhánh. |
| UC-040 | `REPORT_VIEW` (`ACT-03`, `ACT-05`) | Quản lý và Quản trị HTTT xem Báo cáo Doanh thu, Ma trận Giá vốn & quỹ tiền tip. |
| UC-041 | Công khai khi gửi (`ACT-01`) / `REPORT_VIEW` khi xem (`ACT-03`, `ACT-05`) | Khách gửi đánh giá tại `/api/v1/reviews`; Quản lý và HTTT xem tổng hợp. |
| UC-042 | `SUPPLIER_MANAGE` (`ACT-03`, `ACT-05`) | Quản lý và Quản trị HTTT quản lý nhà cung cấp và đơn đặt hàng PO. |
| UC-043 | Phiên bàn QR (`ACT-01`) / `ORDER_CREATE` xử lý (`ACT-02`) | Khách gửi yêu cầu theo phiên QR hợp lệ; Nhân viên phục vụ tiếp nhận và đóng yêu cầu. |
| UC-044 | Phiên bàn QR (`ACT-01`) hoặc `PAYMENT_MAN` (`ACT-02`) | Tất toán gộp phiên bàn kèm tip; đóng phiên tự động yêu cầu kiểm tra đủ điều kiện `UC-011`. |

## 5. Cookie, phiên và truyền tải

- Cookie HttpOnly/Secure/SameSite là cơ chế xác thực duy nhất cho người dùng đăng nhập và giao tiếp nội bộ. Không dùng Bearer token trong `localStorage`.
- Xoay vòng refresh: mỗi lần refresh tại `POST /api/v1/auth/refresh` phát cookie phiên mới và vô hiệu phiên cũ.
- Phiên lưu trong DB với `last_seen_at` cho thời gian không hoạt động trượt (5 phút không hoạt động) và `revoked_at` cho thu hồi ngay (khi logout, khóa hoặc xóa mềm tài khoản).
- Thay đổi vai trò tại `UC-005` có hiệu lực ngay trên các phiên hiện hành của người dùng.

## 6. Bảo vệ API và dữ liệu

| Cơ chế | Thiết kế |
| --- | --- |
| CORS | Danh sách nguồn gốc được phê duyệt tường minh; cấm wildcard (`*`) cho yêu cầu kèm thông tin xác thực/cookie. |
| Giới hạn tốc độ | Giới hạn theo IP và tài khoản cho đăng ký, đăng nhập, refresh và thanh toán. |
| Xác thực webhook | `sepay.vn` xác thực header `Authorization: Apikey <key>` bằng `hmac.compare_digest` theo chế độ **từ chối mặc định** (từ chối mọi yêu cầu khi khóa chưa cấu hình), đối chiếu `accountNumber` và chống phát lại theo `transaction_id`; các cổng thanh toán khác hỗ trợ chữ ký HMAC-SHA256 trên nội dung thô và timestamp. |
| Khóa đồng thời | Khóa bi quan (`SELECT ... FOR UPDATE`) và khóa lạc quan theo `version` cho báo giá, giữ chỗ tồn kho, giữ chỗ mã ưu đãi, nhận hàng PO và chốt thanh toán. |
| Kiểm tra đầu vào | Xác thực schema chặt chẽ cho mọi yêu cầu; từ chối trường không xác định và số lượng/số tiền âm. |
| Xử lý bí mật | Secret, API key và thông tin tài khoản ngân hàng chỉ nạp từ secret store hoặc biến môi trường; cấm lưu khóa thật hoặc dữ liệu cá nhân trong repository. |
| Kiểm toán | Ghi người thao tác, thời điểm, đối tượng và lý do cho `UC-004`, `UC-005`, `UC-007`, `UC-008`, `UC-018`, `UC-019`, `UC-021`, `UC-022`, `UC-024`, `UC-025`, `UC-030`, `UC-031`, `UC-032`–`UC-034`, `UC-036`, `UC-037`, `UC-039`, `UC-041`, `UC-042`, `UC-044`; đồng thời bảo toàn lịch sử xóa mềm theo `BR-017` ở các UC áp dụng. |
| Không tiết lộ | Tài nguyên ngoài phạm vi quyền trả `404`/`403`, không tiết lộ dữ liệu người khác. |

## 7. Liên kết

- [Kiến trúc](ARCHITECTURE.md)
- [Triển khai và giám sát](DEPLOYMENT_MONITORING.md)
- [Kế hoạch kiểm thử](TEST_PLAN.md)
- [Runbook demo](DEMO_RUNBOOK.md)
