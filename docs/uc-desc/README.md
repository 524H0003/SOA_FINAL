# Use Case Descriptions Index

## Tổng quan
Thư mục này chứa mô tả chi tiết (Use Case Descriptions) cho 17 use case của Hệ thống Quản lý Nhà hàng, tương ứng với Use Case Diagram và Activity Diagrams.

## Danh sách Use Cases

| Mã | Tên Use Case | Actor chính | File |
|----|--------------|-------------|------|
| **UC-01** | Đăng nhập / Đăng xuất | Người dùng (User) | [UC-01-Authentication.md](UC-01-Authentication.md) |
| **UC-02** | Xem thực đơn | Khách hàng (Customer) | [UC-02-BrowseMenu.md](UC-02-BrowseMenu.md) |
| **UC-03** | Đặt món | Khách hàng, Nhân viên | [UC-03-PlaceOrder.md](UC-03-PlaceOrder.md) |
| **UC-04** | Chỉnh sửa đơn hàng | Khách hàng, Nhân viên | [UC-04-EditOrder.md](UC-04-EditOrder.md) |
| **UC-05** | Hủy đơn hàng | Khách hàng, Nhân viên, Quản lý | [UC-05-CancelOrder.md](UC-05-CancelOrder.md) |
| **UC-06** | Theo dõi trạng thái đơn | Khách hàng, Nhân viên | [UC-06-TrackOrder.md](UC-06-TrackOrder.md) |
| **UC-07** | Thanh toán | Khách hàng, Nhân viên | [UC-07-Payment.md](UC-07-Payment.md) |
| **UC-08** | Quản lý bàn ăn | Nhân viên, Quản lý | [UC-08-ManageTables.md](UC-08-ManageTables.md) |
| **UC-09** | Quản lý thực đơn | Quản lý, Quản trị viên | [UC-09-ManageMenu.md](UC-09-ManageMenu.md) |
| **UC-10** | Quản lý nguyên liệu | Quản lý, Quản trị viên | [UC-10-ManageInventory.md](UC-10-ManageInventory.md) |
| **UC-11** | Đặt hàng nguyên liệu | Quản lý | [UC-11-OrderSupplies.md](UC-11-OrderSupplies.md) |
| **UC-12** | Nhập kho | Quản lý, Nhân viên kho | [UC-12-ReceiveStock.md](UC-12-ReceiveStock.md) |
| **UC-13** | Cập nhật trạng thái đơn hàng | Bếp, Nhân viên phục vụ | [UC-13-UpdateOrderStatus.md](UC-13-UpdateOrderStatus.md) |
| **UC-14** | Lấy nguyên liệu theo đơn hàng | Bếp | [UC-14-PickIngredients.md](UC-14-PickIngredients.md) |
| **UC-15** | Cập nhật đơn hàng với nguồn nguyên liệu | Hệ thống (System) | [UC-15-RecordIngredientSource.md](UC-15-RecordIngredientSource.md) |
| **UC-16** | Quản lý quyền & vai trò | Quản trị viên | [UC-16-ManageRoles.md](UC-16-ManageRoles.md) |
| **UC-17** | Quy trình bếp | Bếp, Nhân viên phục vụ | [UC-17-KitchenWorkflow.md](UC-17-KitchenWorkflow.md) |

## Phân nhóm theo Package (từ Use Case Diagram)

### Dịch vụ Khách hàng & Gọi món
- UC-02: Xem thực đơn
- UC-03: Đặt món
- UC-04: Chỉnh sửa đơn hàng
- UC-05: Hủy đơn hàng
- UC-06: Theo dõi trạng thái đơn

### Tài khoản & Phân quyền
- UC-01: Đăng nhập / Đăng xuất
- UC-16: Quản lý quyền & vai trò

### Vận hành & Thanh toán
- UC-07: Thanh toán
- UC-08: Quản lý bàn ăn
- UC-09: Quản lý thực đơn

### Quản lý Kho
- UC-10: Quản lý nguyên liệu
- UC-11: Đặt hàng nguyên liệu
- UC-12: Nhập kho

### Xử lý Đơn hàng
- UC-13: Cập nhật trạng thái đơn hàng
- UC-14: Lấy nguyên liệu theo đơn hàng
- UC-15: Cập nhật đơn hàng với nguồn nguyên liệu
- UC-17: Quy trình bếp

## Quan hệ Use Case (từ Diagram)

| Quan hệ | Từ | Đến | Loại |
|---------|-----|-----|------|
| Extend | UC-03 Đặt món | UC-02 Xem thực đơn | <<extend>> |
| Include | UC-14 Lấy nguyên liệu | UC-15 Cập nhật nguồn NL | <<include>> |

## Cấu trúc mỗi Use Case Description

Mỗi file tuân theo template chuẩn:
1. **Mô tả chung** - Mã, tên, actor, mức độ, trạng thái
2. **Tóm tắt** - Mục đích chính
3. **Điều kiện tiên quyết** - Preconditions
4. **Điều kiện sau** - Postconditions
5. **Luồng sự kiện chính** - Main flow (bảng Actor - Hệ thống)
6. **Luồng thay thế** - Alternative flows
7. **Luồng ngoại lệ** - Exception flows
8. **Quy tắc nghiệp vụ** - Business rules (BR-xx)
9. **Dữ liệu liên quan** - Input/Output
10. **Giao diện liên quan** - UI references
11. **Yêu cầu phi chức năng** - Non-functional requirements
12. **Use Case liên quan** - Relationships
13. **Lịch sử thay đổi** - Version history

## Liên kết tài liệu liên quan
- [Use Case Diagram](../use-case-diagram.puml)
- [Activity Diagrams](../activity-diagrams/)
- [ERD](../erd.md)

## Lịch sử
| Phiên bản | Ngày | Người tạo | Mô tả |
|-----------|------|-----------|-------|
| 1.0 | 2026-09-22 | System Analyst | Tạo mới 17 use case descriptions |