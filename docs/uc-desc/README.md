# Use Case Descriptions Index

## Tổng quan
Thư mục này chứa mô tả chi tiết (Use Case Descriptions) cho 17 use case của Hệ thống Quản lý Nhà hàng, tương ứng với Use Case Diagram và Activity Diagrams. Tất cả use case được viết theo format bảng Markdown chuẩn với 11 trường thông tin bắt buộc.

## Danh sách Use Cases

| Mã | Tên Use Case | Actor chính | File |
|----|--------------|-------------|------|
| **UC-AUTH-01** | Đăng nhập / Đăng xuất hệ thống | Người dùng (User) | [UC-01-Authentication.md](UC-01-Authentication.md) |
| **UC-CUST-02** | Xem thực đơn & Danh mục món ăn | Khách hàng (Customer) | [UC-02-BrowseMenu.md](UC-02-BrowseMenu.md) |
| **UC-CUST-03** | Đặt món mới từ thực đơn | Khách hàng, Nhân viên | [UC-03-PlaceOrder.md](UC-03-PlaceOrder.md) |
| **UC-CUST-04** | Chỉnh sửa đơn hàng đã đặt | Khách hàng, Nhân viên | [UC-04-EditOrder.md](UC-04-EditOrder.md) |
| **UC-CUST-05** | Hủy đơn hàng đã đặt | Khách hàng, Nhân viên, Quản lý | [UC-05-CancelOrder.md](UC-05-CancelOrder.md) |
| **UC-CUST-06** | Theo dõi tiến độ đơn hàng theo thời gian thực | Khách hàng, Nhân viên | [UC-06-TrackOrder.md](UC-06-TrackOrder.md) |
| **UC-CUST-07** | Thanh toán đơn hàng | Khách hàng, Nhân viên | [UC-07-Payment.md](UC-07-Payment.md) |
| **UC-OP-08** | Quản lý trạng thái bàn ăn | Nhân viên, Quản lý | [UC-08-ManageTables.md](UC-08-ManageTables.md) |
| **UC-OP-09** | Quản lý thực đơn & Danh mục món ăn | Quản lý, Quản trị viên | [UC-09-ManageMenu.md](UC-09-ManageMenu.md) |
| **UC-OP-10** | Quản lý nguyên liệu & Kho | Quản lý, Quản trị viên | [UC-10-ManageInventory.md](UC-10-ManageInventory.md) |
| **UC-OP-11** | Đặt hàng nguyên liệu từ nhà cung cấp | Quản lý | [UC-11-OrderSupplies.md](UC-11-OrderSupplies.md) |
| **UC-OP-12** | Nhập kho nguyên liệu từ nhà cung cấp | Quản lý, Nhân viên kho | [UC-12-ReceiveStock.md](UC-12-ReceiveStock.md) |
| **UC-OP-13** | Cập nhật trạng thái đơn hàng theo quy trình | Bếp, Nhân viên phục vụ | [UC-13-UpdateOrderStatus.md](UC-13-UpdateOrderStatus.md) |
| **UC-OP-14** | Lấy nguyên liệu cho đơn hàng | Bếp | [UC-14-PickIngredients.md](UC-14-PickIngredients.md) |
| **UC-SYS-15** | Ghi nhận nguồn gốc nguyên liệu cho đơn hàng | Hệ thống (System) | [UC-15-RecordIngredientSource.md](UC-15-RecordIngredientSource.md) |
| **UC-ADM-16** | Quản lý quyền & vai trò người dùng | Quản trị viên | [UC-16-ManageRoles.md](UC-16-ManageRoles.md) |
| **UC-OP-17** | Quản lý quy trình sản xuất tại bếp | Bếp, Nhân viên phục vụ | [UC-17-KitchenWorkflow.md](UC-17-KitchenWorkflow.md) |

## Phân nhóm theo Package (từ Use Case Diagram)

### Dịch vụ Khách hàng & Gọi món
- UC-CUST-02: Xem thực đơn & Danh mục món ăn
- UC-CUST-03: Đặt món mới từ thực đơn
- UC-CUST-04: Chỉnh sửa đơn hàng đã đặt
- UC-CUST-05: Hủy đơn hàng đã đặt
- UC-CUST-06: Theo dõi tiến độ đơn hàng theo thời gian thực

### Tài khoản & Phân quyền
- UC-AUTH-01: Đăng nhập / Đăng xuất hệ thống
- UC-ADM-16: Quản lý quyền & vai trò người dùng

### Vận hành & Thanh toán
- UC-CUST-07: Thanh toán đơn hàng
- UC-OP-08: Quản lý trạng thái bàn ăn
- UC-OP-09: Quản lý thực đơn & Danh mục món ăn

### Quản lý Kho
- UC-OP-10: Quản lý nguyên liệu & Kho
- UC-OP-11: Đặt hàng nguyên liệu từ nhà cung cấp
- UC-OP-12: Nhập kho nguyên liệu từ nhà cung cấp

### Xử lý Đơn hàng
- UC-OP-13: Cập nhật trạng thái đơn hàng theo quy trình
- UC-OP-14: Lấy nguyên liệu cho đơn hàng
- UC-SYS-15: Ghi nhận nguồn gốc nguyên liệu cho đơn hàng
- UC-OP-17: Quản lý quy trình sản xuất tại bếp

## Quan hệ Use Case (từ Diagram)

| Quan hệ | Từ | Đến | Loại |
|---------|-----|-----|------|
| Extend | UC-CUST-03 Đặt món | UC-CUST-02 Xem thực đơn | <<extend>> |
| Include | UC-OP-14 Lấy nguyên liệu | UC-SYS-15 Ghi nhận nguồn NL | <<include>> |

## Cấu trúc mỗi Use Case Description

Mỗi file tuân theo template chuẩn với 11 trường thông tin bắt buộc:

1. **Mã Use Case (Use Case ID)**: Mã chuẩn (VD: UC-AUTH-01, UC-CUST-02)
2. **Tên Use Case (Use Case Name)**: Đặt theo định dạng [Động từ + Danh từ]
3. **Tác nhân chính (Primary Actor)**: Người dùng hoặc hệ thống kích hoạt
4. **Tác nhân phụ (Secondary Actor)**: Hệ thống bên thứ 3, Admin, v.v. (nếu có)
5. **Mô tả ngắn (Description)**: Tóm tắt mục đích chính
6. **Điều kiện kích hoạt (Trigger)**: Sự kiện khiến Use Case bắt đầu
7. **Điều kiện tiên quyết (Pre-conditions)**: Trạng thái bắt buộc của hệ thống trước khi bắt đầu
8. **Điều kiện sau khi hoàn thành (Post-conditions)**: Trạng thái hệ thống sau khi thực hiện thành công
9. **Luồng chính (Main Flow / Happy Path)**: Đánh số các bước tương tác qua lại giữa Actor và System
10. **Luồng rẽ nhánh & Ngoại lệ (Alternative & Exception Flows)**: Đánh số liên kết với luồng chính
11. **Quy tắc nghiệp vụ (Business Rules)**: Ràng buộc dữ liệu, Validation, giới hạn

## Naming Convention

| Prefix | Mô tả | Ví dụ |
|--------|-------|-------|
| UC-AUTH- | Authentication & Authorization | UC-AUTH-01 |
| UC-CUST- | Customer-facing features | UC-CUST-02, UC-CUST-03 |
| UC-OP- | Operations/Staff features | UC-OP-08, UC-OP-09 |
| UC-ADM- | Admin/Management features | UC-ADM-16 |
| UC-SYS- | System-level/Internal features | UC-SYS-15 |

## Liên kết tài liệu liên quan
- [Use Case Diagram](../use-case-diagram.puml)
- [Activity Diagrams](../activity-diagrams/)
- [ERD](../erd.md)

## Lịch sử
| Phiên bản | Ngày | Người tạo | Mô tả |
|-----------|------|-----------|-------|
| 1.0 | 2026-09-23 | Senior Business Analyst | Tạo mới 17 use case descriptions theo format bảng chuẩn |