# UC-11: Đặt hàng nguyên liệu (Order Supplies)

## 1. Mô tả chung
| Thuộc tính | Giá trị |
|------------|---------|
| **Mã Use Case** | UC-11 |
| **Tên Use Case** | Đặt hàng nguyên liệu |
| **Actor chính** | Quản lý (Manager) |
| **Actor thứ cấp** | Inventory Service, Supplier Service, Purchase Order Service |
| **Mức độ** | User Goal |
| **Trạng thái** | Hoàn thiện |

## 2. Tóm tắt
Cho phép quản lý tạo Purchase Order (PO) để đặt nguyên liệu từ nhà cung cấp. Hệ thống gợi ý PO dựa trên ngưỡng tồn kho (reorder point), hoặc quản lý tự tạo PO thủ công. Quản lý quy trình duyệt PO, gửi cho supplier, theo dõi trạng thái.

## 3. Điều kiện tiên quyết
- Actor có quyền Manager
- Có nguyên liệu cần đặt (stock <= reorder point hoặc nhu cầu dự báo)
- Nhà cung cấp (suppliers) đã được cấu hình trong UC-10
- Inventory Service, PO Service hoạt động

## 4. Điều kiện sau
- PO được tạo với status DRAFT -> SUBMITTED -> APPROVED -> SENT
- Supplier nhận được PO (email/portal/EDI)
- Tự động tạo expected receipt schedule

## 5. Luồng sự kiện chính
| Bước | Actor | Hệ thống |
|------|-------|----------|
| 1 | Actor truy cập Purchase Order Management | |
| 2 | | Hiển thị: PO list, gợi ý PO (từ reorder point), nút "Tạo PO mới" |
| 3 | Actor chọn: Tạo từ gợi ý / Tạo thủ công | |
| 4a | **Tạo từ gợi ý**: Hệ thống liệt kê ingredients cần đặt (stock <= min), gom theo supplier | |
| 4b | **Tạo thủ công**: Actor chọn supplier, thêm dòng nguyên liệu, nhập qty | |
| 5 | Actor xem/chỉnh sửa: ingredient, qty (purchase UoM), giá dự kiến, ngày giao mong muốn, ghi chú | |
| 6 | Actor lưu nháp (DRAFT) hoặc gửi duyệt (SUBMITTED) | |
| 7 | | Nếu SUBMITTED: Route approval workflow (Manager -> Admin nếu giá trị lớn) |
| 8 | | Sau duyệt: Status = APPROVED -> Tự động SENT (gửi email/portal supplier) |
| 9 | | Tạo expected receipt lines cho từng ingredient |
| 10 | | Trả về PO_id, status, PDF PO |

## 6. Luồng thay thế
### 6.1 Auto-generate PO từ Reorder Point
- Scheduler chạy hàng ngày: check stock <= min_stock per warehouse
- Gom nhóm theo primary supplier
- Tạo PO DRAFT, notify Manager
- Manager review -> Submit

### 6.2 PO từ Forecast / Menu Planning
- Manager nhập dự báo doanh số / menu đặc biệt
- Hệ thống tính nguyên liệu cần -> Tạo PO

### 6.3 Emergency PO (Khẩn cấp)
- Stock OUT hoặc gần OUT
- Bỏ qua approval (hoặc fast-track)
- Gọi điện supplier ngay, tạo PO sau

### 6.4 Chỉnh sửa PO đã SUBMITTED
- Chỉ cho sửa khi status = DRAFT hoặc SUBMITTED (chưa APPROVED)
- Sau APPROVED: tạo PO amendment / PO mới

### 6.5 Hủy PO
- Chỉ khi status IN (DRAFT, SUBMITTED, APPROVED) - chưa SENT hoặc supplier chưa confirm
- Nhập lý do hủy

## 7. Luồng ngoại lệ
### 7.1 Supplier không phản hồi
- Sau 24-48h (config) chưa confirm
- Alert Manager, escalate

### 7.2 Giá thay đổi so với catalog
- Supplier confirm với giá khác
- Tạo price variance record
- Cần approve lại nếu chênh lệch > threshold (5%)

### 7.3 Lead time thay đổi
- Supplier báo giao chậm
- Cập nhật expected_date
- Nếu ảnh hưởng sản xuất: alert Kitchen/Manager

## 8. Quy tắc nghiệp vụ
| Mã | Quy tắc |
|----|---------|
| BR-01 | PO number format: PO-YYYYMMDD-XXXX (sequential) |
| BR-02 | Approval threshold: > 50 triệu VNĐ cần Admin approve |
| BR-03 | Qty đặt: làm tròn theo purchase UoM (ví dụ: box) |
| BR-04 | Expected date >= today + supplier lead_time |
| BR-05 | PO line: ingredient phải ACTIVE, supplier mapping tồn tại |
| BR-06 | Status flow: DRAFT -> SUBMITTED -> APPROVED -> SENT -> CONFIRMED -> PARTIAL_RECEIVED -> RECEIVED -> CLOSED |
| BR-07 | Có thể PARTIAL_RECEIVED (nhập một phần) |
| BR-08 | Auto-close PO khi tất cả lines RECEIVED hoặc CANCELLED |

## 9. Dữ liệu liên quan
### Input
- supplier_id
- lines[]: ingredient_id, qty_purchase_uom, unit_price, expected_date, warehouse_id, notes
- requested_by, approved_by (optional)
- priority: NORMAL, URGENT

### Output
- po_id, po_number
- status, lines, total_amount
- PDF document
- Expected receipt schedule

## 10. Giao diện liên quan
- Trang danh sách PO (/admin/purchase-orders)
- Form tạo/sửa PO
- Wizard "Tạo từ gợi ý"
- Approval workflow UI
- PO PDF preview/print
- Supplier portal link

## 11. Yêu cầu phi chức năng
| Yêu cầu | Chi tiết |
|---------|----------|
| **Hiệu năng** | Tạo PO < 2s, load list < 1s |
| **Tích hợp** | Email/EDI/API gửi PO cho supplier |
| **Audit** | Log mọi thay đổi PO, approval trail |

## 12. Use Case liên quan
- **Related**: UC-10 Quản lý nguyên liệu, UC-12 Nhập kho, UC-14 Lấy nguyên liệu

## 13. Lịch sử thay đổi
| Phiên bản | Ngày | Người tạo | Mô tả |
|-----------|------|-----------|-------|
| 1.0 | 2026-09-22 | System Analyst | Tạo mới |