# Kiến trúc hệ thống — SOA_FINAL

## 1. Mục đích và phạm vi

Tài liệu mô tả ý định kiến trúc của hệ thống quản lý nhà hàng lẩu theo hướng service (`SOA_FINAL`). Đây là baseline thiết kế đầy đủ cho **44 Use Case (`UC-001`–`UC-005`, `UC-007`–`UC-045`, lược bỏ `UC-006`)**.

Hệ thống gồm **sáu service nghiệp vụ** độc lập, mỗi service sở hữu một cơ sở dữ liệu riêng.

## 2. Nguyên tắc kiến trúc

1. **Database per Service**: mỗi service sở hữu cơ sở dữ liệu PostgreSQL riêng. Không đọc, ghi hoặc JOIN chéo database.
2. **Ownership rõ**: service chủ sở hữu quyết định trạng thái và phát sự kiện; service khác chỉ gửi yêu cầu qua REST client hoặc phản ứng qua sự kiện.
3. **Choreography có hợp đồng**: RabbitMQ chuyển sự kiện có định danh; broker không quyết định kết quả nghiệp vụ.
4. **Idempotency và dedup**: mọi yêu cầu và sự kiện có định danh ổn định. Bản ghi dedup, thay đổi nghiệp vụ và outbox được ghi trong cùng giao dịch nội bộ; ack sau commit.
5. **Không giao dịch xuyên service**: nhất quán cuối cùng đạt được qua sự kiện, retry có kiểm soát và đối soát.
6. **Bảo toàn lịch sử**: xóa mềm theo `BR-017`; không ẩn danh hay xóa phá hủy dữ liệu tài chính, tồn kho, nhà cung cấp và ưu đãi.

## 3. Trách nhiệm service và dữ liệu sở hữu

| Service | Vai trò | Dữ liệu sở hữu | UC liên quan |
| --- | --- | --- | --- |
| User Auth | Danh tính, phiên cookie, hồ sơ cá nhân nhân sự, quản trị tài khoản nhân sự (tạo, sửa, khóa, xóa mềm) và phân quyền RBAC Bitmask 16-bit *(khách hàng gọi món ẩn danh qua QR, lược bỏ `UC-006`)*. | `users` (`branch_id`, `role_name`), `sessions`, bảng tra cứu vai trò `user_role(role_name, role_bitmask)` và lịch sử phân quyền. | UC-001–UC-005 |
| Restaurant | Chi nhánh, thực đơn (kèm nhãn nổi bật, ảnh, phân khu bếp, hướng dẫn chế biến SOP), giá, trạng thái bán, khu vực bàn, bàn/đặt bàn, phiên phục vụ, yêu cầu phục vụ tại bàn và đánh giá khách hàng. | `restaurants`, `branches`, `categories`, `menu_items`, `menu_item_modifiers`, `tax_configs`, `tables` (`area_name`, `qr_token`), `table_sessions` (`round_count`), `table_operations`, `service_calls`, `customer_reviews`. | UC-007–UC-012, UC-042, UC-044 |
| Order | Chủ đơn và báo giá; chuẩn bị đơn theo đợt (`round_number`), chốt/sửa/hủy đơn, theo dõi đơn và điều phối bếp KDS theo phân khu và từng dòng món. | `orders` (`round_number`), `order_items` (`station`, `modifier_name`, `is_ready`, `status`), `quotes` có phiên bản, tiến độ phục vụ KDS. | UC-013–UC-018 |
| Inventory | Chủ nguyên liệu, ngưỡng tồn thấp, kho mặc định chi nhánh, nhà cung cấp & PO nhập kho, bảng giá NVL, kiểm soát Date / mẫu BTP / mẫu tem nhiệt & in tem Date, xuất hủy kho, BOM, kiểm kê (kèm lịch sử) và giữ chỗ. | `ingredients` (`category`, `min_threshold`, `opened_shelf_life_hours`), `ingredient_price_histories`, `suppliers`, `purchase_orders`, `purchase_order_lines`, `warehouses` (`is_default`), `stock` (`primary_expiry_date`), `stock_ledger`, `prep_templates`, `label_template_configs`, `shelf_life_rules`, `shelf_life_labels`, `waste_disposals`, `recipes`, `recipe_items`, `stocktakes`, `stock_adjustments`, `stock_holds`. | UC-019–UC-028, UC-038–UC-040, UC-043 |
| Payment | Chủ giao dịch tiền đơn lẻ và thanh toán gộp phiên bàn, ghi nhận quỹ tiền tip tách biệt doanh thu, xác minh kết quả và phát hành biên nhận. | `payment_gateway_configs`, `payment_attempts`, `session_settlements`, `tip_records`, `payment_results`, `receipts`, `event_outbox`. | UC-029–UC-033, UC-045 |
| Promotion | Chủ điều kiện ưu đãi, voucher công khai/riêng tư, lượt giữ voucher và đóng vai trò tầng tổng hợp báo cáo chỉ đọc (Reporting Facade) cho Doanh thu, Ma trận Giá vốn và Quỹ Tip. | `campaigns`, `vouchers` (`is_public`, `branch_id`), `voucher_holds`, `voucher_usages`. | UC-034–UC-037, UC-041 |

Order không sở hữu giá món; Restaurant là nguồn tin cậy. Payment không sở hữu nội dung đơn; Order là nguồn tin cậy của snapshot và quote. Inventory là nguồn tin cậy của tồn, nhà cung cấp/PO, giá vốn NVL, hạn sử dụng và hold. Promotion là nguồn tin cậy của điều kiện, lượt ưu đãi và thực hiện đọc tổng hợp không ghi chéo DB cho `UC-041`.

## 4. Giao tiếp giữa service

### 4.1. Giao tiếp đồng bộ

Giao tiếp đồng bộ dùng cho kiểm tra và lấy dữ liệu tin cậy ngay trước một quyết định nghiệp vụ:

- Các service nghiệp vụ → User Auth: xác thực phiên cookie và kiểm tra quyền Bitmask 16-bit.
- Order → Restaurant: kiểm tra món, giá, chi nhánh và phiên bàn hợp lệ.
- Order → Inventory: yêu cầu giữ, giải phóng hoặc tiêu thụ hold nguyên liệu.
- Order → Promotion: kiểm tra điều kiện ưu đãi và giữ lượt voucher.
- Payment → Order / Restaurant: xác minh snapshot/quote (hoặc toàn bộ đơn chưa thanh toán của phiên bàn cho `UC-045`) và yêu cầu đóng phiên bàn (`UC-012`) khi tất toán kèm đóng phiên.
- Inventory → Restaurant: xác minh chi nhánh khi thiết lập kho mặc định (`UC-020`) và xác minh món khi thiết lập BOM (`UC-021`).
- Promotion (Reporting Facade) → Order / Inventory / Payment: tổng hợp số liệu chỉ đọc cho Báo cáo Doanh thu, Ma trận Giá vốn (BOM) và Quỹ Tip Pool theo ngày (`UC-041`).

HTTP liên service đi qua lớp Client kế thừa `BaseClient`. Client đóng gói timeout, truyền cookie xác thực và `X-Request-ID`, xử lý lỗi upstream và chuyển đổi lỗi sang ngữ cảnh service hiện tại.

### 4.2. Giao tiếp bất đồng bộ

RabbitMQ chuyển các sự kiện nghiệp vụ có `event_id`, phiên bản, thời điểm và `correlation_id`. Các luồng chính:

- `PaymentEvidenceReceived`, `PaymentSucceeded`, `PaymentFailed`, `PaymentReconciliationRequired` do Payment phát.
- `StockConsumed`, `StockHoldReleased`, `StockReconciled` do Inventory phát.
- `VoucherConsumed`, `VoucherHoldReleased` do Promotion phát.
- `OrderQuoteLocked`, `OrderConfirmed`, `OrderCancelled`, `OrderReady` do Order phát.

Mỗi consumer duy trì bảng `processed_events`. Sự kiện lặp cùng định danh không tạo thêm tác động. Outbox retry khi publish thất bại; DLQ nhận sự kiện vượt ngưỡng retry để đối soát thủ công.

## 5. Luồng nghiệp vụ trọng yếu

### 5.1. Chốt đơn, thanh toán đơn lẻ và thanh toán gộp phiên bàn

Trình tự khóa đã chốt:

1. Order chốt snapshot món, giá, phiên bản quote, đợt gọi món và bàn/chi nhánh (`UC-014`).
2. Inventory giữ nguyên liệu theo BOM (`UC-027`); Promotion giữ lượt voucher khi áp mã (`UC-036`).
3. Payment khóa attempt từ quote đã khóa (`UC-029`) hoặc gộp các đơn chưa thanh toán của một phiên bàn kèm tùy chọn tiền tip (`UC-045`), bảo vệ hold, chọn phương thức thu (trực tuyến `UC-030` hoặc tiền mặt `UC-031`) và resolve cấu hình cổng active theo `FR-044`/`BR-021`.
4. Cổng thanh toán (`sepay.vn` xác thực `Apikey` fail-closed hoặc provider dùng HMAC) hoặc Nhân viên phục vụ gửi bằng chứng về (`PaymentEvidenceReceived`), `UC-032` xác minh kết quả cuối; khi thành công, Inventory chuyển reserved sang consumed, Promotion chốt lượt, Payment tách ghi nhận `tip_amount` vào `tip_records`, Order chỉ chuyển `CONFIRMED` sau khi nhận đủ `PaymentSucceeded` và `StockConsumed`.
5. Khi thất bại cuối cùng hoặc hủy hợp lệ (`UC-016`), hold chưa consume được release có định danh.
6. Khi tiền chưa rõ, giữ `PAYMENT_PENDING`, tiếp tục bảo vệ hold và chuyển `RECONCILING` để đối soát. Không tự expire hay release hold dù quá TTL gốc.

### 5.2. Tồn kho vật lý, nhập hàng PO và kiểm soát Date

Trong ngày, đơn bán chỉ thay đổi `available = physical - reserved`. `physical` (`quantity_on_hand`) tăng khi nhập kho trực tiếp (`UC-022`) hoặc xác nhận nhận hàng từ đơn đặt hàng PO (`UC-043`), và chỉ giảm khi Quản lý đối soát chốt sổ cuối ngày (`UC-024`), duyệt hủy lô hết hạn từ tem Date (`UC-039`) hoặc lập phiếu xuất hủy (`UC-040`). Pick nguyên liệu sau consume không trừ tồn lần hai. Cảnh báo tồn thấp kích hoạt khi `available <= min_threshold` (`BR-013`).

### 5.3. Không hoàn tiền và tách Quỹ Tip Pool

Hệ thống chỉ nhận tiền. Khi kết quả mâu thuẫn hoặc đến trễ, Payment giữ trạng thái chờ đối soát và phát `PaymentReconciliationRequired`. Không phát hành giao dịch hoàn tiền. Tiền tip của khách (`tip_amount >= 0`) được hạch toán riêng trong `tip_records` để tổng hợp Quỹ Tip Pool mà không làm sai lệch doanh thu món ăn hay tỷ lệ % giá vốn (`BR-023`).

## 6. Nhất quán, retry và bù trừ

| Tình huống | Hành vi thiết kế |
| --- | --- |
| Commit DB thành công, publish thất bại | Outbox retry; không ghi thêm attempt hay hold mới. |
| Consumer nhận sự kiện trùng | Dedup theo `event_id`; không đổi trạng thái lần hai. |
| Payment trễ hoặc mâu thuẫn | Giữ `PAYMENT_PENDING` / `RECONCILING`; bảo vệ hold; chờ đối soát. |
| Inventory consume thất bại sau payment success | Giữ payment đã xác nhận, phát yêu cầu đối soát tồn; không tự xác nhận đơn. |
| Voucher không hợp lệ tại thời điểm thu | Bỏ voucher theo `BR-014` hoặc hủy checkout; không áp giảm giá hai lần. |
| Hủy đơn có hold đã consume | Không tự đảo consume; chuyển đối soát theo chính sách đã duyệt. |
| Retry nhận hàng PO cùng định danh | Dedup theo khóa yêu cầu/chứng từ; không cộng tồn hai lần (`BR-022`). |

## 7. RBAC và ranh giới an toàn

Mô hình phân quyền dùng bảng tra cứu vai trò `user_role(role_name, role_bitmask)` theo chuẩn **RBAC Bitmask 16-bit (bits 0–15)**: `USER_READ` (`1`), `USER_WRITE` (`2`), `MENU_MANAGE` (`4`), `ORDER_CREATE` (`8`), `ORDER_PROCESS` (`16`), `INVENTORY_MAN` (`32`), `PAYMENT_MAN` (`64`), `PROMO_MANAGE` (`128`), `INVENTORY_PRICE_WRITE` (`256`), `SHELF_LIFE_CONFIG` (`512`), `REPORT_VIEW` (`1024`), `SUPPLIER_MANAGE` (`2048`), và bits 12–15 dự phòng. Tài khoản `users` lưu `role_name` làm khóa ngoại tới `user_role` và gắn `branch_id` theo chi nhánh vận hành (tài khoản khách hàng có `branch_id = null`).

Mọi thao tác nghiệp vụ kiểm tra danh tính, quyền, sở hữu và phạm vi chi nhánh theo `BR-004`. `UC-004` chặn tự xóa chính mình và chặn xóa Quản trị Hệ thống cuối cùng; `UC-005` ngăn tự nâng quyền trái thẩm quyền. Phiên cookie HttpOnly/Secure/SameSite tuân thủ `BR-003`; không dùng Bearer token lưu ở trình duyệt.

## 8. Quyết định thiết kế và lý do

| Quyết định | Lý do |
| --- | --- |
| Tách Order và Payment | Order quản lý nội dung/quote; Payment quản lý tiền và quỹ tip. Tránh xung đột giữa định giá và xác nhận thu tiền. |
| RBAC Bitmask 16-bit | Đáp ứng đầy đủ 8 quyền nền tảng và 4 quyền chuyên biệt (`INVENTORY_PRICE_WRITE`, `SHELF_LIFE_CONFIG`, `REPORT_VIEW`, `SUPPLIER_MANAGE`) không tràn bit, còn 4 bit dự phòng. |
| 1 chi nhánh = 1 kho mặc định | Đơn giản hóa vận hành kiểm soát tồn kho, ngưỡng tồn thấp, PO nhập hàng, hạn sử dụng và giá vốn theo chi nhánh (`UC-020`). |
| Reserve trước, consume sau | Ngăn bán vượt tồn mà không trừ vật lý sớm. |
| `PAYMENT_PENDING` được bảo vệ | Kết quả tiền chưa rõ không được suy diễn là thất bại. |
| Outbox + dedup | Ngăn tác động kép khi retry và phát lại sự kiện. |
| Chốt sổ cuối ngày, duyệt hủy Date & Xuất hủy riêng | Phân tách rõ hao hụt cuối ngày (`UC-024`), hàng hết hạn sau mở bao/sơ chế (`UC-039`) và xuất hủy sự cố (`UC-040`). |
| Không hoàn tiền | Phù hợp phạm vi đã chốt; mọi sai lệch đi qua đối soát. |
| Reporting Facade tại Promotion | Tổng hợp chỉ đọc qua REST từ Order, Inventory, Payment mà không phá vỡ nguyên tắc Database per Service (`UC-041`). |
| RabbitMQ, ngrok, `sepay.vn` | Baseline hạ tầng cho broker, truy cập Internet HTTPS và thanh toán trực tuyến thực tế. |

## 9. Truy vết

| Chủ đề | Tham chiếu |
| --- | --- |
| Use Case và tác nhân | [Tổng quan Use Case](USE_CASE.md) |
| Sơ đồ thành phần | [Component Diagram](diagrams/07-architecture/component-diagram.puml) |
| Luồng điều phối | [Choreography Flow](diagrams/07-architecture/choreography-flow.puml) |
| Vòng đời trạng thái | [State Machines](diagrams/07-architecture/state-machines/) |
| Cấu trúc dữ liệu | [ERD theo service](diagrams/07-architecture/erd/) |
| Triển khai và giám sát | [Deployment & Monitoring](DEPLOYMENT_MONITORING.md) |
| Hợp đồng tích hợp | [Integration & Security](INTEGRATION_SECURITY.md) |
| Kiểm thử | [Test Plan](TEST_PLAN.md) |
| Demo | [Demo Runbook](DEMO_RUNBOOK.md) |
