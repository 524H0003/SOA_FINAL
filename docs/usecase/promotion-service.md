# Promotion Service — Đặc tả Use Case

[Tổng quan](../USE_CASE.md) · [Danh mục](README.md)

**Sơ đồ trạng thái:** [Voucher Hold Lifecycle](../diagrams/07-architecture/state-machines/inventory-hold-state.puml) (shared pattern with Inventory holds)

![Voucher Hold State Machine (shared with Inventory)](../public/07-architecture/state-machines/inventory-hold-state.png)

Phạm vi: UC-035–UC-038 của Promotion. Tài liệu chỉ đặc tả thiết kế mục tiêu, không đánh giá mã nguồn hay xác nhận kết quả triển khai/kiểm thử. Mỗi use case dùng một bảng theo định dạng 15 trường; đây là khuôn bảng do CONSTRAINTS.md §13.9 quy định. ACT, BR và OI tham chiếu định nghĩa trong tài liệu tổng quan; ACT-09 được gọi là **Cart Service** trong tài liệu này.

Priority và Acceptance Criteria là đề xuất; Frequency chưa định lượng tải. Loại ưu đãi, miền giá trị, cộng dồn mã, phạm vi áp dụng, hạn mức theo khách và biên thời gian/timezone đã chốt: giảm % hoặc số tiền cố định trên tạm tính, cộng dồn không giới hạn theo thứ tự ưu tiên toàn cục do Marketing định nghĩa, VNĐ không làm tròn, timezone Asia/Ho_Chi_Minh, không hạn mức theo khách. UC-014 chốt snapshot, UC-029 khóa báo giá phục vụ thanh toán: phải xác minh và bảo vệ giữ nguyên liệu cùng lượt voucher nếu có trước thu tiền. Tiền chưa rõ thì giữ pending, không tự giải phóng; thất bại/hủy cuối cùng hợp lệ thì giải phóng hold chưa tiêu thụ, thành công thì tiêu thụ. Đơn chỉ được xác nhận sau thanh toán thành công và Inventory xác nhận tiêu thụ nguyên liệu. Hoàn tiền không tự phục hồi lượt voucher (OI-011 đã chốt). **Cho phép cộng dồn ưu đãi theo thứ tự ưu tiên.**

## UC-035: Quản lý chiến dịch và voucher

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-035 |
| Use Case Name | Quản lý chiến dịch và voucher |
| Version / Status | v1.0 — Draft |
| Priority | Medium — đề xuất |
| Primary Actor | ACT-04 |
| Secondary Actors | ACT-07 |
| Brief Description | Cho phép nhân viên marketing có quyền thiết lập, tra cứu, điều chỉnh hoặc ngừng kích hoạt chiến dịch và voucher với điều kiện sử dụng hợp lệ, đồng thời bảo toàn các lượt đã cam kết và lịch sử ưu đãi đã dùng. |
| Trigger | Marketing tạo hoặc thay đổi ưu đãi. |
| Preconditions | Có quyền quản lý; quy tắc giá trị/thời gian/phạm vi được phê duyệt. |
| Postconditions (Success) | Lưu cấu hình hợp lệ có audit; thay đổi không sửa ngược lịch sử ưu đãi đã dùng. |
| Basic Flow | **Marketing:** Nhập mã, tên, loại/giá trị giảm, thời gian, ngưỡng đơn và hạn mức nếu áp dụng. **Promotion:** Kiểm tra quyền, mã không trùng, loại hợp lệ, khoảng thời gian và giá trị nhất quán. **Promotion:** Lưu cấu hình/version và audit; không cho cấu hình mới làm sai lịch sử consume. **Promotion:** Trả cấu hình và trạng thái kích hoạt cho marketing. |
| Alternative Flows | **Bước 1 — Điều kiện:** Cập nhật/ngừng kích hoạt. **Xử lý:** Tải cấu hình và sửa trường được phép; quyền sửa mã/loại và tác động lên cam kết hiện có theo chính sách đã chốt (OI-005: ACT-05 chốt giá lựa chọn món). **Bước 1 — Điều kiện:** Chỉ xem. **Xử lý:** Liệt kê, xem chi tiết/theo mã hoặc danh sách đang kích hoạt; đang kích hoạt không đồng nghĩa đủ điều kiện cho đơn. **Bước 1 — Điều kiện:** Đề nghị xóa. **Xử lý:** Xóa mềm, lưu vĩnh viễn, không ẩn danh (OI-013 đã chốt); không thực hiện xóa phá hủy lịch sử. |
| Exception Flows | **Bước 2 — Ngoại lệ:** Mã trùng, ngày đảo hoặc giá trị ngoài chính sách. **Phản hồi:** Từ chối với lỗi trường, không lưu cấu hình không hợp lệ. **Bước 3 — Ngoại lệ:** Hạn mức mới thấp hơn cam kết đã giữ/đã dùng. **Phản hồi:** Từ chối hoặc yêu cầu xử lý có kiểm soát; reserved + consumed không vượt hạn mức (BR-015). |
| Business Rules (BR) | **Quyền marketing:** Không cho client tự cấp quyền cấu hình. **Cấu hình không phải áp dụng:** Chỉ tính ưu đãi sau kiểm tra đơn đủ điều kiện; loại/miền giá trị (% hoặc số tiền cố định trên tạm tính), **cộng dồn không giới hạn theo thứ tự ưu tiên toàn cục do Marketing định nghĩa**, phạm vi và biên thời gian Asia/Ho_Chi_Minh đã chốt. **Bảo vệ lượt cam kết:** Cấu hình giới hạn phải nhất quán với reserve/consume; thay đổi không làm mất cam kết giữ hoặc lượt đã dùng. **Lưu lịch sử ưu đãi:** Không xóa dấu vết mã đã dùng; lưu vĩnh viễn, không ẩn danh, soft delete (OI-013 đã chốt). |
| Non-Functional Req (NFR) |  |

![UC-035 Activity](../public/05-activities/06-promotion-service/uc-035-manage-campaigns.png)

![UC-035 Sequence](../public/06-sequences/06-promotion-service/uc-035-manage-campaigns.png)

## UC-036: Áp dụng mã khuyến mãi

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-036 |
| Use Case Name | Áp dụng mã khuyến mãi |
| Version / Status | v1.0 — Draft |
| Priority | High — đề xuất |
| Primary Actor | ACT-01 hoặc ACT-02 |
| Secondary Actors | ACT-09, ACT-12 |
| Brief Description | Cho phép khách hàng hoặc thu ngân áp dụng mã đủ điều kiện vào báo giá chưa khóa, nhận mức giảm được tính từ dữ liệu tin cậy và giữ lượt voucher để xác nhận tổng phải trả mới trước thanh toán. |
| Trigger | Người dùng nhập/chọn mã tại điểm trước khóa quote. |
| Preconditions | Có giỏ/snapshot hiện hành, chưa khóa thu; Promotion nhận được dữ liệu đủ để kiểm tra điều kiện. |
| Postconditions (Success) | Thành công: quote mới chứa giảm giá được xác minh và tham chiếu giữ lượt; thất bại: không áp giảm sai, có thể tiếp tục không mã hoặc hủy. |
| Basic Flow | **Khách / Thu ngân:** Gửi mã cho quote hiện hành. **Cart và Promotion:** Kiểm tra mã, kích hoạt, thời hạn, ngưỡng đơn và điều kiện đã được cấu hình/phê duyệt. **Promotion:** Tính giảm giá, giới hạn theo mức giảm tối đa và số tiền được giảm; trả kết quả có phiên bản. **Cart / Promotion:** Thực hiện nhánh reserve của UC-037; đưa ưu đãi và tham chiếu hold vào quote mới. **Khách / Thu ngân:** Xác nhận tổng mới trước khi khóa/thanh toán tại UC-029. |
| Alternative Flows | **Bước 2 — Điều kiện:** Mã không dùng được nhưng người dùng muốn tiếp tục. **Xử lý:** Hiển thị lý do, tạo/xác nhận quote không ưu đãi và giải phóng hold cũ đủ điều kiện; không giải phóng khi còn kết quả tiền chưa rõ. **Bước 1 — Điều kiện:** Đổi/bỏ mã trước khóa. **Xử lý:** Tính lại quote và thay hold an toàn; giữ hold mới rồi release hold cũ, ack sau commit (OI-008 đã chốt). |
| Exception Flows | **Bước 2–4 — Ngoại lệ:** Hết hạn, không đủ điều kiện hoặc hết lượt do cạnh tranh. **Phản hồi:** Không gắn giảm giá chưa được bảo đảm vào quote có thể thu. **Bước 1–5 — Ngoại lệ:** Quote đã khóa hoặc phiên bản thay đổi. **Phản hồi:** Từ chối sửa trong lúc thanh toán; checkout lại khi an toàn. |
| Business Rules (BR) | **Giảm trước khóa:** Discount là thành phần quote có phiên bản; UC-014 chốt snapshot, UC-029 khóa phục vụ thu tiền. Không sửa amount sau gửi cổng hoặc khi payment pending; khóa trước khi gửi cổng (OI-007 đã chốt). **Retry an toàn:** Không giữ nhiều lượt do người dùng bấm lặp. **Ưu đãi tùy chọn:** Không bắt buộc có mã để thanh toán; **cho phép cộng dồn không giới hạn theo thứ tự ưu tiên toàn cục do Marketing định nghĩa**; không hạn mức theo khách. **Có bảo đảm lượt:** Kiểm tra lại và giữ lượt trước xác nhận payment pending; phải xác minh và bảo vệ cả giữ nguyên liệu cùng lượt voucher trước thu tiền trong UC-029. |
| Non-Functional Req (NFR) |  |

![UC-036 Activity](../public/05-activities/06-promotion-service/uc-036-apply-promo.png)

![UC-036 Sequence](../public/06-sequences/06-promotion-service/uc-036-apply-voucher.png)

## UC-037: Giữ và chốt lượt voucher

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-037 |
| Use Case Name | Giữ và chốt lượt voucher |
| Version / Status | v1.0 — Draft |
| Priority | High — đề xuất |
| Primary Actor | ACT-09 hoặc ACT-11 |
| Secondary Actors | ACT-14 |
| Brief Description | Bảo đảm lượt voucher cho checkout bằng việc giữ lượt có kiểm soát cạnh tranh, bảo vệ cam kết trước thu tiền và chỉ tiêu thụ hoặc giải phóng theo kết quả đáng tin cậy, không nhân đôi tác động khi yêu cầu hay sự kiện lặp. |
| Trigger | Áp mã, chuẩn bị thanh toán hoặc nhận kết quả cuối/hết hạn đủ điều kiện. |
| Preconditions | Có cấu hình hợp lệ, định danh checkout/quote và bên yêu cầu đáng tin cậy. |
| Postconditions (Success) | Lượt được reserve/consume/release đúng một lần; pending chưa rõ không tự trả lượt; thay đổi có audit/sự kiện cần thiết. |
| Basic Flow | **Cart:** Yêu cầu reserve lượt cho mã, checkout và quote_version với key ổn định. **Promotion:** Kiểm tra điều kiện/hạn mức và giữ lượt nguyên tử; trả hold cùng hạn dùng. **Cart / Payment và Promotion:** Trước thu tiền, xác nhận hold còn hợp lệ và chuyển sang trạng thái bảo vệ PAYMENT_PENDING; phối hợp UC-029 để khóa quote và bảo đảm hold nguyên liệu cũng đã được xác minh, bảo vệ. **Payment qua Broker:** Gửi kết quả thành công đã xác minh. **Promotion:** Dedup, consume hold, tăng lượt dùng một lần và ghi kết quả/outbox trong giao dịch nội bộ trước ack. |
| Alternative Flows | **Bước 4 — Điều kiện:** Thất bại/hủy cuối cùng đã xác minh. **Xử lý:** Release hold chưa consume, không tăng used_count. **Bước 2–3 — Điều kiện:** Hết hạn trước payment pending. **Xử lý:** Release nếu không có kết quả tiền chưa rõ; checkout phải xác nhận lại. **Bước 1–5 — Điều kiện:** Yêu cầu/sự kiện lặp. **Xử lý:** Trả kết quả cũ, không tăng reserve/used_count lần hai. |
| Exception Flows | **Bước 2 — Ngoại lệ:** Hết lượt hoặc cạnh tranh cùng lượt cuối. **Phản hồi:** Chỉ một cam kết thành công; bên còn lại không được giảm giá chưa bảo đảm. **Bước 3–5 — Ngoại lệ:** Pending quá TTL hoặc kết quả mâu thuẫn. **Phản hồi:** Không tự release; đối soát, không consume/release mù. Giữ PAYMENT_PENDING khi kết quả trễ/mâu thuẫn (FR-046). **Bước 5 — Ngoại lệ:** Lỗi commit. **Phản hồi:** Rollback, retry có dedup; không ack hoàn tất trước commit. |
| Business Rules (BR) | **Giữ lượt khi tiền chưa rõ:** PAYMENT_PENDING không tự hết hạn; không trả lượt chỉ vì quá TTL gốc hoặc timeout. **Consume đúng một tác động:** Sự kiện lặp không tăng used_count lặp; dedup, thay đổi và outbox trong cùng giao dịch nội bộ, ack sau commit. **Kiểm tra lại điều kiện:** Hợp lệ lúc tra mã chưa đủ bảo đảm lúc thu; xử lý hold khi chiến dịch hết hạn theo BR-014 (kiểm tra lại trước khóa/thu, có thể bỏ mã không hợp lệ hoặc hủy). **Không vượt hạn mức:** Cam kết giữ và dùng phải được kiểm soát đồng thời; reserved + consumed không vượt hạn mức áp dụng. Không hạn mức theo khách. **Cho phép cộng dồn ưu đãi theo thứ tự ưu tiên toàn cục do Marketing định nghĩa.** |
| Non-Functional Req (NFR) |  |

![UC-037 Activity](../public/05-activities/06-promotion-service/uc-037-hold-confirm-voucher.png)

![UC-037 Sequence](../public/06-sequences/06-promotion-service/uc-037-voucher-usage.png)

## UC-038: Xem báo cáo sử dụng ưu đãi

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-038 |
| Use Case Name | Xem báo cáo sử dụng ưu đãi |
| Version / Status | v1.0 — Draft |
| Priority | Low — đề xuất |
| Primary Actor | ACT-04 |
| Secondary Actors | ACT-09, ACT-11 nếu cần dữ liệu tổng hợp qua giao diện |
| Brief Description | Cho phép marketing theo dõi và đối chiếu việc sử dụng ưu đãi theo chiến dịch, kỳ và phạm vi được phép, phân biệt lượt đang giữ, đã dùng, đã giải phóng và nhận biết giới hạn hoặc độ trễ của số liệu. |
| Trigger | Marketing yêu cầu xem tình hình sử dụng. |
| Preconditions | Có quyền xem và dữ liệu usage có thể truy vết; kỳ/timezone thống nhất. |
| Postconditions (Success) | Báo cáo phản ánh đúng loại lượt/trạng thái và thời điểm dữ liệu; không thay lượt sử dụng. |
| Basic Flow | **Marketing:** Chọn chiến dịch, kỳ và bộ lọc được hỗ trợ. **Promotion:** Kiểm tra quyền; tổng hợp usage theo sự kiện/sổ ghi nhận có liên kết. **Promotion:** Trả riêng reserved, consumed, released; nêu độ trễ, kỳ và cách tính. **Marketing:** Xem số liệu/từng tham chiếu được phép để đối chiếu. |
| Alternative Flows | **Bước 2 — Điều kiện:** Dữ liệu sẵn có cho yêu cầu báo cáo chỉ gồm bộ đếm tổng used_count, không có chi tiết đủ để đối chiếu. **Xử lý:** Hiển thị used_count như bộ đếm thô với nhãn giới hạn, không gắn nhãn báo cáo doanh thu/lịch sử chính xác. |
| Exception Flows | **Bước 2–3 — Ngoại lệ:** Dữ liệu thiếu/chậm hoặc không có quyền. **Phản hồi:** Nêu giới hạn/độ trễ hoặc từ chối; không trình bày số thiếu thành số liệu đã đối soát. |
| Business Rules (BR) | **Phạm vi dữ liệu:** Bảo vệ dữ liệu người mua và thông tin ngoài quyền. **Phân loại lượt:** Không cộng reserved vào consumed. **Truy vết báo cáo:** Không mất lịch sử do xóa chiến dịch; lưu vĩnh viễn, không ẩn danh, soft delete (OI-013 đã chốt). **Tổng hợp qua giao diện:** Không đọc hoặc JOIN DB Cart/Payment trực tiếp; lấy dữ liệu qua giao diện service được công bố. |
| Non-Functional Req (NFR) |  |

![UC-038 Activity](../public/05-activities/06-promotion-service/uc-038-promo-report.png)

![UC-038 Sequence](../public/06-sequences/06-promotion-service/uc-038-promotion-notifications.png)
