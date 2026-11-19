# Promotion Service — Đặc tả Use Case

[Tổng quan](../USE_CASE.md) · [Danh mục](README.md)

Phạm vi: UC-035–UC-038 của Promotion. Tài liệu chỉ đặc tả thiết kế mục tiêu, không đánh giá mã nguồn hay xác nhận kết quả triển khai/kiểm thử. Mỗi use case dùng một bảng hai cột theo convention **fully dressed use case**; đây không phải khuôn bảng do ISO quy định. ACT, BR và OI tham chiếu định nghĩa trong tài liệu tổng quan; ACT-09 được gọi là **Cart Service** trong tài liệu này.

Priority và Acceptance Criteria là đề xuất; Frequency chưa định lượng tải. Loại ưu đãi, miền giá trị, cộng dồn mã, phạm vi áp dụng, hạn mức theo khách và biên thời gian/timezone tiếp tục **TBD** tại OI-012; quy tắc tiền tại OI-005. UC-014 chốt snapshot, UC-029 khóa báo giá phục vụ thanh toán: phải xác minh và bảo vệ giữ nguyên liệu cùng lượt voucher nếu có trước thu tiền. Tiền chưa rõ thì giữ pending, không tự giải phóng; thất bại/hủy cuối cùng hợp lệ thì giải phóng hold chưa tiêu thụ, thành công thì tiêu thụ. Đơn chỉ được xác nhận sau thanh toán thành công và Inventory xác nhận tiêu thụ nguyên liệu. Chi tiết trạng thái, thời điểm khóa và đối soát chờ OI-006, OI-007, OI-022; hoàn tiền không tự phục hồi lượt voucher khi chưa có chính sách tại OI-011.

## UC-035: Quản lý chiến dịch và voucher

| Field | Description |
| --- | --- |
| Use Case ID | UC-035 |
| Use Case Name | Quản lý chiến dịch và voucher |
| Module | Promotion |
| Primary Actor | ACT-04 |
| Secondary Actor | ACT-07 |
| Description | Cho phép nhân viên marketing có quyền thiết lập, tra cứu, điều chỉnh hoặc ngừng kích hoạt chiến dịch và voucher với điều kiện sử dụng hợp lệ, đồng thời bảo toàn các lượt đã cam kết và lịch sử ưu đãi đã dùng. |
| Trigger | Marketing tạo hoặc thay đổi ưu đãi. |
| Priority | Medium — đề xuất |
| Frequency | Theo chiến dịch; tải TBD. |
| Preconditions | Có quyền quản lý; quy tắc giá trị/thời gian/phạm vi được phê duyệt. |
| Postconditions | Lưu cấu hình hợp lệ có audit; thay đổi không sửa ngược lịch sử ưu đãi đã dùng. |
| Related Use Cases | UC-036, UC-037, UC-038 |
| Business Rules | BR-004, BR-014, BR-015, BR-018 |
| Main flow — 1 | **Marketing:** Nhập mã, tên, loại/giá trị giảm, thời gian, ngưỡng đơn và hạn mức nếu áp dụng. |
| Main flow — 2 | **Promotion:** Kiểm tra quyền, mã không trùng, loại hợp lệ, khoảng thời gian và giá trị nhất quán. |
| Main flow — 3 | **Promotion:** Lưu cấu hình/version và audit; không cho cấu hình mới làm sai lịch sử consume. |
| Main flow — 4 | **Promotion:** Trả cấu hình và trạng thái kích hoạt cho marketing. |
| AF-035-01 | **Bước 1 — Điều kiện:** Cập nhật/ngừng kích hoạt. **Xử lý:** Tải cấu hình và sửa trường được phép; quyền sửa mã/loại và tác động lên cam kết hiện có TBD tại OI-012/OI-013. |
| AF-035-02 | **Bước 1 — Điều kiện:** Chỉ xem. **Xử lý:** Liệt kê, xem chi tiết/theo mã hoặc danh sách đang kích hoạt; đang kích hoạt không đồng nghĩa đủ điều kiện cho đơn. |
| AF-035-03 | **Bước 1 — Điều kiện:** Đề nghị xóa. **Xử lý:** Tuân theo chính sách lưu lịch sử TBD tại OI-013; không thực hiện xóa phá hủy lịch sử khi chưa được phê duyệt. |
| EF-035-01 | **Bước 2 — Ngoại lệ:** Mã trùng, ngày đảo hoặc giá trị ngoài chính sách. **Phản hồi:** Từ chối với lỗi trường, không lưu cấu hình không hợp lệ. |
| EF-035-02 | **Bước 3 — Ngoại lệ:** Hạn mức mới thấp hơn cam kết đã giữ/đã dùng. **Phản hồi:** Từ chối hoặc yêu cầu xử lý có kiểm soát; chính sách chi tiết TBD tại OI-012. |
| BR-004 | **Quyền marketing:** Không cho client tự cấp quyền cấu hình. |
| BR-014 | **Cấu hình không phải áp dụng:** Chỉ tính ưu đãi sau kiểm tra đơn đủ điều kiện; loại/miền giá trị, cộng dồn, phạm vi và biên thời gian TBD tại OI-012. |
| BR-015 | **Bảo vệ lượt cam kết:** Cấu hình giới hạn phải nhất quán với reserve/consume; thay đổi không làm mất cam kết giữ hoặc lượt đã dùng. |
| BR-018 | **Lưu lịch sử ưu đãi:** Không xóa dấu vết mã đã dùng; lưu giữ, ngừng dùng và xóa dữ liệu theo chính sách TBD tại OI-013. |
| Data — code, name | **Kiểu:** String. **Bắt buộc:** Có. **Validation:** Độ dài mã 1–50, tên 1–100; mã không trùng. **Mô tả:** Tên/mã cấu hình ưu đãi. |
| Data — type, value | **Kiểu:** Type identifier, Decimal. **Bắt buộc:** Có. **Validation:** Loại và miền giá trị giảm phải được phê duyệt, hiện TBD tại OI-012. **Mô tả:** Loại ưu đãi và giá trị dùng để tính giảm giá, không mặc định một danh mục loại chưa được duyệt. |
| Data — valid_from, valid_until | **Kiểu:** Timestamp. **Bắt buộc:** Có. **Validation:** valid_from không sau valid_until; timezone chuẩn và cách tính biên TBD tại OI-012. **Mô tả:** Kỳ hiệu lực chiến dịch; tính cả hai biên là đề xuất cần xác nhận, chưa phải chính sách đã chốt. |
| Data — min_order_amount, max_discount_amount, usage_limit | **Kiểu:** Decimal, Decimal, Integer. **Bắt buộc:** Không. **Validation:** Không âm/giới hạn dương theo giả định cần duyệt tại OI-012/OI-017. **Mô tả:** Ngưỡng giá trị đơn, mức giảm tối đa và hạn mức lượt nếu áp dụng. |
| AC-035-01 | **Given:** Mã chưa tồn tại, cấu hình hợp lệ. **When:** Marketing lưu. **Then:** Có cấu hình đọc lại được với nội dung đã lưu. |
| AC-035-02 | **Given:** valid_from sau valid_until. **When:** Tạo ưu đãi. **Then:** Từ chối, không lưu chiến dịch sai kỳ. |

## UC-036: Áp dụng mã khuyến mãi

| Field | Description |
| --- | --- |
| Use Case ID | UC-036 |
| Use Case Name | Áp dụng mã khuyến mãi |
| Module | Promotion |
| Primary Actor | ACT-01 hoặc ACT-02 |
| Secondary Actor | ACT-09, ACT-12 |
| Description | Cho phép khách hàng hoặc thu ngân áp dụng mã đủ điều kiện vào báo giá chưa khóa, nhận mức giảm được tính từ dữ liệu tin cậy và giữ lượt voucher để xác nhận tổng phải trả mới trước thanh toán. |
| Trigger | Người dùng nhập/chọn mã tại điểm trước khóa quote. |
| Priority | High — đề xuất |
| Frequency | Theo checkout có mã; tải TBD. |
| Preconditions | Có giỏ/snapshot hiện hành, chưa khóa thu; Promotion nhận được dữ liệu đủ để kiểm tra điều kiện. |
| Postconditions | Thành công: quote mới chứa giảm giá được xác minh và tham chiếu giữ lượt; thất bại: không áp giảm sai, có thể tiếp tục không mã hoặc hủy. |
| Related Use Cases | Extend UC-014, UC-029; Include UC-037 tại thao tác reserve |
| Business Rules | BR-007, BR-010, BR-014, BR-015 |
| Main flow — 1 | **Khách / Thu ngân:** Gửi mã cho quote hiện hành. |
| Main flow — 2 | **Cart và Promotion:** Kiểm tra mã, kích hoạt, thời hạn, ngưỡng đơn và điều kiện đã được cấu hình/phê duyệt. |
| Main flow — 3 | **Promotion:** Tính giảm giá, giới hạn theo mức giảm tối đa và số tiền được giảm; trả kết quả có phiên bản. |
| Main flow — 4 | **Cart / Promotion:** Thực hiện nhánh reserve của UC-037; đưa ưu đãi và tham chiếu hold vào quote mới. |
| Main flow — 5 | **Khách / Thu ngân:** Xác nhận tổng mới trước khi khóa/thanh toán tại UC-029. |
| AF-036-01 | **Bước 2 — Điều kiện:** Mã không dùng được nhưng người dùng muốn tiếp tục. **Xử lý:** Hiển thị lý do, tạo/xác nhận quote không ưu đãi và giải phóng hold cũ đủ điều kiện; không giải phóng khi còn kết quả tiền chưa rõ. |
| AF-036-02 | **Bước 1 — Điều kiện:** Đổi/bỏ mã trước khóa. **Xử lý:** Tính lại quote và thay hold an toàn; thứ tự bù trừ TBD tại OI-008. |
| EF-036-01 | **Bước 2–4 — Ngoại lệ:** Hết hạn, không đủ điều kiện hoặc hết lượt do cạnh tranh. **Phản hồi:** Không gắn giảm giá chưa được bảo đảm vào quote có thể thu. |
| EF-036-02 | **Bước 1–5 — Ngoại lệ:** Quote đã khóa hoặc phiên bản thay đổi. **Phản hồi:** Từ chối sửa trong lúc thanh toán; checkout lại khi an toàn. |
| BR-007 | **Giảm trước khóa:** Discount là thành phần quote có phiên bản; UC-014 chốt snapshot, UC-029 khóa phục vụ thu tiền. Không sửa amount sau gửi cổng hoặc khi payment pending; chi tiết thời điểm khóa TBD tại OI-007. |
| BR-010 | **Retry an toàn:** Không giữ nhiều lượt do người dùng bấm lặp. |
| BR-014 | **Ưu đãi tùy chọn:** Không bắt buộc có mã để thanh toán; cộng dồn, phạm vi và điều kiện theo khách TBD tại OI-012. |
| BR-015 | **Có bảo đảm lượt:** Kiểm tra lại và giữ lượt trước xác nhận payment pending; phải xác minh và bảo vệ cả giữ nguyên liệu cùng lượt voucher trước thu tiền trong UC-029. |
| Data — code, quote_version, checkout_id | **Kiểu:** String, Version, ID. **Bắt buộc:** Có. **Validation:** Đúng snapshot hiện hành. **Mô tả:** Mã đề nghị áp dụng và liên kết checkout/báo giá; không lấy amount tự khai làm cơ sở duy nhất. |
| Data — eligible_amount, discount, final_amount, currency | **Kiểu:** Decimal, Decimal, Decimal, Code. **Bắt buộc:** Có. **Validation:** Discount không làm tổng âm theo giả định cần duyệt tại OI-017; làm tròn và quy tắc tiền TBD tại OI-005. **Mô tả:** Cơ sở được giảm, mức giảm, tổng cuối và tiền tệ từ kết quả tính tin cậy. |
| Data — promotion_version, voucher_hold_ref | **Kiểu:** Version, ID. **Bắt buộc:** Đầu ra khi áp dụng thành công. **Validation:** Đúng chính sách và cam kết lượt. **Mô tả:** Phiên bản ưu đãi và tham chiếu giữ lượt được gắn vào quote mới. |
| AC-036-01 | **Given:** Mã hết hạn. **When:** Áp dụng. **Then:** Không giảm tiền; có thể chọn tiếp tục không mã. |
| AC-036-02 | **Given:** Mã hợp lệ và còn lượt. **When:** Áp dụng, xác nhận. **Then:** Quote chứa discount đã tính và hold voucher duy nhất. |
| AC-036-03 | **Given:** Payment đang pending. **When:** Đổi mã. **Then:** Không sửa quote đang thu. |

## UC-037: Giữ và chốt lượt voucher

| Field | Description |
| --- | --- |
| Use Case ID | UC-037 |
| Use Case Name | Giữ và chốt lượt voucher |
| Module | Promotion |
| Primary Actor | ACT-09 hoặc ACT-11 |
| Secondary Actor | ACT-14 |
| Description | Bảo đảm lượt voucher cho checkout bằng việc giữ lượt có kiểm soát cạnh tranh, bảo vệ cam kết trước thu tiền và chỉ tiêu thụ hoặc giải phóng theo kết quả đáng tin cậy, không nhân đôi tác động khi yêu cầu hay sự kiện lặp. |
| Trigger | Áp mã, chuẩn bị thanh toán hoặc nhận kết quả cuối/hết hạn đủ điều kiện. |
| Priority | High — đề xuất |
| Frequency | Theo vòng đời ưu đãi; sự kiện có thể lặp. |
| Preconditions | Có cấu hình hợp lệ, định danh checkout/quote và bên yêu cầu đáng tin cậy. |
| Postconditions | Lượt được reserve/consume/release đúng một lần; pending chưa rõ không tự trả lượt; thay đổi có audit/sự kiện cần thiết. |
| Related Use Cases | UC-028, UC-029, UC-032, UC-035, UC-036, UC-038 |
| Business Rules | BR-009, BR-010, BR-014, BR-015 |
| Main flow — 1 | **Cart:** Yêu cầu reserve lượt cho mã, checkout và quote_version với key ổn định. |
| Main flow — 2 | **Promotion:** Kiểm tra điều kiện/hạn mức và giữ lượt nguyên tử; trả hold cùng hạn dùng. |
| Main flow — 3 | **Cart / Payment và Promotion:** Trước thu tiền, xác nhận hold còn hợp lệ và chuyển sang trạng thái bảo vệ PAYMENT_PENDING; phối hợp UC-029 để khóa quote và bảo đảm hold nguyên liệu cũng đã được xác minh, bảo vệ. |
| Main flow — 4 | **Payment qua Broker:** Gửi kết quả thành công đã xác minh. |
| Main flow — 5 | **Promotion:** Dedup, consume hold, tăng lượt dùng một lần và ghi kết quả/outbox trong giao dịch nội bộ trước ack. |
| AF-037-01 | **Bước 4 — Điều kiện:** Thất bại/hủy cuối cùng đã xác minh. **Xử lý:** Release hold chưa consume, không tăng used_count. |
| AF-037-02 | **Bước 2–3 — Điều kiện:** Hết hạn trước payment pending. **Xử lý:** Release nếu không có kết quả tiền chưa rõ; checkout phải xác nhận lại. |
| AF-037-03 | **Bước 1–5 — Điều kiện:** Yêu cầu/sự kiện lặp. **Xử lý:** Trả kết quả cũ, không tăng reserve/used_count lần hai. |
| EF-037-01 | **Bước 2 — Ngoại lệ:** Hết lượt hoặc cạnh tranh cùng lượt cuối. **Phản hồi:** Chỉ một cam kết thành công; bên còn lại không được giảm giá chưa bảo đảm. |
| EF-037-02 | **Bước 3–5 — Ngoại lệ:** Pending quá TTL hoặc kết quả mâu thuẫn. **Phản hồi:** Không tự release; đối soát, không consume/release mù. Quy trình kết quả trễ, mâu thuẫn hoặc lỗi sau trả tiền TBD tại OI-006/OI-022. |
| EF-037-03 | **Bước 5 — Ngoại lệ:** Lỗi commit. **Phản hồi:** Rollback, retry có dedup; không ack hoàn tất trước commit. |
| BR-009 | **Giữ lượt khi tiền chưa rõ:** PAYMENT_PENDING không tự hết hạn; không trả lượt chỉ vì quá TTL gốc hoặc timeout. |
| BR-010 | **Consume đúng một tác động:** Sự kiện lặp không tăng used_count lặp; dedup, thay đổi và outbox trong cùng giao dịch nội bộ, ack sau commit. |
| BR-014 | **Kiểm tra lại điều kiện:** Hợp lệ lúc tra mã chưa đủ bảo đảm lúc thu; xử lý hold khi chiến dịch hết hạn TBD tại OI-012. |
| BR-015 | **Không vượt hạn mức:** Cam kết giữ và dùng phải được kiểm soát đồng thời; reserved + consumed không vượt hạn mức áp dụng. Hạn mức theo khách chỉ áp khi chính sách được duyệt tại OI-012. |
| Data — promotion_id, hold_id, checkout_id, quote_version | **Kiểu:** IDs, Version. **Bắt buộc:** Có. **Validation:** Liên kết duy nhất và nhất quán. **Mô tả:** Định danh ưu đãi, giữ lượt và checkout/báo giá được bảo đảm. |
| Data — expires_at, hold_status | **Kiểu:** Timestamp, Enum nghiệp vụ. **Bắt buộc:** Có. **Validation:** Không hết hạn pending chưa rõ kết quả tiền. **Mô tả:** Hạn dùng và trạng thái giữ lượt; TTL và quy tắc chuyển trạng thái cụ thể TBD tại OI-006. |
| Data — request_id, event_id, payment_id | **Kiểu:** IDs. **Bắt buộc:** Theo thao tác. **Validation:** Dedup và nguồn đáng tin cậy. **Mô tả:** Liên kết reserve/consume/release với yêu cầu, sự kiện và thanh toán; hợp đồng sự kiện TBD tại OI-022. |
| Data — usage_limit, used_count, reserved_count | **Kiểu:** Integers. **Bắt buộc:** Theo cấu hình. **Validation:** Cam kết không vượt limit khi có limit. **Mô tả:** Hạn mức, số lượt đã tiêu thụ và số lượt đang giữ, không đồng nhất giữ lượt với dùng lượt. |
| AC-037-01 | **Given:** Còn đúng một lượt. **When:** Hai checkout reserve đồng thời. **Then:** Chỉ một hold thành công. |
| AC-037-02 | **Given:** Hold đã consume. **When:** Nhận lại cùng PaymentSucceeded. **Then:** used_count không tăng thêm. |
| AC-037-03 | **Given:** Hold PAYMENT_PENDING quá hạn gốc. **When:** Chưa có kết quả cuối. **Then:** Không tự release lượt. |

## UC-038: Xem báo cáo sử dụng ưu đãi

| Field | Description |
| --- | --- |
| Use Case ID | UC-038 |
| Use Case Name | Xem báo cáo sử dụng ưu đãi |
| Module | Promotion |
| Primary Actor | ACT-04 |
| Secondary Actor | ACT-09, ACT-11 nếu cần dữ liệu tổng hợp qua giao diện |
| Description | Cho phép marketing theo dõi và đối chiếu việc sử dụng ưu đãi theo chiến dịch, kỳ và phạm vi được phép, phân biệt lượt đang giữ, đã dùng, đã giải phóng và nhận biết giới hạn hoặc độ trễ của số liệu. |
| Trigger | Marketing yêu cầu xem tình hình sử dụng. |
| Priority | Low — đề xuất |
| Frequency | Theo kỳ hoặc nhu cầu; chu kỳ TBD. |
| Preconditions | Có quyền xem và dữ liệu usage có thể truy vết; kỳ/timezone thống nhất. |
| Postconditions | Báo cáo phản ánh đúng loại lượt/trạng thái và thời điểm dữ liệu; không thay lượt sử dụng. |
| Related Use Cases | UC-035, UC-037 |
| Business Rules | BR-004, BR-015, BR-018, BR-020 |
| Main flow — 1 | **Marketing:** Chọn chiến dịch, kỳ và bộ lọc được hỗ trợ. |
| Main flow — 2 | **Promotion:** Kiểm tra quyền; tổng hợp usage theo sự kiện/sổ ghi nhận có liên kết. |
| Main flow — 3 | **Promotion:** Trả riêng reserved, consumed, released; nêu độ trễ, kỳ và cách tính. |
| Main flow — 4 | **Marketing:** Xem số liệu/từng tham chiếu được phép để đối chiếu. |
| AF-038-01 | **Bước 2 — Điều kiện:** Dữ liệu sẵn có cho yêu cầu báo cáo chỉ gồm bộ đếm tổng used_count, không có chi tiết đủ để đối chiếu. **Xử lý:** Hiển thị used_count như bộ đếm thô với nhãn giới hạn, không gắn nhãn báo cáo doanh thu/lịch sử chính xác. |
| EF-038-01 | **Bước 2–3 — Ngoại lệ:** Dữ liệu thiếu/chậm hoặc không có quyền. **Phản hồi:** Nêu giới hạn/độ trễ hoặc từ chối; không trình bày số thiếu thành số liệu đã đối soát. |
| BR-004 | **Phạm vi dữ liệu:** Bảo vệ dữ liệu người mua và thông tin ngoài quyền. |
| BR-015 | **Phân loại lượt:** Không cộng reserved vào consumed. |
| BR-018 | **Truy vết báo cáo:** Không mất lịch sử do xóa chiến dịch; lưu giữ và ẩn danh theo chính sách TBD tại OI-013. |
| BR-020 | **Tổng hợp qua giao diện:** Không đọc hoặc JOIN DB Cart/Payment trực tiếp; lấy dữ liệu qua giao diện service được công bố. |
| Data — promotion_id, period_from, period_until, timezone | **Kiểu:** ID, Timestamps, Zone. **Bắt buộc:** Theo bộ lọc. **Validation:** Kỳ hợp lệ; timezone được thống nhất. **Mô tả:** Phạm vi chiến dịch và kỳ báo cáo; biên thời gian/timezone TBD tại OI-012. |
| Data — reserved, consumed, released, as_of | **Kiểu:** Integers, Timestamp. **Bắt buộc:** Đầu ra báo cáo đầy đủ. **Validation:** Không trộn trạng thái; nêu thời điểm. **Mô tả:** Số lượt theo trạng thái và thời điểm dữ liệu, dựa trên lịch sử có thể truy vết thay vì suy ra chỉ từ used_count; thiếu dữ liệu áp dụng AF-038-01/EF-038-01. |
| Data — order/payment references | **Kiểu:** IDs. **Bắt buộc:** Khi xem chi tiết được phép. **Validation:** Phạm vi/quyền và liên kết hợp lệ. **Mô tả:** Tham chiếu đơn/thanh toán phục vụ đối chiếu; không tự suy doanh thu từ số lượt. |
| AC-038-01 | **Given:** Có hold chưa consume. **When:** Xem báo cáo. **Then:** Reserved riêng, không tính là lượt đã dùng. |
| AC-038-02 | **Given:** Dữ liệu cho yêu cầu báo cáo chỉ có used_count. **When:** Xem số liệu. **Then:** Có nhãn giới hạn, không tuyên bố doanh thu hay lịch sử theo đơn. |
