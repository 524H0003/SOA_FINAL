# Đặc tả Use Case — Restaurant Service

[Tổng quan](../USE_CASE.md) · [Chỉ mục](README.md)

**Sơ đồ trạng thái:** [Vòng đời món thực đơn](../diagrams/07-architecture/state-machines/menu-item-state.puml)

![Vòng đời món thực đơn](../public/07-architecture/state-machines/menu-item-state.png)

Phạm vi: UC-007–UC-012, UC-042. Mỗi UC dùng bảng 14 trường (`Trường thông tin | Nội dung chi tiết`). Tài liệu tổng quan định nghĩa ACT/BR. Order sở hữu đơn/quote. **Vai trò: Khách hàng (ACT-01), Nhân viên phục vụ (ACT-02), Quản lý (ACT-03), Nhân viên marketing (ACT-04), Quản trị HTTT (ACT-05), Bếp/KDS (ACT-06). Hệ thống hỗ trợ: User Service (SYS-01), Restaurant Service (SYS-02), Order Service (SYS-03), Inventory Service (SYS-04), Payment Service (SYS-05), Promotion Service (SYS-06), Cổng thanh toán (SYS-07), Message Broker (SYS-08). Cho phép gộp/chuyển bàn.**

## UC-007: Xem thực đơn

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-007 |
| Use Case Name | Xem nhà hàng và thực đơn |
| Version / Status | v2.0 — Đã đồng bộ với Frontend |
| Priority | Cao |
| Primary Actor | ACT-01 (Khách hàng), ACT-02 (Nhân viên phục vụ) |
| Secondary Actors | SYS-02 (Restaurant Service) |
| Brief Description | Người dùng xem danh sách/chi tiết nhà hàng, món ăn công bố (tên, giá, trạng thái bán); lọc theo chi nhánh, danh mục; không cần đăng nhập. |
| Trigger | Người dùng muốn chọn chi nhánh phục vụ hoặc món ăn. |
| Preconditions | Có dữ liệu công bố; thực đơn công khai không cần đăng nhập. |
| Postconditions (Success) | Xem được dữ liệu công bố; không tự tạo đơn hay giữ tồn trước khi checkout. |
| Basic Flow | 1. Người dùng yêu cầu danh sách chi nhánh hoặc thực đơn.<br>2. Hệ thống trả món, giá, trạng thái bán trong phạm vi chi nhánh.<br>3. Người dùng chọn chi nhánh/món để xem chi tiết.<br>4. Hệ thống trả chi tiết món. |
| Alternative Flows | 2a — Chưa có món trong phạm vi: trả danh sách rỗng, không coi là lỗi. |
| Exception Flows | 4a — Định danh chi nhánh/món không tồn tại: thông báo không tìm thấy; người dùng chọn lại. |
| Business Rules (BR) | BR-005 |

![UC-007 Hoạt động](../public/05-activities/02-restaurant-service/uc-007-view-menu.png)

![UC-007 Trình tự](../public/06-sequences/02-restaurant-service/uc-007-view-menu.png)

## UC-008: Quản lý chi nhánh

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-008 |
| Use Case Name | Quản lý chi nhánh |
| Version / Status | v2.0 — Đã đồng bộ với Frontend |
| Priority | Trung bình |
| Primary Actor | ACT-05 (Quản trị HTTT) |
| Secondary Actors | SYS-02 (Restaurant Service) |
| Brief Description | Quản trị HTTT tạo, tra cứu, cập nhật chi nhánh (tên, địa chỉ, liên hệ, trạng thái phục vụ); xét ảnh hưởng phiên/đơn liên quan. |
| Trigger | Cần khai báo hoặc điều chỉnh điểm phục vụ chi nhánh. |
| Preconditions | Quản trị HTTT có quyền cấu hình chi nhánh. |
| Postconditions (Success) | Dữ liệu chi nhánh hợp lệ được lưu; không tự thay đổi tồn kho/đơn service khác. |
| Basic Flow | 1. Quản trị HTTT nhập tên, địa chỉ, liên hệ chi nhánh mới.<br>2. Hệ thống kiểm tra quyền, hợp lệ dữ liệu.<br>3. Hệ thống lưu chi nhánh, trả mã định danh. |
| Alternative Flows | 1a — Sửa thông tin/đổi trạng thái phục vụ: chọn chi nhánh có sẵn; kiểm tra quyền, dữ liệu, ảnh hưởng phiên/đơn trước khi lưu. |
| Exception Flows | 2a — Tên rỗng/quá dài hoặc không có quyền: không lưu, nêu lý do phù hợp. |
| Business Rules (BR) | BR-004, BR-005, BR-018 |

![UC-008 Hoạt động](../public/05-activities/02-restaurant-service/uc-008-manage-branches.png)

![UC-008 Trình tự](../public/06-sequences/02-restaurant-service/uc-008-manage-branches.png)

## UC-009: Quản lý thực đơn

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-009 |
| Use Case Name | Quản lý thực đơn và trạng thái bán |
| Version / Status | v2.0 — Đã đồng bộ với Frontend |
| Priority | Cao |
| Primary Actor | ACT-05 (Quản trị HTTT) |
| Secondary Actors | SYS-02 (Restaurant Service) |
| Brief Description | Quản trị HTTT thêm/sửa/lưu trữ món, danh mục, giá; Quản lý (`ACT-03`) chỉ được phép bật/tắt trạng thái bán món (`AVAILABLE` ↔ `UNAVAILABLE`); thay đổi có phiên bản, không sửa báo giá đã khóa. |
| Trigger | Cần công bố, chỉnh sửa thực đơn hoặc bật/tắt trạng thái bán. |
| Preconditions | Có quyền quản lý thực đơn (`ACT-05`) hoặc quyền bật/tắt trạng thái bán (`ACT-03`); danh mục hợp lệ khi tạo món. |
| Postconditions (Success) | Thực đơn hoặc trạng thái bán mới được lưu; báo giá đã khóa không bị thay đổi. |
| Basic Flow | 1. Quản trị HTTT chọn danh mục, nhập tên, giá, thời gian chuẩn bị, mô tả món.<br>2. Hệ thống kiểm tra quyền, danh mục, giá, thời gian chế biến.<br>3. Hệ thống lưu món, công bố thực đơn cập nhật.<br>4. Quản trị HTTT kiểm tra dữ liệu món sau lưu. |
| Alternative Flows | 1a — Sửa giá/danh mục/lưu trữ: Quản trị HTTT cập nhật phiên bản mới; không sửa báo giá đã khóa.<br>1b — Bật/tắt trạng thái bán (`AVAILABLE` / `UNAVAILABLE`): Quản lý (`ACT-03`) hoặc Quản trị HTTT chuyển trạng thái bán nhanh trên bảng vận hành. |
| Exception Flows | 2a — Danh mục không tồn tại, giá trái quy tắc hoặc Quản lý tự tạo/sửa giá món: từ chối lưu. |
| Business Rules (BR) | BR-004, BR-005, BR-007 |

![UC-009 Hoạt động](../public/05-activities/02-restaurant-service/uc-009-manage-menu.png)

![UC-009 Trình tự](../public/06-sequences/02-restaurant-service/uc-009-manage-menu.png)

## UC-010: Quản lý bàn

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-010 |
| Use Case Name | Quản lý bàn |
| Version / Status | v2.0 — Đã đồng bộ với Frontend |
| Priority | Trung bình |
| Primary Actor | ACT-02 (Nhân viên phục vụ) |
| Secondary Actors | ACT-05 (Quản trị HTTT), SYS-02 (Restaurant Service) |
| Brief Description | Nhân viên phục vụ xem tình trạng bàn/phiên, khai báo/chỉnh bàn trong chi nhánh cho phép, không mất liên kết phục vụ. Cho phép gộp/chuyển bàn trong phiên. |
| Trigger | Nhân viên phục vụ mở sơ đồ/danh sách bàn hoặc cấu hình bàn. |
| Preconditions | Nhân viên phục vụ có quyền trong chi nhánh được chọn. |
| Postconditions (Success) | Xem đúng trạng thái hoặc lưu cấu hình bàn; không tự mở/đóng phiên. |
| Basic Flow | 1. Nhân viên phục vụ chọn chi nhánh, yêu cầu danh sách bàn.<br>2. Hệ thống trả thông tin bàn, mã QR và phiên đang phục vụ (nếu có).<br>3. Nhân viên phục vụ khai báo/chỉnh bàn trong phạm vi quyền.<br>4. Hệ thống kiểm tra hợp lệ, lưu cấu hình. |
| Alternative Flows | 2a — Chỉ xem tình trạng: kết thúc sau khi trả danh sách, không thay đổi dữ liệu. |
| Exception Flows | 4a — Thay đổi làm mất liên kết phiên mở: từ chối; không xóa âm thầm phiên/đơn. |
| Business Rules (BR) | BR-004, BR-006 |

![UC-010 Hoạt động](../public/05-activities/02-restaurant-service/uc-010-manage-tables.png)

![UC-010 Trình tự](../public/06-sequences/02-restaurant-service/uc-010-manage-tables.png)

## UC-011: Mở phiên phục vụ bàn

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-011 |
| Use Case Name | Mở phiên phục vụ bàn |
| Version / Status | v2.0 — Đã đồng bộ với Frontend |
| Priority | Cao |
| Primary Actor | ACT-02 (Nhân viên phục vụ) |
| Secondary Actors | SYS-03 (Order Service) |
| Brief Description | Nhân viên phục vụ bắt đầu lượt phục vụ tại bàn bằng phiên gắn bàn/chi nhánh, kiểm tra xung đột. Tối đa một phiên/bàn. Cho phép gộp/chuyển bàn trong phiên. |
| Trigger | Nhận khách tại bàn. |
| Preconditions | Bàn thuộc chi nhánh đang phục vụ; Nhân viên phục vụ có quyền. |
| Postconditions (Success) | Có phiên mở liên kết bàn/chi nhánh, dùng cho đơn tại Order; không tự tạo thanh toán. |
| Basic Flow | 1. Nhân viên phục vụ chọn bàn, yêu cầu mở phiên.<br>2. Hệ thống kiểm tra chi nhánh, bàn, xung đột phiên.<br>3. Hệ thống tạo phiên mở, trả mã phiên. |
| Alternative Flows | 2a — Bàn đã có phiên phù hợp: cho xem hoặc tiếp tục phiên hiện tại nếu có quyền, không tạo trùng. |
| Exception Flows | 2a — Chi nhánh đóng hoặc mở đồng thời gây xung đột: từ chối thao tác xung đột, trả trạng thái hiện tại. |
| Business Rules (BR) | BR-006 |

![UC-011 Hoạt động](../public/05-activities/02-restaurant-service/uc-011-open-table-session.png)

![UC-011 Trình tự](../public/06-sequences/02-restaurant-service/uc-011-open-table-session.png)

## UC-012: Đóng phiên phục vụ bàn

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-012 |
| Use Case Name | Đóng phiên phục vụ bàn |
| Version / Status | v2.0 — Đã đồng bộ với Frontend |
| Priority | Cao |
| Primary Actor | ACT-02 (Nhân viên phục vụ) |
| Secondary Actors | SYS-03 (Order Service), SYS-05 (Payment Service) |
| Brief Description | Nhân viên phục vụ kết thúc lượt phục vụ khi điều kiện đóng được xác nhận. Yêu cầu tất toán, không còn đơn đang xử lý. |
| Trigger | Nhân viên phục vụ kết thúc lượt khách. |
| Preconditions | Phiên tồn tại; người thao tác có quyền. |
| Postconditions (Success) | Phiên đóng khi điều kiện được xác nhận; lịch sử đơn/thanh toán giữ nguyên. |
| Basic Flow | 1. Nhân viên phục vụ yêu cầu đóng phiên.<br>2. Hệ thống lấy tình trạng đơn/công nợ qua giao diện Order, Payment để kiểm tra điều kiện đóng.<br>3. Hệ thống đóng phiên, cập nhật tình trạng bàn, trả kết quả. |
| Alternative Flows | Không có. |
| Exception Flows | 2a — Chưa tất toán hoặc chưa xong bếp: chưa đóng phiên, chỉ rõ đơn/khoản cần xử lý. |
| Business Rules (BR) | BR-006, BR-018 |

![UC-012 Hoạt động](../public/05-activities/02-restaurant-service/uc-012-close-table-session.png)

![UC-012 Trình tự](../public/06-sequences/02-restaurant-service/uc-012-close-table-session.png)

## UC-042: Gửi và xem phản hồi khách hàng

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-042 |
| Use Case Name | Gửi và xem phản hồi khách hàng |
| Version / Status | v2.0 — Đã đồng bộ với Frontend |
| Priority | Trung bình |
| Primary Actor | ACT-01 (Khách hàng), ACT-03 (Quản lý), ACT-05 (Quản trị HTTT) |
| Secondary Actors | SYS-02 (Restaurant Service) |
| Brief Description | Cho phép khách hàng gửi đánh giá sao và nhận xét cho chi nhánh/đơn sau khi dùng bữa; Quản lý và Quản trị HTTT xem tổng hợp phản hồi trên màn hình Báo cáo. |
| Trigger | Khách hàng mở biểu mẫu đánh giá hoặc Quản lý/HTTT mở mục Phản hồi trong Báo cáo. |
| Preconditions | Với luồng gửi: chi nhánh hợp lệ, số sao 1–5; với luồng xem: có quyền Quản lý hoặc Quản trị HTTT. |
| Postconditions (Success) | Phản hồi được lưu gắn với chi nhánh; màn hình Báo cáo hiển thị danh sách và điểm đánh giá trung bình chính xác. |
| Basic Flow | 1. Khách hàng chọn số sao (1–5), nhập nhận xét và gửi phản hồi cho chi nhánh.<br>2. Restaurant Service kiểm tra dữ liệu hợp lệ (rating 1–5) và lưu vào bảng `customer_feedbacks`.<br>3. Quản lý / Quản trị HTTT chọn xem phản hồi theo chi nhánh trên màn hình Báo cáo.<br>4. Hệ thống kiểm tra quyền và trả danh sách phản hồi kèm thống kê điểm trung bình. |
| Alternative Flows | 1a — Khách hàng chỉ chấm sao không nhập bình luận: hệ thống vẫn chấp nhận lưu nếu rating hợp lệ. |
| Exception Flows | 2a — Số sao ngoài khoảng 1–5 hoặc thiếu chi nhánh: trả lỗi `400 Bad Request`.<br>3a — Vai trò không có quyền xem báo cáo phản hồi: trả `403 Forbidden`. |
| Business Rules (BR) | BR-004, BR-005 |

![UC-042 Hoạt động](../public/05-activities/02-restaurant-service/uc-042-customer-feedback.png)

![UC-042 Trình tự](../public/06-sequences/02-restaurant-service/uc-042-customer-feedback.png)
