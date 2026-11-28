# Đặc tả Use Case — Payment Service

[Tổng quan](../USE_CASE.md) · [Chỉ mục](README.md)

**Sơ đồ trạng thái:** [Vòng đời lần thử thanh toán](../diagrams/07-architecture/state-machines/payment-attempt-state.puml)

![Vòng đời lần thử thanh toán](../public/07-architecture/state-machines/payment-attempt-state.png)

Phạm vi: UC-029–UC-033 thuộc Payment Service. Mỗi Use Case dùng một bảng Markdown có 14 trường (`Trường thông tin | Nội dung chi tiết`). Tài liệu tổng quan định nghĩa ACT và BR.

UC-014 chốt snapshot báo giá; UC-029 khóa báo giá phục vụ thanh toán. Trước thu tiền phải xác minh và bảo vệ giữ nguyên liệu cùng lượt voucher nếu có. Khi tiền chưa rõ, giữ pending và không giải phóng cam kết; thất bại cuối cùng hợp lệ mới giải phóng hold chưa tiêu thụ, thành công thì tiêu thụ. **sepay.vn là cổng demo/mặc định; hệ thống chỉ nhận tiền, không hỗ trợ hoàn tiền.** **Vai trò: Khách hàng (ACT-01), Nhân viên phục vụ (ACT-02). Hệ thống hỗ trợ: User Service (SYS-01), Restaurant Service (SYS-02), Order Service (SYS-03), Inventory Service (SYS-04), Payment Service (SYS-05), Promotion Service (SYS-06), Cổng thanh toán (SYS-07), Message Broker (SYS-08).**

## UC-029: Thanh toán đơn hàng

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-029 |
| Use Case Name | Thanh toán đơn hàng |
| Version / Status | v2.0 — Đã đồng bộ với Frontend |
| Priority | Cao |
| Primary Actor | ACT-01 (Khách hàng) hoặc ACT-02 (Nhân viên phục vụ) |
| Secondary Actors | SYS-03 (Order Service), SYS-04 (Inventory Service), SYS-06 (Promotion Service) |
| Brief Description | Cho phép khách hàng hoặc nhân viên phục vụ thanh toán đơn theo báo giá đã khóa, sau khi xác minh/bảo vệ hold nguyên liệu và lượt voucher; tạo payment attempt không trùng. |
| Trigger | Khách hàng / Nhân viên phục vụ chọn thanh toán đơn. |
| Preconditions | Có đơn thuộc phạm vi; chưa thanh toán thành công; lấy quote hiện hành từ Order. |
| Postconditions (Success) | Tạo 1 payment attempt liên kết quote khóa, hold được bảo vệ sang `PAYMENT_PENDING`. |
| Basic Flow | 1. Khách / Nhân viên phục vụ chọn đơn và phương thức thanh toán.<br>2. Payment/Order kiểm tra quyền, trạng thái; lấy snapshot giá, phiên bản từ Order.<br>3. Khách / Nhân viên phục vụ xác nhận ưu đãi tùy chọn trước khóa báo giá.<br>4. Order chốt quote, bảo vệ hold nguyên liệu/voucher trước thu tiền.<br>5. Payment ghi attempt với idempotency key, `gateway_config_id`, `provider`.<br>6. Thực hiện UC-030 (trực tuyến) hoặc UC-031 (tiền mặt tại quầy). |
| Alternative Flows | 3a — Không dùng ưu đãi: tiếp tục quote không giảm giá.<br>5b — Retry cùng idempotency key: trả attempt cũ, không tạo yêu cầu thu trùng. |
| Exception Flows | 2a–4 — Quote đổi/hold hết hạn/không đủ nguyên liệu: không thu tiền, yêu cầu checkout lại.<br>5b–6 — Đã gửi thu chưa rõ kết quả: giữ `PAYMENT_PENDING`, bảo vệ hold để đối soát. |
| Business Rules (BR) | BR-007, BR-008, BR-009, BR-010, BR-018, BR-021 |

![UC-029 Hoạt động](../public/05-activities/05-payment-service/uc-029-pay-order.png)

![UC-029 Trình tự](../public/06-sequences/05-payment-service/uc-029-pay-order.png)

## UC-030: Thanh toán trực tuyến

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-030 |
| Use Case Name | Thanh toán trực tuyến |
| Version / Status | v2.0 — Đã đồng bộ với Frontend |
| Priority | Cao |
| Primary Actor | ACT-01 (Khách hàng) hoặc ACT-02 (Nhân viên phục vụ) |
| Secondary Actors | SYS-07 (Cổng thanh toán), SYS-03 (Order Service) |
| Brief Description | Cho phép trả tiền qua cổng thanh toán trực tuyến (`sepay.vn` mặc định), lưu bằng chứng kết quả thô (`PaymentEvidenceReceived`) để xác nhận tại UC-032. |
| Trigger | Chọn phương thức trực tuyến trong UC-029. |
| Preconditions | Đáp ứng UC-029: quote khóa, hold bảo vệ, attempt có định danh. |
| Postconditions (Success) | Có tham chiếu cổng, bằng chứng webhook/callback được tiếp nhận để UC-032 xử lý. |
| Basic Flow | 1. Payment tạo yêu cầu qua cổng thanh toán theo `PaymentGatewayConfig`.<br>2. Cổng cấp đường dẫn / mã QR thanh toán.<br>3. Khách / Nhân viên phục vụ xác nhận thanh toán qua sepay.vn.<br>4. Cổng gọi callback về Payment; Payment xác thực chữ ký, lưu bằng chứng thô và phát `PaymentEvidenceReceived` để UC-032 xác nhận. |
| Alternative Flows | 3b — Người dùng rời trang sau khi trả: hệ thống vẫn tiếp nhận webhook hoặc truy vấn đối soát. |
| Exception Flows | 1a–4 — Timeout chưa rõ kết quả: chuyển `RECONCILING` / `PAYMENT_PENDING`, giữ nguyên hold. |
| Business Rules (BR) | BR-009, BR-010, BR-018, BR-021 |

![UC-030 Hoạt động](../public/05-activities/05-payment-service/uc-030-online-payment.png)

![UC-030 Trình tự](../public/06-sequences/05-payment-service/uc-030-online-payment.png)

## UC-031: Ghi nhận thanh toán tiền mặt

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-031 |
| Use Case Name | Ghi nhận thanh toán tiền mặt |
| Version / Status | v2.0 — Đã đồng bộ với Frontend |
| Priority | Cao |
| Primary Actor | ACT-02 (Nhân viên phục vụ) |
| Secondary Actors | SYS-03 (Order Service) |
| Brief Description | Cho phép Nhân viên phục vụ có thẩm quyền xác nhận nhận đủ tiền mặt tại quầy theo báo giá khóa, ghi nhận bằng chứng và phát sự kiện tới UC-032. |
| Trigger | Nhân viên phục vụ chọn thu tiền mặt trong UC-029. |
| Preconditions | Quote khóa UC-029; attempt ở trạng thái `PENDING_CASH`; Nhân viên phục vụ có quyền; khách đã giao đủ tiền. |
| Postconditions (Success) | Ghi nhận bằng chứng thu tiền mặt có audit, phát `PaymentEvidenceReceived` tới UC-032. |
| Basic Flow | 1. Nhân viên phục vụ kiểm tra đơn, số phải trả và tiền thực nhận.<br>2. Payment kiểm tra quyền, trạng thái `PENDING_CASH` và đối chiếu số tiền nhận.<br>3. Nhân viên phục vụ xác nhận thu tiền.<br>4. Payment lưu bằng chứng tiền mặt, phát `PaymentEvidenceReceived` tới UC-032 để chốt thành công. |
| Alternative Flows | 1a — Khách đổi sang chuyển khoản trước khi xác nhận: quay lại UC-029 khi chưa phát sinh bằng chứng thu. |
| Exception Flows | 2a — Tiền nhận không khớp/không đủ quyền: trả `400`/`403`, giữ nguyên trạng thái. |
| Business Rules (BR) | BR-004, BR-010, BR-011, BR-018 |

![UC-031 Hoạt động](../public/05-activities/05-payment-service/uc-031-cash-payment.png)

![UC-031 Trình tự](../public/06-sequences/05-payment-service/uc-031-cash-payment.png)

## UC-032: Xác nhận kết quả thanh toán

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-032 |
| Use Case Name | Xác nhận kết quả thanh toán |
| Version / Status | v2.0 — Đã đồng bộ với Frontend |
| Priority | Cao |
| Primary Actor | SYS-07 (Cổng thanh toán) hoặc ACT-02 (Nhân viên phục vụ) |
| Secondary Actors | SYS-08 (Message Broker), SYS-03 (Order Service), SYS-04 (Inventory Service), SYS-06 (Promotion Service) |
| Brief Description | Xác minh bằng chứng thu tiền, chốt trạng thái `SUCCEEDED`/`FAILED` không trùng và phát sự kiện tin cậy cho Order/Inventory/Promotion; hỗ trợ đối soát thủ công/định kỳ khi kết quả trễ. |
| Trigger | Nhận `PaymentEvidenceReceived`, callback cổng hoặc tác vụ đối soát. |
| Preconditions | Có attempt ở trạng thái hợp lệ và bằng chứng xác minh. |
| Postconditions (Success) | Kết quả hợp lệ lưu kèm outbox trong cùng giao dịch Payment; Order/Inventory/Promotion xử lý độc lập qua sự kiện. |
| Basic Flow | 1. Payment tiếp nhận bằng chứng từ cổng thanh toán hoặc Nhân viên phục vụ.<br>2. Payment xác minh chữ ký/quyền/số tiền/tiền tệ.<br>3. Payment dedup, cập nhật trạng thái `SUCCEEDED` hoặc `FAILED`, lưu `PaymentResult` và `event_outbox`.<br>4. Broker phát `PaymentSucceeded` / `PaymentFailed` có `event_id`.<br>5. Inventory & Promotion tiêu thụ hoặc giải phóng hold; Order xác nhận đơn khi đủ `PaymentSucceeded` + `StockConsumed`. |
| Alternative Flows | 1a — Kết quả trễ hoặc chưa rõ: chuyển `RECONCILING` / `PAYMENT_PENDING`, truy vấn lại cổng để đối soát kết quả cuối. |
| Exception Flows | 2a — Sai chữ ký/amount: từ chối xác nhận cuối, ghi audit để đối soát. |
| Business Rules (BR) | BR-009, BR-010, BR-011, BR-018, BR-021 |

![UC-032 Hoạt động](../public/05-activities/05-payment-service/uc-032-confirm-payment.png)

![UC-032 Trình tự](../public/06-sequences/05-payment-service/uc-032-confirm-payment.png)

![UC-032 Đối soát kết quả trễ/mâu thuẫn](../public/06-sequences/05-payment-service/uc-032-payment-reconciliation.png)

## UC-033: Tra cứu giao dịch và biên nhận

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-033 |
| Use Case Name | Tra cứu giao dịch và biên nhận |
| Version / Status | v2.0 — Đã đồng bộ với Frontend |
| Priority | Trung bình |
| Primary Actor | ACT-01 (Khách hàng) hoặc ACT-02 (Nhân viên phục vụ) |
| Secondary Actors | SYS-03 (Order Service) |
| Brief Description | Cho phép khách hàng / nhân viên phục vụ tra cứu lịch sử lần thử thanh toán trong phạm vi quyền và xuất biên nhận cho giao dịch `SUCCEEDED`. |
| Trigger | Người dùng tra cứu tình trạng tiền hoặc đề nghị xem biên nhận. |
| Preconditions | Có quyền đọc giao dịch thuộc phiên/chi nhánh phục vụ. |
| Postconditions (Success) | Trả dữ liệu giao dịch và biên nhận hợp lệ; thao tác đọc không sửa giao dịch. |
| Basic Flow | 1. Khách / Nhân viên phục vụ gửi mã đơn, mã giao dịch hoặc bộ lọc.<br>2. Payment kiểm tra quyền, tìm attempt phù hợp.<br>3. Payment trả số tiền, phương thức, trạng thái, thời điểm.<br>4. Payment cấp biên nhận nghiệp vụ cho giao dịch đã `SUCCEEDED`. |
| Alternative Flows | 3a — Giao dịch đang chờ (`PAYMENT_PENDING`/`RECONCILING`): hiển thị trạng thái chờ, chưa cấp biên nhận đã thu. |
| Exception Flows | 2a — Ngoài phạm vi quyền hoặc không tìm thấy: trả `403`/`404`. |
| Business Rules (BR) | BR-004, BR-018, BR-021 |

![UC-033 Hoạt động](../public/05-activities/05-payment-service/uc-033-query-transactions.png)

![UC-033 Trình tự](../public/06-sequences/05-payment-service/uc-033-query-transactions.png)
