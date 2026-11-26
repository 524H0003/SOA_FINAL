# Đặc tả Use Case — User Service

[Tổng quan](../USE_CASE.md) · [Chỉ mục](README.md)

**Sơ đồ trạng thái:** [Vòng đời tài khoản người dùng](../diagrams/07-architecture/state-machines/user-state.puml)

![Vòng đời tài khoản người dùng](../public/07-architecture/state-machines/user-state.png)

Phạm vi: UC-002–UC-006 (hệ thống không mở tự đăng ký tài khoản; toàn bộ tài khoản nhân sự do Quản trị HTTT cấp qua UC-005). Mỗi UC dùng bảng 14 trường (`Trường thông tin | Nội dung chi tiết`). Tài liệu tổng quan định nghĩa ACT/BR. **Vai trò: Nhân viên phục vụ, Quản lý, Nhân viên marketing, Quản trị HTTT, Bếp (KDS).**

## UC-002: Đăng nhập hệ thống

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-002 |
| Use Case Name | Đăng nhập hệ thống |
| Version / Status | v2.0 — Đã đồng bộ với Frontend |
| Priority | Cao |
| Primary Actor | ACT-02–ACT-06 (Nhân viên phục vụ, Quản lý, Nhân viên marketing, Quản trị HTTT, Bếp (KDS)) |
| Secondary Actors | Không có |
| Brief Description | Nhân sự xác thực bằng email/SĐT và mật khẩu để bắt đầu phiên có thời hạn, nhận hồ sơ, chi nhánh và quyền Bitmask RBAC. |
| Trigger | Nhân sự yêu cầu đăng nhập vào cổng điều hành. |
| Preconditions | Tài khoản nhân sự đã được Quản trị HTTT cấp qua UC-005 và đang ở trạng thái ACTIVE. |
| Postconditions (Success) | Thành công: cấp phiên cookie HttpOnly/Secure/SameSite có thời hạn. Thất bại: không cấp phiên mới. |
| Basic Flow | 1. Nhân sự nhập email/SĐT và mật khẩu.<br>2. Hệ thống tìm tài khoản, đối chiếu mật khẩu với giá trị băm và kiểm tra trạng thái ACTIVE.<br>3. Hệ thống cấp phiên có danh tính, vai trò, chi nhánh, thời hạn; bảo vệ xác thực phiên.<br>4. Hệ thống trả thông tin phiên để điều hướng đúng phân hệ được cấp quyền. |
| Alternative Flows | 1a — Dùng SĐT thay email: xác định tài khoản theo SĐT chuẩn hóa VN, tiếp tục bước 2. |
| Exception Flows | 2a — Không tìm thấy tài khoản, bị khóa hoặc mật khẩu sai: trả thông báo thất bại chung, không cấp phiên. |
| Business Rules (BR) | BR-002, BR-003 |

![UC-002 Hoạt động](../public/05-activities/01-user-service/uc-002-login.png)

![UC-002 Trình tự](../public/06-sequences/01-user-service/uc-002-login.png)

## UC-003: Đăng xuất phiên

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-003 |
| Use Case Name | Đăng xuất phiên |
| Version / Status | v2.0 — Đã đồng bộ với Frontend |
| Priority | Cao |
| Primary Actor | ACT-02–ACT-06 (Nhân viên phục vụ, Quản lý, Nhân viên marketing, Quản trị HTTT, Bếp (KDS)) |
| Secondary Actors | Không có |
| Brief Description | Nhân sự kết thúc phiên làm việc hiện tại; hệ thống thu hồi xác thực phiên và xóa cookie phiên trên trình duyệt. |
| Trigger | Nhân sự chọn đăng xuất ca trực từ menu Avatar. |
| Preconditions | Có phiên hoặc dấu vết phiên cần kết thúc. |
| Postconditions (Success) | Phiên hiện tại không dùng lại được; phiên khác không bị ảnh hưởng. |
| Basic Flow | 1. Nhân sự yêu cầu đăng xuất phiên hiện tại.<br>2. Hệ thống thu hồi hiệu lực phiên qua `revoked_at`.<br>3. Hệ thống xóa cookie xác thực trên trình duyệt, đưa về cổng công khai. |
| Alternative Flows | 2a — Phiên đã hết hạn hoặc không còn dấu vết: xóa dấu vết còn lại, trả kết quả kết thúc phiên (idempotent). |
| Exception Flows | 2a — Không thể ghi nhận thu hồi: thông báo chưa bảo đảm phiên bị vô hiệu hóa, thử lại theo idempotency. |
| Business Rules (BR) | BR-003 |

![UC-003 Hoạt động](../public/05-activities/01-user-service/uc-003-logout.png)

![UC-003 Trình tự](../public/06-sequences/01-user-service/uc-003-logout.png)

## UC-004: Xem hồ sơ cá nhân

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-004 |
| Use Case Name | Xem hồ sơ cá nhân |
| Version / Status | v2.0 — Đã đồng bộ với Frontend |
| Priority | Trung bình |
| Primary Actor | ACT-02–ACT-06 (Nhân viên phục vụ, Quản lý, Nhân viên marketing, Quản trị HTTT, Bếp (KDS)) |
| Secondary Actors | Không có |
| Brief Description | Nhân sự đang đăng nhập xem thông tin tài khoản, vai trò và chi nhánh trực thuộc của chính mình (chỉ đọc qua `GET /api/v1/users/me`). |
| Trigger | Nhân sự mở menu Avatar trên thanh điều hướng. |
| Preconditions | Có phiên hợp lệ và tài khoản còn tồn tại. |
| Postconditions (Success) | Đọc: trả đúng thông tin hồ sơ hiện tại, không thay đổi dữ liệu hoặc quyền. |
| Basic Flow | 1. Nhân sự mở menu Avatar hoặc gọi tải thông tin tài khoản hiện tại.<br>2. Hệ thống kiểm tra phiên cookie hợp lệ (`GET /api/v1/users/me`).<br>3. Hệ thống trả họ tên, vai trò, chi nhánh và trạng thái tài khoản để hiển thị. |
| Alternative Flows | Không có (Frontend không cung cấp chức năng tự sửa hồ sơ cá nhân). |
| Exception Flows | 2a — Thiếu/sai/hết hạn xác thực hoặc tài khoản không còn tồn tại: trả `401 Unauthorized`, không trả hồ sơ. |
| Business Rules (BR) | BR-003, BR-004 |

![UC-004 Hoạt động](../public/05-activities/01-user-service/uc-004-profile.png)

![UC-004 Trình tự](../public/06-sequences/01-user-service/uc-004-profile.png)

## UC-005: Quản trị tài khoản người dùng

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-005 |
| Use Case Name | Quản trị tài khoản nhân sự |
| Version / Status | v2.0 — Đã đồng bộ với Frontend |
| Priority | Cao |
| Primary Actor | ACT-05 (Quản trị HTTT) |
| Secondary Actors | ACT-15 (Email Service) |
| Brief Description | Quản trị HTTT tạo tài khoản nhân sự mới (kèm phát sự kiện gửi email onboarding), cập nhật thông tin, khóa/mở khóa hoặc xóa mềm tài khoản; bảo vệ chống tự xóa hoặc xóa Quản trị HTTT cuối cùng. |
| Trigger | Quản trị HTTT thao tác trên màn hình Quản lý nhân sự. |
| Preconditions | Quản trị HTTT đã xác thực, có quyền quản trị tài khoản (Bitmask 8-bit). |
| Postconditions (Success) | Thay đổi tài khoản được lưu, truy vết, gửi email onboarding (khi tạo mới) và thu hồi phiên (khi khóa/xóa mềm). |
| Basic Flow | 1. Quản trị HTTT nhập họ tên, email, SĐT, vai trò và chi nhánh cho nhân sự mới.<br>2. Hệ thống kiểm tra quyền, định danh duy nhất và hợp lệ dữ liệu.<br>3. Hệ thống tạo tài khoản, gán vai trò/bitmask và lưu `event_outbox`.<br>4. Email Service (`ACT-15`) nhận sự kiện qua Message Broker để gửi email thông tin đăng nhập cho nhân sự.<br>5. Hệ thống trả danh sách tài khoản cập nhật. |
| Alternative Flows | 1a — Điều chỉnh/khóa tài khoản có sẵn: kiểm tra quyền, cập nhật thông tin hoặc thu hồi toàn bộ phiên nếu chuyển `SUSPENDED`.<br>1b — Xóa tài khoản nhân viên (`DELETE`): kiểm tra điều kiện chặn tự xóa chính mình và chặn xóa Quản trị HTTT cuối cùng; thực hiện xóa mềm (`is_deleted = true`), thu hồi toàn bộ phiên và giữ nguyên lịch sử audit. |
| Exception Flows | 2a — Không đủ quyền hoặc vi phạm ràng buộc (tự xóa, xóa Quản trị HTTT cuối cùng): từ chối (`403` / `409 Conflict`).<br>2b — Email/SĐT trùng: từ chối `409 Conflict`, email lowercase, SĐT chuẩn hóa VN (BR-001). |
| Business Rules (BR) | BR-001, BR-002, BR-004, BR-017 |

![UC-005 Hoạt động](../public/05-activities/01-user-service/uc-005-admin-users.png)

![UC-005 Trình tự](../public/06-sequences/01-user-service/uc-005-admin-users.png)

## UC-006: Phân quyền người dùng

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-006 |
| Use Case Name | Phân quyền người dùng |
| Version / Status | v2.0 — Đã đồng bộ với Frontend |
| Priority | Cao |
| Primary Actor | ACT-05 (Quản trị HTTT) |
| Secondary Actors | Không có |
| Brief Description | Quản trị HTTT gán/thu hồi vai trò công việc (theo RBAC Bitmask 8-bit) cho tài khoản nhân sự trong phạm vi cho phép; thay đổi truy vết và có hiệu lực lên phiên. |
| Trigger | Cần gán hoặc thu hồi vai trò công việc cho nhân sự. |
| Preconditions | Quản trị HTTT được phép phân quyền; tài khoản đích và vai trò tồn tại. |
| Postconditions (Success) | Vai trò và bitmask được cập nhật có kiểm soát, truy vết; hiệu lực trên phiên hiện có được xác định. |
| Basic Flow | 1. Quản trị HTTT chọn tài khoản và vai trò đề nghị.<br>2. Hệ thống kiểm tra thẩm quyền quản trị và tính hợp lệ của vai trò trong bảng `user_role`.<br>3. Hệ thống lưu vai trò, `role_bitmask` mới và ghi lịch sử thay đổi.<br>4. Hệ thống trả kết quả phân quyền và đồng bộ phiên. |
| Alternative Flows | 1a — Thu hồi vai trò: bỏ vai trò hiện tại, kiểm tra thẩm quyền, ghi lịch sử và thu hồi/cập nhật hiệu lực phiên hiện có ngay. |
| Exception Flows | 2a — Tự nâng quyền trái thẩm quyền hoặc gán vai trò ngoài phạm vi: từ chối, giữ nguyên vai trò. |
| Business Rules (BR) | BR-004 |

![UC-006 Hoạt động](../public/05-activities/01-user-service/uc-006-assign-permissions.png)

![UC-006 Trình tự](../public/06-sequences/01-user-service/uc-006-assign-permissions.png)
