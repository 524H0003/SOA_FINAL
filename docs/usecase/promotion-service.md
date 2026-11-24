# Đặc tả Use Case — Promotion Service

[Tổng quan](../USE_CASE.md) · [Chỉ mục](README.md)

**Sơ đồ trạng thái:** [Vòng đời giữ voucher](../diagrams/07-architecture/state-machines/inventory-hold-state.puml) (dùng chung mẫu với Inventory)

![Vòng đời giữ voucher, dùng chung với Inventory](../public/07-architecture/state-machines/inventory-hold-state.png)

Phạm vi: UC-034–UC-037 thuộc Promotion Service. Mỗi Use Case dùng một bảng Markdown có 14 trường. Cột của bảng là `Trường thông tin | Nội dung chi tiết`. Tài liệu tổng quan định nghĩa ACT và BR. Tài liệu này gọi ACT-09 là **Order Service**.

Mức ưu tiên chỉ là giá trị lập kế hoạch. Loại ưu đãi, miền giá trị, cộng dồn mã, phạm vi áp dụng, hạn mức theo khách và biên thời gian/timezone đã chốt: giảm % hoặc số tiền cố định trên tạm tính, cộng dồn không giới hạn theo thứ tự ưu tiên toàn cục do Marketing định nghĩa, VNĐ không làm tròn, timezone Asia/Ho_Chi_Minh, không hạn mức theo khách. UC-014 chốt snapshot, UC-029 khóa báo giá phục vụ thanh toán: phải xác minh và bảo vệ giữ nguyên liệu cùng lượt voucher nếu có trước thu tiền. Tiền chưa rõ thì giữ pending, không tự giải phóng; thất bại/hủy cuối cùng hợp lệ thì giải phóng hold chưa tiêu thụ, thành công thì tiêu thụ. Đơn chỉ được xác nhận sau thanh toán thành công và Inventory xác nhận tiêu thụ nguyên liệu. **Cho phép cộng dồn ưu đãi theo thứ tự ưu tiên.**

## UC-034: Quản lý chiến dịch và voucher

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-034 |
| Use Case Name | Quản lý chiến dịch và voucher |
| Version / Status | v1.0 — Baseline thiết kế |
| Priority | Trung bình |
| Primary Actor | ACT-04 (Marketing) |
| Secondary Actors | Không có |
| Brief Description | Cho phép marketing thiết lập/tra cứu/điều chỉnh/ngừng kích hoạt chiến dịch/voucher với điều kiện hợp lệ, bảo toàn lượt cam kết và lịch sử ưu đãi đã dùng. |
| Trigger | Marketing tạo hoặc thay đổi ưu đãi. |
| Preconditions | Có quyền quản lý; quy tắc giá trị/thời gian/phạm vi được phê duyệt. |
| Postconditions (Success) | Lưu cấu hình hợp lệ có audit; thay đổi không sửa ngược lịch sử consume. |
| Basic Flow | 1. Marketing nhập mã, tên, loại/giá trị giảm, thời gian, ngưỡng đơn, hạn mức.<br>2. Promotion kiểm tra quyền, mã không trùng, loại hợp lệ, thời gian, giá trị nhất quán.<br>3. Promotion lưu cấu hình/version, audit; không cho cấu hình mới làm sai lịch sử consume.<br>4. Promotion trả cấu hình, trạng thái kích hoạt. |
| Alternative Flows | 1a — Cập nhật/ngừng kích hoạt: tải cấu hình, sửa trường cho phép; quyền sửa mã/loại, tác động cam kết theo chính sách chốt.<br>1b — Chỉ xem: liệt kê, xem chi tiết/theo mã/danh sách kích hoạt; kích hoạt ≠ đủ điều kiện cho đơn.<br>1c — Đề nghị xóa: xóa mềm, lưu vĩnh viễn, không ẩn danh; không xóa phá hủy lịch sử. |
| Exception Flows | 2a — Mã trùng/ngày đảo/giá trị ngoài chính sách: từ chối lỗi trường, không lưu cấu hình không hợp lệ.<br>3b — Hạn mức mới thấp hơn cam kết giữ/dùng: từ chối hoặc yêu cầu xử lý có kiểm soát; reserved+consumed không vượt hạn mức (BR-015). |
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
| Primary Actor | ACT-01 (Khách hàng) hoặc ACT-02 (Thu ngân) |
| Secondary Actors | ACT-09 (Order Service), ACT-12 (Promotion Service) |
| Brief Description | Cho phép khách/thu ngân áp mã đủ điều kiện vào quote chưa khóa, nhận giảm giá từ dữ liệu tin cậy, giữ lượt voucher để xác nhận tổng mới trước thanh toán. |
| Trigger | Người dùng nhập/chọn mã trước khóa quote. |
| Preconditions | Có đơn/snapshot hiện hành, chưa khóa thu; Promotion nhận dữ liệu đủ kiểm tra điều kiện. |
| Postconditions (Success) | Thành công: quote mới chứa giảm giá xác minh, tham chiếu giữ lượt; thất bại: không áp giảm sai, tiếp tục không mã/hủy. |
| Basic Flow | 1. Khách/Thu ngân gửi mã cho quote hiện hành.<br>2. Order+Promotion kiểm tra mã, kích hoạt, thời hạn, ngưỡng đơn, điều kiện cấu hình/phê duyệt.<br>3. Promotion tính giảm giá, giới hạn mức giảm tối đa/số tiền giảm; trả kết quả có phiên bản.<br>4. Order/Promotion thực hiện nhánh reserve UC-036; đưa ưu đãi, tham chiếu hold vào quote mới.<br>5. Khách/Thu ngân xác nhận tổng mới trước khóa/thanh toán UC-029. |
| Alternative Flows | 2a — Mã không dùng được, người dùng tiếp tục: hiển thị lý do, tạo/xác nhận quote không ưu đãi, release hold cũ đủ điều kiện; không release khi tiền chưa rõ.<br>1b — Đổi/bỏ mã trước khóa: tính lại quote, thay hold an toàn; giữ hold mới rồi release cũ, ack sau commit. |
| Exception Flows | 2a–4 — Hết hạn/không đủ điều kiện/hết lượt cạnh tranh: không gắn giảm giá chưa bảo đảm vào quote thanh toán.<br>1b–5 — Quote đã khóa/phiên bản đổi: từ chối sửa lúc thanh toán; checkout lại khi an toàn. |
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
| Primary Actor | ACT-09 (Order Service) hoặc ACT-11 (Payment Service) |
| Secondary Actors | ACT-14 (Message Broker) |
| Brief Description | Bảo đảm lượt voucher cho checkout: giữ có kiểm soát cạnh tranh, bảo vệ cam kết trước thu tiền, chỉ consume/release theo kết quả tin cậy, không nhân đôi tác động khi lặp. |
| Trigger | Áp mã, chuẩn bị thanh toán, nhận kết quả cuối/hết hạn đủ điều kiện. |
| Preconditions | Cấu hình hợp lệ, định danh checkout/quote, bên yêu cầu tin cậy. |
| Postconditions (Success) | Lượt reserve/consume/release đúng 1 lần; pending chưa rõ không tự trả lượt; thay đổi có audit/sự kiện. |
| Basic Flow | 1. Order yêu cầu reserve lượt cho mã, checkout, quote_version, key ổn định.<br>2. Promotion kiểm tra điều kiện/hạn mức, giữ lượt nguyên tử; trả hold kèm hạn dùng.<br>3. Order/Payment+Promotion: trước thu tiền, xác nhận hold hợp lệ, chuyển PAYMENT_PENDING; phối hợp UC-029 khóa quote, bảo vệ hold nguyên liệu.<br>4. Payment qua Broker: gửi kết quả thành công xác minh.<br>5. Promotion: dedup, consume hold, tăng used_count 1 lần, ghi kết quả/outbox giao dịch nội bộ trước ack. |
| Alternative Flows | 4a — Thất bại/hủy cuối xác minh: release hold chưa consume, không tăng used_count.<br>2b–3 — Hết hạn trước payment pending: release nếu không có tiền chưa rõ; checkout xác nhận lại.<br>1c–5 — Yêu cầu/sự kiện lặp: trả kết quả cũ, không tăng reserve/used_count lần 2. |
| Exception Flows | 2a — Hết lượt/cạnh tranh lượt cuối: chỉ 1 cam kết thành công; bên kia không được giảm giá chưa bảo đảm.<br>3b–5 — Pending quá TTL/kết quả mâu thuẫn: không tự release; đối soát, không consume/release mù. Giữ PAYMENT_PENDING (FR-042).<br>5c — Lỗi commit: rollback, retry dedup; không ack hoàn tất trước commit. |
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
| Primary Actor | ACT-04 (Marketing) |
| Secondary Actors | ACT-09 (Order Service), ACT-11 (Payment Service) nếu cần dữ liệu tổng hợp qua giao diện |
| Brief Description | Cho phép marketing theo dõi/đối chiếu sử dụng ưu đãi theo chiến dịch, kỳ, phạm vi, phân biệt lượt giữ/dùng/release, nhận biết giới hạn/độ trễ số liệu. |
| Trigger | Marketing yêu cầu xem tình hình sử dụng. |
| Preconditions | Có quyền xem, dữ liệu usage truy vết được; kỳ/timezone thống nhất. |
| Postconditions (Success) | Báo cáo phản ánh đúng loại lượt/trạng thái, thời điểm dữ liệu; không thay lượt sử dụng. |
| Basic Flow | 1. Marketing chọn chiến dịch, kỳ, bộ lọc hỗ trợ.<br>2. Promotion kiểm tra quyền; tổng hợp usage theo sự kiện/sổ ghi nhận liên kết.<br>3. Promotion trả riêng reserved, consumed, released; nêu độ trễ, kỳ, cách tính.<br>4. Marketing xem số liệu/tham chiếu cho phép để đối chiếu. |
| Alternative Flows | 2a — Dữ liệu chỉ có used_count tổng, thiếu chi tiết đối chiếu: hiển thị used_count như bộ đếm thô, nhãn giới hạn, không gắn nhãn báo cáo doanh thu/lịch sử chính xác. |
| Exception Flows | 2a–3 — Dữ liệu thiếu/chậm/không quyền: nêu giới hạn/độ trễ hoặc từ chối; không trình bày số thiếu thành số liệu đã đối soát. |
| Business Rules (BR) | BR-004, BR-015, BR-017, BR-018 |

![UC-037 Hoạt động](../public/05-activities/06-promotion-service/uc-037-promo-report.png)

![UC-037 Trình tự](../public/06-sequences/06-promotion-service/uc-037-promo-report.png)
