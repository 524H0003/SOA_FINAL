# Kiến trúc hệ thống — SOA_FINAL

## 1. Mục đích và phạm vi

Tài liệu mô tả ý định kiến trúc của hệ thống quản lý nhà hàng lẩu theo hướng service (`SOA_FINAL`). Đây là baseline thiết kế đã đồng bộ hoàn toàn với giao diện Frontend hiện tại (`UC-002`–`UC-042`).

Hệ thống gồm bảy service: sáu service nghiệp vụ và một service hỗ trợ. Email Service không có Use Case nghiệp vụ riêng; Email chỉ tiêu thụ sự kiện từ Message Broker để gửi email onboarding cho tài khoản nhân sự mới do Quản trị HTTT tạo tại `UC-005` (sẵn sàng tích hợp Gmail SMTP).

## 2. Nguyên tắc kiến trúc

1. **Database per Service**: mỗi service sở hữu cơ sở dữ liệu riêng. Không đọc, ghi hoặc JOIN chéo database.
2. **Ownership rõ**: service chủ sở hữu quyết định trạng thái và phát sự kiện; service khác chỉ gửi yêu cầu hoặc phản ứng qua sự kiện.
3. **Choreography có hợp đồng**: RabbitMQ chuyển sự kiện có định danh; broker không quyết định kết quả nghiệp vụ.
4. **Idempotency và dedup**: mọi yêu cầu và sự kiện có định danh ổn định. Bản ghi dedup, thay đổi nghiệp vụ và outbox được ghi trong cùng giao dịch nội bộ; ack sau commit.
5. **Không giao dịch xuyên service**: nhất quán cuối cùng đạt được qua sự kiện, retry có kiểm soát và đối soát.
6. **Bảo toàn lịch sử**: xóa mềm theo BR-017; không ẩn danh hay xóa phá hủy dữ liệu tài chính, tồn kho và ưu đãi.

## 3. Trách nhiệm service và dữ liệu sở hữu

| Service | Vai trò | Dữ liệu sở hữu | UC liên quan |
| --- | --- | --- | --- |
| User Auth | Danh tính, phiên, xem hồ sơ cá nhân, quản trị tài khoản nhân sự (tạo, sửa, khóa, xóa mềm) và phân quyền RBAC Bitmask 8-bit. | Tài khoản nhân sự (`branch_id`), thông tin xác thực, phiên, ánh xạ vai trò `user_role` và lịch sử phân quyền. | UC-002–UC-006 |
| Restaurant | Chi nhánh, thực đơn, giá, trạng thái bán, bàn, phiên phục vụ và phản hồi khách hàng. | Chi nhánh, danh mục, món, bàn, phiên phục vụ, `CustomerFeedback`. | UC-007–UC-012, UC-042 |
| Order | Chủ đơn và báo giá; chuẩn bị, chốt, sửa, hủy, theo dõi đơn và điều phối bếp KDS. | Đơn, dòng món (`OrderItem.status`), quote có phiên bản, tiến độ phục vụ KDS. | UC-013–UC-018 |
| Inventory | Chủ nguyên liệu, kho mặc định chi nhánh, bảng giá NVL, kiểm soát Date & in tem Date, xuất hủy kho, BOM, tồn và giữ chỗ. | Nguyên liệu, lịch sử giá `IngredientPriceHistory`, kho mặc định (`is_default`), tồn (`primary_expiry_date`), ledger, quy chuẩn & tem Date (`ShelfLifeRule`, `ShelfLifeLabel`), `WasteDisposal`, BOM, hold. | UC-019–UC-028, UC-038–UC-040 |
| Payment | Chủ giao dịch tiền; tạo lần thử thu (trực tuyến / tiền mặt), xác minh kết quả và lưu chứng cứ. | `PaymentGatewayConfig`, `PaymentAttempt`, `PaymentResult`, biên nhận, outbox sự kiện tiền. | UC-029–UC-033 |
| Promotion | Chủ điều kiện ưu đãi, lượt voucher và tổng hợp báo cáo ưu đãi / Ma trận Doanh thu & Cost theo ngày. | Chiến dịch, voucher, hold voucher, lịch sử sử dụng. | UC-034–UC-037, UC-041 |
| Email | Service hỗ trợ gửi email onboarding nhân sự và thông báo hệ thống qua Message Broker. | `EmailQueue`, `EmailTemplate`, `email_delivery_log`. | Hỗ trợ UC-005 |

Order không sở hữu giá món; Restaurant là nguồn tin cậy. Payment không sở hữu nội dung đơn; Order là nguồn tin cậy của snapshot và quote. Inventory là nguồn tin cậy của tồn, giá vốn NVL, hạn sử dụng và hold. Promotion là nguồn tin cậy của điều kiện và lượt ưu đãi.

## 4. Giao tiếp giữa service

### 4.1. Giao tiếp đồng bộ

Giao tiếp đồng bộ dùng cho kiểm tra và lấy dữ liệu tin cậy ngay trước một quyết định nghiệp vụ:

- Order → User Auth: xác thực phiên và quyền.
- Order → Restaurant: kiểm tra món, giá, chi nhánh và phiên bàn.
- Order → Inventory: yêu cầu giữ, giải phóng hoặc tiêu thụ hold.
- Order → Promotion: kiểm tra điều kiện và giữ lượt voucher.
- Order → Payment: cung cấp snapshot/quote đã khóa để tạo attempt.
- Promotion (Báo cáo) → Order / Inventory / Payment: tổng hợp số liệu chỉ đọc cho báo cáo Doanh thu & Ma trận Cost (`UC-041`).

HTTP liên service đi qua lớp Client kế thừa `BaseClient`. Client đóng gói timeout, lỗi upstream và chuyển đổi lỗi sang ngữ cảnh service hiện tại.

### 4.2. Giao tiếp bất đồng bộ

Broker chuyển các sự kiện nghiệp vụ có `event_id`, phiên bản, thời điểm và `correlation_id`. Các luồng chính:

- `UserCreated` do User Auth phát khi Quản trị HTTT tạo tài khoản nhân sự (`UC-005`), để Email Service gửi email onboarding qua Gmail SMTP.
- `PaymentEvidenceReceived`, `PaymentSucceeded`, `PaymentFailed`, `PaymentReconciliationRequired` do Payment phát.
- `StockConsumed`, `StockHoldReleased`, `StockReconciled` do Inventory phát.
- `VoucherConsumed`, `VoucherHoldReleased` do Promotion phát.
- `OrderConfirmed`, `OrderCancelled` do Order phát.

Mỗi consumer duy trì bảng `processed_events`. Sự kiện lặp cùng định danh không tạo thêm tác động. Outbox retry khi publish thất bại; DLQ nhận sự kiện vượt ngưỡng retry để đối soát thủ công.

## 5. Luồng nghiệp vụ trọng yếu

### 5.1. Chốt đơn và thanh toán

Trình tự khóa đã chốt:

1. Order chốt snapshot món, giá, phiên bản quote và bàn/chi nhánh (`UC-014`).
2. Inventory giữ nguyên liệu theo BOM (`UC-027`); Promotion giữ lượt voucher nếu có (`UC-036`).
3. Payment khóa attempt từ quote đã khóa, bảo vệ hold, chọn phương thức thu (trực tuyến `UC-030` hoặc tiền mặt `UC-031`) và resolve cấu hình cổng active theo `FR-044`/`BR-021`.
4. Cổng thanh toán hoặc Nhân viên phục vụ gửi bằng chứng về (`PaymentEvidenceReceived`), `UC-032` xác minh kết quả cuối; khi thành công, Inventory chuyển reserved sang consumed, Promotion chốt lượt, Order chỉ chuyển `CONFIRMED` sau khi nhận xác nhận consume.
5. Khi thất bại cuối cùng hoặc hủy hợp lệ (`UC-016`), hold chưa consume được release có định danh.
6. Khi tiền chưa rõ, giữ `PAYMENT_PENDING`, tiếp tục bảo vệ hold và chuyển `RECONCILING` để đối soát. Không tự expire hay release hold dù quá TTL gốc.

### 5.2. Tồn kho vật lý

Trong ngày, đơn bán chỉ thay đổi `available = physical - reserved`. `physical` (`quantity_on_hand`) chỉ giảm khi Quản lý thực hiện đối soát chốt sổ cuối ngày (`UC-024`) hoặc lập phiếu xuất hủy / hao hụt kho cho nguyên vật liệu hỏng, hết hạn (`UC-040`). Pick nguyên liệu sau consume không trừ tồn lần hai.

### 5.3. Không hoàn tiền

Hệ thống chỉ nhận tiền. Khi kết quả mâu thuẫn hoặc đến trễ, Payment giữ trạng thái chờ đối soát và phát `PaymentReconciliationRequired`. Không phát hành giao dịch hoàn tiền.

## 6. Nhất quán, retry và bù trừ

| Tình huống | Hành vi thiết kế |
| --- | --- |
| Commit DB thành công, publish thất bại | Outbox retry; không ghi thêm attempt hay hold mới. |
| Consumer nhận sự kiện trùng | Dedup theo `event_id`; không đổi trạng thái lần hai. |
| Payment trễ hoặc mâu thuẫn | Giữ `PAYMENT_PENDING` / `RECONCILING`; bảo vệ hold; chờ đối soát. |
| Inventory consume thất bại sau payment success | Giữ payment đã xác nhận, phát yêu cầu đối soát tồn; không tự xác nhận đơn. |
| Voucher không hợp lệ tại thời điểm thu | Bỏ voucher theo BR-014 hoặc hủy checkout; không áp giảm giá hai lần. |
| Hủy đơn có hold đã consume | Không tự đảo consume; chuyển đối soát theo chính sách đã duyệt. |

## 7. RBAC và ranh giới an toàn

Mô hình phân quyền dùng bảng tra cứu vai trò `user_role(role_name, role_bitmask)` theo chuẩn RBAC Bitmask 8-bit. Tài khoản `users` lưu `role_name` làm khóa ngoại tới bảng tra cứu này và gắn `branch_id` theo chi nhánh vận hành.

Mọi thao tác nghiệp vụ kiểm tra danh tính, quyền, sở hữu và phạm vi chi nhánh theo BR-004. `UC-005` chặn tự xóa chính mình và chặn xóa Quản trị HTTT cuối cùng; `UC-006` ngăn tự nâng quyền trái thẩm quyền. Phiên cookie HttpOnly/Secure/SameSite tuân thủ BR-003; không dùng Bearer.

## 8. Quyết định thiết kế và lý do

| Quyết định | Lý do |
| --- | --- |
| Tách Order và Payment | Order quản lý nội dung đơn; Payment quản lý tiền. Tránh một service vừa sửa giá vừa xác nhận thu. |
| Email là support service | Email phục vụ gửi thông báo onboarding nhân sự (`UC-005`) qua Gmail SMTP khi tích hợp broker. |
| 1 chi nhánh = 1 kho mặc định | Đơn giản hóa vận hành kiểm soát tồn kho, ngày hết hạn và giá vốn theo chi nhánh (`UC-020`). |
| Reserve trước, consume sau | Ngăn bán vượt tồn mà không trừ vật lý sớm. |
| `PAYMENT_PENDING` được bảo vệ | Kết quả tiền chưa rõ không được suy diễn là thất bại. |
| Outbox + dedup | Giảm tác động kép khi retry và phát lại sự kiện. |
| Chốt sổ cuối ngày & Xuất hủy riêng | Phản ánh đúng kiểm kê cuối ngày (`UC-024`) và xuất hủy NVL hỏng (`UC-040`). |
| Không hoàn tiền | Phù hợp phạm vi đã chốt; mọi sai lệch đi qua đối soát. |
| RabbitMQ, ngrok, sepay.vn, Gmail SMTP | Baseline hạ tầng cho broker, truy cập công khai, thanh toán trực tuyến và email hệ thống. |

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
