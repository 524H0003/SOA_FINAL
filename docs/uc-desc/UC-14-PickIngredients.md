# UC-14: Lấy nguyên liệu theo đơn hàng (Pick Ingredients)

## 1. Mô tả chung
| Thuộc tính | Giá trị |
|------------|---------|
| **Mã Use Case** | UC-14 |
| **Tên Use Case** | Lấy nguyên liệu theo đơn hàng |
| **Actor chính** | Bếp (Kitchen) |
| **Actor thứ cấp** | Order Service, Inventory Service |
| **Mức độ** | User Goal |
| **Trạng thái** | Hoàn thiện |

## 2. Tóm tắt
Khi bếp bắt đầu nấu đơn hàng (status -> PREPARING), hệ thống tự động hoặc bếp thủ công trigger lấy nguyên liệu. Hệ thống tìm batch phù hợp theo FEFO (First Expired First Out), reserve số lượng, trả về nguồn gốc (warehouse, batch) để bếp lấy. Sau khi lấy xong, xác nhận số lượng thực tế, trừ kho, ghi nhận ISSUE transaction.

## 3. Điều kiện tiên quyết
- Đơn hàng ở trạng thái CONFIRMED hoặc PREPARING
- Order Service đã tính toán ingredient requirements cho đơn hàng
- Inventory Service có stock available
- Bếp có quyền truy cập

## 4. Điều kiện sau
- Nguyên liệu được reserve/đã trừ kho
- Ingredient picks và sources được ghi nhận trên đơn hàng
- Stock level cập nhật (giảm)
- ISSUE transaction được tạo
- Đơn hàng chuyển sang PREPARING (nếu chưa phải)

## 5. Luồng sự kiện chính
| Bước | Actor | Hệ thống |
|------|-------|----------|
| 1 | Bếp mở đơn hàng, nhấn "Bắt đầu nấu" / "Lấy nguyên liệu" | |
| 2 | | Gọi Order Service: Load ingredient requirements (từ order items + recipe) |
| 3 | | Gọi Inventory Service: Find available stock cho từng ingredient |
| 4 | | Chọn batch theo FEFO (sớm hết hạn trước) per warehouse |
| 5 | | Kiểm tra sufficient stock cho tất cả ingredients |
| 6a | **Đủ hàng**: Reserve required quantities (soft reserve hoặc hard reserve) | |
| 6b | | Trả về picking list: ingredient, qty, warehouse, batch_number, expiry, location |
| 7 | Bếp lấy nguyên liệu theo picking list | |
| 8 | Bếp xác nhận số lượng thực lấy (có thể khác plan do hao hụt) | |
| 9 | | Gọi Order Service: Record ingredient picks và sources (batch_id, warehouse_id, qty_picked) |
| 10 | | Gọi Inventory Service: Record ISSUE transaction, decrease stock (qty_picked) |
| 11 | | Cập nhật order status = PREPARING (nếu chưa phải) |
| 12 | | Trả về xác nhận, updated stock levels |

## 6. Luồng thay thế
### 6.1 Tự động trigger khi Confirm đơn
- Config: auto_pick_on_confirm = true
- Khi order CONFIRMED -> tự động chạy pick ingredients
- Bếp chỉ xem picking list, xác nhận

### 6.2 Thiếu nguyên liệu (Insufficient Stock)
- Tại bước 5: không đủ stock cho 1+ ingredient
- Hệ thống: Report insufficient stock, chi tiết ingredient thiếu, qty available
- Bếp: Escalate shortage -> Manager/Staff xử lý (tìm thay thế, hủy món, chờ nhập kho)
- Order status giữ nguyên hoặc ON_HOLD

### 6.3 Thay thế nguyên liệu (Substitution)
- Bếp phát hiện ingredient thay thế (ví dụ: hết bò Mỹ -> dùng bò Úc)
- Chọn "Thay thế" -> Chọn ingredient thay thế từ available stock
- Hệ thống: ghi nhận substitution, cập nhật recipe cost, alert Manager

### 6.4 Partial Pick (Lấy một phần)
- Chỉ lấy nguyên liệu cho 1 vài món trước (staggered cooking)
- Hệ thống cho phép pick subset của requirements
- Còn lại pick sau

### 6.5 Walk-in Pick (Không qua đơn hàng)
- Bếp lấy nguyên liệu cho prep work (sơ chế trước)
- Chọn "Lấy nguyên liệu khác" -> nhập ingredient, qty
- Tạo ISSUE transaction type=PREP, không gán order_id

## 7. Luồng ngoại lệ
### 7.1 Batch hết hạn khi picking
- Hệ thống chọn batch FEFO nhưng batch đã expired
- Skip batch đó, chọn batch tiếp theo
- Log warning, tạo waste record cho batch expired

### 7.2 Số lượng thực lấy khác plan
- Bếp xác nhận qty_picked != qty_planned
- Hệ thống: dùng qty_picked cho ISSUE transaction
- Tạo variance record nếu chênh lệch > threshold (5%)

### 7.3 Lỗi trừ kho (Concurrency)
- Stock bị trừ bởi process khác giữa reserve và confirm
- Optimistic locking: retry với stock mới
- Fail sau 3 lần: alert, manual intervention

## 8. Quy tắc nghiệp vụ
| Mã | Quy tắc |
|----|---------|
| BR-01 | Picking strategy: FEFO (First Expired First Out) per warehouse |
| BR-02 | Warehouse priority: PREP warehouse (kho bếp) -> CENTRAL -> BRANCH |
| BR-03 | Reserve: soft reserve (hold 5-10 phút) hoặc hard reserve (trừ ngay) |
| BR-04 | Substitution: chỉ cho phép ingredient cùng category, Manager approve nếu cost chênh > 10% |
| BR-05 | Waste tracking: qty_picked - qty_used_in_cooking = waste (track riêng) |
| BR-06 | Minimum pick qty: 1 base UoM |
| BR-07 | Picking list in theo thứ tự: warehouse -> zone -> shelf (location) |

## 9. Dữ liệu liên quan
### Input
- order_id
- confirmed_picks[]: ingredient_id, qty_planned, qty_picked, batch_id, warehouse_id, substitution_ingredient_id (optional)
- picked_by, picked_at

### Output
- picks_recorded[]: ingredient_id, qty_picked, batch_id, warehouse_id, batch_number, expiry_date
- issue_transactions[]
- updated_stock_levels[]
- order_status: PREPARING
- variance_records[] (nếu có)

## 10. Giao diện liên quan
- Kitchen Display System (KDS) - Picking screen
- Mobile app cho bếp (scan batch barcode, confirm qty)
- In picking list (giấy/thermal)
- Dashboard thiếu nguyên liệu (Shortage Alert)

## 11. Yêu cầu phi chức năng
| Yêu cầu | Chi tiết |
|---------|----------|
| **Hiệu năng** | Tạo picking list < 1s cho 50 món |
| **Real-time** | Stock level cập nhật ngay sau confirm |
| **Traceability** | Full trace: Order -> Pick -> Batch -> Receipt -> PO |

## 12. Use Case liên quan
- **Include**: UC-15 Cập nhật đơn hàng với nguồn nguyên liệu (<<include>>)
- **Related**: UC-12 Nhập kho, UC-13 Cập nhật trạng thái đơn, UC-16 Quy trình bếp

## 13. Lịch sử thay đổi
| Phiên bản | Ngày | Người tạo | Mô tả |
|-----------|------|-----------|-------|
| 1.0 | 2026-09-22 | System Analyst | Tạo mới |