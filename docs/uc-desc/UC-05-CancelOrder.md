# UC-05: Hủy đơn hàng (Cancel Order)

## 1. Mô tả chung
| Thuộc tính | Giá trị |
|------------|---------|
| **Mã Use Case** | UC-05 |
| **Tên Use Case** | Hủy đơn hàng |
| **Actor chính** | Khách hàng (Customer), Nhân viên (Staff), Quản lý (Manager) |
| **Actor thứ cấp** | Order Service, Kitchen, Inventory Service |
| **Mức độ** | User Goal |
| **Trạng thái** | Hoàn thiện |

## 2. Tóm tắt
Cho phép hủy đơn hàng đã đặt. Tùy theo trạng thái đơn hàng và vai trò actor, quy trình hủy sẽ khác nhau: khách hàng chỉ hủy được khi PENDING/CONFIRMED; nhân viên/quản lý có thể hủy ở nhiều trạng thái hơn với lý do.

## 3. Điều kiện tiên quyết
- Đơn hàng tồn tại
- Actor có quyền hủy đơn hàng này
- Đơn hàng chưa ở trạng thái cuối (SERVED, PAID)

## 4. Điều kiện sau
- Đơn hàng chuyển trạng thái CANCELLED
- Lý do hủy được ghi log
- Nếu bếp đã chuẩn bị: thông báo bếp dừng lại
- Nếu đã trừ kho (đã pick nguyên liệu): hoàn trả kho (UC-03 Pick Ingredients reverse)
- Hoàn tiền nếu đã thanh toán (liên quan UC-07 Thanh toán)

## 5. Luồng sự kiện chính
| Bước | Actor | Hệ thống |
|------|-------|----------|
| 1 | Actor chọn đơn hàng, nhấn "Hủy đơn" | |
| 2 | | Kiểm tra trạng thái đơn và quyền hủy |
| 3 | | Hiển thị modal xác nhận, yêu cầu lý do hủy (required cho Staff/Manager) |
| 4 | Actor nhập lý do, xác nhận hủy | |
| 5 | | Cập nhật order status = CANCELLED |
| 6 | | Ghi log: cancellation_reason, cancelled_by, cancelled_at |
| 7 | | Gửi sự kiện "OrderCancelled" đến Kitchen |
| 8 | | Nếu đã pick nguyên liệu: Trigger hoàn trả kho (Inventory Service) |
| 9 | | Nếu đã thanh toán: Trigger refund (Payment Service) |
| 10 | | Giải phóng bàn (nếu có table_id) |
| 11 | | Trả về xác nhận hủy thành công |

## 6. Luồng thay thế
### 6.1 Khách hàng hủy đơn (PENDING/CONFIRMED)
- Không yêu cầu lý do bắt buộc (optional)
- Tự động hủy, không cần duyệt

### 6.2 Nhân viên/Quản lý hủy đơn (bất kỳ trạng thái trước SERVED)
- Bắt buộc nhập lý do: "Khách yêu cầu", "Hết nguyên liệu", "Lỗi đặt hàng", "Khác"
- Có thể hủy ở PREPARING (bếp dừng nấu), READY_TO_SERVE

### 6.3 Hủy do hết nguyên liệu (Inventory-driven)
- Hệ thống tự động detect không đủ nguyên liệu khi Pick Ingredients
- Tự động hủy đơn, ghi lý do "Hết nguyên liệu"
- Thông báo khách hàng

### 6.4 Hủy đơn đã thanh toán
- Trigger refund process
- Refund về phương thức thanh toán gốc
- Ghi log refund_id

## 7. Luồng ngoại lệ
### 7.1 Không thể hủy
- Trạng thái = SERVED, PAID (đã phục vụ xong)
- Trả về lỗi: "Đơn hàng đã hoàn tất, không thể hủy. Liên hệ quản lý để hỗ trợ."

### 7.2 Lỗi hoàn trả kho
- Nếu Inventory Service lỗi khi reverse stock
- Log error, alert Manager
- Đơn hàng vẫn CANCELLED nhưng cần can thiệp thủ công kho

### 7.3 Lỗi refund
- Payment Service lỗi
- Đơn hàng CANCELLED, tạo refund request pending
- Alert Accounting team

## 8. Quy tắc nghiệp vụ
| Mã | Quy tắc |
|----|---------|
| BR-01 | Khách hàng: chỉ hủy PENDING, CONFIRMED |
| BR-02 | Staff/Manager: hủy được PENDING, CONFIRMED, PREPARING, READY_TO_SERVE |
| BR-03 | Admin: hủy được mọi trạng thái trừ PAID (cần refund) |
| BR-04 | Lý do hủy bắt buộc cho Staff/Manager |
| BR-05 | Hủy đơn -> Giải phóng bàn ngay lập tức |
| BR-06 | Hoàn trả kho: chỉ khi đã có ISSUE transaction (Pick Ingredients) |
| BR-07 | Refund: chỉ khi invoice status = PAID |
| BR-08 | Thời gian hủy miễn phí: trước khi bếp CONFIRMED (tùy config) |

## 9. Dữ liệu liên quan
### Input
- order_id
- cancellation_reason (string, required cho Staff/Manager)
- cancelled_by (user_id)

### Output
- order_id, status: CANCELLED
- cancellation_reason, cancelled_by, cancelled_at
- refund_id (nếu có)
- inventory_reversal_ids (nếu có)

## 10. Giao diện liên quan
- Trang chi tiết đơn hàng
- Modal xác nhận hủy
- Danh sách lý do hủy (dropdown cho Staff)

## 11. Yêu cầu phi chức năng
| Yêu cầu | Chi tiết |
|---------|----------|
| **Hiệu năng** | Hủy đơn < 500ms |
| **Độ tin cậy** | Transactional: cancel + inventory reverse + refund (saga pattern) |
| **Real-time** | Notify Kitchen, Table Service < 500ms |

## 12. Use Case liên quan
- **Related**: UC-03 Đặt món, UC-04 Chỉnh sửa đơn, UC-07 Thanh toán, UC-14 Lấy nguyên liệu, UC-15 Cập nhật đơn với nguồn nguyên liệu

## 13. Lịch sử thay đổi
| Phiên bản | Ngày | Người tạo | Mô tả |
|-----------|------|-----------|-------|
| 1.0 | 2026-09-22 | System Analyst | Tạo mới |