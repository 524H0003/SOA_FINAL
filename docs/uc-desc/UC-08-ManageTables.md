# UC-08: Quản lý bàn ăn (Manage Tables)

## 1. Mô tả chung
| Thuộc tính | Giá trị |
|------------|---------|
| **Mã Use Case** | UC-08 |
| **Tên Use Case** | Quản lý bàn ăn |
| **Actor chính** | Nhân viên (Staff), Quản lý (Manager) |
| **Actor thứ cấp** | Restaurant Service, Table Service |
| **Mức độ** | User Goal |
| **Trạng thái** | Hoàn thiện |

## 2. Tóm tắt
Cho phép nhân viên và quản lý quản lý trạng thái bàn ăn: xem sơ đồ bàn, gán bàn cho khách, chuyển bàn, gộp bàn, tách bàn, dọn dẹp bàn, cập nhật trạng thái (TRỐNG, CÓ NGƯỜI, ĐẶT TRƯỚC, BẢO TRÌ).

## 3. Điều kiện tiên quyết
- Hệ thống có dữ liệu bàn ăn (table layout, zones)
- Restaurant Service hoạt động
- Actor có quyền Staff trở lên

## 4. Điều kiện sau
- Trạng thái bàn được cập nhật chính xác
- Sơ đồ bàn hiển thị real-time
- Lịch sử sử dụng bàn được ghi log

## 5. Luồng sự kiện chính
| Bước | Actor | Hệ thống |
|------|-------|----------|
| 1 | Actor mở màn hình quản lý bàn (POS/Manager dashboard) | |
| 2 | | Load sơ đồ bàn: zones, tables, current status, current_order_id |
| 3 | Actor thực hiện hành động: Gán bàn, Chuyển bàn, Gộp bàn, Tách bàn, Đặt trước, Bảo trì, Dọn dẹp | |
| 4 | | Validate hành động (ví dụ: bàn đích phải TRỐNG khi chuyển/gộp) |
| 5 | | Cập nhật table status, order_id, zone_id |
| 6 | | Ghi log TableHistory: action, from_table, to_table, actor, timestamp |
| 7 | | Push real-time update đến tất cả client (WebSocket) |
| 8 | | Trả về kết quả thành công |

## 6. Luồng thay thế
### 6.1 Gán bàn cho khách mới (Walk-in)
- Staff chọn bàn TRỐNG -> "Nhận khách"
- Hệ thống: status = OCCUPIED, tạo order mới (PENDING), gán table_id
- In bill tạm / mở order trên POS

### 6.2 Chuyển bàn (Move table)
- Staff chọn bàn đang OCCUPIED -> "Chuyển bàn" -> Chọn bàn TRỐNG đích
- Hệ thống: chuyển order_id sang bàn mới, bàn cũ = TRỐNG, bàn mới = OCCUPIED
- Ghi log chuyển bàn

### 6.3 Gộp bàn (Merge tables)
- Staff chọn 2+ bàn (ít nhất 1 bàn OCCUPIED) -> "Gộp bàn"
- Chọn bàn chính (giữ order), các bàn phụ chuyển order sang bàn chính
- Bàn phụ = TRỐNG, bàn chính = OCCUPIED
- Gộp bill nếu cần

### 6.4 Tách bàn (Split table)
- Staff chọn bàn OCCUPIED có nhiều khách -> "Tách bàn"
- Chọn món/khách chuyển sang bàn TRỐNG khác
- Tạo order mới cho bàn tách, chuyển các item sang
- Cả 2 bàn = OCCUPIED

### 6.5 Đặt bàn trước (Reservation)
- Staff/Manager chọn bàn TRỐNG -> "Đặt trước"
- Nhập: tên khách, SĐT, thời gian, số người, ghi chú
- Status = RESERVED, hold đến giờ + grace period (15p)
- Hết giờ không đến -> tự động TRỐNG

### 6.6 Bảo trì bàn (Maintenance)
- Manager chọn bàn -> "Bảo trì"
- Status = MAINTENANCE, không cho đặt/gán
- Nhập lý do, dự kiến hoàn thành

### 6.7 Dọn dẹp bàn (Clean/Reset)
- Sau khi khách thanh toán (PAID)
- Staff nhấn "Dọn xong" -> Status = TRỐNG
- Tự động trigger khi order PAID (config)

## 7. Luồng ngoại lệ
### 7.1 Chuyển/gộp bàn thất bại
- Bàn đích không TRỐNG
- Order đang PREPARING (không cho chuyển khi bếp đang nấu - config)
- Trả về lỗi, giữ nguyên

### 7.2 Reservation conflict
- Bàn đã được đặt trước trùng giờ
- Hệ thống cảnh báo, cho phép override (Manager)

## 8. Quy tắc nghiệp vụ
| Mã | Quy tắc |
|----|---------|
| BR-01 | Trạng thái bàn: AVAILABLE, OCCUPIED, RESERVED, MAINTENANCE, CLEANING |
| BR-02 | Mỗi bàn chỉ gán 1 order active tại một thời điểm |
| BR-03 | Grace period reservation: 15 phút (config) |
| BR-04 | Tự động chuyển RESERVED -> AVAILABLE sau grace period |
| BR-05 | Tự động chuyển OCCUPIED -> CLEANING sau khi PAID (config) |
| BR-06 | Zone: quản lý theo khu vực (Tầng 1, Tầng 2, Sân vườn, VIP) |
| BR-07 | Sức chứa bàn: dùng cho reservation, gộp bàn |

## 9. Dữ liệu liên quan
### Input
- action: ASSIGN, MOVE, MERGE, SPLIT, RESERVE, MAINTENANCE, CLEAN
- table_id, target_table_id[], order_id
- reservation_info: customer_name, phone, time, party_size, notes

### Output
- Updated table(s): id, status, order_id, zone_id, reservation_info
- TableHistory entry
- Real-time event

## 10. Giao diện liên quan
- Sơ đồ bàn (Floor plan) - drag drop
- Danh sách bàn (List view)
- Modal gán/chuyển/gộp/tách bàn
- Form đặt bàn trước
- Kitchen Display / POS

## 11. Yêu cầu phi chức năng
| Yêu cầu | Chi tiết |
|---------|----------|
| **Real-time** | Cập nhật sơ đồ < 200ms tất cả client |
| **Hiệu năng** | Hỗ trợ 500+ bàn, 50+ concurrent staff |
| **UX** | Drag-drop trực quan, color-coded status |

## 12. Use Case liên quan
- **Related**: UC-03 Đặt món, UC-05 Hủy đơn, UC-07 Thanh toán, UC-06 Theo dõi đơn

## 13. Lịch sử thay đổi
| Phiên bản | Ngày | Người tạo | Mô tả |
|-----------|------|-----------|-------|
| 1.0 | 2026-09-22 | System Analyst | Tạo mới |