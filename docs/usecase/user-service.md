# Đặc tả Use Case — User Service

[Tổng quan](../USE_CASE.md) · [Chỉ mục](README.md)

**Sơ đồ trạng thái:** [Vòng đời tài khoản người dùng](../diagrams/07-architecture/state-machines/user-state.puml)

![Vòng đời tài khoản người dùng](../public/07-architecture/state-machines/user-state.png)

Phạm vi: UC-001–UC-006. Mỗi UC dùng bảng 14 trường (`Trường thông tin | Nội dung chi tiết`). Tài liệu tổng quan định nghĩa ACT/BR. Ưu tiên là giá trị lập kế hoạch. **Vai trò: Thu ngân, Quản lý, Marketing, Quản lý đơn hàng.**

## UC-001: Đăng ký tài khoản

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-001 |
| Use Case Name | Đăng ký tài khoản |
| Version / Status | v1.0 — Baseline thiết kế |
| Priority | Cao |
| Primary Actor | ACT-01 (Khách hàng) |
| Secondary Actors | ACT-05 (Quản trị IT) |
| Brief Description | Khách tạo tài khoản với định danh duy nhất, thông tin hợp lệ, xác thực được bảo vệ; không tự bắt đầu phiên đăng nhập. |
| Trigger | Khách chọn đăng ký. |
| Preconditions | Chưa cần đăng nhập; dịch vụ đăng ký truy cập được. |
| Postconditions (Success) | Thành công: tạo tài khoản có ID, mật khẩu băm, không cấp quyền nghiệp vụ. Thất bại: không tạo tài khoản trùng. |
| Basic Flow | 1. Khách nhập email, SĐT, mật khẩu, họ tên.<br>2. Hệ thống kiểm tra hợp lệ dữ liệu và trùng email/SĐT.<br>3. Hệ thống tạo tài khoản với mật khẩu băm, quyền mặc định không có quyền nghiệp vụ.<br>4. Hệ thống trả thông tin tài khoản, không tiết lộ xác thực, không tự coi đã đăng nhập. |
| Alternative Flows | 1a — Khách gửi thông tin ngoài phạm vi: chỉ nhận email, SĐT, mật khẩu, họ tên; bỏ qua phần còn lại, tiếp tục tạo.<br>1b — ACT-05 tạo tài khoản thay mặt: kiểm tra quyền ACT-05, cho phép tạo với vai trò/quyền chỉ định, không tự cấp phiên. |
| Exception Flows | 2a — Email/SĐT đã đăng ký: từ chối, không tạo trùng.<br>2b — Email sai định dạng hoặc mật khẩu không hợp lệ: chỉ rõ trường cần sửa, không tạo tài khoản; email lowercase, SĐT chuẩn hóa VN (BR-001). |
| Business Rules (BR) | BR-001, BR-002 |

![UC-001 Hoạt động](../public/05-activities/01-user-service/uc-001-register.png)

![UC-001 Trình tự](../public/06-sequences/01-user-service/uc-001-register.png)

## UC-002: Đăng nhập hệ thống

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-002 |
| Use Case Name | Đăng nhập hệ thống |
| Version / Status | v1.0 — Baseline thiết kế |
| Priority | Cao |
| Primary Actor | ACT-01–ACT-06 (Khách hàng, Thu ngân, Quản lý, Marketing, Quản lý đơn hàng, Quản trị IT) |
| Secondary Actors | Không có |
| Brief Description | Người dùng xác thực bằng email/SĐT và mật khẩu để bắt đầu phiên có thời hạn, nhận hồ sơ và quyền. |
| Trigger | Người dùng yêu cầu bắt đầu phiên. |
| Preconditions | Có tài khoản và thông tin xác thực. |
| Postconditions (Success) | Thành công: cấp phiên bảo vệ, có thời hạn. Thất bại: không cấp phiên mới. |
| Basic Flow | 1. Người dùng nhập email/SĐT và mật khẩu.<br>2. Hệ thống tìm tài khoản, đối chiếu mật khẩu với giá trị băm.<br>3. Hệ thống cấp phiên có danh tính, quyền, thời hạn; bảo vệ xác thực phiên.<br>4. Hệ thống trả hồ sơ để tiếp tục. |
| Alternative Flows | 1a — Dùng SĐT thay email: xác định tài khoản theo SĐT, tiếp tục bước 2.<br>1b — Cung cấp cả email và SĐT: ưu tiên email nếu khớp cùng tài khoản; nếu chỉ khớp một, dùng định danh đó; không xác thực nhầm. |
| Exception Flows | 2a — Không tìm thấy tài khoản hoặc mật khẩu sai: trả thông báo thất bại chung, không phân biệt nguyên nhân, không cấp phiên. |
| Business Rules (BR) | BR-002, BR-003 |

![UC-002 Hoạt động](../public/05-activities/01-user-service/uc-002-login.png)

![UC-002 Trình tự](../public/06-sequences/01-user-service/uc-002-login.png)

## UC-003: Đăng xuất phiên

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-003 |
| Use Case Name | Đăng xuất phiên |
| Version / Status | v1.0 — Baseline thiết kế |
| Priority | Cao |
| Primary Actor | ACT-01–ACT-06 (Khách hàng, Thu ngân, Quản lý, Marketing, Quản lý đơn hàng, Quản trị IT) |
| Secondary Actors | ACT-07 (Hệ thống email) |
| Brief Description | Người dùng kết thúc phiên; hệ thống thu hồi xác thực phiên và xóa dấu vết trên thiết bị. |
| Trigger | Người dùng chọn đăng xuất. |
| Preconditions | Có phiên hoặc dấu vết phiên cần kết thúc. |
| Postconditions (Success) | Phiên hiện tại không dùng lại được; phiên khác không bị ảnh hưởng trừ khi chính sách quy định khác. |
| Basic Flow | 1. Người dùng yêu cầu đăng xuất phiên hiện tại.<br>2. Hệ thống thu hồi hiệu lực phiên và xác thực tương ứng.<br>3. Hệ thống xóa dấu vết trên thiết bị, thông báo hoàn tất. |
| Alternative Flows | 2a — Phiên đã hết hạn hoặc không còn dấu vết: xóa dấu vết còn lại, trả kết quả kết thúc phiên, không tác động phiên khác; đăng xuất lặp không gây thêm tác động. |
| Exception Flows | 2a — Không thể ghi nhận thu hồi: thông báo chưa bảo đảm phiên bị vô hiệu hóa, không tuyên bố thành công; thử lại theo idempotency. |
| Business Rules (BR) | BR-003 |

![UC-003 Hoạt động](../public/05-activities/01-user-service/uc-003-logout.png)

![UC-003 Trình tự](../public/06-sequences/01-user-service/uc-003-logout.png)

## UC-004: Xem và cập nhật hồ sơ

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-004 |
| Use Case Name | Xem và cập nhật hồ sơ |
| Version / Status | v1.0 — Baseline thiết kế |
| Priority | Trung bình |
| Primary Actor | ACT-01–ACT-06 (Khách hàng, Thu ngân, Quản lý, Marketing, Quản lý đơn hàng, Quản trị IT) |
| Secondary Actors | Không có |
| Brief Description | Người dùng xem hồ sơ mình và cập nhật thông tin cá nhân trong phạm vi cho phép, không đổi quyền qua hồ sơ. |
| Trigger | Người dùng mở hồ sơ của mình. |
| Preconditions | Có phiên hợp lệ và tài khoản còn tồn tại. |
| Postconditions (Success) | Đọc: trả đúng hồ sơ. Sửa hợp lệ: lưu thay đổi. Lỗi: không sửa dữ liệu hoặc quyền. |
| Basic Flow | 1. Người dùng yêu cầu hồ sơ hiện tại.<br>2. Hệ thống kiểm tra phiên, trả hồ sơ theo danh tính đã xác thực.<br>3. Người dùng chỉnh thông tin cá nhân, yêu cầu lưu.<br>4. Hệ thống kiểm tra quyền sở hữu, hợp lệ dữ liệu, lưu hồ sơ. |
| Alternative Flows | 2a — Chỉ xem hồ sơ: kết thúc sau khi trả hồ sơ, không thay đổi dữ liệu. |
| Exception Flows | 2a — Thiếu/sai/hết hạn xác thực hoặc không xác định chủ thể: từ chối truy cập, không trả hồ sơ.<br>2b — Tài khoản gắn phiên không còn tồn tại: thông báo không thể cung cấp hồ sơ, không trả dữ liệu tài khoản khác.<br>4c — Thay đổi gây trùng định danh hoặc sửa quyền qua hồ sơ: từ chối; cho phép đổi email/SĐT với kiểm tra trùng và chuẩn hóa (BR-001). |
| Business Rules (BR) | BR-001, BR-004 |

![UC-004 Hoạt động](../public/05-activities/01-user-service/uc-004-profile.png)

![UC-004 Trình tự](../public/06-sequences/01-user-service/uc-004-profile.png)

## UC-005: Quản trị tài khoản người dùng

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-005 |
| Use Case Name | Quản trị tài khoản người dùng |
| Version / Status | v1.0 — Baseline thiết kế |
| Priority | Cao |
| Primary Actor | ACT-05 (Quản trị IT) |
| Secondary Actors | ACT-07 (Hệ thống email) |
| Brief Description | Quản trị tạo, điều chỉnh, khóa tài khoản theo chính sách; thay đổi được kiểm soát, truy vết, tách biệt cấp quyền nghiệp vụ. |
| Trigger | Quản trị cần cấp hoặc điều chỉnh tài khoản. |
| Preconditions | Quản trị đã xác thực, có quyền thao tác tài khoản (BR-004). |
| Postconditions (Success) | Thay đổi tài khoản được lưu và truy vết; lỗi không cấp quyền hoặc thay đổi dữ liệu ngoài yêu cầu. |
| Basic Flow | 1. Quản trị chọn tạo tài khoản, nhập thông tin.<br>2. Hệ thống kiểm tra quyền, duy nhất định danh, hợp lệ dữ liệu.<br>3. Hệ thống tạo tài khoản không có quyền nghiệp vụ mặc định, ghi nhận người thao tác.<br>4. Hệ thống trả kết quả để phân quyền riêng tại UC-006 nếu cần. |
| Alternative Flows | 1a — Điều chỉnh/khóa tài khoản có sẵn: tra cứu, chọn tài khoản; kiểm tra quyền, dữ liệu thay đổi, điều kiện khóa, lưu thay đổi kèm dấu vết. Khóa thu hồi phiên hiện có; lưu vĩnh viễn, không ẩn danh, soft delete. |
| Exception Flows | 2a — Người thao tác không đủ quyền: từ chối, không tạo/sửa tài khoản.<br>2b — Email/SĐT trùng: thông báo định danh không hợp lệ, không tạo bản ghi thứ hai; email lowercase, SĐT chuẩn hóa VN (BR-001). |
| Business Rules (BR) | BR-001, BR-002, BR-004 |

![UC-005 Hoạt động](../public/05-activities/01-user-service/uc-005-admin-users.png)

![UC-005 Trình tự](../public/06-sequences/01-user-service/uc-005-admin-users.png)

## UC-006: Phân quyền người dùng

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-006 |
| Use Case Name | Phân quyền người dùng |
| Version / Status | v1.0 — Baseline thiết kế |
| Priority | Cao |
| Primary Actor | ACT-05 (Quản trị IT) |
| Secondary Actors | ACT-07 (Hệ thống email) |
| Brief Description | Quản trị gán/thu hồi vai trò công việc cho tài khoản trong phạm vi cho phép; thay đổi truy vết, có thời điểm hiệu lực rõ ràng. |
| Trigger | Cần gán hoặc thu hồi vai trò công việc. |
| Preconditions | Quản trị được phép phân quyền; tài khoản đích và vai trò tồn tại. |
| Postconditions (Success) | Vai trò cập nhật có kiểm soát, truy vết; thời điểm hiệu lực lên phiên hiện có được xác định. |
| Basic Flow | 1. Quản trị chọn tài khoản và vai trò đề nghị.<br>2. Hệ thống kiểm tra thẩm quyền quản trị và vai trò được phép gán trong phạm vi.<br>3. Hệ thống lưu vai trò và lịch sử thay đổi.<br>4. Hệ thống thông báo kết quả và hiệu lực quyền trên phiên. |
| Alternative Flows | 1a — Thu hồi vai trò: bỏ vai trò hiện tại, kiểm tra thẩm quyền, ghi lịch sử; áp dụng hiệu lực lên phiên hiện có ngay, thông báo, không chỉ ẩn trên giao diện. |
| Exception Flows | 2a — Tự nâng quyền trái thẩm quyền hoặc gán vai trò ngoài phạm vi: từ chối, giữ nguyên vai trò. |
| Business Rules (BR) | BR-004 |

![UC-006 Hoạt động](../public/05-activities/01-user-service/uc-006-assign-permissions.png)

![UC-006 Trình tự](../public/06-sequences/01-user-service/uc-006-assign-permissions.png)
