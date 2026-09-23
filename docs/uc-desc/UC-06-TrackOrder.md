# UC-06: Theo dõi trạng thái đơn (Track Order)

## 1. Mô tả chung
| Thuộc tính | Giá trị |
|------------|---------|
| **Mã Use Case** | UC-06 |
| **Tên Use Case** | Theo dõi trạng thái đơn |
| **Actor chính** | Khách hàng (Customer), Nhân viên (Staff) |
| **Actor thứ cấp** | Order Service, Kitchen |
| **Mức độ** | User Goal |
| **Trạng thái** | Hoàn thiện |

## 2. Tóm tắt
Cho phép khách hàng và nhân viên theo dõi tiến trình đơn hàng theo thời gian thực: từ PENDING -> CONFIRMED -> PREPARING -> READY_TO_SERVE -> SERVED. Hiển thị thời gian ước tính, món đã xong/món đang nấu.

## 3. Điều kiện tiên quyết
- Đơn hàng đã được tạo (UC-03)
- Actor có quyền xem đơn hàng (chủ đơn hoặc nhân viên)
- Order Service và real-time channel (WebSocket/SSE) hoạt động

## 4. Điều kiện sau
- Actor xem được trạng thái hiện tại của đơn
- Xem được lịch sử trạng thái (timeline)
- Xem được chi tiết từng món (item-level status)
- Nhận cập nhật real-time khi trạng thái thay đổi

## 5. Luồng sự kiện chính
| Bước | Actor | Hệ thống |
|------|-------|----------|
| 1 | Actor mở trang theo dõi đơn (từ order_id hoặc QR code) | |
| 2 | | Gọi API lấy chi tiết đơn hàng + item statuses |
| 3 | | Thiết lập kết nối real-time (WebSocket/SSE) cho order_id |
| 4 | | Trả về: order_info, overall_status, items[], timeline[], estimated_time |
| 5 | Actor xem trạng thái tổng quan, timeline, chi tiết món | |
| 6 | | Khi có sự kiện status change: push update real-time |
| 7 | | Cập nhật UI: progress bar, item status badges, estimated time |

## 6. Luồng thay thế
### 6.1 Khách hàng theo dõi qua QR code tại bàn
- Quét QR -> Tự động load đơn hàng của bàn đó
- Không cần đăng nhập

### 6.2 Nhân viên theo dõi nhiều đơn (Kitchen Display / POS)
- Xem danh sách đơn theo trạng thái
- Filter: PENDING, CONFIRMED, PREPARING, READY_TO_SERVE
- Real-time updates cho tất cả đơn

### 6.3 Xem chi tiết món (Item-level tracking)
- Mở rộng đơn hàng -> Xem từng món
- Trạng thái món: PENDING -> COOKING -> READY
- Thời gian bắt đầu nấu, thời gian hoàn thành từng món

## 7. Luồng ngoại lệ
### 7.1 Mất kết nối real-time
- Hệ thống tự động reconnect (exponential backoff)
- Khi reconnect: fetch full state lại
- Hiển thị indicator "Đang kết nối lại..."

### 7.2 Đơn hàng không tồn tại / không có quyền
- Trả về 404 hoặc 403
- Chuyển hướng về trang chủ / danh sách đơn

### 7.3 Estimated time thay đổi
- Kitchen cập nhật workload -> recalculate estimated time
- Push update mới

## 8. Quy tắc nghiệp vụ
| Mã | Quy tắc |
|----|---------|
| BR-01 | Trạng thái đơn: PENDING -> CONFIRMED -> PREPARING -> READY_TO_SERVE -> SERVED |
| BR-02 | Trạng thái món: PENDING -> COOKING -> READY |
| BR-03 | Overall status = max(item statuses) theo thứ tự ưu tiên |
| BR-04 | Estimated time: cập nhật mỗi khi item status thay đổi |
| BR-05 | Timeline: ghi log mọi thay đổi status (status, timestamp, actor) |
| BR-06 | Real-time: WebSocket cho web, SSE cho mobile, polling fallback |

## 9. Dữ liệu liên quan
### Input
- order_id (required)
- table_id (optional, cho QR code)

### Output
- order: id, table_id, customer_name, created_at, overall_status
- items[]: id, name, quantity, variant, status, started_at, completed_at, notes
- timeline[]: status, timestamp, actor_name, note
- estimated_ready_time (ISO timestamp)
- connection_info: websocket_url, token

## 10. Giao diện liên quan
- Trang theo dõi đơn hàng (/orders/:id/track)
- Kitchen Display System (KDS)
- POS màn hình nhân viên
- QR code tại bàn

## 11. Yêu cầu phi chức năng
| Yêu cầu | Chi tiết |
|---------|----------|
| **Real-time** | Latency < 200ms từ server đến client |
| **Hiệu năng** | Hỗ trợ 10,000+ concurrent connections |
| **Khả dụng** | 99.9% uptime cho real-time service |
| **Fallback** | Polling 5s nếu WebSocket fail |

## 12. Use Case liên quan
- **Related**: UC-03 Đặt món, UC-13 Cập nhật trạng thái đơn, UC-16 Quy trình bếp

## 13. Lịch sử thay đổi
| Phiên bản | Ngày | Người tạo | Mô tả |
|-----------|------|-----------|-------|
| 1.0 | 2026-09-22 | System Analyst | Tạo mới |