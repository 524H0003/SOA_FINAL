# Đặc tả Use Case — Payment Service

[Tổng quan](../USE_CASE.md) · [Chỉ mục](README.md)

**Sơ đồ trạng thái:** [Vòng đời lần thử thanh toán](../diagrams/07-architecture/state-machines/payment-attempt-state.puml)

![Vòng đời lần thử thanh toán](../public/07-architecture/state-machines/payment-attempt-state.png)

Phạm vi: `UC-029`–`UC-033`, `UC-045` thuộc Payment Service. Mỗi Use Case dùng một bảng Markdown có 14 trường (`Trường thông tin | Nội dung chi tiết`). Tài liệu tổng quan định nghĩa ACT, SYS và BR.

`UC-014` chốt bản chụp báo giá; `UC-029` hoặc `UC-045` khóa báo giá phục vụ thanh toán. Trước khi thu tiền phải xác minh và bảo vệ hold nguyên liệu cùng lượt voucher (khi có). Khi tiền chưa rõ, giữ `PAYMENT_PENDING` và không giải phóng hold; thất bại cuối cùng hợp lệ mới giải phóng hold chưa tiêu thụ, thành công thì tiêu thụ. `sepay.vn` là cổng demo mặc định (xác thực webhook bằng `Authorization: Apikey <key>` theo chế độ từ chối mặc định); hệ thống chỉ nhận tiền, không hỗ trợ hoàn tiền. Tiền tip tách biệt khỏi doanh thu món ăn để hạch toán vào quỹ tiền tip (`BR-023`).

## UC-029: Thanh toán đơn hàng

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-029 |
| Use Case Name | Thanh toán đơn hàng |
| Version / Status | v3.0 — Đã chốt |
| Priority | Cao |
| Primary Actor | ACT-01 (Khách hàng), ACT-02 (Nhân viên phục vụ) |
| Secondary Actors | SYS-03 (Order Service), SYS-04 (Inventory Service), SYS-05 (Payment Service), SYS-06 (Promotion Service) |
| Brief Description | Cho phép khách hàng hoặc nhân viên phục vụ thanh toán một đơn theo báo giá đã khóa sau khi xác minh và bảo vệ hold nguyên liệu cùng lượt voucher; tạo lần thử thu tiền có `idempotency_key` chống trùng. |
| Trigger | Khách hàng hoặc Nhân viên phục vụ chọn thanh toán đơn. |
| Preconditions | Đơn thuộc phạm vi quyền, chưa thanh toán thành công và có quote hiện hành từ Order Service. |
| Postconditions (Success) | Tạo 1 lần thử thu tiền liên kết quote khóa và cấu hình cổng; hold nguyên liệu/voucher được bảo vệ sang `PAYMENT_PENDING`. |
| Basic Flow | 1. Khách hàng hoặc Nhân viên phục vụ chọn đơn và phương thức thanh toán (`POST /api/v1/payments/attempts`).<br>2. Payment kiểm tra quyền, gọi Order lấy bản chụp giá và `quote_version` hiện hành.<br>3. Người dùng xác nhận mã ưu đãi tùy chọn trước khi khóa báo giá.<br>4. Order khóa quote, bảo vệ hold nguyên liệu và voucher sang `PAYMENT_PENDING`.<br>5. Payment ghi `payment_attempts` kèm `idempotency_key`, `gateway_config_id` và `provider`.<br>6. Thực hiện `UC-030` (trực tuyến) hoặc `UC-031` (tiền mặt tại quầy). |
| Alternative Flows | 3a — Không áp mã ưu đãi: tiếp tục với quote không giảm giá.<br>5a — Thử lại cùng `Idempotency-Key`: trả lần thử thu tiền đã tạo, không phát sinh yêu cầu thu trùng. |
| Exception Flows | 2a — Quote thay đổi, hold hết hạn hoặc thiếu nguyên liệu: từ chối `409 Conflict`, yêu cầu chốt đơn lại.<br>6a — Đã gửi thu nhưng chưa rõ kết quả: giữ `PAYMENT_PENDING`, bảo vệ hold để đối soát. |
| Business Rules (BR) | BR-007, BR-008, BR-009, BR-010, BR-018, BR-021 |

![UC-029 Hoạt động](../public/05-activities/05-payment-service/uc-029-pay-order.png)

![UC-029 Trình tự](../public/06-sequences/05-payment-service/uc-029-pay-order.png)

## UC-030: Thanh toán trực tuyến

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-030 |
| Use Case Name | Thanh toán trực tuyến |
| Version / Status | v3.0 — Đã chốt |
| Priority | Cao |
| Primary Actor | ACT-01 (Khách hàng), ACT-02 (Nhân viên phục vụ) |
| Secondary Actors | SYS-03 (Order Service), SYS-05 (Payment Service), SYS-07 (Cổng thanh toán ngoài) |
| Brief Description | Khởi tạo thanh toán trực tuyến qua cổng cấu hình (`sepay.vn` mặc định sinh mã VietQR và mã tham chiếu giao dịch), tiếp nhận webhook xác thực `Authorization: Apikey <key>` (từ chối mặc định) hoặc HMAC theo nhà cung cấp và lưu bằng chứng `PaymentEvidenceReceived` chuyển cho `UC-032`. |
| Trigger | Chọn phương thức thanh toán trực tuyến trong `UC-029` hoặc `UC-045`. |
| Preconditions | Đáp ứng `UC-029`/`UC-045`: quote đã khóa, hold được bảo vệ, cấu hình cổng đang hoạt động và đã cấu hình khóa xác thực webhook. |
| Postconditions (Success) | Sinh mã tham chiếu + đường dẫn/VietQR thanh toán; webhook hợp lệ được xác thực, ghi bằng chứng thô và chuyển sang `UC-032`. |
| Basic Flow | 1. Payment chọn cấu hình cổng đang hoạt động (`PaymentGatewayConfig`) và tạo yêu cầu thanh toán (`POST /api/v1/payments/online`).<br>2. Hệ thống sinh mã tham chiếu thanh toán và URL/mã VietQR (`sepay.vn`) với số tiền lấy từ quote đã khóa phía server.<br>3. Khách hàng thực hiện chuyển khoản quét VietQR.<br>4. Cổng thanh toán gọi webhook (`POST /api/v1/payments/webhooks/sepay`); Payment xác thực theo chế độ từ chối mặc định header `Authorization: Apikey <key>` (hoặc HMAC với nhà cung cấp tương ứng), đối chiếu `accountNumber`, lưu bằng chứng thô và phát `PaymentEvidenceReceived` chuyển cho `UC-032`. |
| Alternative Flows | 3a — Khách rời màn hình sau khi chuyển khoản: hệ thống tiếp tục nhận webhook hoặc đối soát trạng thái mà không mất giao dịch. |
| Exception Flows | 4a — Thiếu/sai `Apikey`, khóa chưa cấu hình hoặc sai `accountNumber`: trả `401`/`400`, không xác nhận thanh toán.<br>4b — Timeout hoặc kết quả trễ: chuyển `RECONCILING` / `PAYMENT_PENDING`, giữ nguyên bảo vệ hold. |
| Business Rules (BR) | BR-009, BR-010, BR-018, BR-021 |

![UC-030 Hoạt động](../public/05-activities/05-payment-service/uc-030-online-payment.png)

![UC-030 Trình tự](../public/06-sequences/05-payment-service/uc-030-online-payment.png)

## UC-031: Ghi nhận thanh toán tiền mặt

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-031 |
| Use Case Name | Ghi nhận thanh toán tiền mặt |
| Version / Status | v3.0 — Đã chốt |
| Priority | Cao |
| Primary Actor | ACT-02 (Nhân viên phục vụ) |
| Secondary Actors | SYS-03 (Order Service), SYS-05 (Payment Service) |
| Brief Description | Nhân viên phục vụ có quyền `PAYMENT_MAN` xác nhận đã nhận đủ tiền mặt tại quầy theo báo giá khóa, ghi nhận bằng chứng có kiểm toán và chuyển tới `UC-032` để chốt kết quả. |
| Trigger | Nhân viên phục vụ chọn thu tiền mặt trong `UC-029` hoặc `UC-045`. |
| Preconditions | Quote đã khóa; lần thử thu tiền ở trạng thái `PENDING_CASH`; tài khoản có quyền `PAYMENT_MAN`; khách đã giao đủ tiền. |
| Postconditions (Success) | Lưu bằng chứng thu tiền mặt kèm kiểm toán người xác nhận và phát `PaymentEvidenceReceived` tới `UC-032`. |
| Basic Flow | 1. Nhân viên phục vụ kiểm tra đơn, tổng phải thu và tiền mặt thực nhận.<br>2. Payment kiểm tra quyền `PAYMENT_MAN`, trạng thái `PENDING_CASH` và đối chiếu số tiền nhận đủ.<br>3. Nhân viên phục vụ xác nhận thu tiền (`POST /api/v1/payments/cash`).<br>4. Payment lưu bằng chứng tiền mặt kèm kiểm toán và kích hoạt `UC-032` chốt giao dịch thành công. |
| Alternative Flows | 1a — Khách đổi sang chuyển khoản trực tuyến trước khi xác nhận thu tiền mặt: chuyển sang `UC-030` khi chưa phát sinh bằng chứng thu. |
| Exception Flows | 2a — Số tiền thực nhận thiếu, thiếu quyền `PAYMENT_MAN` hoặc lần thử thu tiền đã được xác nhận trước đó: trả `400`/`403`/`409`. |
| Business Rules (BR) | BR-004, BR-010, BR-011, BR-018 |

![UC-031 Hoạt động](../public/05-activities/05-payment-service/uc-031-cash-payment.png)

![UC-031 Trình tự](../public/06-sequences/05-payment-service/uc-031-cash-payment.png)

## UC-032: Xác nhận kết quả thanh toán

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-032 |
| Use Case Name | Xác nhận kết quả thanh toán |
| Version / Status | v3.0 — Đã chốt |
| Priority | Cao |
| Primary Actor | SYS-07 (Cổng thanh toán ngoài), ACT-02 (Nhân viên phục vụ) |
| Secondary Actors | SYS-03 (Order Service), SYS-04 (Inventory Service), SYS-05 (Payment Service), SYS-06 (Promotion Service), SYS-08 (Bộ trung chuyển thông điệp) |
| Brief Description | Xác minh bằng chứng thu tiền, chốt trạng thái cuối `SUCCEEDED` hoặc `FAILED` không trùng lặp (có khóa dòng dữ liệu), ghi `payment_results`, `receipts` và `event_outbox` trong cùng giao dịch để Order/Inventory/Promotion xử lý bất đồng bộ; hỗ trợ đối soát giao dịch kết quả trễ. |
| Trigger | Nhận `PaymentEvidenceReceived`, phản hồi gọi lại từ cổng thanh toán hoặc tác vụ đối soát thủ công/định kỳ. |
| Preconditions | Lần thử thu tiền tồn tại ở trạng thái hợp lệ và có bằng chứng cần xác minh. |
| Postconditions (Success) | Kết quả xác minh lưu kèm `paid_at` ổn định (UTC) và `event_outbox` trong cùng giao dịch; Order, Inventory và Promotion phản ứng độc lập qua RabbitMQ. |
| Basic Flow | 1. Payment tiếp nhận bằng chứng từ webhook cổng thanh toán hoặc xác nhận tiền mặt (`POST /api/v1/payments/results`).<br>2. Payment khóa dòng lần thử thu tiền (`SELECT ... FOR UPDATE`), xác minh nguồn/khóa xác thực, số tiền và tiền tệ.<br>3. Payment chống trùng theo `transaction_id`, cập nhật trạng thái `SUCCEEDED` hoặc `FAILED`, ghi `payment_results`, phát hành `receipts` (khi `SUCCEEDED`) và ghi `event_outbox` trong cùng giao dịch.<br>4. Tác vụ chuyển outbox phát `PaymentSucceeded` hoặc `PaymentFailed` kèm `event_id` lên RabbitMQ.<br>5. Inventory và Promotion tiêu thụ hoặc giải phóng hold; Order xác nhận đơn `CONFIRMED` khi nhận đủ `PaymentSucceeded` và `StockConsumed`. |
| Alternative Flows | 1a — Kết quả trễ hoặc chưa rõ: chuyển `RECONCILING` / `PAYMENT_PENDING`, ghi lịch sử đối soát (`GET /api/v1/payments/reconciliation-history?from={date}&to={date}`) và tiếp tục bảo vệ hold.<br>3a — Webhook lặp cùng `transaction_id`: trả `already_processed` (idempotent), không ghi lặp hay phát sự kiện lặp. |
| Exception Flows | 2a — Sai khóa xác thực/chữ ký hoặc số tiền chuyển nhỏ hơn số tiền cần thu: từ chối xác nhận `SUCCEEDED`, ghi kiểm toán phục vụ đối soát. |
| Business Rules (BR) | BR-009, BR-010, BR-011, BR-018, BR-021 |

![UC-032 Hoạt động](../public/05-activities/05-payment-service/uc-032-confirm-payment.png)

![UC-032 Trình tự](../public/06-sequences/05-payment-service/uc-032-confirm-payment.png)

![UC-032 Đối soát kết quả trễ/mâu thuẫn](../public/06-sequences/05-payment-service/uc-032-payment-reconciliation.png)

## UC-033: Tra cứu giao dịch và biên nhận

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-033 |
| Use Case Name | Tra cứu giao dịch và biên nhận |
| Version / Status | v3.0 — Đã chốt |
| Priority | Trung bình |
| Primary Actor | ACT-01 (Khách hàng), ACT-02 (Nhân viên phục vụ) |
| Secondary Actors | SYS-03 (Order Service), SYS-05 (Payment Service) |
| Brief Description | Cho phép khách hàng hoặc nhân viên phục vụ tra cứu lịch sử giao dịch thanh toán theo phạm vi quyền và xem biên nhận cho các giao dịch đã `SUCCEEDED`. |
| Trigger | Người dùng tra cứu tình trạng thanh toán hoặc xem biên nhận giao dịch. |
| Preconditions | Có phiên bàn QR thuộc sở hữu hoặc tài khoản có quyền đọc giao dịch của chi nhánh. |
| Postconditions (Success) | Trả danh sách giao dịch, mã tham chiếu, tiền tip (khi có) và biên nhận hợp lệ; thao tác đọc không sửa giao dịch. |
| Basic Flow | 1. Người dùng gửi tiêu chí tra cứu theo mã đơn, khoảng ngày hoặc trạng thái (`GET /api/v1/payments/transactions?order_id={oid}&from={date}&to={date}&status={status}`).<br>2. Payment kiểm tra quyền và lọc các lần thử thu tiền thuộc phạm vi hợp lệ.<br>3. Payment trả số tiền, tiền tip, phương thức, trạng thái và thời điểm thanh toán.<br>4. Người dùng yêu cầu xem biên nhận chi tiết (`GET /api/v1/payments/transactions/{attemptId}/receipt`) cho giao dịch `SUCCEEDED`. |
| Alternative Flows | 3a — Giao dịch đang `PENDING_CASH`, `PAYMENT_PENDING` hoặc `RECONCILING`: hiển thị trạng thái chờ, chưa cấp biên nhận đã thu. |
| Exception Flows | 2a — Ngoài phạm vi quyền hoặc mã giao dịch không tồn tại: trả `403`/`404`. |
| Business Rules (BR) | BR-004, BR-017, BR-018, BR-021 |

![UC-033 Hoạt động](../public/05-activities/05-payment-service/uc-033-query-transactions.png)

![UC-033 Trình tự](../public/06-sequences/05-payment-service/uc-033-query-transactions.png)

## UC-045: Thanh toán gộp phiên bàn và ghi nhận tiền tip

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-045 |
| Use Case Name | Thanh toán gộp phiên bàn và ghi nhận tiền tip |
| Version / Status | v3.0 — Đã chốt |
| Priority | Cao |
| Primary Actor | ACT-01 (Khách hàng), ACT-02 (Nhân viên phục vụ) |
| Secondary Actors | SYS-02 (Restaurant Service), SYS-03 (Order Service), SYS-04 (Inventory Service), SYS-05 (Payment Service), SYS-06 (Promotion Service) |
| Brief Description | Cho phép thanh toán gộp toàn bộ các đợt đơn chưa thanh toán của cùng một phiên bàn trong một giao dịch duy nhất, tùy chọn ghi nhận tiền tip (`tip_amount >= 0`) hạch toán tách biệt vào quỹ tiền tip và tùy chọn tự động đóng phiên bàn (`UC-012`) ngay khi tất toán thành công. |
| Trigger | Khách hàng bấm thanh toán toàn bộ bàn (kèm tùy chọn tiền tip) hoặc Nhân viên phục vụ chọn tất toán / tất toán & đóng bàn trên POS. |
| Preconditions | Phiên bàn đang mở và có ít nhất 1 đơn chưa thanh toán; người thao tác có phiên QR hợp lệ (`ACT-01`) hoặc quyền `PAYMENT_MAN` (`ACT-02`). |
| Postconditions (Success) | Tạo 1 bản ghi `session_settlements` và lần thử thu tiền gộp theo `idempotency_key`; khi `SUCCEEDED`, toàn bộ đơn trong phiên được xác nhận thanh toán, `tip_amount` (khi `> 0`) ghi tách vào `tip_records`, và phiên bàn được đóng (khi chọn `close_session = true` và bếp hoàn tất). |
| Basic Flow | 1. Người dùng gửi yêu cầu tất toán phiên bàn gồm `session_id`, `payment_method`, `tip_amount` (`>= 0`), `close_session` (`true`/`false`) và `Idempotency-Key` (`POST /api/v1/payments/session-settlement`).<br>2. Payment kiểm tra quyền, gọi Order lấy toàn bộ đơn chưa thanh toán cùng `quote_version` của phiên và tính `food_total` (tách riêng với `tip_amount`).<br>3. Payment bảo vệ hold nguyên liệu/voucher của tất cả đơn liên quan, ghi `session_settlements` và tạo lần thử thu tiền gộp với `payable_total = food_total + tip_amount`.<br>4. Thực hiện thu tiền trực tuyến (`UC-030`) hoặc tiền mặt (`UC-031`) và xác nhận kết quả (`UC-032`).<br>5. Khi `SUCCEEDED`, Payment ghi nhận `tip_records` (nếu `tip_amount > 0`) để phục vụ tra cứu quỹ tiền tip (`GET /api/v1/payments/tips?branch_id={branchId}&from={date}&to={date}`) và gọi `UC-012` đóng phiên bàn khi `close_session = true` và điều kiện bếp đạt chuẩn. |
| Alternative Flows | 1a — `tip_amount = 0`: thực hiện tất toán bình thường, không tạo bản ghi `tip_records`.<br>1b — Thử lại cùng `Idempotency-Key`: trả `session_settlement` hiện có, không tạo giao dịch thu lặp.<br>5a — `close_session = false`: giữ phiên bàn mở để khách tiếp tục dùng bữa hoặc gọi thêm đợt mới. |
| Exception Flows | 2a — Phiên không có đơn chưa thanh toán, có đơn đang `PAYMENT_PENDING` hoặc `tip_amount < 0`: từ chối `400`/`409`.<br>5b — `close_session = true` nhưng bếp chưa hoàn tất món: thanh toán vẫn thành công, trả cảnh báo giữ phiên mở chờ hoàn tất bếp trước khi đóng bàn. |
| Business Rules (BR) | BR-004, BR-006, BR-007, BR-009, BR-010, BR-011, BR-021, BR-023 |

![UC-045 Hoạt động](../public/05-activities/05-payment-service/uc-045-session-settlement-tip.png)

![UC-045 Trình tự](../public/06-sequences/05-payment-service/uc-045-session-settlement-tip.png)
