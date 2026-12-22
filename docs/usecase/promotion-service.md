# Đặc tả Use Case — Promotion Service

[Tổng quan](../USE_CASE.md) · [Chỉ mục](README.md)

**Sơ đồ trạng thái:** [Vòng đời giữ voucher](../diagrams/07-architecture/state-machines/voucher-hold-state.puml)

![Vòng đời giữ voucher](../public/07-architecture/state-machines/voucher-hold-state.png)

Phạm vi: `UC-033`–`UC-036`, `UC-040` thuộc Promotion Service (kiêm tầng tổng hợp báo cáo chỉ đọc Reporting Facade). Mỗi Use Case dùng một bảng Markdown có 14 trường (`Trường thông tin | Nội dung chi tiết`). Tài liệu tổng quan định nghĩa ACT, SYS và BR.

Loại ưu đãi: giảm theo `%` (có tùy chọn trần giảm giá `max_discount_amount`) hoặc số tiền cố định trên tạm tính, cộng dồn theo thứ tự ưu tiên, đơn vị VNĐ không làm tròn, múi giờ `Asia/Ho_Chi_Minh`.

## UC-033: Quản lý chiến dịch và voucher

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-033 |
| Use Case Name | Quản lý chiến dịch và voucher |
| Version / Status | v3.0 — Đã chốt |
| Priority | Trung bình |
| Primary Actor | ACT-04 (Nhân viên marketing), ACT-03 (Quản lý), ACT-05 (Quản trị HTTT) |
| Secondary Actors | SYS-06 (Promotion Service) |
| Brief Description | Thiết lập, tra cứu, cập nhật hoặc kết thúc chiến dịch khuyến mãi và mã voucher (gồm phạm vi `branch_id`, cờ hiển thị công khai `is_public`, trần giảm giá `max_discount_amount`, ngưỡng đơn và hạn mức lượt), bảo toàn lượt cam kết và lịch sử đã dùng. |
| Trigger | Người phụ trách tạo, cập nhật hoặc kết thúc chiến dịch/voucher. |
| Preconditions | Tài khoản có quyền `PROMO_MANAGE`; quy tắc giá trị và thời gian hợp lệ. |
| Postconditions (Success) | Cấu hình chiến dịch/voucher được lưu có phiên bản và kiểm toán; lịch sử đã tiêu thụ không bị thay đổi ngược. |
| Basic Flow | 1. Người thao tác nhập mã, tên chiến dịch, loại/giá trị giảm, `max_discount_amount`, ngưỡng đơn, `usage_limit`, phạm vi `branch_id`, cờ `is_public` và thời gian hiệu lực (`POST /api/v1/campaigns`, `POST /api/v1/vouchers`).<br>2. Promotion kiểm tra quyền `PROMO_MANAGE`, mã không trùng, khoảng ngày và giá trị hợp lệ.<br>3. Promotion lưu cấu hình kèm phiên bản và kiểm toán.<br>4. Promotion trả cấu hình và trạng thái kích hoạt. |
| Alternative Flows | 1a — Cập nhật (`PATCH /api/v1/campaigns/{campaignId}`, `PATCH /api/v1/vouchers/{voucherId}`), kết thúc (`POST /api/v1/campaigns/{campaignId}/end`) hoặc xóa mềm: kiểm tra cam kết đang giữ và bảo toàn lịch sử. |
| Exception Flows | 2a — Mã trùng, ngày đảo ngược hoặc `usage_limit` mới nhỏ hơn tổng lượt đã giữ và đã dùng: từ chối `400`/`409`. |
| Business Rules (BR) | BR-004, BR-014, BR-015, BR-017 |

![UC-033 Hoạt động](../public/05-activities/06-promotion-service/uc-033-manage-campaigns.png)

![UC-033 Trình tự](../public/06-sequences/06-promotion-service/uc-033-manage-campaigns.png)

## UC-034: Áp dụng mã khuyến mãi

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-034 |
| Use Case Name | Áp dụng mã khuyến mãi |
| Version / Status | v3.0 — Đã chốt |
| Priority | Cao |
| Primary Actor | ACT-01 (Khách hàng), ACT-02 (Nhân viên phục vụ) |
| Secondary Actors | SYS-03 (Order Service), SYS-06 (Promotion Service) |
| Brief Description | Cho phép khách hàng hoặc nhân viên phục vụ chọn voucher công khai (`is_public = true`) hoặc nhập mã riêng tư để áp dụng vào quote chưa khóa và giữ lượt voucher trước thanh toán. |
| Trigger | Người dùng chọn hoặc nhập mã ưu đãi trước khi chốt quote/thanh toán. |
| Preconditions | Tồn tại đơn/bản chụp hiện hành chưa khóa thanh toán. |
| Postconditions (Success) | Quote mới cập nhật số tiền giảm hợp lệ và tham chiếu giữ lượt voucher; không áp dụng giảm giá hai lần. |
| Basic Flow | 1. Người dùng gửi mã ưu đãi cho quote hiện hành (`POST /api/v1/promotions/apply`).<br>2. Order và Promotion kiểm tra trạng thái kích hoạt, thời hạn, phạm vi chi nhánh và ngưỡng đơn tối thiểu.<br>3. Promotion tính số tiền giảm theo loại giảm và trần `max_discount_amount`.<br>4. Thực hiện `UC-035` giữ lượt voucher và cập nhật tổng quote mới.<br>5. Người dùng xác nhận tổng mới trước khi thanh toán. |
| Alternative Flows | 2a — Mã không hợp lệ hoặc không đủ điều kiện: trả lý do cụ thể, giữ nguyên quote không giảm giá để người dùng bỏ mã hoặc chọn mã khác. |
| Exception Flows | 2b — Hết lượt sử dụng hoặc quote đã khóa thanh toán: từ chối `409 Conflict`. |
| Business Rules (BR) | BR-007, BR-010, BR-014, BR-015 |

![UC-034 Hoạt động](../public/05-activities/06-promotion-service/uc-034-apply-promo.png)

![UC-034 Trình tự](../public/06-sequences/06-promotion-service/uc-034-apply-promo.png)

## UC-035: Giữ và chốt lượt voucher

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-035 |
| Use Case Name | Giữ và chốt lượt voucher |
| Version / Status | v3.0 — Đã chốt |
| Priority | Cao |
| Primary Actor | SYS-03 (Order Service), SYS-05 (Payment Service) |
| Secondary Actors | SYS-06 (Promotion Service), SYS-08 (Bộ trung chuyển thông điệp) |
| Brief Description | Bảo đảm lượt voucher cho khâu thanh toán: giữ có khóa cạnh tranh (`SELECT ... FOR UPDATE`), bảo vệ sang `PAYMENT_PENDING` trước thu tiền, tiêu thụ (`CONSUMED`) hoặc giải phóng (`RELEASED`) qua sự kiện tin cậy. |
| Trigger | Áp mã ưu đãi, chuẩn bị thanh toán, nhận sự kiện kết quả thanh toán cuối hoặc hết hạn TTL hợp lệ. |
| Preconditions | Cấu hình chiến dịch/voucher hợp lệ; định danh quote và `Idempotency-Key` ổn định. |
| Postconditions (Success) | Mỗi lượt chỉ giữ, tiêu thụ hoặc giải phóng đúng một lần; trạng thái `PAYMENT_PENDING` không tự giải phóng khi tiền chưa rõ. |
| Basic Flow | 1. Order yêu cầu giữ lượt cho mã ưu đãi và `quote_version` (`POST /api/v1/voucher-holds`).<br>2. Promotion khóa dòng voucher, kiểm tra `reserved + consumed < usage_limit` và tạo hold nguyên tử.<br>3. Trước thu tiền, Promotion chuyển hold sang trạng thái bảo vệ `PAYMENT_PENDING`.<br>4. Payment phát `PaymentSucceeded` có `event_id` qua RabbitMQ.<br>5. Promotion chống trùng theo `processed_events`, chuyển hold sang `CONSUMED`, ghi `voucher_usages` và `event_outbox` trong cùng giao dịch. |
| Alternative Flows | 4a — Nhận `PaymentFailed` hoặc `OrderCancelled`: giải phóng hold (`RELEASED`), không tính vào lượt đã dùng. |
| Exception Flows | 2a — Cạnh tranh hết lượt cuối: chỉ 1 khâu thanh toán giữ thành công, các yêu cầu còn lại nhận `409 Conflict`.<br>3a — Tiền chưa rõ kết quả: giữ `PAYMENT_PENDING`, không tự hết hạn hoặc giải phóng. |
| Business Rules (BR) | BR-009, BR-010, BR-014, BR-015 |

![UC-035 Hoạt động](../public/05-activities/06-promotion-service/uc-035-hold-confirm-voucher.png)

![UC-035 Trình tự](../public/06-sequences/06-promotion-service/uc-035-hold-confirm-voucher.png)

## UC-036: Xem báo cáo sử dụng ưu đãi

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-036 |
| Use Case Name | Xem báo cáo sử dụng ưu đãi |
| Version / Status | v3.0 — Đã chốt |
| Priority | Thấp |
| Primary Actor | ACT-04 (Nhân viên marketing), ACT-03 (Quản lý), ACT-05 (Quản trị HTTT) |
| Secondary Actors | SYS-03 (Order Service), SYS-05 (Payment Service), SYS-06 (Promotion Service) |
| Brief Description | Theo dõi và đối chiếu hiệu quả chiến dịch ưu đãi theo kỳ và phạm vi; phân biệt rõ số lượt đang giữ (`HELD`), đã dùng (`CONSUMED`), đã giải phóng (`RELEASED`) và tổng giá trị giảm giá. |
| Trigger | Người phụ trách mở báo cáo hiệu quả chiến dịch ưu đãi. |
| Preconditions | Tài khoản có quyền `PROMO_MANAGE`; khoảng ngày hợp lệ theo múi giờ `Asia/Ho_Chi_Minh`. |
| Postconditions (Success) | Báo cáo phản ánh chính xác số lượt theo từng trạng thái và tổng mức giảm giá trong kỳ mà không sửa đổi dữ liệu. |
| Basic Flow | 1. Người xem chọn chiến dịch, khoảng ngày và bộ lọc (`GET /api/v1/promotions/usage-report?campaign_ids={ids}&order_id={oid}&from={date}&to={date}`).<br>2. Promotion kiểm tra quyền `PROMO_MANAGE` và tổng hợp dữ liệu từ `voucher_holds` và `voucher_usages`.<br>3. Promotion trả số lượt `HELD`, `CONSUMED`, `RELEASED` và tổng giảm giá theo từng chiến dịch.<br>4. Người xem đối chiếu số liệu. |
| Alternative Flows | 2a — Chưa phát sinh lượt sử dụng trong kỳ: trả số liệu `0`, không coi là lỗi. |
| Exception Flows | 2b — Khoảng ngày đảo ngược hoặc thiếu quyền `PROMO_MANAGE`: trả `400`/`403`. |
| Business Rules (BR) | BR-004, BR-015, BR-017, BR-018 |

![UC-036 Hoạt động](../public/05-activities/06-promotion-service/uc-036-promo-report.png)

![UC-036 Trình tự](../public/06-sequences/06-promotion-service/uc-036-promo-report.png)

## UC-040: Xem báo cáo doanh thu, ma trận giá vốn và quỹ tip theo ngày

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-040 |
| Use Case Name | Xem báo cáo doanh thu, ma trận giá vốn và quỹ tip theo ngày |
| Version / Status | v3.0 — Đã chốt |
| Priority | Trung bình |
| Primary Actor | ACT-03 (Quản lý), ACT-05 (Quản trị HTTT) |
| Secondary Actors | SYS-03 (Order Service), SYS-04 (Inventory Service), SYS-05 (Payment Service), SYS-06 (Promotion Service) |
| Brief Description | Tầng tổng hợp báo cáo chỉ đọc (Reporting Facade tại Promotion Service) tổng hợp theo ngày và chi nhánh: doanh thu món ăn đã thanh toán, chi phí giảm giá voucher, giá vốn nguyên liệu theo định mức BOM (`unit_cost`), lợi nhuận gộp và tổng quỹ tiền tip tách biệt doanh thu. |
| Trigger | Quản lý hoặc Quản trị HTTT mở màn hình Báo cáo Doanh thu, Ma trận Giá vốn và Quỹ Tip. |
| Preconditions | Tài khoản có quyền `REPORT_VIEW`; tham số chi nhánh và khoảng ngày hợp lệ. |
| Postconditions (Success) | Trả bảng ma trận doanh thu thuần, chi phí voucher, giá vốn BOM, tỷ lệ `% Cost`, lợi nhuận gộp và tổng quỹ tiền tip theo từng ngày; thao tác đọc không ghi chéo hay sửa đổi dữ liệu nguồn. |
| Basic Flow | 1. Quản lý hoặc Quản trị HTTT chọn chi nhánh và khoảng thời gian báo cáo (`GET /api/v1/reports/revenue-cost-matrix?branch_id={branchId}&from={date}&to={date}`).<br>2. Hệ thống kiểm tra quyền `REPORT_VIEW` và truy vấn REST chỉ đọc qua `BaseClient` từ Order Service (đơn đã hoàn tất), Inventory Service (BOM & `unit_cost`), Payment Service (giao dịch `SUCCEEDED` & sổ cái `tip_records`) và dữ liệu `voucher_usages` nội bộ.<br>3. Hệ thống tính toán Ma trận Doanh thu thuần, Giá vốn NVL, `% Cost`, Lợi nhuận gộp và tổng Quỹ Tip Pool tách biệt theo từng ngày.<br>4. Hệ thống trả dữ liệu bảng ma trận và số liệu biểu đồ theo kỳ. |
| Alternative Flows | 2a — Ngày trong khoảng lọc chưa có giao dịch thanh toán: trả giá trị `0` cho ngày đó. |
| Exception Flows | 2b — Thiếu quyền `REPORT_VIEW` hoặc khoảng ngày đảo ngược: trả `403 Forbidden` hoặc `400 Bad Request`. |
| Business Rules (BR) | BR-004, BR-018, BR-023 |

![UC-040 Hoạt động](../public/05-activities/06-promotion-service/uc-040-revenue-cost-matrix.png)

![UC-040 Trình tự](../public/06-sequences/06-promotion-service/uc-040-revenue-cost-matrix.png)
