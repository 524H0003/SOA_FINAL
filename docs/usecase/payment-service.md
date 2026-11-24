# Đặc tả Use Case — Payment Service

[Tổng quan](../USE_CASE.md) · [Chỉ mục](README.md)

**Sơ đồ trạng thái:** [Vòng đời lần thử thanh toán](../diagrams/07-architecture/state-machines/payment-attempt-state.puml)

![Vòng đời lần thử thanh toán](../public/07-architecture/state-machines/payment-attempt-state.png)

Phạm vi: UC-029–UC-033 thuộc Payment Service. Mỗi Use Case dùng một bảng Markdown có 14 trường. Cột của bảng là `Trường thông tin | Nội dung chi tiết` theo `CONSTRAINTS.md` §13.9. Tài liệu tổng quan định nghĩa ACT và BR. Tài liệu này gọi ACT-09 là **Order Service**.

Mức ưu tiên chỉ là giá trị lập kế hoạch. Quyết định thiết kế đã được chốt. UC-014 chốt snapshot báo giá; UC-029 khóa báo giá phục vụ thanh toán. Trước thu tiền phải xác minh và bảo vệ giữ nguyên liệu cùng lượt voucher nếu có. Khi tiền chưa rõ, giữ pending và không giải phóng cam kết; thất bại cuối cùng hợp lệ mới giải phóng hold chưa tiêu thụ, thành công thì tiêu thụ. Chỉ xác nhận đơn khi thanh toán thành công **và** Inventory xác nhận tiêu thụ nguyên liệu. Thời điểm khóa đã chốt: khóa trước khi gửi cổng. **Payment Service ghi nhận và tạo biên nhận; sepay.vn là cổng demo/mặc định. Kiến trúc cho phép thêm cổng khác qua FR-044/BR-021, định tuyến theo phương thức và provider. Hệ thống chỉ nhận tiền, không hỗ trợ hoàn tiền.**

## UC-029: Thanh toán đơn hàng

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-029 |
| Use Case Name | Thanh toán đơn hàng |
| Version / Status | v1.0 — Baseline thiết kế |
| Priority | Cao |
| Primary Actor | ACT-01 hoặc ACT-02 |
| Secondary Actors | ACT-09, ACT-10, ACT-12 |
| Brief Description | Cho phép khách hàng hoặc thu ngân thanh toán đơn theo báo giá tin cậy đã khóa, sau khi xác minh và bảo vệ giữ nguyên liệu cùng lượt voucher nếu có; tạo lần thử thanh toán không trùng và theo dõi kết quả thu tiền. |
| Trigger | Khách/thu ngân chọn thanh toán đơn. |
| Preconditions | Có đơn thuộc phạm vi tác nhân; chưa thanh toán thành công; có thể lấy quote hiện hành từ Order. |
| Postconditions (Success) | Thành công khởi tạo: một payment attempt liên kết quote đã khóa và hold đã xác nhận, được bảo vệ; có kết quả cuối hoặc trạng thái chờ. Không tự xác nhận đơn chỉ vì tạo payment; cần thanh toán thành công và Inventory xác nhận consume. |
| Basic Flow | 1. Khách / Thu ngân chọn đơn và phương thức thanh toán.<br>2. Payment và Order kiểm tra quyền, trạng thái đơn; lấy snapshot giá và phiên bản từ Order, không tin amount do trình duyệt tự quyết.<br>3. Khách / Thu ngân xác nhận ưu đãi tùy chọn tại điểm mở rộng trước khóa báo giá.<br>4. Order và các service chốt quote, xác nhận giữ nguyên liệu và lượt voucher nếu có; khóa quote tại UC-029 và bảo vệ các hold trước khi bắt đầu thu tiền. Khóa trước khi gửi cổng.<br>5. Payment ghi attempt với idempotency key, số tiền/tiền tệ tin cậy và quote_version đã khóa.<br>6. Khách / Thu ngân và Payment thực hiện phương thức chuyên biệt UC-030 hoặc UC-031; hiển thị kết quả hoặc trạng thái chờ UC-032. |
| Alternative Flows | **AF-029-01**: **Bước 3 — Điều kiện:** Không dùng ưu đãi hoặc bỏ mã không hợp lệ. **Xử lý:** Tiếp tục quote không giảm giá sau khi người dùng xác nhận. **AF-029-02**: **Bước 5 — Điều kiện:** Retry cùng key và payload. **Xử lý:** Trả attempt cũ, không tạo yêu cầu thu trùng. |
| Exception Flows | **EF-029-01**: **Bước 2–4 — Ngoại lệ:** Quote đổi, hold hết hạn hoặc không đủ nguyên liệu. **Phản hồi:** Không thu tiền; yêu cầu checkout/xác nhận lại, xử lý hold cũ an toàn. **EF-029-02**: **Bước 5–6 — Ngoại lệ:** Đã gửi yêu cầu thu nhưng không rõ kết quả. **Phản hồi:** Giữ pending và hold nguyên liệu/voucher; đối soát, không coi timeout là thất bại và không tự giải phóng hold. |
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
| Primary Actor | ACT-01 hoặc ACT-02 |
| Secondary Actors | ACT-13, ACT-09 |
| Brief Description | Cho phép khách hàng hoặc thu ngân trả tiền qua cổng thanh toán bằng số tiền và tiền tệ đã khóa, theo dõi giao dịch qua tham chiếu ổn định và chỉ ghi nhận kết quả khi có chứng cứ được xác minh. sepay.vn là cổng demo mặc định; provider khác là khả năng mở rộng qua FR-044/BR-021. |
| Trigger | Chọn phương thức trực tuyến trong UC-029. |
| Preconditions | Đáp ứng UC-029: quote khóa, hold nguyên liệu/voucher nếu có đã được xác minh và bảo vệ, attempt có định danh. |
| Postconditions (Success) | Có tham chiếu cổng và kết quả đã xác minh hoặc pending; thông báo trình duyệt không tự thay thế xác nhận thanh toán. |
| Basic Flow | 1. Payment tạo yêu cầu cổng theo attempt, số tiền/tiền tệ đã khóa và khóa chống trùng.<br>2. Cổng thanh toán cấp tham chiếu/phiên thanh toán qua tích hợp được phê duyệt.<br>3. Khách / Thu ngân thực hiện thao tác trên kênh an toàn của cổng.<br>4. Payment ghi trạng thái chờ; tiếp nhận kết quả qua UC-032 và cung cấp trạng thái tra cứu. |
| Alternative Flows | **AF-030-01**: **Bước 4 — Điều kiện:** Cổng trả kết quả cuối có thể xác minh ngay. **Xử lý:** Chuyển xử lý UC-032, không cần chờ callback thứ hai để ghi cùng kết quả. **AF-030-02**: **Bước 3 — Điều kiện:** Người dùng rời trang. **Xử lý:** Tiếp tục theo dõi giao dịch; đóng trang không đồng nghĩa cổng chưa thu tiền. |
| Exception Flows | **EF-030-01**: **Bước 1–4 — Ngoại lệ:** Timeout sau khi có khả năng cổng nhận yêu cầu. **Phản hồi:** Pending/đối soát cùng tham chiếu, tiếp tục bảo vệ hold; không tạo yêu cầu thu mới tùy tiện và không tự release. **EF-030-02**: **Bước 2 — Ngoại lệ:** Cổng từ chối cuối cùng, đã xác minh. **Phản hồi:** Ghi nhận qua UC-032 và phát kết quả thất bại để giải phóng hold chưa consume theo UC-028/UC-036; không ghi nhận là thành công. |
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
| Primary Actor | ACT-02 |
| Secondary Actors | ACT-09 |
| Brief Description | Cho phép thu ngân có thẩm quyền xác nhận đã nhận đủ tiền mặt cho đơn theo báo giá đã khóa, ghi nhận người nhận tiền và thời điểm, đồng thời ngăn xác nhận lặp tạo thêm lần thu. |
| Trigger | Thu ngân chọn thu tiền mặt trong UC-029. |
| Preconditions | Quote đã khóa tại UC-029; hold nguyên liệu/voucher nếu có đã xác nhận và được bảo vệ; thu ngân có quyền/phạm vi; người trả đã giao tiền. |
| Postconditions (Success) | Xác nhận nhận đủ tiền được audit và xử lý UC-032; chưa xác nhận đơn nếu tồn chưa consume. |
| Basic Flow | 1. Thu ngân kiểm tra đơn, số phải trả và số tiền thực nhận.<br>2. Payment kiểm tra quyền, quote/attempt và số tiền nhận đủ theo chính sách.<br>3. Thu ngân xác nhận đã nhận tiền, trả tiền thừa nếu chính sách có áp dụng.<br>4. Payment thực hiện UC-032 với nguồn xác nhận là thu ngân; lưu người xác nhận/thời điểm và trả kết quả. |
| Alternative Flows | **AF-031-01**: **Bước 1 — Điều kiện:** Người trả đổi phương thức trước xác nhận thu. **Xử lý:** Quay UC-029 sau khi kiểm tra chưa có tác động thu; không coi giao dịch tiền mặt đã hoàn tất. |
| Exception Flows | **EF-031-01**: **Bước 2 — Ngoại lệ:** Tiền nhận chưa đủ hoặc thu ngân không có quyền. **Phản hồi:** Không xác nhận đã thanh toán đủ; giữ trạng thái nghiệp vụ phù hợp và báo lý do. **EF-031-02**: **Bước 4 — Ngoại lệ:** Lỗi lưu sau khi thực nhận tiền. **Phản hồi:** Cảnh báo chờ đối soát, giữ pending và bảo vệ hold; retry cùng attempt, không yêu cầu khách nộp lần hai. |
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
| Primary Actor | ACT-13 hoặc ACT-02; đối soát là nhánh thay thế |
| Secondary Actors | ACT-14, ACT-09, ACT-10, ACT-12 |
| Brief Description | Xác minh chứng cứ thu tiền từ cổng hoặc thu ngân, ghi kết quả thanh toán không trùng và phát sự kiện tin cậy để Order, Inventory và Promotion xử lý đơn cùng các cam kết liên quan mà không suy đoán kết quả tiền. |
| Trigger | Callback, kết quả truy vấn cổng hoặc xác nhận tiền mặt hợp lệ. |
| Preconditions | Có attempt và nguồn chứng cứ có thể xác minh; có liên kết order/quote/hold. |
| Postconditions (Success) | Kết quả hợp lệ được lưu cùng bản ghi sự kiện trong giao dịch Payment; publish có thể retry. Kết quả sai không đổi trạng thái cuối. Chưa rõ tiền tiếp tục pending; thành công dẫn đến consume, thất bại cuối cùng hợp lệ dẫn đến release hold chưa consume. |
| Basic Flow | 1. Cổng / Thu ngân gửi chứng cứ kết quả cùng tham chiếu attempt.<br>2. Payment xác minh nguồn/quyền hoặc chữ ký theo hợp đồng cổng, order, amount, currency và định danh kết quả.<br>3. Payment kiểm tra trùng và chuyển trạng thái hợp lệ; lưu kết quả cuối, paid_at khi thành công và outbox trong cùng giao dịch.<br>4. Payment và Broker phát PaymentSucceeded/PaymentFailed đáng tin cậy có event_id; retry khi chưa được gửi.<br>5. Payment trả xác nhận đã ghi; Order/Inventory/Promotion xử lý sự kiện độc lập, không cập nhật DB của nhau.<br>6. Inventory/Promotion consume khi thành công, release hold chưa consume khi thất bại cuối cùng hợp lệ theo UC-028/UC-036; Order chỉ xác nhận đơn sau thanh toán thành công và Inventory xác nhận consume. |
| Alternative Flows | **AF-032-01**: **Bước 1 — Điều kiện:** Không có callback nhưng truy vấn cổng có kết quả. **Xử lý:** Xử lý cùng quy tắc xác minh/dedup. **AF-032-02**: **Bước 3 — Điều kiện:** Cùng kết quả đã commit. **Xử lý:** Trả kết quả cũ; paid_at và hiệu lực nghiệp vụ không đổi. |
| Exception Flows | **EF-032-01**: **Bước 2 — Ngoại lệ:** Sai chữ ký, quyền, amount hoặc liên kết. **Phản hồi:** Từ chối xác nhận kết quả cuối, ghi audit an toàn và đối soát khi cần. **EF-032-02**: **Bước 3 — Ngoại lệ:** Kết quả cuối mâu thuẫn hoặc đến sai thứ tự. **Phản hồi:** Không ghi đè mù; giữ PAYMENT_PENDING khi kết quả trễ/mâu thuẫn (FR-042), chuyển xử lý đối soát, không tự giải phóng hold khi tiền chưa rõ. **EF-032-03**: **Bước 3–4 — Ngoại lệ:** Commit hoặc publish lỗi. **Phản hồi:** Commit lỗi thì rollback; publish lỗi thì outbox retry, không ghi thêm lần thu. |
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
| Primary Actor | ACT-01 hoặc ACT-02 |
| Secondary Actors | ACT-09 |
| Brief Description | Cho phép khách hàng hoặc thu ngân tra cứu các lần thử thanh toán trong phạm vi được phép, phân biệt tình trạng tiền và nhận biên nhận nghiệp vụ cho kết quả đã xác nhận đủ điều kiện. |
| Trigger | Người dùng tra cứu tình trạng tiền hoặc đề nghị biên nhận. |
| Preconditions | Có quyền đọc giao dịch thuộc mình/phạm vi phục vụ. |
| Postconditions (Success) | Trả dữ liệu được phép với trạng thái rõ; không tạo giao dịch thu tiền hay thay đổi giao dịch. |
| Basic Flow | 1. Khách / Thu ngân cung cấp tham chiếu thanh toán/đơn/giao dịch hoặc bộ lọc danh sách.<br>2. Payment kiểm tra quyền và tìm các attempt phù hợp trong phạm vi cho phép.<br>3. Payment trả số tiền, phương thức, trạng thái, tham chiếu và thời điểm; phân biệt đang chờ, thất bại, thanh toán hoàn tất.<br>4. Payment cung cấp biên nhận nghiệp vụ cho giao dịch đủ điều kiện theo mẫu được duyệt. |
| Alternative Flows | **AF-033-01**: **Bước 3 — Điều kiện:** Giao dịch còn pending. **Xử lý:** Hiển thị chờ, đề nghị đối soát; không phát biên nhận đã thu. **AF-033-02**: **Bước 2 — Điều kiện:** Một order có nhiều attempt. **Xử lý:** Trả lịch sử/phân trang rõ ràng, thể hiện từng attempt thay vì chỉ bản ghi đầu tiên; các attempt là lần thử lại theo BR-007, không phải chia nhỏ số tiền thanh toán. |
| Exception Flows | **EF-033-01**: **Bước 2 — Ngoại lệ:** Không có tham chiếu hoặc không có quyền. **Phản hồi:** Trả lỗi phù hợp, không tiết lộ giao dịch ngoài phạm vi. **EF-033-02**: **Bước 4 — Ngoại lệ:** Chưa có mẫu/khả năng phát hành. **Phản hồi:** Chỉ trả bản ghi trạng thái, không tuyên bố đã phát hóa đơn thuế. |
| Business Rules (BR) | BR-004, BR-018, BR-021 |

![UC-033 Hoạt động](../public/05-activities/05-payment-service/uc-033-query-transactions.png)

![UC-033 Trình tự](../public/06-sequences/05-payment-service/uc-033-query-transactions.png)
