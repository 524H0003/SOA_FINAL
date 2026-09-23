# UC-17: Quy trình bếp (Kitchen Workflow)

## 1. Mô tả chung
| Thuộc tính | Giá trị |
|------------|---------|
| **Mã Use Case** | UC-17 |
| **Tên Use Case** | Quy trình bếp |
| **Actor chính** | Bếp (Kitchen), Nhân viên phục vụ (Staff) |
| **Actor thứ cấp** | Order Service, Kitchen Service, Table Service |
| **Mức độ** | User Goal |
| **Trạng thái** | Hoàn thiện |

## 2. Tóm tắt
Quản lý toàn bộ quy trình sản xuất tại bếp: từ nhận đơn hàng mới, chuẩn bị từng món, cập nhật trạng thái món (COOKING -> READY), đến khi đơn hàng sẵn sàng phục vụ (READY_TO_SERVE) và nhân viên phục vụ nhận đơn (SERVED).

## 3. Điều kiện tiên quyết
- Đơn hàng ở trạng thái CONFIRMED (đã xác nhận)
- Kitchen Display System (KDS) hoạt động
- Bếp có nhân lực sẵn sàng

## 4. Điều kiện sau
- Tất cả món trong đơn được nấu xong
- Đơn hàng chuyển trạng thái READY_TO_SERVE -> SERVED
- Thời gian thực tế nấu từng món được ghi nhận
- Hiệu suất bếp được đo lường

## 5. Luồng sự kiện chính
| Bước | Actor | Hệ thống |
|------|-------|----------|
| 1 | | Order Service gửi sự kiện "NewOrder" đến Kitchen Service |
| 2 | | Kitchen Service hiển thị đơn mới trên KDS (màn hình bếp) |
| 3 | Bếp (Kitchen) | Nhận đơn, xem chi tiết món, ưu tiên |
| 4 | Bếp | Nhấn "Bắt đầu" trên đơn -> Order status = PREPARING |
| 5 | Bếp | Chọn món đầu tiên -> Nhấn "Nấu" -> Item status = COOKING |
| 6 | Bếp | Nấu món, khi xong nhấn "Xong" -> Item status = READY |
| 7 | | Lặp lại bước 5-6 cho các món còn lại |
| 8 | | Khi tất cả món = READY: Order status = READY_TO_SERVE (tự động hoặc bếp nhấn "Sẵn sàng") |
| 9 | | Kitchen Service notify Staff: "Đơn hàng sẵn sàng phục vụ" (âm thanh, vibration, badge) |
| 10 | Staff (Nhân viên phục vụ) | Nhận đơn, mang ra bàn |
| 11 | Staff | Nhấn "Đã phục vụ" -> Order status = SERVED |
| 12 | | Trigger thanh toán (UC-07) hoặc giải phóng bàn (UC-08) |

## 6. Luồng thay thế
### 6.1 Ưu tiên đơn hàng (Priority)
- Đơn VIP / đặt trước / khách chờ lâu -> hiển thị lên đầu, màu sắc khác
- Bếp có thể sắp xếp thứ tự nấu (drag-drop trên KDS)

### 6.2 Chia đơn cho nhiều station (Station-based)
- Món chia theo station: Grill, Fry, Salad, Drink, Dessert
- KDS hiển thị theo station hoặc tổng hợp
- Mỗi station cập nhật món của mình
- Order READY_TO_SERVE khi tất cả station done

### 6.3 Hủy món / Hủy đơn trong lúc nấu
- Bếp nhấn "Hủy món" -> Item status = CANCELLED, nhập lý do
- Nếu tất cả món cancelled -> Order CANCELLED
- Notify Staff, Customer

### 6.4 Tạm dừng (Pause/On Hold)
- Bếp nhấn "Tạm dừng" trên món/đơn
- Status = ON_HOLD, nhập lý do: "Hết NL", "Chờ thiết bị", "Khách yêu cầu chậm"
- Resume -> tiếp tục

### 6.5 In phiếu nấu (Kitchen Ticket)
- Tự động in phiếu khi order CONFIRMED (thermal printer tại bếp)
- Phiếu chứa: order_id, table, món, số lượng, ghi chú, thời gian
- Backup nếu KDS offline

### 6.6 Gộp đơn (Batch cooking)
- Nhiều đơn cùng món -> bếp nấu chung một lần
- KDS hiển thị gộp: "Phở Bò x3 (Bàn 1, 3, 5)"
- Bếp nấu xong -> chia cho từng đơn

## 7. Luồng ngoại lệ
### 7.1 KDS offline / mất mạng
- Chuyển sang phiếu giấy (printed tickets)
- Local cache orders, sync khi online
- Manual status update khi online

### 7.2 Món bị lỗi / hỏng khi nấu
- Bếp nhấn "Làm lại" -> Item status = COOKING (reset)
- Ghi log waste, tăng thời gian

### 7.3 Staff không nhận đơn READY_TO_SERVE
- Timeout (config: 10 phút) -> Alert Manager
- Auto-escalate

## 8. Quy tắc nghiệp vụ
| Mã | Quy tắc |
|----|---------|
| BR-01 | Item status flow: PENDING -> COOKING -> READY -> SERVED |
| BR-02 | Order overall status = f(item statuses) |
| BR-03 | Estimated cook time per item: từ recipe + workload |
| BR-04 | KDS hiển thị: order_id, table, items, priority, elapsed time, special notes |
| BR-05 | Sound/visual alert cho: new order, order ready, order overdue |
| BR-06 | Cook time tracking: start khi COOKING, end khi READY |
| BR-07 | Station assignment: từ menu item config |

## 9. Dữ liệu liên quan
### Input
- Order events (NewOrder, OrderUpdated, OrderCancelled)
- Kitchen actions: start_cooking, finish_item, pause, cancel, reorder

### Output
- Item status updates (real-time)
- Order status updates
- Cook time records: item_id, started_at, completed_at, duration
- Waste records (nếu có)
- KDS display data

## 10. Giao diện liên quan
- Kitchen Display System (KDS) - màn hình cảm ứng tại bếp
- Kitchen Ticket Printer (thermal)
- Mobile app cho bếp (backup)
- Manager dashboard: Kitchen Performance (throughput, avg cook time, bottlenecks)

## 11. Yêu cầu phi chức năng
| Yêu cầu | Chi tiết |
|---------|----------|
| **Real-time** | Latency < 100ms Order Service -> KDS |
| **Độ tin cậy** | 99.99% uptime KDS, offline mode support |
| **Hiệu năng** | Hỗ trợ 200+ đơn/ngày, 20+ station đồng thời |
| **UX** | Touch-friendly, large buttons, high contrast, multi-language |

## 12. Use Case liên quan
- **Related**: UC-03 Đặt món, UC-06 Theo dõi đơn, UC-13 Cập nhật trạng thái đơn, UC-14 Lấy nguyên liệu, UC-07 Thanh toán, UC-08 Quản lý bàn

## 13. Lịch sử thay đổi
| Phiên bản | Ngày | Người tạo | Mô tả |
|-----------|------|-----------|-------|
| 1.0 | 2026-09-22 | System Analyst | Tạo mới |