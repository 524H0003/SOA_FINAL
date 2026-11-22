# Restaurant Service — Đặc tả Use Case

[Tổng quan](../USE_CASE.md) · [Danh mục](README.md)

**Sơ đồ trạng thái:** [Menu Item Lifecycle](../diagrams/07-architecture/state-machines/menu-item-state.puml)

Phạm vi: UC-007–UC-012 thuộc Restaurant Service. Các đặc tả dùng quy ước trình bày mỗi UC trong một bảng 15 trường theo quy định tại §13.9 CONSTRAINTS.md; đây là quy ước tài liệu, không phải định dạng bảng do ISO quy định. Tác nhân, quy tắc nghiệp vụ chung và vấn đề mở được định nghĩa tại tài liệu tổng quan; các dòng BR dưới đây nêu cách áp dụng trong từng UC. Cart là miền quản lý giỏ, đơn và báo giá được tham chiếu trong các luồng liên service. Các chính sách chưa được phê duyệt được ghi TBD, không được coi là quyết định đã chốt. Priority là đề xuất; Frequency mô tả ngữ cảnh, không thay thế yêu cầu tải hoặc SLA (OI-018). **Mô hình vai trò đã phê duyệt: Nhân viên phục vụ, Thu ngân, Quản lý kho, Marketing, Bếp. Cho phép gộp/chuyển bàn.**

## UC-007: Xem nhà hàng và thực đơn

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-007 |
| Use Case Name | Xem nhà hàng và thực đơn |
| Version / Status | v1.0 — Draft |
| Priority | High — đề xuất |
| Primary Actor | ACT-01, ACT-02 |
| Secondary Actors | Không có |
| Brief Description | Người dùng xem danh sách và chi tiết nhà hàng/món ăn được công bố, gồm tên, giá và trạng thái bán. Phạm vi lọc theo chi nhánh, danh mục và lựa chọn bổ sung cần được xác định rõ; chính sách chi tiết TBD. |
| Trigger | Người dùng muốn chọn nơi phục vụ hoặc món. |
| Preconditions | Có dữ liệu công bố; chính sách truy cập công khai hay cần đăng nhập TBD tại OI-002. |
| Postconditions (Success) | Người dùng xem được dữ liệu công bố; không tạo đơn, giữ tồn hoặc cam kết giá tại checkout. |
| Basic Flow | 1. Người dùng yêu cầu danh sách nhà hàng hoặc thực đơn.<br>2. Hệ thống trả dữ liệu món cùng giá và trạng thái bán được công bố trong phạm vi xem được phép.<br>3. Người dùng chọn nhà hàng hoặc món để xem chi tiết.<br>4. Hệ thống trả chi tiết đối tượng đã chọn.<br>**Dữ liệu:** Danh sách nhà hàng, món ăn, giá và trạng thái bán.<br> |
| Alternative Flows | AF-007-01: Bước 2; điều kiện: chưa có món trong phạm vi xem. Hệ thống trả danh sách rỗng, không coi việc chưa có món là lỗi hệ thống.<br>AF-009-01: Bước 1; điều kiện: quản trị sửa giá/danh mục hoặc tạm ngừng bán. Hệ thống kiểm tra như bước 2 và công bố phiên bản thực đơn cập nhật; không sửa báo giá đã khóa hoặc số tiền của giao dịch đang thanh toán.<br>AF-009-02: Bước 1; điều kiện: quản trị cấu hình lựa chọn bổ sung cho món. Hệ thống gắn lựa chọn với món và chỉ áp dụng quy tắc giá/định mức được duyệt; không mặc định phát sinh phụ thu. Chính sách lựa chọn, giá và định mức nguyên liệu TBD, cần thống nhất với UC-021 và OI-005. |
| Exception Flows | EF-007-01: Bước 4; điều kiện: định danh nhà hàng hoặc món không tồn tại. Hệ thống thông báo không tìm thấy đối tượng đã chọn, không trả chi tiết giả hoặc gián đoạn ngoài kiểm soát; người dùng có thể chọn lại từ danh sách.<br>EF-009-01: Bước 2; điều kiện: danh mục không tồn tại hoặc giá trái quy tắc được duyệt. Hệ thống từ chối lưu, không tạo món không gắn danh mục hợp lệ. |
| Business Rules (BR) | BR-005 |
| Non-Functional Req (NFR) | Không có |

**Sơ đồ hoạt động:** ![UC-007 Activity](../public/05-activities/02-restaurant-service/uc_007_view_menu.png)

**Sơ đồ trình tự:** ![UC-007 Sequence](../public/06-sequences/02-restaurant-service/uc-007-view-menu.png)

## UC-008: Quản lý chi nhánh

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-008 |
| Use Case Name | Quản lý chi nhánh |
| Version / Status | v1.0 — Draft |
| Priority | Medium — đề xuất |
| Primary Actor | ACT-05 |
| Secondary Actors | ACT-07 |
| Brief Description | Quản trị được cấp quyền tạo, tra cứu và cập nhật thông tin chi nhánh, bao gồm trạng thái phục vụ; thay đổi phải xét ảnh hưởng tới phiên và đơn liên quan. |
| Trigger | Cần khai báo hoặc điều chỉnh điểm phục vụ. |
| Preconditions | Quản trị có quyền cấu hình chi nhánh; chính sách quyền cụ thể TBD. |
| Postconditions (Success) | Dữ liệu chi nhánh hợp lệ được lưu; không tự thay đổi tồn kho hoặc đơn ở service khác. |
| Basic Flow | 1. Quản trị nhập tên, địa chỉ và liên hệ chi nhánh mới.<br>2. Hệ thống kiểm tra quyền và tính hợp lệ của dữ liệu.<br>3. Hệ thống lưu chi nhánh và trả mã định danh.<br>**Dữ liệu:** Thông tin chi nhánh, quyền truy cập của quản trị viên.<br> |
| Alternative Flows | AF-008-01: Bước 1; điều kiện: quản trị sửa thông tin hoặc đổi trạng thái phục vụ. Quản trị chọn chi nhánh có sẵn; hệ thống kiểm tra quyền, dữ liệu và ảnh hưởng tới phiên/đơn trước khi lưu. Chính sách cho phép đóng/mở khi còn phiên hoặc đơn TBD tại OI-004; không tự thay đổi lịch sử liên quan. |
| Exception Flows | EF-008-01: Bước 2; điều kiện: tên rỗng/quá dài hoặc người thao tác không có quyền. Hệ thống không lưu và nêu lý do phù hợp với quyền được phép biết. |
| Business Rules (BR) | BR-004, BR-005, BR-020 |
| Non-Functional Req (NFR) | Không có |

**Sơ đồ hoạt động:** ![UC-008 Activity](../public/05-activities/02-restaurant-service/uc_008_manage_branches.png)

**Sơ đồ trình tự:** ![UC-008 Sequence](../public/06-sequences/02-restaurant-service/uc-008-manage-branches.png)

## UC-009: Quản lý thực đơn và trạng thái bán

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-009 |
| Use Case Name | Quản lý thực đơn và trạng thái bán |
| Version / Status | v1.0 — Draft |
| Priority | High — đề xuất |
| Primary Actor | ACT-05 |
| Secondary Actors | ACT-07 |
| Brief Description | Quản trị quản lý món và danh mục, công bố giá, thời gian chế biến và trạng thái bán; thay đổi thực đơn có phiên bản và không làm thay đổi báo giá đã khóa. Chính sách giá/định mức cho lựa chọn bổ sung TBD. |
| Trigger | Cần công bố hoặc điều chỉnh thực đơn. |
| Preconditions | Có quyền quản lý thực đơn; danh mục hợp lệ khi tạo món. |
| Postconditions (Success) | Thực đơn mới được lưu; báo giá đã khóa không bị thay đổi âm thầm. |
| Basic Flow | 1. Quản trị chọn danh mục và nhập tên, giá, mô tả món.<br>2. Hệ thống kiểm tra quyền, danh mục, dữ liệu giá và thời gian chế biến.<br>3. Hệ thống lưu món và công bố dữ liệu thực đơn cập nhật.<br>4. Quản trị kiểm tra dữ liệu món sau khi lưu.<br>**Dữ liệu:** Danh mục, tên món, giá, thời gian chế biến.<br> |
| Alternative Flows | Không có |
| Exception Flows | EF-009-01: Bước 2; điều kiện: danh mục không tồn tại hoặc giá trái quy tắc được duyệt. Hệ thống từ chối lưu, không tạo món không gắn danh mục hợp lệ. |
| Business Rules (BR) | BR-004, BR-005, BR-007 |
| Non-Functional Req (NFR) | Không có |

**Sơ đồ hoạt động:** ![UC-009 Activity](../public/05-activities/02-restaurant-service/uc_009_manage_menu.png)

**Sơ đồ trình tự:** ![UC-009 Sequence](../public/06-sequences/02-restaurant-service/uc-009-manage-menu.png)

## UC-010: Quản lý bàn

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-010 |
| Use Case Name | Quản lý bàn |
| Version / Status | v1.0 — Draft |
| Priority | Medium — đề xuất |
| Primary Actor | ACT-02 |
| Secondary Actors | ACT-05 |
| Brief Description | Nhân viên xem tình trạng bàn và phiên phục vụ, khai báo hoặc chỉnh thông tin bàn trong phạm vi chi nhánh được phép mà không làm mất liên kết phục vụ đang hoạt động. **Cho phép gộp/chuyển bàn trong phiên phục vụ.** |
| Trigger | Nhân viên mở sơ đồ/danh sách bàn hoặc cấu hình bàn. |
| Preconditions | Nhân viên có quyền trong chi nhánh được chọn. |
| Postconditions (Success) | Xem đúng trạng thái hoặc lưu cấu hình bàn; không tự mở/đóng phiên. |
| Basic Flow | 1. Nhân viên chọn chi nhánh và yêu cầu danh sách bàn.<br>2. Hệ thống trả thông tin bàn và phiên đang phục vụ nếu có.<br>3. Nhân viên khai báo hoặc chỉnh thông tin bàn trong phạm vi quyền.<br>4. Hệ thống kiểm tra tính hợp lệ và lưu cấu hình.<br>**Dữ liệu:** Thông tin bàn, quyền truy cập của nhân viên.<br> |
| Alternative Flows | AF-010-01: Bước 2; điều kiện: nhân viên chỉ xem tình trạng bàn. Hệ thống kết thúc sau khi trả danh sách, không thay đổi dữ liệu. |
| Exception Flows | EF-010-01: Bước 4; điều kiện: thay đổi làm mất liên kết phiên đang mở. Hệ thống từ chối hoặc yêu cầu xử lý phiên theo chính sách được duyệt; không xóa âm thầm phiên/đơn. Chính sách xử lý cụ thể TBD tại OI-004. |
| Business Rules (BR) | BR-004, BR-006 |
| Non-Functional Req (NFR) | Không có |

**Sơ đồ hoạt động:** ![UC-010 Activity](../public/05-activities/02-restaurant-service/uc_010_manage_tables.png)

**Sơ đồ trình tự:** ![UC-010 Sequence](../public/06-sequences/02-restaurant-service/uc-010-manage-tables.png)

## UC-011: Mở phiên phục vụ bàn

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-011 |
| Use Case Name | Mở phiên phục vụ bàn |
| Version / Status | v1.0 — Draft |
| Priority | High — đề xuất |
| Primary Actor | ACT-02 |
| Secondary Actors | ACT-09 |
| Brief Description | Nhân viên bắt đầu lượt phục vụ tại bàn bằng phiên gắn đúng bàn/chi nhánh, có kiểm tra xung đột. Tối đa một phiên hoạt động trên một bàn; **cho phép gộp/chuyển bàn trong phiên.** |
| Trigger | Nhận khách tại bàn. |
| Preconditions | Bàn thuộc chi nhánh đang phục vụ; nhân viên có quyền. |
| Postconditions (Success) | Có phiên mở liên kết bàn/chi nhánh, có thể dùng cho giỏ tại Cart; không tự tạo thanh toán. |
| Basic Flow | 1. Nhân viên chọn bàn và yêu cầu mở phiên.<br>2. Hệ thống kiểm tra chi nhánh, bàn và xung đột phiên.<br>3. Hệ thống tạo phiên mở và trả mã phiên.<br>**Dữ liệu:** Thông tin bàn, phiên phục vụ, quyền truy cập của nhân viên.<br> |
| Alternative Flows | AF-011-01: Bước 2; điều kiện: bàn đã có phiên phù hợp. Hệ thống cho xem hoặc tiếp tục phiên hiện tại nếu có quyền, không tự tạo phiên trùng. |
| Exception Flows | EF-011-01: Bước 2; điều kiện: chi nhánh đóng hoặc yêu cầu mở đồng thời gây xung đột. Hệ thống từ chối thao tác xung đột và trả trạng thái hiện tại. |
| Business Rules (BR) | BR-006 |
| Non-Functional Req (NFR) | Không có |

**Sơ đồ hoạt động:** ![UC-011 Activity](../public/05-activities/02-restaurant-service/uc_011_open_table_session.png)

**Sơ đồ trình tự:** ![UC-011 Sequence](../public/06-sequences/02-restaurant-service/uc-011-open-table-session.png)

## UC-012: Đóng phiên phục vụ bàn

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-012 |
| Use Case Name | Đóng phiên phục vụ bàn |
| Version / Status | v1.0 — Draft |
| Priority | High — đề xuất |
| Primary Actor | ACT-02 |
| Secondary Actors | ACT-09, ACT-11 |
| Brief Description | Nhân viên kết thúc lượt phục vụ khi điều kiện đóng phiên được xác nhận đáng tin cậy. Yêu cầu tất toán và không còn đơn đang xử lý; **cho phép gộp/chuyển bàn trước khi đóng.** |
| Trigger | Nhân viên kết thúc lượt khách. |
| Preconditions | Phiên tồn tại; người thao tác có quyền. |
| Postconditions (Success) | Phiên đóng khi điều kiện được xác nhận; lịch sử đơn và thanh toán được giữ nguyên. |
| Basic Flow | 1. Nhân viên yêu cầu đóng phiên.<br>2. Hệ thống lấy tình trạng đơn/công nợ qua giao diện được công bố của Cart và Payment để kiểm tra điều kiện đóng được duyệt.<br>3. Hệ thống đóng phiên, cập nhật tình trạng bàn và trả kết quả.<br>**Dữ liệu:** Thông tin phiên, đơn hàng, công nợ.<br> |
| Alternative Flows | Không có |
| Exception Flows | EF-012-01: Bước 2; điều kiện: chưa tất toán hoặc không lấy được trạng thái đáng tin cậy. Hệ thống chưa đóng phiên, chỉ rõ khoản/đơn cần xử lý hoặc yêu cầu thử lại; không coi việc chờ quá hạn hay chưa rõ kết quả thanh toán là đã tất toán. |
| Business Rules (BR) | BR-006, BR-020 |
| Non-Functional Req (NFR) | Không có |

**Sơ đồ hoạt động:** ![UC-012 Activity](../public/05-activities/02-restaurant-service/uc_012_close_table_session.png)

**Sơ đồ trình tự:** ![UC-012 Sequence](../public/06-sequences/02-restaurant-service/uc-012-close-table-session.png)
