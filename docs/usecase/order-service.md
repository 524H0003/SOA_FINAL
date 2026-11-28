# Đặc tả Use Case — Order Service

[Tổng quan](../USE_CASE.md) · [Chỉ mục](README.md)

**Sơ đồ trạng thái:** [Vòng đời phiên đơn hàng](../diagrams/07-architecture/state-machines/order-state.puml)

![Vòng đời phiên đơn hàng](../public/07-architecture/state-machines/order-state.png)

Phạm vi: UC-013–UC-018 (đơn, báo giá, tiến độ KDS). Mỗi UC dùng bảng 14 trường (`Trường thông tin | Nội dung chi tiết`). ACT/BR theo tài liệu tổng quan.

Order sở hữu đơn/quote; Restaurant sở hữu món/giá/phiên bàn; Inventory sở hữu tồn/hold; Payment sở hữu giao dịch tiền; Promotion sở hữu điều kiện/lượt ưu đãi. Mỗi service chỉ truy cập DB mình, trao đổi REST/gRPC/sự kiện; HTTP qua Client kế thừa BaseClient. **Vai trò: Khách hàng (ACT-01), Nhân viên phục vụ (ACT-02), Bếp/KDS (ACT-06). Hệ thống hỗ trợ: User Service (SYS-01), Restaurant Service (SYS-02), Order Service (SYS-03), Inventory Service (SYS-04), Payment Service (SYS-05), Promotion Service (SYS-06), Cổng thanh toán (SYS-07), Message Broker (SYS-08).**

## UC-013: Chuẩn bị đơn

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-013 |
| Use Case Name | Chuẩn bị đơn hàng |
| Version / Status | v2.0 — Đã đồng bộ với Frontend |
| Priority | Cao |
| Primary Actor | ACT-01 (Khách hàng), ACT-02 (Nhân viên phục vụ) |
| Secondary Actors | SYS-02 (Restaurant Service) |
| Brief Description | Người dùng thêm, thay số lượng, bỏ món trong đơn thuộc quyền; Order lưu dòng món, tổng tạm tính từ giá hợp lệ, tách biệt báo giá checkout. |
| Trigger | Người dùng chọn món để đặt. |
| Preconditions | Có món; người dùng được phép sửa đơn/phiên bàn. |
| Postconditions (Success) | Đơn lưu đúng món/số lượng, chưa khóa, chưa thu tiền; lỗi không thay đơn trái phép. |
| Basic Flow | 1. Người dùng chọn món, số lượng cho phiên bàn hoặc đơn đặt.<br>2. Hệ thống kiểm tra sở hữu/phạm vi phiên, hợp lệ món/số lượng.<br>3. Hệ thống lưu dòng đơn, tính tổng tạm theo giá hợp lệ.<br>4. Hệ thống trả đơn hiện tại, nhắc giá/tồn xác nhận tại checkout. |
| Alternative Flows | 1a — Thay số lượng/bỏ món: kiểm tra đơn chưa khóa, lưu thay đổi, tính lại tổng tạm.<br>1b — Thêm dòng vào đơn chưa khóa: xác minh quyền order_id, kiểm tra món/số lượng, dùng giá Restaurant tính tổng tạm. |
| Exception Flows | 2a — Số lượng < 1, món không hợp lệ, đơn đã khóa: không thêm/sửa.<br>2b — Không có quyền đơn/phiên: không tiết lộ/thay dữ liệu người khác. |
| Business Rules (BR) | BR-004, BR-005, BR-007 |

![UC-013 Hoạt động](../public/05-activities/03-order-service/uc-013-prepare-order.png)

![UC-013 Trình tự](../public/06-sequences/03-order-service/uc-013-prepare-order.png)

## UC-014: Chốt báo giá

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-014 |
| Use Case Name | Chốt đơn và báo giá |
| Version / Status | v2.0 — Đã đồng bộ với Frontend |
| Priority | Cao |
| Primary Actor | ACT-01 (Khách hàng), ACT-02 (Nhân viên phục vụ) |
| Secondary Actors | SYS-02 (Restaurant Service), SYS-04 (Inventory Service), SYS-06 (Promotion Service) |
| Brief Description | Order xác thực món, giá, phiên bàn với Restaurant, giữ nguyên liệu qua Inventory, áp dụng voucher qua Promotion, lập quote phiên bản để xác nhận trước thanh toán. |
| Trigger | Người dùng chọn checkout. |
| Preconditions | Đơn có ≥1 dòng hợp lệ, thuộc quyền thao tác; định mức có sẵn cho món cần nguyên liệu. |
| Postconditions (Success) | Thành công: đơn/quote có phiên bản, hold nguyên liệu/voucher nếu dùng; chưa thu tiền/trừ tồn vật lý. |
| Basic Flow | 1. Người dùng xác nhận đơn, chi nhánh, thông tin bàn phục vụ.<br>2. Hệ thống yêu cầu Restaurant xác nhận chi nhánh, phiên bàn, món đang bán, giá hiện tại.<br>3. Hệ thống thực hiện UC-027 giữ nguyên liệu cho các dòng món (Inventory giữ chỗ).<br>4. Hệ thống lập quote phiên bản mới; điểm mở rộng áp dụng mã UC-035 trước chốt tổng.<br>5. Người dùng xác nhận quote và tổng phải trả.<br>6. Hệ thống lưu đơn/quote sẵn sàng thanh toán kèm tham chiếu hold/thời hạn.<br>7. Bảo đảm trình tự khóa: (1) Order chốt snapshot → (2) Inventory giữ chỗ → (3) Payment khóa attempt. |
| Alternative Flows | 4a — Nhập mã: thực hiện UC-035, giữ lượt hợp lệ, tính lại quote; không áp mã vẫn hoàn thành checkout.<br>5b — Không chấp nhận giá/quay lại: không chốt quote trả tiền; yêu cầu giải phóng hold. |
| Exception Flows | 2a — Món ngừng bán, phiên sai chi nhánh, giá không xác thực: chỉ rõ phần cần sửa.<br>3b — Thiếu nguyên liệu: không giữ một phần; trả món thiếu để sửa đơn. |
| Business Rules (BR) | BR-005, BR-007, BR-008, BR-014, BR-018 |

![UC-014 Hoạt động](../public/05-activities/03-order-service/uc-014-finalize-quote.png)

![UC-014 Trình tự](../public/06-sequences/03-order-service/uc-014-finalize-quote.png)

## UC-015: Sửa đơn chưa khóa

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-015 |
| Use Case Name | Chỉnh sửa đơn chưa khóa |
| Version / Status | v2.0 — Đã đồng bộ với Frontend |
| Priority | Trung bình |
| Primary Actor | ACT-01 (Khách hàng), ACT-02 (Nhân viên phục vụ) |
| Secondary Actors | SYS-02 (Restaurant Service), SYS-04 (Inventory Service), SYS-06 (Promotion Service) |
| Brief Description | Người dùng sửa món/số lượng sau chốt đơn nhưng trước khóa thanh toán; Order báo giá lại, phối hợp thay thế hold để quote cũ không dùng trả tiền. |
| Trigger | Người dùng muốn thay món/số lượng sau chốt nhưng chưa thanh toán. |
| Preconditions | Có quyền với đơn; đơn chưa khóa, chưa có thanh toán chưa rõ kết quả. |
| Postconditions (Success) | Có quote/hold phiên bản mới được xác nhận; quote cũ không dùng trả tiền. |
| Basic Flow | 1. Người dùng chọn đơn, gửi thay đổi món/số lượng.<br>2. Hệ thống kiểm tra quyền, trạng thái thanh toán, phiên bản hiện tại.<br>3. Hệ thống vô hiệu hóa thanh toán quote cũ, giữ hold mới rồi release hold cũ, ack sau commit.<br>4. Hệ thống thực hiện UC-014 với nội dung mới; người dùng xác nhận quote mới.<br>5. Hệ thống trả đơn cập nhật và trạng thái hold. |
| Alternative Flows | 4a — Mã cũ không còn đủ điều kiện: cho bỏ mã hoặc hủy thay đổi; không tự giữ giá giảm cũ. |
| Exception Flows | 2a — Quote đã khóa hoặc phiên bản thay đổi: từ chối, yêu cầu tải lại.<br>4b — Checkout lại thiếu tồn: không tạo quote trả tiền sai. |
| Business Rules (BR) | BR-007, BR-009, BR-014 |

![UC-015 Hoạt động](../public/05-activities/03-order-service/uc-015-edit-unlocked-order.png)

![UC-015 Trình tự](../public/06-sequences/03-order-service/uc-015-edit-unlocked-order.png)

## UC-016: Hủy đơn

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-016 |
| Use Case Name | Hủy đơn chưa thanh toán |
| Version / Status | v2.0 — Đã đồng bộ với Frontend |
| Priority | Cao |
| Primary Actor | ACT-01 (Khách hàng), ACT-02 (Nhân viên phục vụ) |
| Secondary Actors | SYS-04 (Inventory Service), SYS-06 (Promotion Service), SYS-05 (Payment Service) |
| Brief Description | Hủy đơn chưa trả tiền sau kiểm tra quyền và payment đáng tin cậy, vô hiệu quote, giải phóng hold chưa tiêu thụ bằng yêu cầu có định danh. |
| Trigger | Người dùng yêu cầu bỏ đơn. |
| Preconditions | Đơn thuộc quyền thao tác, chưa thanh toán thành công; không có kết quả thanh toán chưa giải quyết. |
| Postconditions (Success) | Đơn hủy, không còn quote hợp lệ; giải phóng hold chưa tiêu thụ hoặc ghi bù trừ chờ. Không hỗ trợ hoàn tiền. |
| Basic Flow | 1. Người dùng gửi yêu cầu hủy đơn.<br>2. Hệ thống kiểm tra quyền và trạng thái payment đáng tin cậy.<br>3. Hệ thống đánh dấu hủy, vô hiệu quote, yêu cầu release hold chưa tiêu thụ.<br>4. Hệ thống trả kết quả hủy và tình trạng bù trừ nếu chưa xong. |
| Alternative Flows | 2a — Đơn đã hủy: trả trạng thái hiện tại; không release lặp gây cộng tồn. |
| Exception Flows | 2a — Payment thành công hoặc không rõ kết quả: không hủy theo luồng này.<br>3b — Service giữ chỗ tạm lỗi: lưu tác vụ bù trừ retry. |
| Business Rules (BR) | BR-009, BR-010 |

![UC-016 Hoạt động](../public/05-activities/03-order-service/uc-016-cancel-unpaid-order.png)

![UC-016 Trình tự](../public/06-sequences/03-order-service/uc-016-cancel-unpaid-order.png)

## UC-017: Theo dõi đơn

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-017 |
| Use Case Name | Theo dõi đơn hàng |
| Version / Status | v2.0 — Đã đồng bộ với Frontend |
| Priority | Cao |
| Primary Actor | ACT-01 (Khách hàng), ACT-02 (Nhân viên phục vụ) |
| Secondary Actors | SYS-05 (Payment Service), SYS-04 (Inventory Service), SYS-08 (Message Broker) |
| Brief Description | Người dùng xem danh sách, chi tiết, dòng món của đơn trong phạm vi quyền. Order đồng bộ payment/stock bằng sự kiện qua Message Broker, thể hiện tiến độ phục vụ, chỉ xác nhận đơn khi đủ payment success và stock consumed. |
| Trigger | Người dùng mở lịch sử/chi tiết đơn. |
| Preconditions | Có phiên/quyền xem đơn; đơn tồn tại khi xem chi tiết. |
| Postconditions (Success) | Trả đơn trong phạm vi quyền, trạng thái cập nhật đã xác thực; đọc không đổi đơn. |
| Basic Flow | 1. Người dùng yêu cầu danh sách đơn hoặc một đơn cụ thể.<br>2. Hệ thống kiểm tra quyền xem, lọc phạm vi dữ liệu.<br>3. Hệ thống trả món, tổng, trạng thái xử lý/thanh toán đã biết.<br>4. Người dùng theo dõi hoặc làm mới xem tiến độ. |
| Alternative Flows | 3a — Sự kiện payment/stock vừa tới: consumer ghi kết quả có dedup; chỉ hiện confirmed khi đủ payment success và stock consumed.<br>3b — Chưa có đơn: trả danh sách rỗng. |
| Exception Flows | 2a — Không tồn tại/ngoài phạm vi quyền: trả không tìm thấy/không được phép.<br>3b — Mới nhận một phần kết quả: hiện đang xử lý, không suy diễn confirmed. |
| Business Rules (BR) | BR-004, BR-010, BR-011 |

![UC-017 Hoạt động](../public/05-activities/03-order-service/uc-017-track-order.png)

![UC-017 Trình tự](../public/06-sequences/03-order-service/uc-017-track-order.png)

## UC-018: Xử lý bếp

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-018 |
| Use Case Name | Xử lý công việc bếp (KDS) |
| Version / Status | v2.0 — Đã đồng bộ với Frontend |
| Priority | Cao |
| Primary Actor | ACT-06 (Bếp / KDS) |
| Secondary Actors | ACT-02 (Nhân viên phục vụ), SYS-04 (Inventory Service) |
| Brief Description | Bếp (KDS) tiếp nhận đơn đã xác nhận (`CONFIRMED`), tick hoàn thành từng dòng món hoặc bấm `Xong tất cả món` để chuyển đơn sang `SERVED` (thông báo cho Nhân viên phục vụ) và `COMPLETED`. |
| Trigger | Có đơn mới đã xác nhận trên màn hình KDS hoặc Bếp cập nhật tiến độ món. |
| Preconditions | Tài khoản Bếp (KDS) có quyền `ORDER_PROCESS`; đơn đã ở trạng thái `CONFIRMED`. |
| Postconditions (Success) | Tiến độ từng món và đơn được cập nhật (`CONFIRMED` → `SERVED` → `COMPLETED`), không trừ kho thêm lần hai. |
| Basic Flow | 1. Bếp (KDS) xem danh sách đơn đã xác nhận (`CONFIRMED`) trên màn hình KDS.<br>2. Bếp thực hiện chế biến và tick hoàn thành từng dòng món (hoặc bấm `Xong tất cả món`).<br>3. Hệ thống lưu trạng thái hoàn thành món; khi tất cả món đã xong, tự động hoặc cho phép chuyển đơn sang `SERVED` và phát thông báo sẵn sàng phục vụ cho Nhân viên phục vụ (`ACT-02`).<br>4. Nhân viên phục vụ bưng món và hoàn tất đơn (`COMPLETED`). |
| Alternative Flows | 2a — Cần ghi nhận lấy nguyên liệu: thực hiện UC-023 theo phân quyền; không trừ tồn lần hai sau stock consumed. |
| Exception Flows | 2b — Chuyển trạng thái trái phép hoặc đơn đã hủy: từ chối cập nhật, giữ nguyên tiến độ, không phát sinh xuất kho. |
| Business Rules (BR) | BR-004, BR-011, BR-012, BR-020 |

![UC-018 Hoạt động](../public/05-activities/03-order-service/uc-018-kitchen-workflow.png)

![UC-018 Trình tự](../public/06-sequences/03-order-service/uc-018-kitchen-workflow.png)
