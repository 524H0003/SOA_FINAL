# Đặc tả Use Case — User Service

[Tổng quan](../USE_CASE.md) · [Chỉ mục](README.md)

**Sơ đồ trạng thái:** [Vòng đời tài khoản người dùng](../diagrams/07-architecture/state-machines/user-state.puml)

![Vòng đời tài khoản người dùng](../public/07-architecture/state-machines/user-state.png)

Phạm vi: `UC-001`–`UC-005` (`UC-006` đã lược bỏ). Hệ thống tập trung quản lý xác thực cho nhân sự nhà hàng:
- **Khách hàng (`CUSTOMER`)**: Gọi món trực tiếp bằng phiên bàn QR ẩn danh tại bàn (`UC-011`–`UC-017`), không yêu cầu đăng ký tài khoản.
- **Nhân sự nhà hàng (Staff)**: Toàn bộ tài khoản do Quản trị Hệ thống cấp qua `UC-004` (không tự đăng ký).

Mỗi UC dùng bảng 14 trường (`Trường thông tin | Nội dung chi tiết`). Tài liệu tổng quan định nghĩa ACT, SYS và BR. Phân quyền dùng RBAC Bitmask 16-bit qua bảng tra cứu `user_role(role_name, role_bitmask)`.

## UC-001: Đăng nhập hệ thống

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-001 |
| Use Case Name | Đăng nhập hệ thống |
| Version / Status | v3.0 — Đã chốt |
| Priority | Cao |
| Primary Actor | ACT-02–ACT-06 (Nhân viên phục vụ, Quản lý, Nhân viên marketing, Quản trị Hệ thống, Nhân viên bếp) |
| Secondary Actors | SYS-01 (User Service) |
| Brief Description | Nhân sự xác thực bằng email hoặc SĐT cùng mật khẩu để bắt đầu phiên cookie có thời hạn, nhận thông tin hồ sơ, chi nhánh và quyền RBAC Bitmask 16-bit. |
| Trigger | Nhân sự gửi yêu cầu đăng nhập vào cổng điều hành. |
| Preconditions | Tài khoản nhân sự đã được cấp qua `UC-004` và ở trạng thái `ACTIVE`. |
| Postconditions (Success) | Cấp phiên cookie HttpOnly/Secure/SameSite có thời hạn và ghi phiên trong DB; thất bại không cấp phiên mới. |
| Basic Flow | 1. Người dùng nhập email hoặc SĐT và mật khẩu.<br>2. Hệ thống tìm tài khoản, đối chiếu mật khẩu với giá trị băm và kiểm tra trạng thái `ACTIVE`.<br>3. Hệ thống tạo phiên lưu DB, gán vai trò, `role_bitmask` 16-bit và `branch_id` (với nhân sự).<br>4. Hệ thống trả cookie phiên và thông tin điều hướng đúng phân hệ được cấp quyền. |
| Alternative Flows | 1a — Dùng SĐT thay email: hệ thống chuẩn hóa SĐT vùng VN, tìm tài khoản và tiếp tục bước 2. |
| Exception Flows | 2a — Tài khoản không tồn tại, đang bị khóa (`SUSPENDED`) hoặc sai mật khẩu: hệ thống trả `401 Unauthorized` với thông báo chung, không cấp phiên. |
| Business Rules (BR) | BR-002, BR-003, BR-004 |

![UC-001 Hoạt động](../public/05-activities/01-user-service/uc-001-login.png)

![UC-001 Trình tự](../public/06-sequences/01-user-service/uc-001-login.png)

## UC-002: Đăng xuất phiên

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-002 |
| Use Case Name | Đăng xuất phiên |
| Version / Status | v3.0 — Đã chốt |
| Priority | Cao |
| Primary Actor | ACT-02–ACT-06 (Nhân viên phục vụ, Quản lý, Nhân viên marketing, Quản trị Hệ thống, Nhân viên bếp) |
| Secondary Actors | SYS-01 (User Service) |
| Brief Description | Người dùng kết thúc phiên làm việc hiện tại; hệ thống thu hồi hiệu lực phiên trong DB và xóa cookie trên trình duyệt. |
| Trigger | Người dùng chọn đăng xuất từ menu tài khoản. |
| Preconditions | Tồn tại phiên hoặc cookie phiên cần kết thúc. |
| Postconditions (Success) | Phiên hiện tại được đánh dấu `revoked_at` và không tái sử dụng được; các phiên độc lập khác không bị ảnh hưởng. |
| Basic Flow | 1. Người dùng gửi yêu cầu đăng xuất phiên hiện tại.<br>2. Hệ thống ghi `revoked_at` cho phiên hiện tại trong bảng `sessions`.<br>3. Hệ thống xóa cookie xác thực trên trình duyệt và chuyển về trang công khai. |
| Alternative Flows | 2a — Phiên đã hết hạn hoặc đã thu hồi: hệ thống xóa cookie còn lại và trả kết quả thành công (idempotent). |
| Exception Flows | 2b — Lỗi ghi DB khi thu hồi phiên: hệ thống trả lỗi để người dùng thử lại theo cơ chế idempotent. |
| Business Rules (BR) | BR-003 |

![UC-002 Hoạt động](../public/05-activities/01-user-service/uc-002-logout.png)

![UC-002 Trình tự](../public/06-sequences/01-user-service/uc-002-logout.png)

## UC-003: Quản lý hồ sơ cá nhân

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-003 |
| Use Case Name | Quản lý hồ sơ cá nhân |
| Version / Status | v3.0 — Đã chốt |
| Priority | Trung bình |
| Primary Actor | ACT-02–ACT-06 (Nhân viên phục vụ, Quản lý, Nhân viên marketing, Quản trị Hệ thống, Nhân viên bếp) |
| Secondary Actors | SYS-01 (User Service) |
| Brief Description | Nhân sự đang đăng nhập xem thông tin hồ sơ tài khoản của chính mình (chỉ đọc). |
| Trigger | Người dùng mở hồ sơ cá nhân hoặc gửi yêu cầu cập nhật hồ sơ. |
| Preconditions | Phiên cookie hợp lệ, có quyền `USER_READ` và tài khoản đang tồn tại. |
| Postconditions (Success) | Đọc trả hồ sơ chính xác; ghi (chỉ khách hàng) cập nhật họ tên, SĐT và ngày sinh mà không thay đổi vai trò, chi nhánh hay trạng thái. |
| Basic Flow | 1. Người dùng gửi yêu cầu đọc hồ sơ cá nhân (`GET /api/v1/users/me`).<br>2. Hệ thống xác thực phiên cookie, kiểm tra `revoked_at` và sliding inactivity 5 phút.<br>3. Hệ thống trả họ tên, email, SĐT, ngày sinh, vai trò, chi nhánh (với nhân sự) và trạng thái.<br>4. Khách hàng gửi yêu cầu cập nhật họ tên, SĐT, ngày sinh (`PUT /api/v1/users/me`).<br>5. Hệ thống xác minh vai trò `CUSTOMER`, kiểm tra trùng SĐT, cập nhật DB và trả hồ sơ mới. |
| Alternative Flows | 4a — Người dùng thuộc nhóm nhân sự: chỉ xem hồ sơ, không thực hiện bước cập nhật. |
| Exception Flows | 2a — Phiên hết hạn, đã thu hồi hoặc không hợp lệ: hệ thống trả `401 Unauthorized`.<br>5a — Nhân sự gọi `PUT /api/v1/users/me`: hệ thống từ chối `403 Forbidden`.<br>5b — SĐT đã tồn tại ở tài khoản khác: hệ thống trả `409 Conflict`. |
| Business Rules (BR) | BR-001, BR-003, BR-004 |

![UC-003 Hoạt động](../public/05-activities/01-user-service/uc-003-profile.png)

![UC-003 Trình tự](../public/06-sequences/01-user-service/uc-003-profile.png)

## UC-004: Quản trị tài khoản nhân sự

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-004 |
| Use Case Name | Quản trị tài khoản nhân sự |
| Version / Status | v3.0 — Đã chốt |
| Priority | Cao |
| Primary Actor | ACT-05 (Quản trị Hệ thống) |
| Secondary Actors | SYS-01 (User Service) |
| Brief Description | Quản trị Hệ thống tạo tài khoản nhân sự mới gắn chi nhánh, cập nhật thông tin, khóa/mở khóa hoặc xóa mềm tài khoản nhân sự; hệ thống chặn tự xóa chính mình và chặn xóa Quản trị Hệ thống cuối cùng. |
| Trigger | Quản trị Hệ thống thao tác trên màn hình quản trị nhân sự. |
| Preconditions | Quản trị Hệ thống đã đăng nhập và có quyền `USER_WRITE` trong RBAC Bitmask 16-bit. |
| Postconditions (Success) | Tài khoản nhân sự được lưu kèm audit; thao tác khóa hoặc xóa mềm thu hồi toàn bộ phiên đang hoạt động của nhân sự đích. |
| Basic Flow | 1. Quản trị Hệ thống nhập họ tên, email, SĐT, mật khẩu khởi tạo (tối thiểu 8 ký tự), vai trò và chi nhánh.<br>2. Hệ thống kiểm tra quyền `USER_WRITE`, chuẩn hóa email/SĐT và kiểm tra trùng định danh.<br>3. Hệ thống băm mật khẩu, tạo tài khoản nhân sự gắn `role_name` và `branch_id`, ghi lịch sử audit.<br>4. Hệ thống trả thông tin tài khoản mới tạo (không trả mật khẩu hay giá trị băm). |
| Alternative Flows | 1a — Cập nhật thông tin hoặc khóa/mở khóa (`PATCH /api/v1/admin/users/{userId}`): hệ thống kiểm tra quyền, cập nhật dữ liệu và thu hồi toàn bộ phiên khi chuyển `SUSPENDED`.<br>1b — Xóa mềm tài khoản (`DELETE /api/v1/admin/users/{userId}`): hệ thống kiểm tra điều kiện chặn tự xóa và chặn xóa `IT_ADMIN` cuối cùng, đánh dấu `is_deleted = true`, thu hồi toàn bộ phiên và ghi audit. |
| Exception Flows | 2a — Thiếu quyền `USER_WRITE`, tự xóa chính mình hoặc xóa `IT_ADMIN` cuối cùng: trả `403 Forbidden` hoặc `409 Conflict`.<br>2b — Email/SĐT trùng tài khoản khác hoặc mật khẩu < 8 ký tự: trả `409 Conflict` hoặc `422 Unprocessable Entity`. |
| Business Rules (BR) | BR-001, BR-002, BR-003, BR-004, BR-017 |

![UC-004 Hoạt động](../public/05-activities/01-user-service/uc-004-admin-users.png)

![UC-004 Trình tự](../public/06-sequences/01-user-service/uc-004-admin-users.png)

## UC-005: Phân quyền người dùng

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-005 |
| Use Case Name | Phân quyền người dùng |
| Version / Status | v3.0 — Đã chốt |
| Priority | Cao |
| Primary Actor | ACT-05 (Quản trị Hệ thống) |
| Secondary Actors | SYS-01 (User Service) |
| Brief Description | Quản trị Hệ thống gán hoặc thu hồi vai trò công việc và quyền theo RBAC Bitmask 16-bit cho tài khoản nhân sự; thay đổi được ghi audit và áp dụng ngay lên phiên hiện có. |
| Trigger | Quản trị Hệ thống cần gán hoặc điều chỉnh vai trò của nhân sự. |
| Preconditions | Quản trị Hệ thống có quyền `USER_WRITE`; tài khoản nhân sự đích và vai trò trong bảng `user_role` đều tồn tại. |
| Postconditions (Success) | `users.role_name` và `role_bitmask` 16-bit được cập nhật có audit; phiên đang hoạt động phản ánh quyền mới ngay lập tức. |
| Basic Flow | 1. Quản trị Hệ thống tra cứu danh mục quyền 16-bit (`GET /api/v1/admin/permissions/catalog`) và chọn tài khoản, vai trò đề nghị.<br>2. Hệ thống kiểm tra quyền `USER_WRITE`, xác minh vai trò hợp lệ trong `user_role` và chặn tự nâng quyền hoặc hạ quyền `IT_ADMIN` cuối cùng.<br>3. Hệ thống cập nhật vai trò, ghi lịch sử audit và đồng bộ hiệu lực lên các phiên hiện hành.<br>4. Hệ thống trả kết quả phân quyền mới. |
| Alternative Flows | 1a — Thu hồi quyền: hệ thống cập nhật vai trò/quyền tối thiểu hợp lệ, ghi audit và vô hiệu hoặc cập nhật phiên hiện hành ngay. |
| Exception Flows | 2a — Tự nâng quyền trái thẩm quyền, hạ quyền `IT_ADMIN` cuối cùng hoặc vai trò không tồn tại: trả `403`/`409`/`404` và giữ nguyên vai trò cũ. |
| Business Rules (BR) | BR-003, BR-004 |

![UC-005 Hoạt động](../public/05-activities/01-user-service/uc-005-assign-permissions.png)

![UC-005 Trình tự](../public/06-sequences/01-user-service/uc-005-assign-permissions.png)

> **Ghi chú phạm vi (`UC-006` đã lược bỏ):** Hệ thống áp dụng mô hình gọi món trực tiếp qua mã QR phiên bàn ẩn danh (`qr_token`), không yêu cầu khách hàng đăng ký hay đăng nhập tài khoản. Vì vậy `UC-006: Đăng ký tài khoản khách hàng` được lược bỏ khỏi phạm vi hệ thống; giữ nguyên mã số các Use Case từ `UC-007` trở đi để bảo toàn tham chiếu.
