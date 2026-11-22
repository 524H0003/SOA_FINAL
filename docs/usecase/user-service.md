# User Service — Đặc tả Use Case

[Tổng quan](../USE_CASE.md) · [Danh mục](README.md)

**Sơ đồ trạng thái:** [User Account Lifecycle](../diagrams/07-architecture/state-machines/user-state.puml)

![User Account State Machine](../public/07-architecture/state-machines/user-state.png)

Phạm vi: UC-001–UC-006 thuộc User Service. Các đặc tả dùng quy ước trình bày mỗi UC trong một bảng 15 trường theo định dạng do CONSTRAINTS.md §13.9 quy định. Tác nhân, quy tắc nghiệp vụ chung và quyết định đã chốt được định nghĩa tại tài liệu tổng quan; các dòng BR dưới đây nêu cách áp dụng trong từng UC. Priority là đề xuất; Frequency mô tả ngữ cảnh, không thay thế yêu cầu tải hoặc SLA (OI-018 đã chốt). **Mô hình vai trò đã phê duyệt: Nhân viên phục vụ, Thu ngân, Quản lý kho, Marketing, Bếp.**

## UC-001: Đăng ký tài khoản

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-001 |
| Use Case Name | Đăng ký tài khoản |
| Version / Status | v1.0 — Draft |
| Priority | High — đề xuất |
| Primary Actor | ACT-01 |
| Secondary Actors | Không có |
| Brief Description | Khách hàng tạo tài khoản với định danh duy nhất, thông tin cá nhân hợp lệ và thông tin xác thực được bảo vệ; đăng ký không tự bắt đầu phiên đăng nhập. |
| Trigger | Khách chọn đăng ký. |
| Preconditions | Chưa cần đăng nhập; dịch vụ đăng ký truy cập được. |
| Postconditions (Success) | Thành công: tạo một tài khoản có ID, mật khẩu được bảo vệ bằng băm và không được cấp quyền nghiệp vụ khi khởi tạo. Thất bại: không tạo tài khoản trùng. |
| Basic Flow | 1. Khách hàng nhập email, số điện thoại, mật khẩu và họ tên.<br>2. Hệ thống kiểm tra tính hợp lệ của dữ liệu và sự tồn tại của email/số điện thoại.<br>3. Hệ thống tạo tài khoản với mật khẩu đã băm và quyền mặc định không bao gồm quyền nghiệp vụ.<br>4. Hệ thống trả thông tin tài khoản, không tiết lộ thông tin xác thực bí mật và không tự coi người dùng đã đăng nhập. |
| Alternative Flows | AF-001-01: Bước 1; điều kiện: khách gửi danh sách địa chỉ. Hệ thống từ chối lưu địa chỉ khi đăng ký (OI-003 đã chốt: không lưu địa chỉ, bỏ giao hàng); thông báo địa chỉ không được tiếp nhận tại UC-001, việc tạo tài khoản tiếp tục. |
| Exception Flows | EF-001-01: Bước 2; điều kiện: email hoặc số điện thoại đã đăng ký. Hệ thống từ chối đăng ký và không tạo thêm tài khoản trùng.<br>EF-001-02: Bước 2; điều kiện: email sai định dạng hoặc mật khẩu không hợp lệ. Hệ thống chỉ rõ trường cần sửa, không tạo tài khoản và áp dụng nhất quán quy tắc kiểm tra; email chuẩn hóa lowercase, SĐT chuẩn hóa vùng VN (BR-001). |
| Business Rules (BR) | BR-001, BR-002 |
| Non-Functional Req (NFR) |  |

![UC-001 Activity](../public/05-activities/01-user-service/uc-001-register.png)

![UC-001 Sequence](../public/06-sequences/01-user-service/uc-001-register.png)

## UC-002: Đăng nhập hệ thống

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-002 |
| Use Case Name | Đăng nhập hệ thống |
| Version / Status | v1.0 — Draft |
| Priority | High — đề xuất |
| Primary Actor | ACT-01–ACT-06 |
| Secondary Actors | Không có |
| Brief Description | Người dùng xác thực bằng email hoặc số điện thoại và mật khẩu để bắt đầu phiên có thời hạn, nhận hồ sơ tương ứng và sử dụng quyền được cấp. |
| Trigger | Người dùng yêu cầu bắt đầu phiên. |
| Preconditions | Có tài khoản và thông tin xác thực. |
| Postconditions (Success) | Thành công: cấp phiên được bảo vệ và có thời hạn. Thất bại: không cấp phiên mới. |
| Basic Flow | 1. Người dùng nhập email hoặc số điện thoại cùng mật khẩu.<br>2. Hệ thống tìm tài khoản và đối chiếu mật khẩu với giá trị băm được bảo vệ.<br>3. Hệ thống cấp phiên có danh tính, quyền và thời hạn; thông tin xác thực phiên được bảo vệ khỏi truy cập trái phép.<br>4. Hệ thống trả hồ sơ của người dùng để tiếp tục thao tác. |
| Alternative Flows | AF-002-01: Bước 1; điều kiện: người dùng dùng số điện thoại thay email. Hệ thống xác định tài khoản theo số điện thoại và tiếp tục bước 2.<br>AF-002-02: Bước 1; điều kiện: người dùng cung cấp cả email và số điện thoại. Hệ thống ưu tiên email nếu cả hai khớp cùng tài khoản; nếu chỉ khớp một, dùng định danh khớp đó; không tự xác thực nhầm chủ thể (OI-003 đã chốt). |
| Exception Flows | EF-002-01: Bước 2; điều kiện: không tìm thấy tài khoản hoặc mật khẩu sai. Hệ thống trả thông báo xác thực thất bại chung, không phân biệt hai nguyên nhân và không cấp phiên mới. |
| Business Rules (BR) | BR-002, BR-003 |
| Non-Functional Req (NFR) |  |

![UC-002 Activity](../public/05-activities/01-user-service/uc-002-login.png)

![UC-002 Sequence](../public/06-sequences/01-user-service/uc-002-login.png)

## UC-003: Đăng xuất phiên

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-003 |
| Use Case Name | Đăng xuất phiên |
| Version / Status | v1.0 — Draft |
| Priority | High — đề xuất |
| Primary Actor | ACT-01–ACT-06 |
| Secondary Actors | ACT-07 |
| Brief Description | Người dùng kết thúc phiên hiện tại; hệ thống thu hồi khả năng sử dụng lại thông tin xác thực của phiên và xóa dấu vết phiên trên thiết bị. |
| Trigger | Người dùng chọn đăng xuất. |
| Preconditions | Có phiên hoặc dấu vết phiên trên thiết bị cần kết thúc. |
| Postconditions (Success) | Phiên hiện tại không dùng lại được sau khi đăng xuất thành công; phiên khác không bị ảnh hưởng trừ khi chính sách được duyệt quy định khác. |
| Basic Flow | 1. Người dùng yêu cầu đăng xuất phiên hiện tại.<br>2. Hệ thống thu hồi hiệu lực của phiên và thông tin xác thực tương ứng.<br>3. Hệ thống xóa dấu vết phiên trên thiết bị và thông báo hoàn tất. |
| Alternative Flows | AF-003-01: Bước 2; điều kiện: phiên đã hết hạn hoặc không còn dấu vết phiên. Hệ thống xóa dấu vết còn lại trên thiết bị và trả kết quả kết thúc phiên, không tác động đến phiên khác; đăng xuất lặp không gây thêm tác động (OI-002 đã chốt). |
| Exception Flows | EF-003-01: Bước 2; điều kiện: không thể ghi nhận việc thu hồi. Hệ thống thông báo chưa bảo đảm phiên đã bị vô hiệu hóa, không tuyên bố thu hồi thành công; thử lại theo cơ chế idempotency (OI-002 đã chốt). |
| Business Rules (BR) | BR-003 |
| Non-Functional Req (NFR) |  |

![UC-003 Activity](../public/05-activities/01-user-service/uc-003-logout.png)

![UC-003 Sequence](../public/06-sequences/01-user-service/uc-003-logout.png)

## UC-004: Xem và cập nhật hồ sơ

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-004 |
| Use Case Name | Xem và cập nhật hồ sơ |
| Version / Status | v1.0 — Draft |
| Priority | Medium — đề xuất |
| Primary Actor | ACT-01–ACT-06 |
| Secondary Actors | Không có |
| Brief Description | Người dùng xem hồ sơ của chính mình và cập nhật thông tin cá nhân/địa chỉ trong phạm vi được phép, không thay đổi quyền qua hồ sơ. |
| Trigger | Người dùng mở hồ sơ của mình. |
| Preconditions | Có phiên hợp lệ và tài khoản còn tồn tại. |
| Postconditions (Success) | Đọc: trả đúng hồ sơ. Sửa hợp lệ: lưu thay đổi của chính người dùng. Lỗi: không sửa dữ liệu hoặc quyền. |
| Basic Flow | 1. Người dùng yêu cầu hồ sơ hiện tại.<br>2. Hệ thống kiểm tra phiên và trả hồ sơ theo danh tính đã xác thực.<br>3. Người dùng chỉnh trường cá nhân/địa chỉ và yêu cầu lưu.<br>4. Hệ thống kiểm tra quyền sở hữu, tính hợp lệ của dữ liệu và lưu hồ sơ. |
| Alternative Flows | AF-004-01: Bước 2; điều kiện: người dùng chỉ xem hồ sơ. Hệ thống kết thúc sau khi trả hồ sơ, không thay đổi dữ liệu. |
| Exception Flows | EF-004-01: Bước 2; điều kiện: thiếu thông tin xác thực, thông tin xác thực sai/hết hạn hoặc không xác định được chủ thể. Hệ thống từ chối truy cập và không trả hồ sơ.<br>EF-004-02: Bước 2; điều kiện: tài khoản gắn với phiên không còn tồn tại. Hệ thống thông báo không thể cung cấp hồ sơ tương ứng, không trả dữ liệu của tài khoản khác.<br>EF-004-03: Bước 4; điều kiện: thay đổi gây trùng định danh hoặc yêu cầu sửa quyền qua hồ sơ. Hệ thống từ chối thay đổi; cho phép đổi email/SĐT với kiểm tra trùng lặp và chuẩn hóa (OI-003 đã chốt, BR-001). |
| Business Rules (BR) | BR-001, BR-004 |
| Non-Functional Req (NFR) |  |

![UC-004 Activity](../public/05-activities/01-user-service/uc-004-profile.png)

![UC-004 Sequence](../public/06-sequences/01-user-service/uc-004-profile.png)

## UC-005: Quản trị tài khoản người dùng

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-005 |
| Use Case Name | Quản trị tài khoản người dùng |
| Version / Status | v1.0 — Draft |
| Priority | High — đề xuất |
| Primary Actor | ACT-05 |
| Secondary Actors | ACT-07 |
| Brief Description | Quản trị được cấp quyền tạo, điều chỉnh hoặc khóa tài khoản theo chính sách; mọi thay đổi phải được kiểm soát và truy vết, tách biệt với việc cấp quyền nghiệp vụ. |
| Trigger | Quản trị cần cấp hoặc điều chỉnh tài khoản. |
| Preconditions | Quản trị đã xác thực và có quyền thao tác tài khoản theo BR-004. |
| Postconditions (Success) | Một thay đổi tài khoản được lưu và truy vết; lỗi không cấp quyền hoặc thay đổi dữ liệu ngoài yêu cầu. |
| Basic Flow | 1. Quản trị chọn tạo tài khoản và nhập thông tin.<br>2. Hệ thống kiểm tra quyền, tính duy nhất của định danh và tính hợp lệ của dữ liệu.<br>3. Hệ thống tạo tài khoản không có quyền nghiệp vụ mặc định, ghi nhận người thao tác.<br>4. Hệ thống trả kết quả để quản trị thực hiện phân quyền riêng tại UC-006 nếu cần. |
| Alternative Flows | AF-005-01: Bước 1; điều kiện: quản trị cần điều chỉnh hoặc khóa tài khoản hiện có. Quản trị tra cứu và chọn tài khoản; hệ thống kiểm tra quyền, dữ liệu thay đổi và điều kiện khóa, lưu thay đổi cùng dấu vết người thao tác. Khóa tài khoản thu hồi phiên hiện có (OI-002 đã chốt); lưu vĩnh viễn, không ẩn danh, soft delete (OI-013 đã chốt). |
| Exception Flows | EF-005-01: Bước 2; điều kiện: người thao tác không đủ quyền. Hệ thống từ chối, không tạo hoặc sửa tài khoản.<br>EF-005-02: Bước 2; điều kiện: email hoặc số điện thoại bị trùng. Hệ thống thông báo định danh không hợp lệ cho thao tác và không tạo bản ghi thứ hai; email chuẩn hóa lowercase, SĐT chuẩn hóa vùng VN (BR-001, OI-003 đã chốt). |
| Business Rules (BR) | BR-001, BR-002, BR-004 |
| Non-Functional Req (NFR) |  |

![UC-005 Activity](../public/05-activities/01-user-service/uc-005-admin-users.png)

![UC-005 Sequence](../public/06-sequences/01-user-service/uc-005-admin-users.png)

## UC-006: Phân quyền người dùng

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-006 |
| Use Case Name | Phân quyền người dùng |
| Version / Status | v1.0 — Draft |
| Priority | High — đề xuất |
| Primary Actor | ACT-05 |
| Secondary Actors | ACT-07 |
| Brief Description | Quản trị cấp hoặc thu hồi quyền công việc cho tài khoản trong phạm vi được phép; thay đổi được truy vết và có thời điểm hiệu lực rõ ràng đối với các phiên. |
| Trigger | Cần cấp hoặc thu hồi quyền công việc. |
| Preconditions | Quản trị được phép phân quyền; tài khoản đích tồn tại. |
| Postconditions (Success) | Quyền được cập nhật có kiểm soát và truy vết; thời điểm hiệu lực lên phiên hiện có phải được xác định. |
| Basic Flow | 1. Quản trị chọn tài khoản và bộ quyền đề nghị.<br>2. Hệ thống kiểm tra quyền của quản trị và từng quyền được phép cấp trong phạm vi quản lý.<br>3. Hệ thống lưu bộ quyền và lịch sử thay đổi.<br>4. Hệ thống thông báo kết quả và hiệu lực của quyền trên phiên. |
| Alternative Flows | AF-006-01: Bước 1; điều kiện: quản trị thu hồi quyền. Hệ thống giảm bộ quyền, kiểm tra thẩm quyền và ghi lịch sử như bước 2–3; áp dụng hiệu lực lên phiên hiện có ngay lập tức (OI-002 đã chốt) và thông báo theo bước 4, không chỉ ẩn chức năng trên giao diện. |
| Exception Flows | EF-006-01: Bước 2; điều kiện: tự nâng quyền trái thẩm quyền hoặc cấp quyền ngoài phạm vi được phép. Hệ thống từ chối và giữ nguyên quyền. |
| Business Rules (BR) | BR-004 |
| Non-Functional Req (NFR) |  |

![UC-006 Activity](../public/05-activities/01-user-service/uc-006-manage-roles.png)

![UC-006 Sequence](../public/06-sequences/01-user-service/uc-006-manage-roles.png)
