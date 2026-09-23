# UC-04: Chỉnh sửa đơn hàng (Edit Order)

## 1. Mô tả chung
| Thuộc tính | Giá trị |
|------------|---------|
| **Mã Use Case** | UC-04 |
| **Tên Use Case** | Chỉnh sửa đơn hàng |
| **Actor chính** | Khách hàng (Customer), Nhân viên (Staff) |
| **Actor thứ cấp** | Order Service, Restaurant Service |
| **Mức độ** | User Goal |
| **Trạng thái** | Hoàn thiện |

## 2. Tóm tắt
Cho phép thay đổi đơn hàng đã đặt: thêm món, bớt món, thay đổi số lượng, sửa ghi chú. Chỉ cho phép khi đơn hàng ở trạng thái PENDING hoặc CONFIRMED (chưa bắt đầu nấu).

## 3. Điều kiện tiên quyết
- Đơn hàng tồn tại và ở trạng thái PENDING hoặc CONFIRMED
- Actor có quyền truy cập đơn hàng (chủ đơn hoặc nhân viên)
- Đơn hàng chưa chuyển sang PREPARING

## 4. Điều kiện sau
- Đơn hàng được cập nhật với thay đổi
- Tổng tiền được tính toán lại
- Snapshot món mới được lưu
- Lịch sử thay đổi được ghi log
- Thông báo gửi đến bếp nếu có thay đổi món

## 5. Luồng sự kiện chính
| Bước | Actor | Hệ thống |
|------|-------|----------|
| 1 | Actor chọn đơn hàng, nhấn "Chỉnh sửa" | |
| 2 | | Kiểm tra trạng thái đơn: phải là PENDING hoặc CONFIRMED |
| 3 | | Kiểm tra quyền truy cập |
| 4 | | Trả về chi tiết đơn hàng hiện tại |
| 5 | Actor thực hiện thay đổi: thêm/bớt/sửa món, số lượng, ghi chú | |
| 6 | | Validate các món mới (availability, price) |
| 7 | | Tính toán lại tổng tiền |
| 8 | | Cập nhật order items, totals |
| 9 | | Ghi log thay đổi (OrderEditHistory) |
| 10 | | Trả về đơn hàng đã cập nhật |
| 11 | | Gửi sự kiện "OrderUpdated" đến Kitchen |

## 6. Luồng thay thế
### 6.1 Thêm món mới
- Actor chọn món từ menu -> Thêm vào đơn
- Validate món available
- Tạo order item mới với snapshot giá hiện tại

### 6.2 Xóa món
- Actor chọn món -> Xóa
- Nếu đơn hàng không còn món nào: chuyển sang UC-05 Hủy đơn

### 6.3 Thay đổi số lượng
- Actor sửa quantity
- Validate quantity > 0 và <= max_per_order (50)

### 6.4 Sửa ghi chú / biến thể
- Actor sửa notes, variant, modifiers
- Cập nhật order item

## 7. Luồng ngoại lệ
### 7.1 Đơn hàng không thể chỉnh sửa
- Trạng thái = PREPARING, READY_TO_SERVE, SERVED, PAID, CANCELLED
- Trả về lỗi: "Đơn hàng đang được xử lý, không thể chỉnh sửa"

### 7.2 Món thêm không còn sẵn
- Validate thất bại tại bước 6
- Trả về danh sách món không khả dụng
- Giữ nguyên đơn hàng cũ

### 7.3 Xung đột đồng thời
- Hai actor chỉnh sửa cùng lúc
- Optimistic locking: version check
- Thất bại: "Đơn hàng vừa được cập nhật, vui lòng tải lại"

## 8. Quy tắc nghiệp vụ
| Mã | Quy tắc |
|----|---------|
| BR-01 | Chỉ chỉnh sửa khi status IN (PENDING, CONFIRMED) |
| BR-02 | Giá món mới: dùng giá hiện tại (không dùng giá cũ) |
| BR-03 | Giá món cũ đã đặt: giữ nguyên (snapshot) |
| BR-04 | Service charge, VAT tính lại trên tổng mới |
| BR-05 | Promotion code: validate lại cho tổng mới |
| BR-06 | Giới hạn số lần chỉnh sửa: tối đa 3 lần/đơn (tùy config) |
| BR-07 | Thời gian cho phép chỉnh sửa: trước khi bếp xác nhận bắt đầu nấu |

## 9. Dữ liệu liên quan
### Input
- order_id
- changes: added_items[], removed_item_ids[], updated_items[]
- editor_id (customer_id hoặc staff_id)

### Output
- Updated order với items, totals mới
- Edit history entry
- Danh sách món thất bại (nếu có)

## 10. Giao diện liên quan
- Trang chi tiết đơn hàng
- Modal chỉnh sửa đơn
- Danh sách món để thêm

## 11. Yêu cầu phi chức năng
| Yêu cầu | Chi tiết |
|---------|----------|
| **Hiệu năng** | Cập nhật < 500ms |
| **Độ tin cậy** | Transactional, rollback nếu lỗi |
| **Real-time** | Notify Kitchen < 500ms |

## 12. Use Case liên quan
- **Related**: UC-03 Đặt món, UC-05 Hủy đơn, UC-13 Cập nhật trạng thái đơn

## 13. Lịch sử thay đổi
| Phiên bản | Ngày | Người tạo | Mô tả |
|-----------|------|-----------|-------|
| 1.0 | 2026-09-22 | System Analyst | Tạo mới |