# Đặc tả Use Case — Promotion Service

[Tổng quan](../USE_CASE.md) · [Chỉ mục](README.md)

**Sơ đồ trạng thái:** [Vòng đời giữ voucher](../diagrams/07-architecture/state-machines/voucher-hold-state.puml)

![Vòng đời giữ voucher](../public/07-architecture/state-machines/voucher-hold-state.png)

Phạm vi: UC-034–UC-037, UC-041 thuộc Promotion & Analytics. Mỗi Use Case dùng một bảng Markdown có 14 trường (`Trường thông tin | Nội dung chi tiết`). Tài liệu tổng quan định nghĩa ACT và BR.

Loại ưu đãi: giảm % hoặc số tiền cố định trên tạm tính, cộng dồn theo thứ tự ưu tiên, VNĐ không làm tròn, timezone `Asia/Ho_Chi_Minh`. **Vai trò: Khách hàng (ACT-01), Nhân viên phục vụ (ACT-02), Nhân viên marketing (ACT-04), Quản lý (ACT-03), Quản trị HTTT (ACT-05). Hệ thống hỗ trợ: User Service (SYS-01), Restaurant Service (SYS-02), Order Service (SYS-03), Inventory Service (SYS-04), Payment Service (SYS-05), Promotion Service (SYS-06), Cổng thanh toán (SYS-07), Message Broker (SYS-08).**

## UC-034: Quản lý chiến dịch và voucher

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-034 |
| Use Case Name | Quản lý chiến dịch và voucher |
| Version / Status | v2.0 — Đã đồng bộ với Frontend |
| Priority | Trung bình |
| Primary Actor | ACT-04 (Nhân viên marketing), ACT-03 (Quản lý), ACT-05 (Quản trị HTTT) |
| Secondary Actors | Không có |
| Brief Description | Thiết lập, tra cứu, điều chỉnh hoặc tạm ngừng chiến dịch khuyến mãi / voucher với điều kiện hợp lệ, bảo toàn lượt cam kết và lịch sử đã dùng. |
| Trigger | Người phụ trách tạo hoặc chỉnh sửa chiến dịch ưu đãi. |
| Preconditions | Có quyền quản lý ưu đãi; quy tắc giá trị/thời gian hợp lệ. |
| Postconditions (Success) | Lưu cấu hình hợp lệ có audit; không sửa ngược lịch sử đã consume. |
| Basic Flow | 1. Người thao tác nhập mã, tên, loại/giá trị giảm, thời gian, ngưỡng đơn, hạn mức.<br>2. Promotion kiểm tra quyền, mã không trùng, ngày/giá trị hợp lệ.<br>3. Promotion lưu cấu hình/version và audit.<br>4. Promotion trả cấu hình và trạng thái kích hoạt. |
| Alternative Flows | 1a — Cập nhật/tạm ngừng hoặc xóa mềm chiến dịch: kiểm tra cam kết đang giữ, bảo toàn lịch sử. |
| Exception Flows | 2a — Mã trùng/ngày đảo hoặc hạn mức mới nhỏ hơn lượng đã giữ+dùng: từ chối (`400`/`409`). |
| Business Rules (BR) | BR-004, BR-014, BR-015, BR-017 |

![UC-034 Hoạt động](../public/05-activities/06-promotion-service/uc-034-manage-campaigns.png)

![UC-034 Trình tự](../public/06-sequences/06-promotion-service/uc-034-manage-campaigns.png)

## UC-035: Áp dụng mã khuyến mãi

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-035 |
| Use Case Name | Áp dụng mã khuyến mãi |
| Version / Status | v2.0 — Đã đồng bộ với Frontend |
| Priority | Cao |
| Primary Actor | ACT-01 (Khách hàng) hoặc ACT-02 (Nhân viên phục vụ) |
| Secondary Actors | SYS-03 (Order Service), SYS-06 (Promotion Service) |
| Brief Description | Cho phép khách hàng / nhân viên phục vụ áp mã khuyến mãi đủ điều kiện vào quote chưa khóa và giữ lượt voucher trước thanh toán. |
| Trigger | Người dùng nhập/chọn mã ưu đãi trước khi chốt quote. |
| Preconditions | Có đơn/snapshot hiện hành, chưa khóa thu. |
| Postconditions (Success) | Quote mới cập nhật số tiền giảm và tham chiếu giữ lượt voucher. |
| Basic Flow | 1. Khách / Nhân viên phục vụ gửi mã cho quote hiện hành.<br>2. Order + Promotion kiểm tra kích hoạt, thời hạn, ngưỡng đơn.<br>3. Promotion tính số tiền giảm theo quy tắc và mức giảm tối đa.<br>4. Thực hiện UC-036 giữ lượt voucher và cập nhật quote mới.<br>5. Khách / Nhân viên phục vụ xác nhận tổng mới trước thanh toán. |
| Alternative Flows | 2a — Mã không hợp lệ: trả lý do rõ ràng, giữ quote không giảm giá hoặc cho chọn mã khác. |
| Exception Flows | 2b — Hết lượt sử dụng hoặc quote đã khóa: từ chối áp mã. |
| Business Rules (BR) | BR-007, BR-010, BR-014, BR-015 |

![UC-035 Hoạt động](../public/05-activities/06-promotion-service/uc-035-apply-promo.png)

![UC-035 Trình tự](../public/06-sequences/06-promotion-service/uc-035-apply-promo.png)

## UC-036: Giữ và chốt lượt voucher

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-036 |
| Use Case Name | Giữ và chốt lượt voucher |
| Version / Status | v2.0 — Đã đồng bộ với Frontend |
| Priority | Cao |
| Primary Actor | SYS-03 (Order Service) hoặc SYS-05 (Payment Service) |
| Secondary Actors | SYS-08 (Message Broker) |
| Brief Description | Bảo đảm lượt voucher cho checkout: giữ có kiểm soát cạnh tranh, bảo vệ sang `PAYMENT_PENDING` trước thu tiền, tiêu thụ hoặc giải phóng qua sự kiện tin cậy. |
| Trigger | Áp mã, chuẩn bị thanh toán, nhận kết quả cuối/hết hạn đủ điều kiện. |
| Preconditions | Cấu hình hợp lệ, định danh quote và request key ổn định. |
| Postconditions (Success) | Lượt reserve/consume/release đúng 1 lần; pending chưa rõ không tự release. |
| Basic Flow | 1. Order yêu cầu giữ lượt cho mã và `quote_version`.<br>2. Promotion kiểm tra điều kiện/hạn mức, giữ lượt nguyên tử.<br>3. Trước thu tiền, Promotion chuyển giữ lượt sang `PAYMENT_PENDING`.<br>4. Payment qua Broker phát `PaymentSucceeded` có `event_id`.<br>5. Promotion dedup, tiêu thụ lượt voucher (`CONSUMED`), ghi `VoucherUsage` và `event_outbox`. |
| Alternative Flows | 4a — Thất bại/hủy thanh toán: giải phóng hold (`RELEASED`), không tính vào lượt đã dùng. |
| Exception Flows | 2a — Cạnh tranh hết lượt cuối: chỉ 1 checkout giữ thành công.<br>3b — Tiền chưa rõ kết quả: giữ `PAYMENT_PENDING`, không tự expire/release. |
| Business Rules (BR) | BR-009, BR-010, BR-014, BR-015 |

![UC-036 Hoạt động](../public/05-activities/06-promotion-service/uc-036-hold-confirm-voucher.png)

![UC-036 Trình tự](../public/06-sequences/06-promotion-service/uc-036-hold-confirm-voucher.png)

## UC-037: Xem báo cáo sử dụng ưu đãi

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-037 |
| Use Case Name | Xem báo cáo sử dụng ưu đãi |
| Version / Status | v2.0 — Đã đồng bộ với Frontend |
| Priority | Thấp |
| Primary Actor | ACT-04 (Nhân viên marketing), ACT-03 (Quản lý), ACT-05 (Quản trị HTTT) |
| Secondary Actors | SYS-03 (Order Service), SYS-05 (Payment Service) |
| Brief Description | Theo dõi và đối chiếu tình hình sử dụng ưu đãi theo chiến dịch, kỳ, phạm vi; phân biệt rõ lượt đang giữ, lượt đã dùng và lượt giải phóng. |
| Trigger | Người phụ trách mở báo cáo hiệu quả chiến dịch ưu đãi. |
| Preconditions | Có quyền xem báo cáo; kỳ/timezone thống nhất (`Asia/Ho_Chi_Minh`). |
| Postconditions (Success) | Báo cáo phản ánh chính xác số lượt và tổng giá trị giảm giá theo kỳ. |
| Basic Flow | 1. Người xem chọn chiến dịch, khoảng ngày, bộ lọc.<br>2. Promotion kiểm tra quyền và tổng hợp dữ liệu từ `VoucherHold`, `VoucherUsage`.<br>3. Promotion trả số lượt `HELD`, `CONSUMED`, `RELEASED` và tổng giảm giá.<br>4. Người xem đối chiếu số liệu. |
| Alternative Flows | 2a — Chưa phát sinh lượt sử dụng trong kỳ: trả số liệu 0, không coi là lỗi. |
| Exception Flows | 2b — Khoảng ngày đảo ngược hoặc không có quyền: từ chối (`400`/`403`). |
| Business Rules (BR) | BR-004, BR-015, BR-017, BR-018 |

![UC-037 Hoạt động](../public/05-activities/06-promotion-service/uc-037-promo-report.png)

![UC-037 Trình tự](../public/06-sequences/06-promotion-service/uc-037-promo-report.png)

## UC-041: Xem Báo cáo Doanh thu & Ma trận Cost theo ngày

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-041 |
| Use Case Name | Xem Báo cáo Doanh thu & Ma trận Cost theo ngày |
| Version / Status | v2.0 — Đã đồng bộ với Frontend |
| Priority | Trung bình |
| Primary Actor | ACT-03 (Quản lý), ACT-05 (Quản trị HTTT) |
| Secondary Actors | SYS-03 (Order Service), SYS-04 (Inventory Service), SYS-05 (Payment Service) |
| Brief Description | Tổng hợp chỉ đọc theo ngày/chi nhánh: tổng doanh thu đã thanh toán, chi phí giảm giá voucher, giá vốn nguyên liệu theo định mức BOM (`unit_cost`) và lợi nhuận gộp (Ma trận Cost). |
| Trigger | Quản lý hoặc Quản trị HTTT mở màn hình Báo cáo & Thống kê → Báo cáo Doanh thu & Ma trận Cost. |
| Preconditions | Có quyền Quản lý hoặc Quản trị HTTT; tham số khoảng ngày hợp lệ. |
| Postconditions (Success) | Trả bảng ma trận doanh thu, giá vốn, tỷ lệ % cost và lợi nhuận gộp theo từng ngày, không sửa đổi dữ liệu nguồn. |
| Basic Flow | 1. Quản lý / Quản trị HTTT chọn chi nhánh và khoảng thời gian báo cáo.<br>2. Hệ thống kiểm tra quyền và tổng hợp dữ liệu đơn đã hoàn tất thanh toán (`SUCCEEDED`), giảm giá voucher (`VoucherUsage`) và giá vốn BOM (`Ingredient.unit_cost`).<br>3. Hệ thống tính toán ma trận Doanh thu thuần, Giá vốn NVL, % Cost và Lợi nhuận gộp theo ngày.<br>4. Hiển thị biểu đồ / bảng số liệu chi tiết trên Frontend. |
| Alternative Flows | 2a — Ngày chưa có giao dịch thanh toán: trả giá trị `0` cho ngày đó. |
| Exception Flows | 2b — Không đủ quyền hoặc khoảng ngày không hợp lệ: trả `403 Forbidden` / `400 Bad Request`. |
| Business Rules (BR) | BR-004, BR-018 |

![UC-041 Hoạt động](../public/05-activities/06-promotion-service/uc-041-revenue-cost-matrix.png)

![UC-041 Trình tự](../public/06-sequences/06-promotion-service/uc-041-revenue-cost-matrix.png)
