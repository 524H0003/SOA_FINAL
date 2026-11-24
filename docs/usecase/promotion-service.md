# Đặc tả Use Case — Promotion Service

[Tổng quan](../USE_CASE.md) · [Chỉ mục](README.md)

**Sơ đồ trạng thái:** [Vòng đời giữ voucher](../diagrams/07-architecture/state-machines/inventory-hold-state.puml) (dùng chung mẫu với Inventory)

![Vòng đời giữ voucher, dùng chung với Inventory](../public/07-architecture/state-machines/inventory-hold-state.png)

Phạm vi: UC-034–UC-037 thuộc Promotion Service. Mỗi Use Case dùng một bảng Markdown có 14 trường. Cột của bảng là `Trường thông tin | Nội dung chi tiết` theo `CONSTRAINTS.md` §13.9. Tài liệu tổng quan định nghĩa ACT và BR. Tài liệu này gọi ACT-09 là **Order Service**.

Mức ưu tiên chỉ là giá trị lập kế hoạch. Loại ưu đãi, miền giá trị, cộng dồn mã, phạm vi áp dụng, hạn mức theo khách và biên thời gian/timezone đã chốt: giảm % hoặc số tiền cố định trên tạm tính, cộng dồn không giới hạn theo thứ tự ưu tiên toàn cục do Marketing định nghĩa, VNĐ không làm tròn, timezone Asia/Ho_Chi_Minh, không hạn mức theo khách. UC-014 chốt snapshot, UC-029 khóa báo giá phục vụ thanh toán: phải xác minh và bảo vệ giữ nguyên liệu cùng lượt voucher nếu có trước thu tiền. Tiền chưa rõ thì giữ pending, không tự giải phóng; thất bại/hủy cuối cùng hợp lệ thì giải phóng hold chưa tiêu thụ, thành công thì tiêu thụ. Đơn chỉ được xác nhận sau thanh toán thành công và Inventory xác nhận tiêu thụ nguyên liệu. **Cho phép cộng dồn ưu đãi theo thứ tự ưu tiên.**

## UC-034: Quản lý chiến dịch và voucher

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-034 |
| Use Case Name | Quản lý chiến dịch và voucher |
| Version / Status | v1.0 — Baseline thiết kế |
| Priority | Trung bình |
| Primary Actor | ACT-04 |
| Secondary Actors | ACT-07 |
| Brief Description | Cho phép nhân viên marketing có quyền thiết lập, tra cứu, điều chỉnh hoặc ngừng kích hoạt chiến dịch và voucher với điều kiện sử dụng hợp lệ, đồng thời bảo toàn các lượt đã cam kết và lịch sử ưu đãi đã dùng. |
| Trigger | Marketing tạo hoặc thay đổi ưu đãi. |
| Preconditions | Có quyền quản lý; quy tắc giá trị/thời gian/phạm vi được phê duyệt. |
| Postconditions (Success) | Lưu cấu hình hợp lệ có audit; thay đổi không sửa ngược lịch sử ưu đãi đã dùng. |
| Basic Flow | 1. Marketing: Nhập mã, tên, loại/giá trị giảm, thời gian, ngưỡng đơn và hạn mức nếu áp dụng.<br>2. Promotion: Kiểm tra quyền, mã không trùng, loại hợp lệ, khoảng thời gian và giá trị nhất quán.<br>3. Promotion: Lưu cấu hình/version và audit; không cho cấu hình mới làm sai lịch sử consume.<br>4. Promotion: Trả cấu hình và trạng thái kích hoạt cho marketing. |
| Alternative Flows | AF-034-01: Bước 1 — Cập nhật/ngừng kích hoạt: Tải cấu hình và sửa trường được phép; quyền sửa mã/loại và tác động lên cam kết hiện có theo chính sách đã chốt.<br>AF-034-02: Bước 1 — Chỉ xem: Liệt kê, xem chi tiết/theo mã hoặc danh sách đang kích hoạt; đang kích hoạt không đồng nghĩa đủ điều kiện cho đơn.<br>AF-034-03: Bước 1 — Đề nghị xóa: Xóa mềm, lưu vĩnh viễn, không ẩn danh; không thực hiện xóa phá hủy lịch sử. |
| Exception Flows | EF-034-01: Bước 2 — Mã trùng, ngày đảo hoặc giá trị ngoài chính sách: Từ chối với lỗi trường, không lưu cấu hình không hợp lệ.<br>EF-034-02: Bước 3 — Hạn mức mới thấp hơn cam kết đã giữ/đã dùng: Từ chối hoặc yêu cầu xử lý có kiểm soát; reserved + consumed không vượt hạn mức (BR-015). |
| Business Rules (BR) | BR-004, BR-014, BR-015, BR-017 |

![UC-034 Hoạt động](../public/05-activities/06-promotion-service/uc-034-manage-campaigns.png)

![UC-034 Trình tự](../public/06-sequences/06-promotion-service/uc-034-manage-campaigns.png)

## UC-035: Áp dụng mã khuyến mãi

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-035 |
| Use Case Name | Áp dụng mã khuyến mãi |
| Version / Status | v1.0 — Baseline thiết kế |
| Priority | Cao |
| Primary Actor | ACT-01 hoặc ACT-02 |
| Secondary Actors | ACT-09, ACT-12 |
| Brief Description | Cho phép khách hàng hoặc thu ngân áp dụng mã đủ điều kiện vào báo giá chưa khóa, nhận mức giảm được tính từ dữ liệu tin cậy và giữ lượt voucher để xác nhận tổng phải trả mới trước thanh toán. |
| Trigger | Người dùng nhập/chọn mã tại điểm trước khóa quote. |
| Preconditions | Có đơn/snapshot hiện hành, chưa khóa thu; Promotion nhận được dữ liệu đủ để kiểm tra điều kiện. |
| Postconditions (Success) | Thành công: quote mới chứa giảm giá được xác minh và tham chiếu giữ lượt; thất bại: không áp giảm sai, có thể tiếp tục không mã hoặc hủy. |
| Basic Flow | 1. Khách / Thu ngân: Gửi mã cho quote hiện hành.<br>2. Order và Promotion: Kiểm tra mã, kích hoạt, thời hạn, ngưỡng đơn và điều kiện đã được cấu hình/phê duyệt.<br>3. Promotion: Tính giảm giá, giới hạn theo mức giảm tối đa và số tiền được giảm; trả kết quả có phiên bản.<br>4. Order / Promotion: Thực hiện nhánh reserve của UC-036; đưa ưu đãi và tham chiếu hold vào quote mới.<br>5. Khách / Thu ngân: Xác nhận tổng mới trước khi khóa/thanh toán tại UC-029. |
| Alternative Flows | AF-035-01: Bước 2 — Mã không dùng được nhưng người dùng muốn tiếp tục: Hiển thị lý do, tạo/xác nhận quote không ưu đãi và giải phóng hold cũ đủ điều kiện; không giải phóng khi còn kết quả tiền chưa rõ.<br>AF-035-02: Bước 1 — Đổi/bỏ mã trước khóa: Tính lại quote và thay hold an toàn; giữ hold mới rồi release hold cũ, ack sau commit. |
| Exception Flows | EF-035-01: Bước 2–4 — Hết hạn, không đủ điều kiện hoặc hết lượt do cạnh tranh: Không gắn giảm giá chưa được bảo đảm vào quote có thể thu.<br>EF-035-02: Bước 1–5 — Quote đã khóa hoặc phiên bản thay đổi: Từ chối sửa trong lúc thanh toán; checkout lại khi an toàn. |
| Business Rules (BR) | BR-007, BR-010, BR-014, BR-015 |

![UC-035 Hoạt động](../public/05-activities/06-promotion-service/uc-035-apply-promo.png)

![UC-035 Trình tự](../public/06-sequences/06-promotion-service/uc-035-apply-promo.png)

## UC-036: Giữ và chốt lượt voucher

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-036 |
| Use Case Name | Giữ và chốt lượt voucher |
| Version / Status | v1.0 — Baseline thiết kế |
| Priority | Cao |
| Primary Actor | ACT-09 hoặc ACT-11 |
| Secondary Actors | ACT-14 |
| Brief Description | Bảo đảm lượt voucher cho checkout bằng việc giữ lượt có kiểm soát cạnh tranh, bảo vệ cam kết trước thu tiền và chỉ tiêu thụ hoặc giải phóng theo kết quả đáng tin cậy, không nhân đôi tác động khi yêu cầu hay sự kiện lặp. |
| Trigger | Áp mã, chuẩn bị thanh toán hoặc nhận kết quả cuối/hết hạn đủ điều kiện. |
| Preconditions | Có cấu hình hợp lệ, định danh checkout/quote và bên yêu cầu đáng tin cậy. |
| Postconditions (Success) | Lượt được reserve/consume/release đúng một lần; pending chưa rõ không tự trả lượt; thay đổi có audit/sự kiện cần thiết. |
| Basic Flow | 1. Order: Yêu cầu reserve lượt cho mã, checkout và quote_version với key ổn định.<br>2. Promotion: Kiểm tra điều kiện/hạn mức và giữ lượt nguyên tử; trả hold cùng hạn dùng.<br>3. Order / Payment và Promotion: Trước thu tiền, xác nhận hold còn hợp lệ và chuyển sang trạng thái bảo vệ PAYMENT_PENDING; phối hợp UC-029 để khóa quote và bảo đảm hold nguyên liệu cũng đã được xác minh, bảo vệ.<br>4. Payment qua Broker: Gửi kết quả thành công đã xác minh.<br>5. Promotion: Dedup, consume hold, tăng lượt dùng một lần và ghi kết quả/outbox trong giao dịch nội bộ trước ack. |
| Alternative Flows | AF-036-01: Bước 4 — Thất bại/hủy cuối cùng đã xác minh: Release hold chưa consume, không tăng used_count.<br>AF-036-02: Bước 2–3 — Hết hạn trước payment pending: Release nếu không có kết quả tiền chưa rõ; checkout phải xác nhận lại.<br>AF-036-03: Bước 1–5 — Yêu cầu/sự kiện lặp: Trả kết quả cũ, không tăng reserve/used_count lần hai. |
| Exception Flows | EF-036-01: Bước 2 — Hết lượt hoặc cạnh tranh cùng lượt cuối: Chỉ một cam kết thành công; bên còn lại không được giảm giá chưa bảo đảm.<br>EF-036-02: Bước 3–5 — Pending quá TTL hoặc kết quả mâu thuẫn: Không tự release; đối soát, không consume/release mù. Giữ PAYMENT_PENDING khi kết quả trễ/mâu thuẫn (FR-042).<br>EF-036-03: Bước 5 — Lỗi commit: Rollback, retry có dedup; không ack hoàn tất trước commit. |
| Business Rules (BR) | BR-009, BR-010, BR-014, BR-015 |

![UC-036 Hoạt động](../public/05-activities/06-promotion-service/uc-036-hold-confirm-voucher.png)

![UC-036 Trình tự](../public/06-sequences/06-promotion-service/uc-036-hold-confirm-voucher.png)

## UC-037: Xem báo cáo sử dụng ưu đãi

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-037 |
| Use Case Name | Xem báo cáo sử dụng ưu đãi |
| Version / Status | v1.0 — Baseline thiết kế |
| Priority | Thấp |
| Primary Actor | ACT-04 |
| Secondary Actors | ACT-09, ACT-11 nếu cần dữ liệu tổng hợp qua giao diện |
| Brief Description | Cho phép marketing theo dõi và đối chiếu việc sử dụng ưu đãi theo chiến dịch, kỳ và phạm vi được phép, phân biệt lượt đang giữ, đã dùng, đã giải phóng và nhận biết giới hạn hoặc độ trễ của số liệu. |
| Trigger | Marketing yêu cầu xem tình hình sử dụng. |
| Preconditions | Có quyền xem và dữ liệu usage có thể truy vết; kỳ/timezone thống nhất. |
| Postconditions (Success) | Báo cáo phản ánh đúng loại lượt/trạng thái và thời điểm dữ liệu; không thay lượt sử dụng. |
| Basic Flow | 1. Marketing: Chọn chiến dịch, kỳ và bộ lọc được hỗ trợ.<br>2. Promotion: Kiểm tra quyền; tổng hợp usage theo sự kiện/sổ ghi nhận có liên kết.<br>3. Promotion: Trả riêng reserved, consumed, released; nêu độ trễ, kỳ và cách tính.<br>4. Marketing: Xem số liệu/từng tham chiếu được phép để đối chiếu. |
| Alternative Flows | AF-037-01: Bước 2 — Dữ liệu sẵn có cho yêu cầu báo cáo chỉ gồm bộ đếm tổng used_count, không có chi tiết đủ để đối chiếu: Hiển thị used_count như bộ đếm thô với nhãn giới hạn, không gắn nhãn báo cáo doanh thu/lịch sử chính xác. |
| Exception Flows | EF-037-01: Bước 2–3 — Dữ liệu thiếu/chậm hoặc không có quyền: Nêu giới hạn/độ trễ hoặc từ chối; không trình bày số thiếu thành số liệu đã đối soát. |
| Business Rules (BR) | BR-004, BR-015, BR-017, BR-018 |

![UC-037 Hoạt động](../public/05-activities/06-promotion-service/uc-037-promo-report.png)

![UC-037 Trình tự](../public/06-sequences/06-promotion-service/uc-037-promo-report.png)
