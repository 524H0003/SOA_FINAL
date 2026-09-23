# UC-16: Quản lý quyền & vai trò (Manage Roles)

## 1. Mô tả chung
| Thuộc tính | Giá trị |
|------------|---------|
| **Mã Use Case** | UC-16 |
| **Tên Use Case** | Quản lý quyền & vai trò |
| **Actor chính** | Quản trị viên (Admin) |
| **Actor thứ cấp** | Auth Service, User Service |
| **Mức độ** | User Goal |
| **Trạng thái** | Hoàn thiện |

## 2. Tóm tắt
Cho phép Admin quản lý hệ thống phân quyền: tạo/sửa/xóa vai trò (roles), gán quyền (permissions) cho vai trò, gán vai trò cho người dùng, quản lý hierarchy vai trò (inheritance).

## 3. Điều kiện tiên quyết
- Actor có quyền Admin
- Auth Service, User Service hoạt động
- Có ít nhất 1 user trong hệ thống

## 4. Điều kiện sau
- Roles, permissions, user-role assignments cập nhật chính xác
- Thay đổi có hiệu lực ngay lập tức (token refresh required)
- Audit log ghi nhận mọi thay đổi

## 5. Luồng sự kiện chính
| Bước | Actor | Hệ thống |
|------|-------|----------|
| 1 | Admin truy cập Role Management | |
| 2 | | Load danh sách roles, permissions, users |
| 3 | Admin chọn hành động: Tạo role / Sửa role / Xóa role / Gán role cho user / Cấu hình permissions | |
| 4a | **Tạo role**: Nhập name, description, parent_role (inheritance), chọn permissions | |
| 4b | **Sửa role**: Cập nhật description, parent, permissions | |
| 4c | **Xóa role**: Chỉ cho xóa nếu không user nào đang gán, không phải system role | |
| 4d | **Gán role cho user**: Chọn user(s), chọn role(s), effective_date, expiry_date (optional) | |
| 4e | **Cấu hình permissions**: CRUD permissions, gán cho role | |
| 5 | | Validate: role name unique, permission exists, no circular inheritance |
| 6 | | Persist |
| 7 | | Invalidate user sessions (force token refresh) |
| 8 | | Publish event "RolesUpdated" |
| 9 | | Trả về kết quả |

## 6. Luồng thay thế
### 6.1 Role Hierarchy (Inheritance)
- Hệ thống hỗ trợ role inheritance: Admin > Manager > Staff > Customer
- Child role kế thừa tất cả permissions của parent
- Có thể override/deny specific permissions

### 6.2 Permission Management
- Permission format: `resource:action` (ví dụ: `orders:read`, `menu:write`, `inventory:delete`)
- Resource: orders, menu, inventory, tables, users, roles, reports, settings, payments
- Action: create, read, update, delete, approve, export
- Wildcard: `orders:*`, `*:read`

### 6.3 User Role Assignment
- User có thể có multiple roles
- Effective permissions = union của tất cả roles
- Support temporary role (expiry_date)
- Support future role (effective_date)

### 6.4 System Roles (Không thể xóa/sửa name)
- SUPER_ADMIN: full access
- ADMIN: quản trị hệ thống, không có SUPER_ADMIN
- MANAGER: quản lý nhánh, menu, kho, nhân viên
- STAFF: phục vụ, đặt món, thanh toán, bàn
- KITCHEN: nấu, cập nhật trạng thái, lấy nguyên liệu
- CUSTOMER: xem menu, đặt món, thanh toán, theo dõi đơn

## 7. Luồng ngoại lệ
### 7.1 Circular inheritance
- Admin set parent_role tạo vòng lặp
- Hệ thống detect, chặn, trả về lỗi

### 7.2 Xóa role đang được dùng
- Role có user assigned hoặc là parent của role khác
- Chặn xóa, hiển thị danh sách user/role liên quan

### 7.3 Permission thay đổi ảnh hưởng token hiện tại
- User đang login có token cũ
- Token vẫn valid cho đến hết hạn (15-30p)
- Refresh token sẽ lấy permissions mới

## 8. Quy tắc nghiệp vụ
| Mã | Quy tắc |
|----|---------|
| BR-01 | Role name unique, format: UPPER_SNAKE_CASE |
| BR-02 | Permission format: `resource:action` |
| BR-03 | Inheritance depth tối đa 5 levels |
| BR-04 | System roles: không đổi name, không xóa |
| BR-05 | User phải có ít nhất 1 role |
| BR-06 | Mặc định user mới: CUSTOMER role |
| BR-07 | Admin không thể gán SUPER_ADMIN cho user khác |
| BR-08 | Session invalidation: force refresh sau 5 phút hoặc logout |

## 9. Dữ liệu liên quan
### Input
- Role: name, description, parent_role_id, permissions[]
- UserRoleAssignment: user_id, role_id, effective_date, expiry_date, assigned_by
- Permission: name, resource, action, description

### Output
- role_id / assignment_id
- Updated role/assignment
- Affected user_ids (for session invalidation)

## 10. Giao diện liên quan
- Trang quản lý vai trò (/admin/roles)
- Ma trận quyền (Permission Matrix)
- Form tạo/sửa role (permission tree picker)
- Gán role cho user (multi-select)
- Audit log thay đổi phân quyền

## 11. Yêu cầu phi chức năng
| Yêu cầu | Chi tiết |
|---------|----------|
| **Bảo mật** | Chỉ Admin truy cập, audit log đầy đủ |
| **Hiệu năng** | Load permission matrix < 1s |
| **Real-time** | Permission change -> token refresh notification |

## 12. Use Case liên quan
- **Related**: UC-01 Đăng nhập (token chứa permissions), tất cả UC khác (authorization)

## 13. Lịch sử thay đổi
| Phiên bản | Ngày | Người tạo | Mô tả |
|-----------|------|-----------|-------|
| 1.0 | 2026-09-22 | System Analyst | Tạo mới |