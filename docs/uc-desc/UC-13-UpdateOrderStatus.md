# UC-13: Cập nhật trạng thái đơn hàng (Update Order Status)

## 1. Mô tả chung
| Thuộc tính | Giá trị |
|------------|---------|
| **Mã Use Case** | UC-13 |
| **Tên Use Case** | Cập nhật trạng thái đơn hàng |
| **Actor chính** | Bếp (Kitchen), Nhân viên phục vụ (Staff) |
| **Actor thứ cấp** | Order Service, Kitchen Service, Table Service |
| **Mức độ** | User Goal |
| **Trạng thái** | Hoàn thiện |

## 2. Tóm tắt
Cho phép bếp và nhân viên cập nhật trạng thái đơn hàng theo quy trình: PENDING -> CONFIRMED -> PREPARING -> READY_TO_SERVE -> SERVED. Cập nhật có thể ở cấp độ đơn hàng (overall) hoặc cấp độ món (item-level).

## 3. Điều kiện tiên quyết
- Đơn hàng tồn tại và ở trạng thái cho phép chuyển tiếp
- Actor có quyền: Kitchen cập nhật PREPARING/READY, Staff cập nhật SERVED
- Order Service, Kitchen Service hoạt động

## 4. Điều kiện sau
- Trạng thái đơn hàng/món được cập nhật
- Timeline ghi log thay đổi
- Real-time push đến client (UC-06 Track Order)
- Nếu READY_TO_SERVE: notify Staff phục vụ
- Nếu SERVED: trigger thanh toán (UC-07) hoặc giải phóng bàn

## 5. Luồng sự kiện chính
| Bước | Actor | Hệ thống |
|------|-------|----------|
| 1 | Actor mở Kitchen Display (KDS) hoặc POS | |
| 2 | | Load đơn hàng theo trạng thái: CONFIRMED, PREPARING |
| 3 | Actor chọn đơn/món, nhấn nút trạng thái tiếp theo | |
| 4 | | Validate transition: current_status -> new_status hợp lệ |
| 5 | | Cập nhật order_status hoặc item_status |
| 6 | | Ghi OrderStatusHistory: order_id, item_id(nullable), from_status, to_status, actor_id, timestamp |
| 7 | | Tính toán lại overall_status (max của item statuses) |
| 8 | | Push real-time event "OrderStatusChanged" |
| 9 | | Nếu READY_TO_SERVE: notify Staff (sound, vibration, badge) |
| 10 | | Trả về xác nhận |

## 6. Luồng thay thế
### 6.1 Cấp độ món (Item-level) - Kitchen
- Bếp thấy danh sách món của đơn
- Món xong -> nhấn "Done" -> item_status = READY
- Khi tất cả món READY -> overall = READY_TO_SERVE (tự động hoặc bếp nhấn "Order Ready")

### 6.2 Cấp độ đơn (Order-level) - Staff
- Staff thấy đơn READY_TO_SERVE
- Phục vụ xong -> nhấn "Served" -> overall = SERVED
- Tự động set tất cả item = SERVED

### 6.3 Confirm đơn mới (Staff/Manager)
- Đơn PENDING -> Staff/Manager nhấn "Confirm" -> CONFIRMED
- Bắt đầu tính estimated time
- Notify Kitchen

### 6.4 Hoãn / Tạm dừng (Pause)
- Kitchen nhấn "Pause" trên món/đơn
- Status = ON_HOLD (sub-status)
- Nhập lý do: "Hết nguyên liệu", "Chờ thiết bị", "Khác"
- Resume -> quay lại status trước

## 7. Luồng ngoại lệ
### 7.1 Chuyển trạng thái không hợp lệ
- Ví dụ: PENDING -> READY_TO_SERVE (bỏ qua CONFIRMED, PREPARING)
- Hệ thống chặn, trả về lỗi: "Invalid status transition"

### 7.2 Xung đột đồng thời
- Kitchen và Staff cập nhật cùng lúc
- Optimistic locking (version)
- Thất bại: reload và thử lại

### 7.3 Mất kết nối real-time
- Cập nhật thành công local
- Queue event, retry push khi reconnect

## 8. Quy tắc nghiệp vụ
| Mã | Quy tắc |
|----|---------|
| BR-01 | Valid transitions: PENDING->CONFIRMED->PREPARING->READY_TO_SERVE->SERVED |
| BR-02 | CANCELLED có thể từ: PENDING, CONFIRMED, PREPARING, READY_TO_SERVE |
| BR-03 | ON_HOLD: sub-status, không thay đổi overall_status |
| BR-04 | Overall status = highest priority item status (PENDING<CONFIRMED<PREPARING<COOKING<READY<SERVED) |
| BR-05 | Item status: PENDING -> COOKING -> READY -> SERVED |
| BR-06 | Chỉ Kitchen cập nhật COOKING/READY; chỉ Staff cập nhật SERVED |
| BR-07 | Estimated time: cập nhật khi vào PREPARING, recalc khi item READY |
| BR-08 | Auto READY_TO_SERVE: khi tất cả items = READY (config: auto/manual) |

## 9. Dữ liệu liên quan
### Input
- order_id
- item_id (optional, cho item-level)
- new_status
- actor_id
- note (optional, cho ON_HOLD, CANCELLED)

### Output
- Updated order/item status
- StatusHistory entry
- Real-time event payload
- Updated estimated_time

## 10. Giao diện liên quan
- Kitchen Display System (KDS) - touch screen
- POS màn hình Staff
- Mobile app cho Staff
- Trang theo dõi đơn (UC-06) - real-time updates

## 11. Yêu cầu phi chức năng
| Yêu cầu | Chi tiết |
|---------|----------|
| **Real-time** | Push status < 200ms |
| **Hiệu năng** | KDS hỗ trợ 100+ đơn đồng thời |
| **Độ tin cậy** | Offline mode: cache local, sync khi online |

## 12. Use Case liên quan
- **Related**: UC-03 Đặt món, UC-06 Theo dõi đơn, UC-14 Lấy nguyên liệu, UC-16 Quy trình bếp, UC-07 Thanh toán

## 13. Lịch sử thay đổi
| Phiên bản | Ngày | Người tạo | Mô tả |
|-----------|------|-----------|-------|
| 1.0 | 2026-09-22 | System Analyst | Tạo mới |