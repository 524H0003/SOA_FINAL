# Đặc tả Use Case — Payment Service

[Tổng quan](../USE_CASE.md) · [Chỉ mục](README.md)

**Sơ đồ trạng thái:** [Vòng đời lần thử thanh toán](../diagrams/07-architecture/state-machines/payment-attempt-state.puml)

![Vòng đời lần thử thanh toán](../public/07-architecture/state-machines/payment-attempt-state.png)

Phạm vi: UC-029–UC-033 thuộc Payment Service. Mỗi Use Case dùng một bảng Markdown có 14 trường. Cột của bảng là `Trường thông tin | Nội dung chi tiết`. Tài liệu tổng quan định nghĩa ACT và BR. Tài liệu này gọi ACT-09 là **Order Service**.

Mức ưu tiên chỉ là giá trị lập kế hoạch. Quyết định thiết kế đã được chốt. UC-014 chốt snapshot báo giá; UC-029 khóa báo giá phục vụ thanh toán. Trước thu tiền phải xác minh và bảo vệ giữ nguyên liệu cùng lượt voucher nếu có. Khi tiền chưa rõ, giữ pending và không giải phóng cam kết; thất bại cuối cùng hợp lệ mới giải phóng hold chưa tiêu thụ, thành công thì tiêu thụ. Chỉ xác nhận đơn khi thanh toán thành công **và** Inventory xác nhận tiêu thụ nguyên liệu. Thời điểm khóa đã chốt: khóa trước khi gửi cổng. **Payment Service ghi nhận và tạo biên nhận; sepay.vn là cổng demo/mặc định. Kiến trúc cho phép thêm cổng khác qua FR-044/BR-021, định tuyến theo phương thức và provider. Hệ thống chỉ nhận tiền, không hỗ trợ hoàn tiền.**

## UC-029: Thanh toán đơn hàng

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-029 |
| Use Case Name | Thanh toán đơn hàng |
| Version / Status | v1.0 — Baseline thiết kế |
| Priority | Cao |
| Primary Actor | ACT-01 (Khách hàng) hoặc ACT-02 (Thu ngân) |
| Secondary Actors | ACT-09 (Order Service), ACT-10 (Inventory Service), ACT-12 (Promotion Service) |
| Brief Description | Cho phép khách/thu ngân thanh toán đơn theo báo giá đã khóa, sau khi xác minh/bảo vệ hold nguyên liệu và lượt voucher; tạo payment attempt không trùng, theo dõi kết quả thu tiền. |
| Trigger | Khách/thu ngân chọn thanh toán đơn. |
| Preconditions | Có đơn thuộc phạm vi; chưa thanh toán thành công; lấy quote hiện hành từ Order. |
| Postconditions (Success) | Khởi tạo thành công: 1 payment attempt liên kết quote khóa, hold xác nhận, được bảo vệ; có kết quả cuối/chờ. Không tự xác nhận đơn chỉ vì tạo payment; cần thành công và Inventory consume. |
| Basic Flow | 1. Khách/Thu ngân chọn đơn, phương thức.<br>2. Payment/Order kiểm tra quyền, trạng thái; lấy snapshot giá, phiên bản từ Order, không tin amount trình duyệt.<br>3. Khách/Thu ngân xác nhận ưu đãi tùy chọn trước khóa báo giá.<br>4. Order/service chốt quote, xác nhận hold nguyên liệu/voucher; khóa quote UC-029, bảo vệ hold trước thu tiền. Khóa trước gửi cổng.<br>5. Payment ghi attempt: idempotency key, tiền/tiền tệ tin cậy, quote_version khóa.<br>6. Khách/Thu ngân + Payment thực hiện UC-030/031; hiển thị kết quả/chờ UC-032. |
| Alternative Flows | 3a — Không dùng ưu đãi/mã không hợp lệ: tiếp tục quote không giảm giá sau xác nhận.<br>5b — Retry cùng key/payload: trả attempt cũ, không tạo yêu cầu thu trùng. |
| Exception Flows | 2a–4 — Quote đổi/hold hết hạn/không đủ nguyên liệu: không thu tiền; yêu cầu checkout lại, xử lý hold cũ an toàn.<br>5b–6 — Đã gửi thu không rõ kết quả: giữ pending, hold nguyên liệu/voucher; đối soát, không coi timeout là thất bại, không tự release hold. |
| Business Rules (BR) | BR-007, BR-008, BR-009, BR-010, BR-018, BR-021 |

![UC-029 Hoạt động](../public/05-activities/05-payment-service/uc-029-pay-order.png)

![UC-029 Trình tự](../public/06-sequences/05-payment-service/uc-029-pay-order.png)

## UC-030: Thanh toán trực tuyến

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-030 |
| Use Case Name | Thanh toán trực tuyến |
| Version / Status | v1.0 — Baseline thiết kế |
| Priority | Cao |
| Primary Actor | ACT-01 (Khách hàng) hoặc ACT-02 (Thu ngân) |
| Secondary Actors | ACT-13 (Cổng thanh toán), ACT-09 (Order Service) |
| Brief Description | Cho phép khách/thu ngân trả tiền qua cổng bằng tiền/tiền tệ đã khóa, theo dõi qua tham chiếu ổn định, chỉ ghi nhận khi có chứng cứ xác minh. sepay.vn cổng demo mặc định; provider khác mở rộng qua FR-044/BR-021. |
| Trigger | Chọn phương thức trực tuyến trong UC-029. |
| Preconditions | Đáp ứng UC-029: quote khóa, hold nguyên liệu/voucher xác minh/bảo vệ, attempt có định danh. |
| Postconditions (Success) | Có tham chiếu cổng, kết quả xác minh/chờ; thông báo trình duyệt không thay thế xác nhận thanh toán. |
| Basic Flow | 1. Payment tạo yêu cầu cổng: attempt, tiền/tiền tệ khóa, khóa chống trùng.<br>2. Cổng cấp tham chiếu/phiên qua tích hợp phê duyệt.<br>3. Khách/Thu ngân thao tác trên kênh an toàn cổng.<br>4. Payment ghi chờ; tiếp nhận kết quả UC-032, cung cấp tra cứu. |
| Alternative Flows | 4a — Cổng trả kết quả cuối xác minh ngay: chuyển UC-032, không chờ callback 2.<br>3b — Người dùng rời trang: tiếp tục theo dõi; đóng trang ≠ cổng chưa thu tiền. |
| Exception Flows | 1a–4 — Timeout sau cổng nhận yêu cầu: pending/đối soát cùng tham chiếu, bảo vệ hold; không tạo thu mới tùy tiện, không tự release.<br>2b — Cổng từ chối cuối xác minh: ghi nhận UC-032, phát thất bại giải phóng hold chưa consume UC-028/036; không ghi thành công. |
| Business Rules (BR) | BR-009, BR-010, BR-018, BR-021 |

![UC-030 Hoạt động](../public/05-activities/05-payment-service/uc-030-online-payment.png)

![UC-030 Trình tự](../public/06-sequences/05-payment-service/uc-030-online-payment.png)

## UC-031: Ghi nhận thanh toán tiền mặt

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-031 |
| Use Case Name | Ghi nhận thanh toán tiền mặt |
| Version / Status | v1.0 — Baseline thiết kế |
| Priority | Cao |
| Primary Actor | ACT-02 (Thu ngân) |
| Secondary Actors | ACT-09 (Order Service) |
| Brief Description | Cho phép thu ngân có thẩm quyền xác nhận nhận đủ tiền mặt cho đơn theo báo giá khóa, ghi nhận người nhận/thời điểm, ngăn xác nhận lặp tạo thêm lần thu. |
| Trigger | Thu ngân chọn thu tiền mặt trong UC-029. |
| Preconditions | Quote khóa UC-029; hold nguyên liệu/voucher xác nhận/bảo vệ; thu ngân có quyền/phạm vi; người trả đã giao tiền. |
| Postconditions (Success) | Xác nhận nhận đủ tiền audit, xử lý UC-032; chưa xác nhận đơn nếu tồn chưa consume. |
| Basic Flow | 1. Thu ngân kiểm tra đơn, số phải trả, tiền thực nhận.<br>2. Payment kiểm tra quyền, quote/attempt, tiền nhận đủ theo chính sách.<br>3. Thu ngân xác nhận nhận tiền, trả thừa nếu chính sách áp dụng.<br>4. Payment thực hiện UC-032 nguồn thu ngân; lưu người xác nhận/thời điểm, trả kết quả. |
| Alternative Flows | 1a — Người trả đổi phương thức trước xác nhận: quay UC-029 sau kiểm tra chưa tác động thu; không coi tiền mặt đã xong. |
| Exception Flows | 2a — Tiền nhận chưa đủ/không có quyền: không xác nhận đã thanh toán đủ; giữ trạng thái, báo lý do.<br>4b — Lỗi lưu sau thực nhận: cảnh báo chờ đối soát, giữ pending/bảo vệ hold; retry cùng attempt, không yêu cầu khách nộp lần 2. |
| Business Rules (BR) | BR-004, BR-010, BR-011, BR-018 |

![UC-031 Hoạt động](../public/05-activities/05-payment-service/uc-031-cash-payment.png)

![UC-031 Trình tự](../public/06-sequences/05-payment-service/uc-031-cash-payment.png)

## UC-032: Xác nhận kết quả thanh toán

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-032 |
| Use Case Name | Xác nhận kết quả thanh toán |
| Version / Status | v1.0 — Baseline thiết kế |
| Priority | Cao |
| Primary Actor | ACT-13 (Cổng thanh toán) hoặc ACT-02 (Thu ngân) |
| Secondary Actors | ACT-14 (Message Broker), ACT-09 (Order Service), ACT-10 (Inventory Service), ACT-12 (Promotion Service) |
| Brief Description | Xác minh chứng cứ thu tiền từ cổng/thu ngân, ghi kết quả không trùng, phát sự kiện tin cậy cho Order/Inventory/Promotion xử lý cam kết không suy đoán tiền. |
| Trigger | Callback, kết quả truy vấn cổng, xác nhận tiền mặt hợp lệ. |
| Preconditions | Có attempt, nguồn chứng cứ xác minh; liên kết order/quote/hold. |
| Postconditions (Success) | Kết quả hợp lệ lưu kèm sự kiện trong giao dịch Payment; publish retry. Kết quả sai không đổi trạng thái cuối. Chưa rõ tiền → pending; thành công → consume; thất bại cuối hợp lệ → release hold chưa consume. |
| Basic Flow | 1. Cổng/Thu ngân gửi chứng cứ kết quả, tham chiếu attempt.<br>2. Payment xác minh nguồn/quyền/chữ ký theo hợp đồng: order, amount, currency, định danh kết quả.<br>3. Payment kiểm tra trùng, chuyển trạng thái hợp lệ; lưu kết quả cuối, paid_at (thành công), outbox cùng giao dịch.<br>4. Payment+Broker phát PaymentSucceeded/Failed có event_id; retry khi chưa gửi.<br>5. Payment trả xác nhận; Order/Inventory/Promotion xử lý sự kiện độc lập, không cập nhật DB nhau.<br>6. Inventory/Promotion consume (thành công), release hold chưa consume (thất bại cuối hợp lệ) UC-028/036; Order xác nhận đơn sau thành công + Inventory consume. |
| Alternative Flows | 1a — Không callback nhưng truy vấn cổng có kết quả: xử lý cùng quy tắc xác minh/dedup.<br>3b — Cùng kết quả đã commit: trả kết quả cũ; paid_at/hiệu lực không đổi.<br>2c — Kết quả trễ/mâu thuẫn cần đối soát: giữ PAYMENT_PENDING, ghi audit, chuyển đối soát thủ công; không tự release hold khi tiền chưa rõ. |
| Exception Flows | 2a — Sai chữ ký/quyền/amount/liên kết: từ chối xác nhận cuối, ghi audit an toàn, đối soát khi cần.<br>3b — Kết quả cuối mâu thuẫn/sai thứ tự: không ghi đè mù; giữ PAYMENT_PENDING (FR-042), chuyển đối soát, không tự release hold khi tiền chưa rõ.<br>3c–4 — Commit/publish lỗi: commit lỗi rollback; publish lỗi outbox retry, không ghi thêm lần thu. |
| Business Rules (BR) | BR-009, BR-010, BR-011, BR-018, BR-021 |

![UC-032 Hoạt động](../public/05-activities/05-payment-service/uc-032-confirm-payment.png)

![UC-032 Trình tự](../public/06-sequences/05-payment-service/uc-032-confirm-payment.png)

![UC-032 Đối soát kết quả trễ/mâu thuẫn](../public/06-sequences/05-payment-service/uc-032-payment-reconciliation.png)

## UC-033: Tra cứu giao dịch và biên nhận

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-033 |
| Use Case Name | Tra cứu giao dịch và biên nhận |
| Version / Status | v1.0 — Baseline thiết kế |
| Priority | Trung bình |
| Primary Actor | ACT-01 (Khách hàng) hoặc ACT-02 (Thu ngân) |
| Secondary Actors | ACT-09 (Order Service) |
| Brief Description | Cho phép khách/thu ngân tra cứu attempt trong phạm vi, phân biệt tình trạng tiền, nhận biên nhận nghiệp vụ cho kết quả đủ điều kiện. |
| Trigger | Người dùng tra cứu tình trạng tiền hoặc đề nghị biên nhận. |
| Preconditions | Có quyền đọc giao dịch thuộc mình/phạm vi phục vụ. |
| Postconditions (Success) | Trả dữ liệu cho phép với trạng thái rõ; không tạo/sửa giao dịch thu tiền. |
| Basic Flow | 1. Khách/Thu ngân cung cấp tham chiếu thanh toán/đơn/giao dịch hoặc bộ lọc.<br>2. Payment kiểm tra quyền, tìm attempt phù hợp trong phạm vi.<br>3. Payment trả tiền, phương thức, trạng thái, tham chiếu, thời điểm; phân biệt chờ/thất bại/hoàn tất.<br>4. Payment cung cấp biên nhận nghiệp vụ cho giao dịch đủ điều kiện theo mẫu duyệt. |
| Alternative Flows | 3a — Giao dịch pending: hiển thị chờ, đề nghị đối soát; không phát biên nhận đã thu.<br>2b — Order nhiều attempt: trả lịch sử/phân trang rõ, thể hiện từng attempt (lần thử lại BR-007, không chia nhỏ tiền). |
| Exception Flows | 2a — Không tham chiếu/quyền: trả lỗi phù hợp, không tiết lộ giao dịch ngoài phạm vi.<br>4b — Chưa có mẫu/khả năng phát hành: chỉ trả bản ghi trạng thái, không tuyên bố đã phát hóa đơn thuế. |
| Business Rules (BR) | BR-004, BR-018, BR-021 |

![UC-033 Hoạt động](../public/05-activities/05-payment-service/uc-033-query-transactions.png)

![UC-033 Trình tự](../public/06-sequences/05-payment-service/uc-033-query-transactions.png)
