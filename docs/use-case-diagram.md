# Use Case Diagram - Restaurant Management Microservices

```mermaid
usecase-beta
direction LR

actor Customer
actor Manager
actor Staff
actor Kitchen
actor Admin
actor Supplier

systemBoundary CustomerExperience
Login("Đăng nhập / đăng xuất")
Browse("Xem thực đơn")
PlaceOrder("Đặt món")
EditOrder("Chỉnh sửa đơn hàng")
CancelOrder("Huỷ đơn hàng")
TrackOrder("Theo dõi trạng thái đơn")
Pay("Thanh toán")
end

systemBoundary RestaurantOps
ManageTables("Quản lý bàn ăn")
ManageMenu("Quản lý menu")
ManageInventory("Quản lý nguyên liệu")
ReceiveStock("Nhập kho")
OrderSupplies("Đặt hàng nguyên liệu")
ViewReports("Xem báo cáo / thống kê")
ManageRoles("Quản lý quyền và vai trò")
end

Customer --> Login
Customer --> Browse
Customer --> PlaceOrder
Customer --> EditOrder
Customer --> CancelOrder
Customer --> TrackOrder
Customer --> Pay

Manager --> ManageTables
Manager --> ManageMenu
Manager --> ManageInventory
Manager --> ReceiveStock
Manager --> OrderSupplies
Manager --> ViewReports
Manager --> ManageRoles

Staff --> PlaceOrder
Staff --> TrackOrder
Staff --> Pay
Staff --> ManageTables

Kitchen --> TrackOrder
Kitchen --> EditOrder
Kitchen --> CancelOrder

Admin --> ManageRoles
Admin --> ViewReports

Supplier --> OrderSupplies

PlaceOrder ..> : include Browse
Pay ..> : include TrackOrder
```
