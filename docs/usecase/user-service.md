# Đặc tả Use Case — User Service

[Tổng quan](../USE_CASE.md) · [Chỉ mục](README.md)

**Sơ đồ trạng thái:** [Vòng đời tài khoản người dùng](../diagrams/07-architecture/state-machines/user-state.puml)

![Vòng đời tài khoản người dùng](../public/07-architecture/state-machines/user-state.png)

Phạm vi: UC-001–UC-006. Hệ thống hỗ trợ **hai loại tài khoản**:
- **Khách hàng (Customer)**: Tự đăng ký qua UC-006, tự sửa hồ sơ qua UC-003.
- **Nhân sự nhà hàng (Staff)**: Toàn bộ tài khoản do Quản trị HTTT cấp qua UC-004 (không tự đăng ký).

Mỗi UC dùng bảng 14 trường (`Trường thông tin | Nội dung chi tiết`). Tài liệu tổng quan định nghĩa ACT/BR. **Vai trò: Khách hàng (ACT-01), Nhân viên phục vụ (ACT-02), Quản lý (ACT-03), Nhân viên marketing (ACT-04), Quản trị HTTT (ACT-05), Bếp/KDS (ACT-06).**

## UC-001: Đăng nhập hệ thống

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-001 |
| Use Case Name | Đăng nhập hệ thống |
| Version / Status | v2.1 — Cập nhật hỗ trợ khách hàng tự đăng ký |
| Priority | Cao |
| Primary Actor | ACT-01 (Khách hàng), ACT-02–ACT-06 (Nhân viên phục vụ, Quản lý, Nhân viên marketing, Quản trị HTTT, Bếp (KDS)) |
| Secondary Actors | Không có |
| Brief Description | Người dùng (khách hàng hoặc nhân sự) xác thực bằng email/SĐT và mật khẩu để bắt đầu phiên có thời hạn, nhận hồ sơ, chi nhánh (nếu là nhân sự) và quyền Bitmask RBAC. |
| Trigger | Người dùng yêu cầu đăng nhập vào cổng điều hành hoặc cổng khách hàng. |
| Preconditions | Tài khoản đã tồn tại (khách hàng: tự đăng ký qua UC-006; nhân sự: do Quản trị HTTT cấp qua UC-004) và đang ở trạng thái ACTIVE. |
| Postconditions (Success) | Thành công: cấp phiên cookie HttpOnly/Secure/SameSite có thời hạn. Thất bại: không cấp phiên mới. |
| Basic Flow | 1. Người dùng nhập email/SĐT và mật khẩu.<br>2. Hệ thống tìm tài khoản, đối chiếu mật khẩu với giá trị băm và kiểm tra trạng thái ACTIVE.<br>3. Hệ thống cấp phiên có danh tính, vai trò, chi nhánh (nếu là nhân sự), thời hạn; bảo vệ xác thực phiên.<br>4. Hệ thống trả thông tin phiên để điều hướng đúng phân hệ được cấp quyền (khách hàng → cổng đặt bàn/menu; nhân sự → cổng điều hành). |
| Alternative Flows | 1a — Dùng SĐT thay email: xác định tài khoản theo SĐT chuẩn hóa VN, tiếp tục bước 2. |
| Exception Flows | 2a — Không tìm thấy tài khoản, bị khóa hoặc mật khẩu sai: trả thông báo thất bại chung, không cấp phiên. |
| Business Rules (BR) | BR-002, BR-003 |

![UC-001 Hoạt động](../public/05-activities/01-user-service/uc-001-login.png)

![UC-001 Trình tự](../public/06-sequences/01-user-service/uc-001-login.png)

## UC-002: Đăng xuất phiên

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-002 |
| Use Case Name | Đăng xuất phiên |
| Version / Status | v2.1 — Cập nhật hỗ trợ khách hàng |
| Priority | Cao |
| Primary Actor | ACT-01 (Khách hàng), ACT-02–ACT-06 (Nhân viên phục vụ, Quản lý, Nhân viên marketing, Quản trị HTTT, Bếp (KDS)) |
| Secondary Actors | Không có |
| Brief Description | Người dùng kết thúc phiên làm việc hiện tại; hệ thống thu hồi xác thực phiên và xóa cookie phiên trên trình duyệt. |
| Trigger | Người dùng chọn đăng xuất từ menu Avatar. |
| Preconditions | Có phiên hoặc dấu vết phiên cần kết thúc. |
| Postconditions (Success) | Phiên hiện tại không dùng lại được; phiên khác không bị ảnh hưởng. |
| Basic Flow | 1. Người dùng yêu cầu đăng xuất phiên hiện tại.<br>2. Hệ thống thu hồi hiệu lực phiên qua `revoked_at`.<br>3. Hệ thống xóa cookie xác thực trên trình duyệt, đưa về cổng công khai. |
| Alternative Flows | 2a — Phiên đã hết hạn hoặc không còn dấu vết: xóa dấu vết còn lại, trả kết quả kết thúc phiên (idempotent). |
| Exception Flows | 2a — Không thể ghi nhận thu hồi: thông báo chưa bảo đảm phiên bị vô hiệu hóa, thử lại theo idempotency. |
| Business Rules (BR) | BR-003 |

![UC-002 Hoạt động](../public/05-activities/01-user-service/uc-002-logout.png)

![UC-002 Trình tự](../public/06-sequences/01-user-service/uc-002-logout.png)

## UC-003: Quản lý hồ sơ cá nhân

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-003 |
| Use Case Name | Quản lý hồ sơ cá nhân |
| Version / Status | v2.1 — Cập nhật hỗ trợ khách hàng tự sửa hồ sơ |
| Priority | Trung bình |
| Primary Actor | ACT-01 (Khách hàng), ACT-02–ACT-06 (Nhân viên phục vụ, Quản lý, Nhân viên marketing, Quản trị HTTT, Bếp (KDS)) |
| Secondary Actors | Không có |
| Brief Description | Người dùng đang đăng nhập xem và cập nhật thông tin tài khoản của chính mình. Khách hàng được sửa hồ sơ (họ tên, SĐT, ngày sinh); nhân sự chỉ được xem (không tự sửa). |
| Trigger | Người dùng mở menu Avatar trên thanh điều hướng. |
| Preconditions | Có phiên hợp lệ và tài khoản còn tồn tại. |
| Postconditions (Success) | Đọc: trả đúng thông tin hồ sơ hiện tại. Ghi (chỉ khách hàng): cập nhật họ tên, SĐT, ngày sinh; không thay đổi vai trò, chi nhánh, trạng thái. |
| Basic Flow | 1. Người dùng mở menu Avatar hoặc gọi tải thông tin tài khoản hiện tại (`GET /api/v1/users/me`).<br>2. Hệ thống kiểm tra phiên cookie hợp lệ.<br>3. Hệ thống trả họ tên, email, SĐT, ngày sinh, vai trò, chi nhánh (nếu nhân sự) và trạng thái tài khoản để hiển thị.<br>4. Nếu là khách hàng: cho phép sửa hồ sơ qua `PUT /api/v1/users/me` (họ tên, SĐT, ngày sinh).<br>5. Hệ thống kiểm tra SĐT không trùng, cập nhật và trả hồ sơ mới. |
| Alternative Flows | 4a — Nhân sự: không hiển thị nút sửa hồ sơ trên Frontend; API `PUT /api/v1/users/me` trả `403 Forbidden` nếu nhân sự gọi. |
| Exception Flows | 2a — Thiếu/sai/hết hạn xác thực hoặc tài khoản không còn tồn tại: trả `401 Unauthorized`, không trả hồ sơ.<br>4b — SĐT trùng tài khoản khác: trả `409 Conflict`.<br>4c — Nhân sự gọi API sửa: trả `403 Forbidden`. |
| Business Rules (BR) | BR-003, BR-004 |

![UC-003 Hoạt động](../public/05-activities/01-user-service/uc-003-profile.png)

![UC-003 Trình tự](../public/06-sequences/01-user-service/uc-003-profile.png)

## UC-004: Quản trị tài khoản nhân sự nhà hàng

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-004 |
| Use Case Name | Quản trị tài khoản nhân sự nhà hàng |
| Version / Status | v2.1 — Phân biệt khách hàng vs nhân sự |
| Priority | Cao |
| Primary Actor | ACT-05 (Quản trị HTTT) |
| Secondary Actors | ACT-15 (Email Service) |
| Brief Description | Quản trị HTTT tạo tài khoản **nhân sự nhà hàng** mới (kèm phát sự kiện gửi email onboarding), cập nhật thông tin, khóa/mở khóa hoặc xóa mềm tài khoản nhân sự; bảo vệ chống tự xóa hoặc xóa Quản trị HTTT cuối cùng. **Không quản trị tài khoản khách hàng** (khách hàng tự đăng ký qua UC-006). |
| Trigger | Quản trị HTTT thao tác trên màn hình Quản lý nhân sự. |
| Preconditions | Quản trị HTTT đã xác thực, có quyền quản trị tài khoản (Bitmask 8-bit). |
| Postconditions (Success) | Thay đổi tài khoản nhân sự được lưu, truy vết, gửi email onboarding (khi tạo mới) và thu hồi phiên (khi khóa/xóa mềm). |
| Basic Flow | 1. Quản trị HTTT nhập họ tên, email, SĐT, vai trò và chi nhánh cho nhân sự mới.<br>2. Hệ thống kiểm tra quyền, định danh duy nhất và hợp lệ dữ liệu.<br>3. Hệ thống tạo tài khoản nhân sự, gán vai trò/bitmask và lưu `event_outbox`.<br>4. Email Service (`ACT-15`) nhận sự kiện qua Message Broker để gửi email thông tin đăng nhập cho nhân sự.<br>5. Hệ thống trả danh sách tài khoản nhân sự cập nhật. |
| Alternative Flows | 1a — Điều chỉnh/khóa tài khoản nhân sự có sẵn: kiểm tra quyền, cập nhật thông tin hoặc thu hồi toàn bộ phiên nếu chuyển `SUSPENDED`.<br>1b — Xóa tài khoản nhân viên (`DELETE`): kiểm tra điều kiện chặn tự xóa chính mình và chặn xóa Quản trị HTTT cuối cùng; thực hiện xóa mềm (`is_deleted = true`), thu hồi toàn bộ phiên và giữ nguyên lịch sử audit. |
| Exception Flows | 2a — Không đủ quyền hoặc vi phạm ràng buộc (tự xóa, xóa Quản trị HTTT cuối cùng): từ chối (`403` / `409 Conflict`).<br>2b — Email/SĐT trùng tài khoản nhân sự khác: từ chối `409 Conflict`, email lowercase, SĐT chuẩn hóa VN (BR-001). |
| Business Rules (BR) | BR-001, BR-002, BR-004, BR-017 |

![UC-004 Hoạt động](../public/05-activities/01-user-service/uc-004-admin-users.png)

![UC-004 Trình tự](../public/06-sequences/01-user-service/uc-004-admin-users.png)

## UC-005: Phân quyền người dùng

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-005 |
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

![UC-005 Hoạt động](../public/05-activities/01-user-service/uc-005-assign-permissions.png)

![UC-005 Trình tự](../public/06-sequences/01-user-service/uc-005-assign-permissions.png)

## UC-006: Đăng ký tài khoản khách hàng

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-006 |
| Use Case Name | Đăng ký tài khoản khách hàng |
| Version / Status | v1.0 — Mới |
| Priority | Cao |
| Primary Actor | ACT-01 (Khách hàng) |
| Secondary Actors | ACT-15 (Email Service) |
| Brief Description | Khách hàng tự đăng ký tài khoản qua cổng công khai; hệ thống tạo tài khoản với vai trò CUSTOMER (bitmask mặc định), gửi email xác thực, và chuyển hướng đến đăng nhập. |
| Trigger | Khách hàng truy cập trang đăng ký và điền thông tin. |
| Preconditions | Email/SĐT chưa được đăng ký trong hệ thống. |
| Postconditions (Success) | Tài khoản khách hàng được tạo với trạng thái ACTIVE, vai trò CUSTOMER, không có chi nhánh; sự kiện onboarding được phát để Email Service gửi email chào mừng. |
| Basic Flow | 1. Khách hàng nhập email, SĐT, mật khẩu, họ tên, ngày sinh.<br>2. Hệ thống kiểm tra email/SĐT chưa tồn tại, băm mật khẩu, tạo tài khoản với role_name = 'CUSTOMER', role_bitmask = 1 (USER_READ).<br>3. Hệ thống lưu `event_outbox` cho sự kiện `CustomerRegistered` (payload: user_id, email, name).<br>4. Email Service nhận sự kiện và gửi email chào mừng/xác thực.<br>5. Hệ thống trả thông tin tài khoản vừa tạo và chuyển hướng đến trang đăng nhập. |
| Alternative Flows | 1a — Chỉ nhập email (SĐT tùy chọn): hệ thống tạo tài khoản với SĐT = null.<br>1b — Đăng ký bằng SĐT (email tùy chọn): tương tự, chuẩn hóa SĐT VN. |
| Exception Flows | 2a — Email đã tồn tại: trả `409 Conflict`, gợi ý đăng nhập.<br>2b — SĐT đã tồn tại: trả `409 Conflict`, gợi ý đăng nhập.<br>2c — Dữ liệu không hợp lệ (mật khẩu < 6 ký tự, email sai định dạng, SĐT sai định dạng VN): trả `422 Unprocessable Entity`. |
| Business Rules (BR) | BR-001, BR-002, BR-017 |

![UC-006 Hoạt động](../public/05-activities/01-user-service/uc-006-customer-register.png)

![UC-006 Trình tự](../public/06-sequences/01-user-service/uc-006-customer-register.png)
