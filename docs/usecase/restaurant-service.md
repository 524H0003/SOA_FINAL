# Đặc tả Use Case — Restaurant Service

[Tổng quan](../USE_CASE.md) · [Chỉ mục](README.md)

**Sơ đồ trạng thái:** [Vòng đời món thực đơn](../diagrams/07-architecture/state-machines/menu-item-state.puml)

![Vòng đời món thực đơn](../public/07-architecture/state-machines/menu-item-state.png)

Phạm vi: UC-007–UC-012. Mỗi UC dùng bảng 14 trường (`Trường thông tin | Nội dung chi tiết`). Tài liệu tổng quan định nghĩa ACT/BR. Order sở hữu đơn/quote. Ưu tiên là giá trị lập kế hoạch. **Vai trò: Thu ngân, Quản lý, Marketing, Quản lý đơn hàng. Cho phép gộp/chuyển bàn.**

## UC-007: Xem thực đơn

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-007 |
| Use Case Name | Xem nhà hàng và thực đơn |
| Version / Status | v1.0 — Baseline thiết kế |
| Priority | Cao |
| Primary Actor | ACT-01 (Khách hàng), ACT-02 (Thu ngân) |
| Secondary Actors | Không có |
| Brief Description | Người dùng xem danh sách/chi tiết nhà hàng, món ăn công bố (tên, giá, trạng thái bán); lọc theo chi nhánh, danh mục, lựa chọn; không cần đăng nhập. |
| Trigger | Người dùng muốn chọn nơi phục vụ hoặc món. |
| Preconditions | Có dữ liệu công bố; thực đơn công khai không cần đăng nhập. |
| Postconditions (Success) | Xem được dữ liệu công bố; không tạo đơn, giữ tồn, cam kết giá tại checkout. |
| Basic Flow | 1. Người dùng yêu cầu danh sách nhà hàng hoặc thực đơn.<br>2. Hệ thống trả món, giá, trạng thái bán trong phạm vi cho phép.<br>3. Người dùng chọn nhà hàng/món xem chi tiết.<br>4. Hệ thống trả chi tiết đối tượng. |
| Alternative Flows | 2a — Chưa có món trong phạm vi: trả danh sách rỗng, không coi là lỗi. |
| Exception Flows | 4a — Định danh nhà hàng/món không tồn tại: thông báo không tìm thấy, không trả chi tiết giả; người dùng chọn lại. |
| Business Rules (BR) | BR-005 |

![UC-007 Hoạt động](../public/05-activities/02-restaurant-service/uc-007-view-menu.png)

![UC-007 Trình tự](../public/06-sequences/02-restaurant-service/uc-007-view-menu.png)

## UC-008: Quản lý chi nhánh

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-008 |
| Use Case Name | Quản lý chi nhánh |
| Version / Status | v1.0 — Baseline thiết kế |
| Priority | Trung bình |
| Primary Actor | ACT-03 (Quản lý) |
| Secondary Actors | ACT-07 (Hệ thống email) |
| Brief Description | Quản lý tạo, tra cứu, cập nhật chi nhánh (tên, địa chỉ, liên hệ, trạng thái phục vụ); xét ảnh hưởng phiên/đơn liên quan. |
| Trigger | Cần khai báo hoặc điều chỉnh điểm phục vụ. |
| Preconditions | Quản lý có quyền cấu hình chi nhánh; ACT-05 quản trị tài khoản/quyền, cấu hình hệ thống. |
| Postconditions (Success) | Dữ liệu chi nhánh hợp lệ được lưu; không tự thay đổi tồn kho/đơn service khác. |
| Basic Flow | 1. Quản lý nhập tên, địa chỉ, liên hệ chi nhánh mới.<br>2. Hệ thống kiểm tra quyền, hợp lệ dữ liệu.<br>3. Hệ thống lưu chi nhánh, trả mã định danh. |
| Alternative Flows | 1a — Sửa thông tin/đổi trạng thái phục vụ: chọn chi nhánh có sẵn; kiểm tra quyền, dữ liệu, ảnh hưởng phiên/đơn trước khi lưu. Đóng/mở khi còn phiên/đơn: cho phép gộp/chuyển bàn, đóng phiên chỉ khi đã thanh toán và bếp xong; không tự thay đổi lịch sử. |
| Exception Flows | 2a — Tên rỗng/quá dài hoặc không có quyền: không lưu, nêu lý do phù hợp. |
| Business Rules (BR) | BR-004, BR-005, BR-018 |

![UC-008 Hoạt động](../public/05-activities/02-restaurant-service/uc-008-manage-branches.png)

![UC-008 Trình tự](../public/06-sequences/02-restaurant-service/uc-008-manage-branches.png)

## UC-009: Quản lý thực đơn

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-009 |
| Use Case Name | Quản lý thực đơn và trạng thái bán |
| Version / Status | v1.0 — Baseline thiết kế |
| Priority | Cao |
| Primary Actor | ACT-03 (Quản lý) |
| Secondary Actors | ACT-07 (Hệ thống email) |
| Brief Description | Quản lý món/danh mục, công bố giá, thời gian chế biến, trạng thái bán; thay đổi có phiên bản, không sửa báo giá đã khóa. Giá lựa chọn do ACT-03 chốt. |
| Trigger | Cần công bố hoặc điều chỉnh thực đơn. |
| Preconditions | Có quyền quản lý thực đơn; danh mục hợp lệ khi tạo món. |
| Postconditions (Success) | Thực đơn mới được lưu; báo giá đã khóa không bị thay đổi. |
| Basic Flow | 1. Quản lý chọn danh mục, nhập tên, giá, mô tả món.<br>2. Hệ thống kiểm tra quyền, danh mục, giá, thời gian chế biến.<br>3. Hệ thống lưu món, công bố thực đơn cập nhật.<br>4. Quản lý kiểm tra dữ liệu món sau lưu. |
| Alternative Flows | 1a — Sửa giá/danh mục/tạm ngừng bán: kiểm tra như bước 2, công bố phiên bản mới; không sửa báo giá đã khóa hoặc tiền giao dịch đang thanh toán.<br>1b — Cấu hình lựa chọn bổ sung: gắn lựa chọn với món, áp dụng quy tắc giá/định mức được duyệt; không mặc định phụ thu. Giá lựa chọn do ACT-03 chốt (thống nhất UC-021). |
| Exception Flows | 2a — Danh mục không tồn tại hoặc giá trái quy tắc: từ chối lưu, không tạo món thiếu danh mục hợp lệ. |
| Business Rules (BR) | BR-004, BR-005, BR-007 |

![UC-009 Hoạt động](../public/05-activities/02-restaurant-service/uc-009-manage-menu.png)

![UC-009 Trình tự](../public/06-sequences/02-restaurant-service/uc-009-manage-menu.png)

## UC-010: Quản lý bàn

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-010 |
| Use Case Name | Quản lý bàn |
| Version / Status | v1.0 — Baseline thiết kế |
| Priority | Trung bình |
| Primary Actor | ACT-02 (Thu ngân) |
| Secondary Actors | ACT-05 (Quản trị IT) |
| Brief Description | Thu ngân xem tình trạng bàn/phiên, khai báo/chỉnh bàn trong chi nhánh cho phép, không mất liên kết phục vụ. **Cho phép gộp/chuyển bàn trong phiên.** |
| Trigger | Thu ngân mở sơ đồ/danh sách bàn hoặc cấu hình bàn. |
| Preconditions | Thu ngân có quyền trong chi nhánh được chọn. |
| Postconditions (Success) | Xem đúng trạng thái hoặc lưu cấu hình bàn; không tự mở/đóng phiên. |
| Basic Flow | 1. Thu ngân chọn chi nhánh, yêu cầu danh sách bàn.<br>2. Hệ thống trả thông tin bàn và phiên đang phục vụ (nếu có).<br>3. Thu ngân khai báo/chỉnh bàn trong phạm vi quyền.<br>4. Hệ thống kiểm tra hợp lệ, lưu cấu hình. |
| Alternative Flows | 2a — Chỉ xem tình trạng: kết thúc sau khi trả danh sách, không thay đổi dữ liệu. |
| Exception Flows | 4a — Thay đổi làm mất liên kết phiên mở: từ chối hoặc yêu cầu xử lý phiên theo chính sách; không xóa âm thầm phiên/đơn. Gộp/chuyển bàn được phép, đóng phiên chỉ khi đã thanh toán và bếp xong. |
| Business Rules (BR) | BR-004, BR-006 |

![UC-010 Hoạt động](../public/05-activities/02-restaurant-service/uc-010-manage-tables.png)

![UC-010 Trình tự](../public/06-sequences/02-restaurant-service/uc-010-manage-tables.png)

## UC-011: Mở phiên phục vụ bàn

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-011 |
| Use Case Name | Mở phiên phục vụ bàn |
| Version / Status | v1.0 — Baseline thiết kế |
| Priority | Cao |
| Primary Actor | ACT-02 (Thu ngân) |
| Secondary Actors | ACT-09 (Order Service) |
| Brief Description | Thu ngân bắt đầu lượt phục vụ tại bàn bằng phiên gắn bàn/chi nhánh, kiểm tra xung đột. Tối đa một phiên/bàn. **Cho phép gộp/chuyển bàn trong phiên.** |
| Trigger | Nhận khách tại bàn. |
| Preconditions | Bàn thuộc chi nhánh đang phục vụ; Thu ngân có quyền. |
| Postconditions (Success) | Có phiên mở liên kết bàn/chi nhánh, dùng cho đơn tại Order; không tự tạo thanh toán. |
| Basic Flow | 1. Thu ngân chọn bàn, yêu cầu mở phiên.<br>2. Hệ thống kiểm tra chi nhánh, bàn, xung đột phiên.<br>3. Hệ thống tạo phiên mở, trả mã phiên. |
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
| Version / Status | v1.0 — Baseline thiết kế |
| Priority | Cao |
| Primary Actor | ACT-02 (Thu ngân) |
| Secondary Actors | ACT-09 (Order Service), ACT-11 (Payment Service) |
| Brief Description | Thu ngân kết thúc lượt phục vụ khi điều kiện đóng được xác nhận. Yêu cầu tất toán, không còn đơn xử lý. **Cho phép gộp/chuyển bàn trước khi đóng.** |
| Trigger | Thu ngân kết thúc lượt khách. |
| Preconditions | Phiên tồn tại; người thao tác có quyền. |
| Postconditions (Success) | Phiên đóng khi điều kiện được xác nhận; lịch sử đơn/thanh toán giữ nguyên. |
| Basic Flow | 1. Thu ngân yêu cầu đóng phiên.<br>2. Hệ thống lấy tình trạng đơn/công nợ qua giao diện Order, Payment để kiểm tra điều kiện đóng.<br>3. Hệ thống đóng phiên, cập nhật tình trạng bàn, trả kết quả. |
| Alternative Flows | Không có |
| Exception Flows | 2a — Chưa tất toán hoặc không lấy được trạng thái đáng tin cậy: chưa đóng phiên, chỉ rõ khoản/đơn cần xử lý hoặc yêu cầu thử lại; không coi chờ quá hạn/chưa rõ kết quả là đã tất toán. |
| Business Rules (BR) | BR-006, BR-018 |

![UC-012 Hoạt động](../public/05-activities/02-restaurant-service/uc-012-close-table-session.png)

![UC-012 Trình tự](../public/06-sequences/02-restaurant-service/uc-012-close-table-session.png)
