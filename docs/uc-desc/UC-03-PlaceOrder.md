# UC-03: Đặt món (Place Order)

## 1. Mô tả chung
| Thuộc tính | Giá trị |
|------------|---------|
| **Mã Use Case** | UC-03 |
| **Tên Use Case** | Đặt món |
| **Actor chính** | Khách hàng (Customer), Nhân viên (Staff) |
| **Actor thứ cấp** | Order Service, Restaurant Service, Inventory Service |
| **Mức độ** | User Goal |
| **Trạng thái** | Hoàn thiện |

## 2. Tóm tắt
Cho phép khách hàng hoặc nhân viên tạo đơn hàng mới từ các món đã chọn. Hệ thống kiểm tra tính khả dụng của món, tính toán tổng tiền, tạo snapshot đơn hàng với trạng thái PENDING.

## 3. Điều kiện tiên quyết
- Khách hàng đã xem thực đơn (UC-02) và chọn món
- Các món được chọn đều có trạng thái ACTIVE và có sẵn
- Nếu là khách hàng: đã quét QR code hoặc chọn bàn (có table_id)
- Nếu là nhân viên: đã chọn bàn cho khách

## 4. Điều kiện sau
- Đơn hàng được tạo với trạng thái PENDING
- Snapshot món ăn (giá, tên, biến thể) được lưu tại thời điểm đặt
- Tổng tiền được tính toán chính xác
- Trạng thái ban đầu được ghi log
- Thông báo gửi đến bếp (Kitchen)

## 5. Luồng sự kiện chính
| Bước | Actor | Hệ thống |
|------|-------|----------|
| 1 | Actor gửi danh sách món: [{menu_item_id, quantity, variant_id, notes, modifiers[]}] | |
| 2 | | Gọi Order Service: Validate order |
| 3 | | Gọi Restaurant Service: Kiểm tra menu availability (món còn ACTIVE, variant còn bán) |
| 4 | | Nếu hợp lệ: Tạo order snapshot (lưu giá, tên, variant tại thời điểm đặt) |
| 5 | | Tính toán tổng tiền: subtotal + tax + service_charge - discount |
| 6 | | Tạo đơn hàng với status = PENDING |
| 7 | | Ghi log trạng thái ban đầu (OrderStatusHistory) |
| 8 | | Trả về order_id, order_snapshot, totals, estimated_time |
| 9 | | Gửi sự kiện "NewOrder" đến Kitchen (WebSocket/Message Queue) |

## 6. Luồng thay thế
### 6.1 Đặt món bởi nhân viên (Staff)
- Nhân viên chọn bàn -> Chọn món cho khách -> Xác nhận
- Hệ thống gán staff_id vào order
- Có thể áp dụng giảm giá nhân viên (nếu có chính sách)

### 6.2 Món có biến thể (variants) và tùy chọn (modifiers)
- Món có size (S/M/L), topping thêm, độ cay...
- Hệ thống validate variant_id tồn tại và active
- Tính giá thêm cho modifiers

### 6.3 Ghi chú đặc biệt (Special requests)
- Khách hàng yêu cầu: "Ít cay", "Không hành", "Dị ứng hải sản"
- Lưu vào field `notes` của order item
- Hiển thị rõ ràng cho bếp

### 6.4 Đặt món thêm cho đơn hàng hiện có
- Xem UC-04 Chỉnh sửa đơn hàng

## 7. Luồng ngoại lệ
### 7.1 Món không còn sẵn
- Tại bước 3: Restaurant Service trả về món không available
- Hệ thống reject order, trả về danh sách món không khả dụng
- Actor chọn món khác hoặc hủy

### 7.2 Lỗi tính toán giá
- Nếu price snapshot không khớp với menu hiện tại
- Log warning nhưng vẫn dùng giá snapshot (bảo vệ quyền khách)

### 7.3 Lỗi kết nối Kitchen
- Đơn hàng vẫn tạo thành công
- Hệ thống retry gửi thông báo đến bếp
- Alert nhân viên nếu không gửi được sau 3 lần

## 8. Quy tắc nghiệp vụ
| Mã | Quy tắc |
|----|---------|
| BR-01 | Snapshot giá: Giá tại thời điểm đặt không thay đổi sau khi order created |
| BR-02 | Tối thiểu 1 món mỗi đơn hàng |
| BR-03 | Tối đa 50 món/item mỗi đơn hàng |
| BR-04 | Service charge: 5-10% (cấu hình bởi Manager) |
| BR-05 | VAT: 8-10% (theo quy định pháp luật) |
| BR-06 | Ưu tiên: Order từ Staff có priority cao hơn Customer (nếu cấu hình) |
| BR-07 | Estimated time: Tính dựa trên số món + workload bếp hiện tại |

## 9. Dữ liệu liên quan
### Input
- table_id (required)
- items[]: menu_item_id, quantity, variant_id, modifiers[], notes
- customer_id (optional, nếu khách hàng đăng nhập)
- staff_id (optional, nếu nhân viên đặt)
- promotion_code (optional)

### Output
- order_id (UUID)
- order_snapshot: items với price, name, variant snapshot
- totals: subtotal, tax, service_charge, discount, total
- status: PENDING
- estimated_preparation_time (minutes)
- created_at

## 10. Giao diện liên quan
- Trang giỏ hàng / Cart
- Modal xác nhận đặt món
- Trang theo dõi đơn hàng (chuyển hướng sau khi đặt)
- POS màn hình nhân viên

## 11. Yêu cầu phi chức năng
| Yêu cầu | Chi tiết |
|---------|----------|
| **Hiệu năng** | Tạo đơn < 1s |
| **Độ tin cậy** | Transactional: tất cả thành công hoặc rollback hoàn toàn |
| **Real-time** | Thông báo đến bếp < 500ms |
| **Khả mở rộng** | Order Service stateless, horizontal scaling |

## 12. Use Case liên quan
- **Extend**: UC-02 Xem thực đơn (<<extend>>)
- **Include**: Không có
- **Related**: UC-04 Chỉnh sửa đơn, UC-05 Hủy đơn, UC-06 Theo dõi đơn, UC-13 Cập nhật trạng thái đơn

## 13. Lịch sử thay đổi
| Phiên bản | Ngày | Người tạo | Mô tả |
|-----------|------|-----------|-------|
| 1.0 | 2026-09-22 | System Analyst | Tạo mới |