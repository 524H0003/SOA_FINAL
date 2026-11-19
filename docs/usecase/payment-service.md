# Payment Service — Đặc tả Use Case

[Tổng quan](../USE_CASE.md) · [Danh mục](README.md)

Phạm vi: UC-029–UC-034 của Payment. Tài liệu chỉ đặc tả thiết kế mục tiêu, không đánh giá mã nguồn hay xác nhận kết quả triển khai/kiểm thử. Mỗi use case dùng một bảng hai cột theo convention **fully dressed use case**; đây không phải khuôn bảng do ISO quy định. ACT, BR và OI tham chiếu định nghĩa trong tài liệu tổng quan; ACT-09 được gọi là **Cart Service** trong tài liệu này.

Priority và Acceptance Criteria là đề xuất; Frequency chưa định lượng tải. Các chính sách chưa được duyệt tiếp tục là **TBD**. UC-014 chốt snapshot báo giá; UC-029 khóa báo giá phục vụ thanh toán. Trước thu tiền phải xác minh và bảo vệ giữ nguyên liệu cùng lượt voucher nếu có. Khi tiền chưa rõ, giữ pending và không giải phóng cam kết; thất bại cuối cùng hợp lệ mới giải phóng hold chưa tiêu thụ, thành công thì tiêu thụ. Chỉ xác nhận đơn khi thanh toán thành công **và** Inventory xác nhận tiêu thụ nguyên liệu. Chi tiết thời điểm khóa, chuyển trạng thái, TTL, retry và đối soát chờ OI-006, OI-007, OI-022.

## UC-029: Thanh toán đơn hàng

| Field | Description |
| --- | --- |
| Use Case ID | UC-029 |
| Use Case Name | Thanh toán đơn hàng |
| Module | Payment |
| Primary Actor | ACT-01 hoặc ACT-02 |
| Secondary Actor | ACT-09, ACT-10, ACT-12 |
| Description | Cho phép khách hàng hoặc thu ngân thanh toán đơn theo báo giá tin cậy đã khóa, sau khi xác minh và bảo vệ giữ nguyên liệu cùng lượt voucher nếu có; tạo lần thử thanh toán không trùng và theo dõi kết quả thu tiền. |
| Trigger | Khách/thu ngân chọn thanh toán đơn. |
| Priority | High — đề xuất |
| Frequency | Mỗi lần thanh toán; số lần thử và tải TBD. |
| Preconditions | Có đơn thuộc phạm vi tác nhân; chưa thanh toán thành công; có thể lấy quote hiện hành từ Cart. |
| Postconditions | Thành công khởi tạo: một payment attempt liên kết quote đã khóa và hold đã xác nhận, được bảo vệ; có kết quả cuối hoặc trạng thái chờ. Không tự xác nhận đơn chỉ vì tạo payment; cần thanh toán thành công và Inventory xác nhận consume. |
| Related Use Cases | UC-014, UC-028, UC-030, UC-031, UC-032, UC-036, UC-037 |
| Business Rules | BR-007, BR-008, BR-009, BR-010, BR-019, BR-020 |
| Main flow — 1 | **Khách / Thu ngân:** Chọn đơn và phương thức thanh toán. |
| Main flow — 2 | **Payment và Cart:** Kiểm tra quyền, trạng thái đơn; lấy snapshot giá và phiên bản từ Cart, không tin amount do trình duyệt tự quyết. |
| Main flow — 3 | **Khách / Thu ngân:** Xác nhận ưu đãi tùy chọn tại điểm mở rộng trước khóa báo giá. |
| Main flow — 4 | **Cart và các service:** Chốt quote, xác nhận giữ nguyên liệu và lượt voucher nếu có; khóa quote tại UC-029 và bảo vệ các hold trước khi bắt đầu thu tiền. Chi tiết thời điểm khóa/trạng thái trung gian chờ phê duyệt tại OI-007. |
| Main flow — 5 | **Payment:** Ghi attempt với idempotency key, số tiền/tiền tệ tin cậy và quote_version đã khóa. |
| Main flow — 6 | **Khách / Thu ngân và Payment:** Thực hiện phương thức chuyên biệt UC-030 hoặc UC-031; hiển thị kết quả hoặc trạng thái chờ UC-032. |
| AF-029-01 | **Bước 3 — Điều kiện:** Không dùng ưu đãi hoặc bỏ mã không hợp lệ. **Xử lý:** Tiếp tục quote không giảm giá sau khi người dùng xác nhận. |
| AF-029-02 | **Bước 5 — Điều kiện:** Retry cùng key và payload. **Xử lý:** Trả attempt cũ, không tạo yêu cầu thu trùng. |
| EF-029-01 | **Bước 2–4 — Ngoại lệ:** Quote đổi, hold hết hạn hoặc không đủ nguyên liệu. **Phản hồi:** Không thu tiền; yêu cầu checkout/xác nhận lại, xử lý hold cũ an toàn. |
| EF-029-02 | **Bước 5–6 — Ngoại lệ:** Đã gửi yêu cầu thu nhưng không rõ kết quả. **Phản hồi:** Giữ pending và hold nguyên liệu/voucher; đối soát, không coi timeout là thất bại và không tự giải phóng hold. |
| BR-007 | **Khóa giá trước thu:** Phương thức thanh toán dùng đúng phiên bản đã xác nhận; khóa quote ở UC-029 cấm sửa yếu tố tiền của attempt, kể cả khi pending. Thuế, làm tròn, TTL quote và chi tiết thời điểm khóa TBD tại OI-005, OI-006, OI-007. |
| BR-008 | **Giữ tồn trước thanh toán:** Chưa có hold hợp lệ thì không bắt đầu thu; phải xác minh và bảo vệ hold trước thu. Reserve không trừ tồn vật lý; thành công thì consume, thất bại cuối cùng hợp lệ thì release hold chưa consume. |
| BR-009 | **Không suy đoán thất bại:** Pending giữ nguyên liệu và lượt voucher cho tới kết quả đáng tin cậy, không tự release dù quá TTL gốc. |
| BR-010 | **Một tác động cho retry:** Phân biệt attempt mới và retry; cùng key/payload không tạo tác động thu thứ hai. Chính sách thử lại TBD tại OI-006. |
| BR-019 | **Nguồn tiền đáng tin cậy:** Payment xác minh amount/currency từ snapshot chủ quản. |
| BR-020 | **Không truy cập DB service khác:** Trao đổi snapshot/hold qua giao diện service; mỗi service chỉ ghi dữ liệu của mình, không đọc hoặc JOIN DB chéo. |
| Data — order_id, quote_version | **Kiểu:** ID, Version. **Bắt buộc:** Có. **Validation:** Đúng chủ thể và phiên bản hiện hành. **Mô tả:** Liên kết đơn với phiên bản báo giá được dùng cho attempt. |
| Data — amount, currency | **Kiểu:** Decimal, Currency code. **Bắt buộc:** Có. **Validation:** Khớp quote; quy tắc tiền TBD tại OI-005. **Mô tả:** Số tiền và tiền tệ tin cậy đã khóa để thu. |
| Data — method | **Kiểu:** Enum nghiệp vụ. **Bắt buộc:** Có. **Validation:** Phương thức thuộc danh mục được phê duyệt. **Mô tả:** Các lựa chọn thiết kế gồm tiền mặt (cash), thẻ (card), chuyển khoản (bank_transfer), ví điện tử (e_wallet); phạm vi kênh/cổng được chấp nhận TBD tại OI-022. |
| Data — idempotency_key, hold_refs | **Kiểu:** ID, List of IDs. **Bắt buộc:** Có. **Validation:** Key ổn định; hold hợp lệ và được bảo vệ trước thu. **Mô tả:** Định danh chống trùng và tham chiếu giữ nguyên liệu, kèm giữ lượt voucher nếu có. |
| AC-029-01 | **Given:** Quote đã khóa và hold được xác nhận. **When:** Gửi cùng yêu cầu hai lần. **Then:** Chỉ có một attempt và một tác động thu. |
| AC-029-02 | **Given:** Amount client khác quote. **When:** Yêu cầu thanh toán. **Then:** Không thu theo amount client; yêu cầu xác nhận snapshot hợp lệ. |
| AC-029-03 | **Given:** Cổng chưa trả kết quả cuối. **When:** Yêu cầu bị timeout. **Then:** Hiển thị chờ đối soát, không giải phóng hold. |

## UC-030: Thanh toán trực tuyến

| Field | Description |
| --- | --- |
| Use Case ID | UC-030 |
| Use Case Name | Thanh toán trực tuyến |
| Module | Payment |
| Primary Actor | ACT-01 hoặc ACT-02 |
| Secondary Actor | ACT-13, ACT-09 |
| Description | Cho phép khách hàng hoặc thu ngân trả tiền qua cổng thanh toán bằng số tiền và tiền tệ đã khóa, theo dõi giao dịch qua tham chiếu ổn định và chỉ ghi nhận kết quả khi có chứng cứ được xác minh. |
| Trigger | Chọn phương thức trực tuyến trong UC-029. |
| Priority | High — đề xuất |
| Frequency | Mỗi attempt trực tuyến; tải TBD. |
| Preconditions | Đáp ứng UC-029: quote khóa, hold nguyên liệu/voucher nếu có đã được xác minh và bảo vệ, attempt có định danh. |
| Postconditions | Có tham chiếu cổng và kết quả đã xác minh hoặc pending; thông báo trình duyệt không tự thay thế xác nhận thanh toán. |
| Related Use Cases | Chuyên biệt hóa UC-029; liên quan UC-032, UC-033, UC-034 |
| Business Rules | BR-009, BR-010, BR-019 |
| Main flow — 1 | **Payment:** Tạo yêu cầu cổng theo attempt, số tiền/tiền tệ đã khóa và khóa chống trùng. |
| Main flow — 2 | **Cổng thanh toán:** Cấp tham chiếu/phiên thanh toán qua tích hợp được phê duyệt. |
| Main flow — 3 | **Khách / Thu ngân:** Thực hiện thao tác trên kênh an toàn của cổng. |
| Main flow — 4 | **Payment:** Ghi trạng thái chờ; tiếp nhận kết quả qua UC-032 và cung cấp trạng thái tra cứu. |
| AF-030-01 | **Bước 4 — Điều kiện:** Cổng trả kết quả cuối có thể xác minh ngay. **Xử lý:** Chuyển xử lý UC-032, không cần chờ callback thứ hai để ghi cùng kết quả. |
| AF-030-02 | **Bước 3 — Điều kiện:** Người dùng rời trang. **Xử lý:** Tiếp tục theo dõi giao dịch; đóng trang không đồng nghĩa cổng chưa thu tiền. |
| EF-030-01 | **Bước 1–4 — Ngoại lệ:** Timeout sau khi có khả năng cổng nhận yêu cầu. **Phản hồi:** Pending/đối soát cùng tham chiếu, tiếp tục bảo vệ hold; không tạo yêu cầu thu mới tùy tiện và không tự release. |
| EF-030-02 | **Bước 2 — Ngoại lệ:** Cổng từ chối cuối cùng, đã xác minh. **Phản hồi:** Ghi nhận qua UC-032 và phát kết quả thất bại để giải phóng hold chưa consume theo UC-028/UC-037; không ghi nhận là thành công. |
| BR-009 | **Kết quả chưa rõ:** Bảo vệ hold nguyên liệu/voucher khi cổng có thể đã thu; không tự giải phóng vì timeout. |
| BR-010 | **Retry tại biên cổng:** Dùng định danh ổn định; khả năng idempotency nhà cung cấp cần xác nhận tại OI-022. |
| BR-019 | **Xác minh giao dịch:** Không tin chuyển hướng thành công từ client; không lưu dữ liệu thẻ đầy đủ trong nghiệp vụ này. Cổng, xác minh, timeout và đối soát TBD tại OI-022. |
| Data — payment_id, provider_reference | **Kiểu:** IDs. **Bắt buộc:** Có. **Validation:** Liên kết duy nhất theo hợp đồng cổng. **Mô tả:** Tham chiếu attempt và giao dịch cổng; nhà cung cấp TBD tại OI-022. |
| Data — amount, currency, quote_version | **Kiểu:** Decimal, Code, Version. **Bắt buộc:** Có. **Validation:** Không đổi sau tạo yêu cầu thu. **Mô tả:** Snapshot thanh toán đã khóa ở UC-029; chính sách tiền TBD tại OI-005. |
| Data — provider_status, verified_at | **Kiểu:** Enum nghiệp vụ, Timestamp. **Bắt buộc:** Khi có kết quả. **Validation:** Ánh xạ trạng thái được phê duyệt, chi tiết TBD tại OI-006/OI-022. **Mô tả:** Kết quả cổng và thời điểm xác minh; không dùng thông báo chuyển hướng thô làm chứng từ cuối. |
| AC-030-01 | **Given:** Cổng có thể đã nhận yêu cầu thu. **When:** Client thử lại vì timeout. **Then:** Đối soát attempt cũ, không tạo thêm yêu cầu thu không kiểm soát. |
| AC-030-02 | **Given:** Client báo thành công nhưng chưa có chứng cứ cổng. **When:** Trở về hệ thống. **Then:** Payment vẫn pending cho tới xác minh. |

## UC-031: Ghi nhận thanh toán tiền mặt

| Field | Description |
| --- | --- |
| Use Case ID | UC-031 |
| Use Case Name | Ghi nhận thanh toán tiền mặt |
| Module | Payment |
| Primary Actor | ACT-02 |
| Secondary Actor | ACT-09 |
| Description | Cho phép thu ngân có thẩm quyền xác nhận đã nhận đủ tiền mặt cho đơn theo báo giá đã khóa, ghi nhận người nhận tiền và thời điểm, đồng thời ngăn xác nhận lặp tạo thêm lần thu. |
| Trigger | Thu ngân chọn thu tiền mặt trong UC-029. |
| Priority | High — đề xuất |
| Frequency | Mỗi giao dịch tiền mặt; tải TBD. |
| Preconditions | Quote đã khóa tại UC-029; hold nguyên liệu/voucher nếu có đã xác nhận và được bảo vệ; thu ngân có quyền/phạm vi; người trả đã giao tiền. |
| Postconditions | Xác nhận nhận đủ tiền được audit và xử lý UC-032; chưa xác nhận đơn nếu tồn chưa consume. |
| Related Use Cases | Chuyên biệt hóa UC-029; bao gồm UC-032 để ghi xác nhận đáng tin cậy |
| Business Rules | BR-004, BR-010, BR-011, BR-019 |
| Main flow — 1 | **Thu ngân:** Kiểm tra đơn, số phải trả và số tiền thực nhận. |
| Main flow — 2 | **Payment:** Kiểm tra quyền, quote/attempt và số tiền nhận đủ theo chính sách. |
| Main flow — 3 | **Thu ngân:** Xác nhận đã nhận tiền, trả tiền thừa nếu chính sách có áp dụng. |
| Main flow — 4 | **Payment:** Thực hiện UC-032 với nguồn xác nhận là thu ngân; lưu người xác nhận/thời điểm và trả kết quả. |
| AF-031-01 | **Bước 1 — Điều kiện:** Người trả đổi phương thức trước xác nhận thu. **Xử lý:** Quay UC-029 sau khi kiểm tra chưa có tác động thu; không coi giao dịch tiền mặt đã hoàn tất. |
| EF-031-01 | **Bước 2 — Ngoại lệ:** Tiền nhận chưa đủ hoặc thu ngân không có quyền. **Phản hồi:** Không xác nhận đã thanh toán đủ; giữ trạng thái nghiệp vụ phù hợp và báo lý do. |
| EF-031-02 | **Bước 4 — Ngoại lệ:** Lỗi lưu sau khi thực nhận tiền. **Phản hồi:** Cảnh báo chờ đối soát, giữ pending và bảo vệ hold; retry cùng attempt, không yêu cầu khách nộp lần hai. |
| BR-004 | **Quyền thu tiền:** Phải xác thực thu ngân/phạm vi chi nhánh. |
| BR-010 | **Xác nhận lặp:** Không tạo lần thu thứ hai. |
| BR-011 | **Không xác nhận đơn sớm:** Chỉ xác nhận đơn khi thanh toán thành công và Inventory xác nhận tiêu thụ nguyên liệu. |
| BR-019 | **Chứng cứ tiền mặt:** Chỉ người có quyền xác nhận tiền đã nhận; tiền thừa/chia nhỏ thanh toán còn TBD tại OI-005. |
| Data — payment_id, order_id | **Kiểu:** IDs. **Bắt buộc:** Có. **Validation:** Khớp attempt tiền mặt và quote. **Mô tả:** Tham chiếu nguồn thu. |
| Data — amount_due, tendered, change | **Kiểu:** Decimal. **Bắt buộc:** Theo chính sách, TBD tại OI-005. **Validation:** Đủ thanh toán; cách tính/làm tròn TBD. **Mô tả:** Số phải trả, tiền thực nhận và tiền thừa theo chính sách được duyệt. |
| Data — confirmed_by, confirmed_at | **Kiểu:** ID, Timestamp. **Bắt buộc:** Có. **Validation:** Danh tính do hệ thống xác định từ người xác nhận đã được xác thực. **Mô tả:** Audit người nhận tiền và thời điểm xác nhận. |
| AC-031-01 | **Given:** Thu ngân có quyền, đủ tiền, hold hợp lệ. **When:** Xác nhận thu hai lần cùng key. **Then:** Chỉ ghi một kết quả thanh toán hoàn tất và một sự kiện hiệu lực. |
| AC-031-02 | **Given:** Không đủ tiền. **When:** Yêu cầu xác nhận hoàn tất thanh toán. **Then:** Không đánh dấu đã thanh toán đủ. |

## UC-032: Xác nhận kết quả thanh toán

| Field | Description |
| --- | --- |
| Use Case ID | UC-032 |
| Use Case Name | Xác nhận kết quả thanh toán |
| Module | Payment |
| Primary Actor | ACT-13 hoặc ACT-02; đối soát là nhánh thay thế |
| Secondary Actor | ACT-14, ACT-09, ACT-10, ACT-12 |
| Description | Xác minh chứng cứ thu tiền từ cổng hoặc thu ngân, ghi kết quả thanh toán không trùng và phát sự kiện tin cậy để Cart, Inventory và Promotion xử lý đơn cùng các cam kết liên quan mà không suy đoán kết quả tiền. |
| Trigger | Callback, kết quả truy vấn cổng hoặc xác nhận tiền mặt hợp lệ. |
| Priority | High — đề xuất |
| Frequency | Mỗi kết quả, có thể lặp hoặc đến sai thứ tự; tải TBD. |
| Preconditions | Có attempt và nguồn chứng cứ có thể xác minh; có liên kết order/quote/hold. |
| Postconditions | Kết quả hợp lệ được lưu cùng bản ghi sự kiện trong giao dịch Payment; publish có thể retry. Kết quả sai không đổi trạng thái cuối. Chưa rõ tiền tiếp tục pending; thành công dẫn đến consume, thất bại cuối cùng hợp lệ dẫn đến release hold chưa consume. |
| Related Use Cases | UC-028, UC-030, UC-031, UC-033, UC-037, UC-017 |
| Business Rules | BR-009, BR-010, BR-011, BR-019, BR-020 |
| Main flow — 1 | **Cổng / Thu ngân:** Gửi chứng cứ kết quả cùng tham chiếu attempt. |
| Main flow — 2 | **Payment:** Xác minh nguồn/quyền hoặc chữ ký theo hợp đồng cổng, order, amount, currency và định danh kết quả. |
| Main flow — 3 | **Payment:** Kiểm tra trùng và chuyển trạng thái hợp lệ; lưu kết quả cuối, paid_at khi thành công và outbox trong cùng giao dịch. |
| Main flow — 4 | **Payment và Broker:** Phát PaymentSucceeded/PaymentFailed đáng tin cậy có event_id; retry khi chưa được gửi. |
| Main flow — 5 | **Payment:** Trả xác nhận đã ghi; Cart/Inventory/Promotion xử lý sự kiện độc lập, không cập nhật DB của nhau. Inventory/Promotion consume khi thành công, release hold chưa consume khi thất bại cuối cùng hợp lệ theo UC-028/UC-037; Cart chỉ xác nhận đơn sau thanh toán thành công và Inventory xác nhận consume. |
| AF-032-01 | **Bước 1 — Điều kiện:** Không có callback nhưng truy vấn cổng có kết quả. **Xử lý:** Xử lý cùng quy tắc xác minh/dedup. |
| AF-032-02 | **Bước 3 — Điều kiện:** Cùng kết quả đã commit. **Xử lý:** Trả kết quả cũ; paid_at và hiệu lực nghiệp vụ không đổi. |
| EF-032-01 | **Bước 2 — Ngoại lệ:** Sai chữ ký, quyền, amount hoặc liên kết. **Phản hồi:** Từ chối xác nhận kết quả cuối, ghi audit an toàn và đối soát khi cần. |
| EF-032-02 | **Bước 3 — Ngoại lệ:** Kết quả cuối mâu thuẫn hoặc đến sai thứ tự. **Phản hồi:** Không ghi đè mù; chuyển xử lý đối soát theo quy tắc chuyển trạng thái chờ duyệt tại OI-006/OI-022, không tự giải phóng hold khi tiền chưa rõ. |
| EF-032-03 | **Bước 3–4 — Ngoại lệ:** Commit hoặc publish lỗi. **Phản hồi:** Commit lỗi thì rollback; publish lỗi thì outbox retry, không ghi thêm lần thu. |
| BR-009 | **Chỉ giải quyết pending bằng chứng cứ:** Timeout không tạo PaymentFailed cuối cùng; hold nguyên liệu/voucher không tự hết hạn khi tiền chưa rõ. |
| BR-010 | **Kết quả và outbox nguyên tử:** Dedup/commit trước ack; giao nhận at-least-once không tạo nhiều tác động. |
| BR-011 | **Hai điều kiện xác nhận đơn:** PaymentSucceeded chưa đủ nếu Inventory chưa xác nhận consume. Lỗi sau trả tiền nhưng consume thất bại phải được đối soát và chuyển xử lý có trách nhiệm; quy trình cụ thể TBD tại OI-022. |
| BR-019 | **Chứng cứ thanh toán:** Xác minh trước cập nhật; bảo toàn paid_at lần thành công đã ghi. Hợp đồng xác minh và đối soát TBD tại OI-022. |
| BR-020 | **Sự kiện không phá ownership:** Mỗi consumer chỉ ghi DB riêng. |
| Data — payment_id, transaction_id, outcome | **Kiểu:** IDs, Enum nghiệp vụ. **Bắt buộc:** Theo kênh. **Validation:** Khớp attempt; transaction_id duy nhất nếu có. **Mô tả:** Tham chiếu giao dịch và kết quả cuối đã xác minh; chuyển trạng thái chi tiết TBD tại OI-006. |
| Data — verification_evidence, result_id | **Kiểu:** Reference, ID. **Bắt buộc:** Có. **Validation:** Nguồn xác minh và định danh dedup. **Mô tả:** Chứng cứ kết quả và chống xử lý lặp; không lưu bí mật chữ ký trong tài liệu/log công khai. |
| Data — event_id, order_id, quote_version, hold_refs | **Kiểu:** IDs, Version, List. **Bắt buộc:** Khi phát. **Validation:** Liên kết nhất quán. **Mô tả:** Liên kết sự kiện với đơn, quote và các hold; hợp đồng nội dung/phiên bản sự kiện TBD tại OI-022. |
| Data — paid_at | **Kiểu:** UTC Timestamp. **Bắt buộc:** Khi thành công. **Validation:** Không đổi khi nhận kết quả trùng. **Mô tả:** Thời điểm thanh toán thành công đã được ghi nhận. |
| AC-032-01 | **Given:** Callback hợp lệ đã commit. **When:** Callback lặp. **Then:** Trả kết quả cũ, paid_at không đổi, không nhân đôi hiệu lực sự kiện. |
| AC-032-02 | **Given:** Callback có amount không khớp. **When:** Xử lý kết quả. **Then:** Không xác nhận attempt đã thanh toán thành công. |
| AC-032-03 | **Given:** Kết quả đã commit nhưng broker lỗi. **When:** Khôi phục broker. **Then:** Outbox phát lại; không thu lại tiền. |

## UC-033: Tra cứu giao dịch và biên nhận

| Field | Description |
| --- | --- |
| Use Case ID | UC-033 |
| Use Case Name | Tra cứu giao dịch và biên nhận |
| Module | Payment |
| Primary Actor | ACT-01 hoặc ACT-02 |
| Secondary Actor | ACT-09 |
| Description | Cho phép khách hàng hoặc thu ngân tra cứu các lần thử thanh toán trong phạm vi được phép, phân biệt tình trạng tiền và nhận biên nhận nghiệp vụ cho kết quả đã xác nhận đủ điều kiện. |
| Trigger | Người dùng tra cứu tình trạng tiền hoặc đề nghị biên nhận. |
| Priority | Medium — đề xuất |
| Frequency | Theo nhu cầu và đối soát; tải TBD. |
| Preconditions | Có quyền đọc giao dịch thuộc mình/phạm vi phục vụ. |
| Postconditions | Trả dữ liệu được phép với trạng thái rõ; không tạo thu/hoàn tiền hay thay đổi giao dịch. |
| Related Use Cases | UC-017, UC-029, UC-032, UC-034 |
| Business Rules | BR-004, BR-018, BR-019 |
| Main flow — 1 | **Khách / Thu ngân:** Cung cấp tham chiếu thanh toán/đơn/giao dịch hoặc bộ lọc danh sách. |
| Main flow — 2 | **Payment:** Kiểm tra quyền và tìm các attempt phù hợp trong phạm vi cho phép. |
| Main flow — 3 | **Payment:** Trả số tiền, phương thức, trạng thái, tham chiếu và thời điểm; phân biệt đang chờ, thất bại, thanh toán hoàn tất và đã hoàn tiền. |
| Main flow — 4 | **Payment:** Cung cấp biên nhận nghiệp vụ cho giao dịch đủ điều kiện theo mẫu được duyệt. |
| AF-033-01 | **Bước 3 — Điều kiện:** Giao dịch còn pending. **Xử lý:** Hiển thị chờ, đề nghị đối soát; không phát biên nhận đã thu. |
| AF-033-02 | **Bước 2 — Điều kiện:** Một order có nhiều attempt. **Xử lý:** Trả lịch sử/phân trang rõ ràng, thể hiện từng attempt thay vì chỉ bản ghi đầu tiên. |
| EF-033-01 | **Bước 2 — Ngoại lệ:** Không có tham chiếu hoặc không có quyền. **Phản hồi:** Trả lỗi phù hợp, không tiết lộ giao dịch ngoài phạm vi. |
| EF-033-02 | **Bước 4 — Ngoại lệ:** Chưa có mẫu/khả năng phát hành. **Phản hồi:** Chỉ trả bản ghi trạng thái, không tuyên bố đã phát hóa đơn thuế. |
| BR-004 | **Quyền xem tiền:** Giới hạn theo chủ đơn/vai trò/chi nhánh. |
| BR-018 | **Lịch sử bất biến có kiểm soát:** Bảo toàn dấu vết tài chính; xóa bản ghi không thay cho hoàn tiền. Chính sách lưu giữ, ẩn danh và xóa dữ liệu TBD tại OI-013. |
| BR-019 | **Ý nghĩa biên nhận:** Chỉ chứng minh đúng kết quả đã xác nhận; không đồng nhất hóa đơn pháp lý. Mẫu/điều kiện phát hành TBD; hóa đơn thuế ngoài phạm vi chi tiết theo OI-014. |
| Data — payment_id/order_id/transaction_id | **Kiểu:** ID. **Bắt buộc:** Theo cách tìm. **Validation:** Tham chiếu hợp lệ, phạm vi được phép. **Mô tả:** Tra cứu theo thanh toán, đơn hoặc giao dịch. |
| Data — skip, limit | **Kiểu:** Integer. **Bắt buộc:** Không. **Validation:** Phân trang giới hạn an toàn TBD. **Mô tả:** Vị trí bắt đầu và số kết quả; giá trị mặc định 0/100 là đề xuất cần xác nhận, không phải chính sách đã chốt. |
| Data — receipt_ref, issued_at | **Kiểu:** ID, Timestamp. **Bắt buộc:** Khi phát hành. **Validation:** Khớp kết quả được xác nhận. **Mô tả:** Tham chiếu và thời điểm phát hành biên nhận; mẫu phát hành TBD. |
| AC-033-01 | **Given:** Có nhiều attempt cho một đơn. **When:** Thu ngân có quyền tra cứu. **Then:** Nhìn thấy từng attempt, không chỉ bản ghi đầu. |
| AC-033-02 | **Given:** Khách không sở hữu giao dịch. **When:** Tra cứu ID. **Then:** Không nhận chi tiết tài chính của người khác. |

## UC-034: Hoàn tiền giao dịch

| Field | Description |
| --- | --- |
| Use Case ID | UC-034 |
| Use Case Name | Hoàn tiền giao dịch |
| Module | Payment |
| Primary Actor | ACT-02 |
| Secondary Actor | ACT-15, ACT-13, ACT-09 |
| Description | Cho phép thu ngân đề nghị hoàn giao dịch đã thu, kiểm tra số còn được hoàn và điều kiện cho phép, thực hiện trả tiền qua kênh được duyệt rồi theo dõi kết quả có chứng cứ. Quy trình phê duyệt, idempotency và chứng cứ hoàn tiền dưới đây là **đề xuất thiết kế chờ OI-011/OI-022**, chưa phải chính sách đã được thông qua. |
| Trigger | Thu ngân gửi đề nghị hoàn giao dịch đã thu. |
| Priority | Medium — đề xuất |
| Frequency | Theo phát sinh; tỷ lệ/hạn mức TBD. |
| Preconditions | Có thanh toán thành công, quyền đề nghị và lý do; chính sách đủ điều kiện/duyệt được chốt trước triển khai. |
| Postconditions | Hoàn đã xác minh được lưu với tham chiếu riêng; chưa rõ thì pending đối soát; tồn/voucher không tự phục hồi nếu chưa có chính sách. |
| Related Use Cases | UC-016, UC-032, UC-033 |
| Business Rules | BR-004, BR-010, BR-016, BR-018, BR-019 |
| Main flow — 1 | **Thu ngân:** Chọn giao dịch, nhập số đề nghị hoàn và lý do. |
| Main flow — 2 | **Payment:** Kiểm tra quyền, số đã thu, số đã hoàn và điều kiện chính sách. |
| Main flow — 3 | **Người duyệt:** Duyệt theo phân quyền/hạn mức được phê duyệt; cơ chế cụ thể TBD. Đây là bước đề xuất chờ OI-011/OI-022. |
| Main flow — 4 | **Payment / Cổng hoặc Thu ngân:** Thực hiện hoàn qua kênh gốc hoặc kênh được phép bằng định danh chống trùng; kênh và cơ chế chống trùng là đề xuất chờ OI-011/OI-022. |
| Main flow — 5 | **Payment:** Xác minh kết quả, ghi refund và audit/sự kiện nội bộ; hiển thị kết quả cho người đề nghị. Yêu cầu chứng cứ và quy trình xác minh là đề xuất chờ OI-011/OI-022. |
| AF-034-01 | **Bước 4 — Điều kiện:** Tiền mặt. **Xử lý:** Người có quyền xác nhận đã giao tiền hoàn, có chứng cứ theo chính sách đề xuất chờ OI-011/OI-022. |
| AF-034-02 | **Bước 1–2 — Điều kiện:** Yêu cầu hoàn một phần. **Xử lý:** Chỉ cho phép nếu chính sách được duyệt; cách xác định số dư hoàn và điều kiện hoàn một phần TBD tại OI-011. |
| EF-034-01 | **Bước 2–3 — Ngoại lệ:** Vượt phần còn được hoàn hoặc không được duyệt. **Phản hồi:** Từ chối, không gửi yêu cầu trả tiền. |
| EF-034-02 | **Bước 4–5 — Ngoại lệ:** Kết quả hoàn chưa rõ. **Phản hồi:** Giữ refund pending, đối soát cùng tham chiếu, không hoàn lần hai; quy trình cụ thể chờ OI-011/OI-022. |
| BR-004 | **Quyền hoàn riêng:** Không suy từ quyền đọc/thu tiền; người duyệt và hạn mức TBD tại OI-011, phân công vai trò chờ OI-016. |
| BR-010 | **Refund idempotent:** Đề xuất retry không nhân đôi tiền trả; cơ chế và bảo đảm với kênh hoàn chờ OI-011/OI-022. |
| BR-016 | **Hoàn khác hủy:** Hủy trước thu không phải hoàn giao dịch đã thành công. |
| BR-018 | **Giữ lịch sử:** Lưu refund liên kết giao dịch gốc, không xóa chứng cứ thu; chính sách lưu giữ TBD tại OI-013. |
| BR-019 | **Giới hạn tiền hoàn:** Tổng hoàn đã xác nhận/cam kết không vượt số được phép. Hoàn toàn phần/một phần, xử lý món đã chế biến, phục hồi tồn/voucher và trạng thái đơn sau hoàn TBD tại OI-011; chứng cứ/đối soát đề xuất chờ OI-011/OI-022. |
| Data — refund_id, original_payment_id, idempotency_key | **Kiểu:** IDs. **Bắt buộc:** Có trong thiết kế đề xuất. **Validation:** Liên kết giao dịch thành công; chống trùng. **Mô tả:** Định danh hoàn, tham chiếu thanh toán gốc và khóa chống trả tiền lặp; cơ chế idempotency chờ OI-011/OI-022. |
| Data — amount, currency, reason | **Kiểu:** Decimal, Code, Text. **Bắt buộc:** Có. **Validation:** Cùng tiền tệ, không vượt số dư; điều kiện khác TBD tại OI-005/OI-011. **Mô tả:** Số tiền, tiền tệ và lý do đề nghị hoàn. |
| Data — approved_by, provider_ref, outcome | **Kiểu:** ID, ID, Enum nghiệp vụ. **Bắt buộc:** Theo kênh/chính sách. **Validation:** Quyền và chứng cứ đáng tin cậy. **Mô tả:** Audit và đối soát; dữ liệu phê duyệt, chứng cứ và kết quả là đề xuất chờ OI-011/OI-022. |
| AC-034-01 | **Given:** Giao dịch không còn số được hoàn. **When:** Đề nghị hoàn. **Then:** Từ chối, không gọi cổng. |
| AC-034-02 | **Given:** Refund đã thành công. **When:** Retry cùng key. **Then:** Trả kết quả cũ, không trả thêm tiền; tiêu chí idempotency đề xuất chờ OI-011/OI-022. |
| AC-034-03 | **Given:** Refund thành công, chưa có chính sách hoàn tồn. **When:** Xử lý kết quả. **Then:** Không tự cộng tồn hoặc phục hồi voucher. |
