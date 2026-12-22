# Kiến trúc hệ thống — SOA_FINAL

## 1. Mục đích và phạm vi

Tài liệu mô tả ý định kiến trúc của hệ thống quản lý nhà hàng lẩu theo hướng service (`SOA_FINAL`). Đây là cơ sở thiết kế đầy đủ cho **44 Use Case (`UC-001`–`UC-044`)**.

Hệ thống gồm **sáu service nghiệp vụ** độc lập, mỗi service sở hữu một cơ sở dữ liệu riêng. Media Service là service hạ tầng hỗ trợ lưu trữ và phân phối hình ảnh; service này không sở hữu cơ sở dữ liệu nghiệp vụ và dùng MinIO làm kho đối tượng cùng Imgproxy để tạo URL phân phối.

## 2. Nguyên tắc kiến trúc

1. **Cơ sở dữ liệu riêng cho từng service**: mỗi service sở hữu cơ sở dữ liệu PostgreSQL riêng. Không đọc, ghi hoặc JOIN chéo cơ sở dữ liệu.
2. **Quyền sở hữu rõ ràng**: service chủ sở hữu quyết định trạng thái và phát sự kiện; service khác chỉ gửi yêu cầu qua REST client hoặc phản ứng qua sự kiện.
3. **Điều phối có hợp đồng**: RabbitMQ chuyển sự kiện có định danh; bộ trung chuyển không quyết định kết quả nghiệp vụ.
4. **Tính idempotent và loại bỏ trùng lặp**: mọi yêu cầu và sự kiện có định danh ổn định. Bản ghi loại bỏ trùng lặp, thay đổi nghiệp vụ và outbox được ghi trong cùng giao dịch nội bộ; xác nhận sau khi cam kết.
5. **Không giao dịch xuyên service**: nhất quán cuối cùng đạt được qua sự kiện, thử lại có kiểm soát và đối soát.
6. **Bảo toàn lịch sử**: xóa mềm theo `BR-017`; không ẩn danh hay xóa phá hủy dữ liệu tài chính, tồn kho, nhà cung cấp và ưu đãi.
7. **Tách lưu trữ và phân phối media**: Restaurant lưu khóa đối tượng ảnh, Media Service quản lý vòng đời đối tượng trên MinIO và Imgproxy tạo URL phân phối công khai; không lưu URL tuyệt đối của ảnh trong cơ sở dữ liệu nghiệp vụ.

## 3. Trách nhiệm service và dữ liệu sở hữu

| Service | Vai trò | Dữ liệu sở hữu | UC liên quan |
| --- | --- | --- | --- |
| User Auth | Danh tính, phiên cookie, hồ sơ cá nhân, quản trị tài khoản nhân sự (tạo, sửa, khóa, xóa mềm) và phân quyền RBAC Bitmask 16-bit. | `users` (`branch_id`, `role_name`), `sessions`, bảng tra cứu vai trò `user_role(role_name, role_bitmask)` và lịch sử phân quyền. | UC-001–UC-005 |
| Restaurant | Chi nhánh, thực đơn (kèm nhãn nổi bật, khóa ảnh `image_key`, phân khu bếp, hướng dẫn chế biến SOP), giá, trạng thái bán, khu vực bàn, bàn/đặt bàn, phiên phục vụ, yêu cầu phục vụ tại bàn và đánh giá khách hàng. | `restaurants` (`image_key`), `branches`, `categories`, `menu_items` (`image_key`), `menu_item_modifiers`, `tax_configs`, `tables` (`area_name`, `qr_token`), `table_sessions` (`round_count`), `table_operations`, `service_calls`, `customer_reviews`. | UC-006–UC-011, UC-041, UC-043 |
| Order | Chủ đơn và báo giá; chuẩn bị đơn theo đợt (`round_number`), chốt/sửa/hủy đơn, theo dõi đơn và điều phối bếp KDS theo phân khu và từng dòng món. | `orders` (`round_number`), `order_items` (`station`, `modifier_name`, `is_ready`, `status`), `quotes` có phiên bản, tiến độ phục vụ KDS. | UC-012–UC-017 |
| Inventory | Chủ nguyên liệu, ngưỡng tồn thấp, kho mặc định chi nhánh, nhà cung cấp & PO nhập kho, bảng giá NVL, kiểm soát hạn sử dụng / mẫu BTP / mẫu tem nhiệt & in tem hạn sử dụng, xuất hủy kho, BOM, kiểm kê (kèm lịch sử) và giữ chỗ. | `ingredients` (`category`, `min_threshold`, `opened_shelf_life_hours`), `ingredient_price_histories`, `suppliers`, `purchase_orders`, `purchase_order_lines`, `warehouses` (`is_default`), `stock` (`primary_expiry_date`), `stock_ledger`, `prep_templates`, `label_template_configs`, `shelf_life_rules`, `shelf_life_labels`, `waste_disposals`, `recipes`, `recipe_items`, `stocktakes`, `stock_adjustments`, `stock_holds`. | UC-018–UC-027, UC-037–UC-039, UC-042 |
| Payment | Chủ giao dịch tiền đơn lẻ và thanh toán gộp phiên bàn, ghi nhận quỹ tiền tip tách biệt doanh thu, xác minh kết quả và phát hành biên nhận. | `payment_gateway_configs`, `payment_attempts`, `session_settlements`, `tip_records`, `payment_results`, `receipts`, `event_outbox`. | UC-028–UC-032, UC-044 |
| Promotion | Chủ điều kiện ưu đãi, mã ưu đãi công khai/riêng tư, lượt giữ mã ưu đãi và đóng vai trò tầng tổng hợp báo cáo chỉ đọc cho Doanh thu, Ma trận Giá vốn và quỹ tiền tip. | `campaigns`, `vouchers` (`is_public`, `branch_id`), `voucher_holds`, `voucher_usages`. | UC-033–UC-036, UC-040 |
| Media (hạ tầng) | Quản lý vòng đời đối tượng ảnh: tải lên, xóa và cấp khóa đối tượng cho Restaurant; phân phối ảnh qua Imgproxy. Không xử lý nghiệp vụ nhà hàng và không sở hữu cơ sở dữ liệu riêng. | Đối tượng trên MinIO theo khóa `{entity_type}/{YYYY}/{MM}/{uuid}.{ext}`; không có bảng dữ liệu nghiệp vụ. | Hỗ trợ UC-006, UC-008 |

Order không sở hữu giá món; Restaurant là nguồn tin cậy. Payment không sở hữu nội dung đơn; Order là nguồn tin cậy của bản chụp và báo giá. Inventory là nguồn tin cậy của tồn, nhà cung cấp/PO, giá vốn NVL, hạn sử dụng và giữ chỗ. Promotion là nguồn tin cậy của điều kiện, lượt ưu đãi và thực hiện đọc tổng hợp không ghi chéo DB cho `UC-040`. Restaurant lưu `image_key` làm nguồn tin cậy của ảnh món/nhà hàng; Media Service là nguồn tin cậy của đối tượng ảnh trên MinIO và Imgproxy là nguồn tin cậy của URL phân phối `image_url`.

## 4. Giao tiếp giữa service

### 4.1. Giao tiếp đồng bộ

Giao tiếp đồng bộ dùng cho kiểm tra và lấy dữ liệu tin cậy ngay trước một quyết định nghiệp vụ:

- Các service nghiệp vụ → User Auth: xác thực phiên cookie và kiểm tra quyền Bitmask 16-bit.
- Order → Restaurant: kiểm tra món, giá, chi nhánh và phiên bàn hợp lệ.
- Order → Inventory: yêu cầu giữ, giải phóng hoặc tiêu thụ giữ chỗ nguyên liệu.
- Order → Promotion: kiểm tra điều kiện ưu đãi và giữ lượt mã ưu đãi.
- Payment → Order / Restaurant: xác minh bản chụp/báo giá (hoặc toàn bộ đơn chưa thanh toán của phiên bàn cho `UC-044`) và yêu cầu đóng phiên bàn (`UC-011`) khi tất toán kèm đóng phiên.
- Inventory → Restaurant: xác minh chi nhánh khi thiết lập kho mặc định (`UC-019`) và xác minh món khi thiết lập BOM (`UC-020`).
- Promotion (tầng tổng hợp báo cáo chỉ đọc) → Order / Inventory / Payment: tổng hợp số liệu chỉ đọc cho Báo cáo Doanh thu, Ma trận Giá vốn (BOM) và quỹ tiền tip theo ngày (`UC-040`).
- Restaurant → Media Service: tải lên hoặc xóa đối tượng ảnh và nhận `object_key` để lưu thành `image_key` (`UC-008`).
- Client → Imgproxy: yêu cầu ảnh công khai qua URL được tạo từ `image_key` để hiển thị thực đơn (`UC-006`).

HTTP liên service đi qua lớp Client kế thừa `BaseClient`. Client đóng gói timeout, truyền cookie xác thực và `X-Request-ID`, xử lý lỗi upstream và chuyển đổi lỗi sang ngữ cảnh service hiện tại.

### 4.2. Giao tiếp bất đồng bộ

RabbitMQ chuyển các sự kiện nghiệp vụ có `event_id`, phiên bản, thời điểm và `correlation_id`. Các luồng chính:

- `PaymentEvidenceReceived`, `PaymentSucceeded`, `PaymentFailed`, `PaymentReconciliationRequired` do Payment phát.
- `StockConsumed`, `StockHoldReleased`, `StockReconciled` do Inventory phát.
- `VoucherConsumed`, `VoucherHoldReleased` do Promotion phát.
- `OrderQuoteLocked`, `OrderConfirmed`, `OrderCancelled`, `OrderReady` do Order phát.

Mỗi bộ tiêu thụ duy trì bảng `processed_events`. Sự kiện lặp cùng định danh không tạo thêm tác động. Outbox thử lại khi xuất bản thất bại; DLQ nhận sự kiện vượt ngưỡng thử lại để đối soát thủ công.

## 5. Luồng nghiệp vụ trọng yếu

### 5.1. Chốt đơn, thanh toán đơn lẻ và thanh toán gộp phiên bàn

Trình tự khóa đã chốt:

1. Order chốt bản chụp món, giá, phiên bản báo giá, đợt gọi món và bàn/chi nhánh (`UC-013`).
2. Inventory giữ nguyên liệu theo BOM (`UC-026`); Promotion giữ lượt mã ưu đãi khi áp mã (`UC-035`).
3. Payment khóa attempt từ báo giá đã khóa (`UC-028`) hoặc gộp các đơn chưa thanh toán của một phiên bàn kèm tùy chọn tiền tip (`UC-044`), bảo vệ giữ chỗ, chọn phương thức thu (trực tuyến `UC-029` hoặc tiền mặt `UC-030`) và xác định cấu hình cổng đang hoạt động theo `FR-044`/`BR-021`.
4. Cổng thanh toán (`sepay.vn` xác thực `Apikey` từ chối mặc định hoặc cổng thanh toán dùng HMAC) hoặc Nhân viên phục vụ gửi bằng chứng về (`PaymentEvidenceReceived`), `UC-031` xác minh kết quả cuối; khi thành công, Inventory chuyển từ đã giữ chỗ sang đã tiêu thụ, Promotion chốt lượt, Payment tách ghi nhận `tip_amount` vào `tip_records`, Order chỉ chuyển `CONFIRMED` sau khi nhận đủ `PaymentSucceeded` và `StockConsumed`.
5. Khi thất bại cuối cùng hoặc hủy hợp lệ (`UC-015`), giữ chỗ chưa tiêu thụ được giải phóng có định danh.
6. Khi tiền chưa rõ, giữ `PAYMENT_PENDING`, tiếp tục bảo vệ giữ chỗ và chuyển `RECONCILING` để đối soát. Không tự hết hạn hay giải phóng giữ chỗ dù quá TTL gốc.

### 5.2. Tồn kho vật lý, nhập hàng PO và kiểm soát hạn sử dụng

Trong ngày, đơn bán chỉ thay đổi `available = physical - reserved`. `physical` (`quantity_on_hand`) tăng khi nhập kho trực tiếp (`UC-021`) hoặc xác nhận nhận hàng từ đơn đặt hàng PO (`UC-042`), và chỉ giảm khi Quản lý đối soát chốt sổ cuối ngày (`UC-023`), duyệt hủy lô hết hạn từ tem hạn sử dụng (`UC-038`) hoặc lập phiếu xuất hủy (`UC-039`). Lấy nguyên liệu sau khi tiêu thụ không trừ tồn lần hai. Cảnh báo tồn thấp kích hoạt khi `available <= min_threshold` (`BR-013`).

### 5.3. Không hoàn tiền và tách quỹ tiền tip

Hệ thống chỉ nhận tiền. Khi kết quả mâu thuẫn hoặc đến trễ, Payment giữ trạng thái chờ đối soát và phát `PaymentReconciliationRequired`. Không phát hành giao dịch hoàn tiền. Tiền tip của khách (`tip_amount >= 0`) được hạch toán riêng trong `tip_records` để tổng hợp quỹ tiền tip mà không làm sai lệch doanh thu món ăn hay tỷ lệ % giá vốn (`BR-023`).

## 6. Nhất quán, thử lại và bù trừ

| Tình huống | Hành vi thiết kế |
| --- | --- |
| Cam kết DB thành công, xuất bản thất bại | Outbox thử lại; không ghi thêm attempt hay giữ chỗ mới. |
| Bộ tiêu thụ nhận sự kiện trùng | Loại bỏ trùng lặp theo `event_id`; không đổi trạng thái lần hai. |
| Payment trễ hoặc mâu thuẫn | Giữ `PAYMENT_PENDING` / `RECONCILING`; bảo vệ giữ chỗ; chờ đối soát. |
| Inventory tiêu thụ thất bại sau khi thanh toán thành công | Giữ payment đã xác nhận, phát yêu cầu đối soát tồn; không tự xác nhận đơn. |
| Mã ưu đãi không hợp lệ tại thời điểm thu | Bỏ mã ưu đãi theo `BR-014` hoặc hủy khâu thanh toán; không áp giảm giá hai lần. |
| Hủy đơn có giữ chỗ đã tiêu thụ | Không tự đảo tiêu thụ; chuyển đối soát theo chính sách đã duyệt. |
| Thử lại nhận hàng PO cùng định danh | Loại bỏ trùng lặp theo khóa yêu cầu/chứng từ; không cộng tồn hai lần (`BR-022`). |

## 7. RBAC và ranh giới an toàn

Mô hình phân quyền dùng bảng tra cứu vai trò `user_role(role_name, role_bitmask)` theo chuẩn **RBAC Bitmask 16-bit (bits 0–15)**: `USER_READ` (`1`), `USER_WRITE` (`2`), `MENU_MANAGE` (`4`), `ORDER_CREATE` (`8`), `ORDER_PROCESS` (`16`), `INVENTORY_MAN` (`32`), `PAYMENT_MAN` (`64`), `PROMO_MANAGE` (`128`), `INVENTORY_PRICE_WRITE` (`256`), `SHELF_LIFE_CONFIG` (`512`), `REPORT_VIEW` (`1024`), `SUPPLIER_MANAGE` (`2048`), và bits 12–15 dự phòng. Tài khoản `users` lưu `role_name` làm khóa ngoại tới `user_role` và gắn `branch_id` theo chi nhánh vận hành (tài khoản khách hàng có `branch_id = null`).

Mọi thao tác nghiệp vụ kiểm tra danh tính, quyền, sở hữu và phạm vi chi nhánh theo `BR-004`. `UC-004` chặn tự xóa chính mình và chặn xóa Quản trị HTTT cuối cùng; `UC-005` ngăn tự nâng quyền trái thẩm quyền. Phiên cookie HttpOnly/Secure/SameSite tuân thủ `BR-003`; không dùng Bearer token lưu ở trình duyệt.

## 8. Quyết định thiết kế và lý do

| Quyết định | Lý do |
| --- | --- |
| Tách Order và Payment | Order quản lý nội dung/báo giá; Payment quản lý tiền và quỹ tiền tip. Tránh xung đột giữa định giá và xác nhận thu tiền. |
| RBAC Bitmask 16-bit | Đáp ứng đầy đủ 8 quyền nền tảng và 4 quyền chuyên biệt (`INVENTORY_PRICE_WRITE`, `SHELF_LIFE_CONFIG`, `REPORT_VIEW`, `SUPPLIER_MANAGE`) không tràn bit, còn 4 bit dự phòng. |
| 1 chi nhánh = 1 kho mặc định | Đơn giản hóa vận hành kiểm soát tồn kho, ngưỡng tồn thấp, PO nhập hàng, hạn sử dụng và giá vốn theo chi nhánh (`UC-019`). |
| Giữ chỗ trước, tiêu thụ sau | Ngăn bán vượt tồn mà không trừ vật lý sớm. |
| `PAYMENT_PENDING` được bảo vệ | Kết quả tiền chưa rõ không được suy diễn là thất bại. |
| Outbox + loại bỏ trùng lặp | Ngăn tác động kép khi thử lại và phát lại sự kiện. |
| Chốt sổ cuối ngày, duyệt hủy hạn sử dụng & xuất hủy riêng | Phân tách rõ hao hụt cuối ngày (`UC-023`), hàng hết hạn sau mở bao/sơ chế (`UC-038`) và xuất hủy sự cố (`UC-039`). |
| Không hoàn tiền | Phù hợp phạm vi đã chốt; mọi sai lệch đi qua đối soát. |
| Tầng tổng hợp báo cáo chỉ đọc tại Promotion | Tổng hợp chỉ đọc qua REST từ Order, Inventory, Payment mà không phá vỡ nguyên tắc cơ sở dữ liệu riêng cho từng service (`UC-040`). |
| RabbitMQ, ngrok, `sepay.vn` | Cơ sở hạ tầng cho bộ trung chuyển, truy cập Internet HTTPS và thanh toán trực tuyến thực tế. |
| Tách Media Service, MinIO và Imgproxy | Tách trách nhiệm lưu trữ đối tượng, quản lý khóa ảnh và phân phối/tối ưu ảnh; Restaurant chỉ lưu `image_key` nên đổi cấu hình phân phối không làm thay đổi dữ liệu nghiệp vụ. |
| Lưu `image_key` thay vì URL tuyệt đối | Giữ dữ liệu nhà hàng độc lập với host phân phối; `image_url` được tạo khi trả kết quả cho thực đơn và chi tiết món. |

## 9. Truy vết

| Chủ đề | Tham chiếu |
| --- | --- |
| Use Case và tác nhân | [Tổng quan Use Case](USE_CASE.md) |
| Sơ đồ thành phần | [Sơ đồ thành phần](diagrams/07-architecture/component-diagram.puml) |
| Luồng media | [Tải ảnh lên](diagrams/06-sequences/02-restaurant-service/media-upload.puml), [Phân phối ảnh](diagrams/06-sequences/02-restaurant-service/media-delivery.puml) |
| Luồng điều phối | [Luồng điều phối](diagrams/07-architecture/choreography-flow.puml) |
| Vòng đời trạng thái | [Máy trạng thái](diagrams/07-architecture/state-machines/) |
| Cấu trúc dữ liệu | [ERD theo service](diagrams/07-architecture/erd/) |
| Triển khai và giám sát | [Triển khai và giám sát](DEPLOYMENT_MONITORING.md) |
| Hợp đồng tích hợp | [Tích hợp và bảo mật](INTEGRATION_SECURITY.md) |
| Kiểm thử | [Kế hoạch kiểm thử](TEST_PLAN.md) |
| Demo | [Sổ tay demo](DEMO_RUNBOOK.md) |
