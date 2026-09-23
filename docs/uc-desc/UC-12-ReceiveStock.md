# UC-12: Nhập kho (Receive Stock)

## 1. Mô tả chung
| Thuộc tính | Giá trị |
|------------|---------|
| **Mã Use Case** | UC-12 |
| **Tên Use Case** | Nhập kho |
| **Actor chính** | Quản lý (Manager), Nhân viên kho (Staff - nếu có role) |
| **Actor thứ cấp** | Inventory Service, Purchase Order Service |
| **Mức độ** | User Goal |
| **Trạng thái** | Hoàn thiện |

## 2. Tóm tắt
Cho phép nhập kho nguyên liệu khi hàng hóa đến từ nhà cung cấp. Kiểm tra so với PO, ghi nhận batch/lô hàng (số lô, hạn sử dụng, warehouse), cập nhật tồn kho, tạo transaction RECEIPT. Hỗ trợ nhập một phần (partial) và nhập chênh lệch (over/under receive).

## 3. Điều kiện tiên quyết
- PO ở trạng thái SENT hoặc CONFIRMED
- Hàng hóa đã đến kho, có packing list / delivery note
- Actor có quyền nhập kho
- Inventory Service hoạt động

## 4. Điều kiện sau
- Tạo inventory batch cho từng lô hàng
- Cập nhật stock level per warehouse
- Tạo RECEIPT transaction
- Cập nhật PO status: PARTIAL_RECEIVED hoặc RECEIVED
- Nếu chênh lệch: tạo variance record

## 5. Luồng sự kiện chính
| Bước | Actor | Hệ thống |
|------|-------|----------|
| 1 | Actor chọn PO cần nhập (từ danh sách PO chờ nhập) | |
| 2 | | Hiển thị PO lines: ingredient, qty ordered, qty received, qty pending |
| 3 | Actor nhập thông tin nhận hàng cho từng line: qty thực nhận, batch_number, expiry_date, warehouse_id, quality_check (PASS/FAIL), notes | |
| 4 | | Validate: qty > 0, expiry_date >= today, batch_number unique per ingredient, warehouse valid |
| 5 | Actor xác nhận "Nhập kho" | |
| 6 | | Tạo InventoryBatch: ingredient_id, batch_number, qty_received, qty_remaining, expiry_date, warehouse_id, received_date, po_line_id |
| 7 | | Cập nhật StockLevel: tăng qty_on_hand (base UoM) |
| 8 | | Tạo StockTransaction: type=RECEIPT, reference=PO_id, batch_id, qty, warehouse_id |
| 9 | | Cập nhật PO line: qty_received += qty nhập |
| 10 | | Nếu tất cả lines fully received: PO status = RECEIVED -> CLOSED |
| 11 | | Nếu một phần: PO status = PARTIAL_RECEIVED |
| 12 | | Nếu qty nhận != qty PO: tạo VarianceRecord (over/under, reason) |
| 13 | | Trả về receipt summary, batch IDs |

## 6. Luồng thay thế
### 6.1 Nhập kho không có PO (Walk-in / Emergency)
- Actor chọn "Nhập kho trực tiếp" (không qua PO)
- Chọn supplier (hoặc N/A), nhập ingredient, qty, batch, expiry, warehouse
- Tạo batch, stock transaction type=RECEIPT (no PO reference)
- Dùng cho: mua lẻ, khẩn cấp, sample

### 6.2 Nhập hàng trả về / Hoàn hàng (Return to Supplier)
- Actor chọn "Trả hàng"
- Chọn PO đã RECEIVED, chọn line, nhập qty trả, lý do
- Tạo batch adjustment: qty_remaining -= qty_return
- StockTransaction type=RETURN_TO_SUPPLIER (negative qty)
- PO status có thể revert về PARTIAL_RECEIVED

### 6.3 Kiểm tra chất lượng (Quality Check)
- Tại bước 3: quality_check = FAIL
- Hệ thống: tạo batch nhưng status = QUARANTINE
- Không tăng stock available (qty_on_hand không cộng)
- Alert Manager, chờ quyết định: chấp nhận / trả hàng / hủy

### 6.4 Nhập chênh lệch (Variance)
- Over-receive: qty nhận > qty PO line
- Under-receive: qty nhận < qty PO line
- Tự động tạo VarianceRecord, notify Manager nếu > threshold (5%)

## 7. Luồng ngoại lệ
### 7.1 Batch number trùng lặp
- Hệ thống kiểm tra unique constraint (ingredient_id + batch_number)
- Trả về lỗi, yêu cầu nhập batch khác

### 7.2 Hạn sử dụng đã hết / quá gần
- Expiry_date < today + min_shelf_life (config, ví dụ 2 ngày)
- Cảnh báo, cho phép nhập nhưng flag SHORT_EXPIRY

### 7.3 Lỗi cập nhật stock
- Database error, concurrency conflict
- Rollback transaction, retry
- Alert nếu fail sau 3 lần

## 8. Quy tắc nghiệp vụ
| Mã | Quy tắc |
|----|---------|
| BR-01 | Batch number unique per ingredient |
| BR-02 | Expiry date bắt buộc cho nguyên liệu tươi (shelf_life > 0) |
| BR-03 | Qty nhập: chuyển từ purchase UoM -> base UoM theo conversion rate |
| BR-04 | FEFO: StockLevel dùng cho picking (UC-14) ưu tiên batch sớm hết hạn |
| BR-05 | Quality check: PASS -> available, FAIL -> quarantine |
| BR-06 | Variance threshold: > 5% hoặc > 10kg -> require Manager approve |
| BR-07 | PO line có thể nhận nhiều lần (multiple receipts) |
| BR-08 | Warehouse: phải là type CENTRAL hoặc BRANCH (không phải PREP) |

## 9. Dữ liệu liên quan
### Input
- po_id (optional cho walk-in)
- lines[]: po_line_id, ingredient_id, qty_received_purchase_uom, batch_number, expiry_date, warehouse_id, quality_check, notes
- received_by, received_at

### Output
- receipt_id
- batches_created[]: batch_id, ingredient, qty, expiry
- stock_transactions[]
- po_status_updated
- variance_records[] (nếu có)

## 10. Giao diện liên quan
- Trang danh sách PO chờ nhập (/admin/inventory/receiving)
- Form nhập kho (scan barcode batch, nhập expiry date picker)
- Mobile app cho nhân viên kho (scan QR/barcode)
- In phiếu nhập kho (GRN - Goods Receipt Note)
- Dashboard variance

## 11. Yêu cầu phi chức năng
| Yêu cầu | Chi tiết |
|---------|----------|
| **Hiệu năng** | Nhập 50 lines < 3s |
| **Mobile** | Responsive, barcode scanner support |
| **Traceability** | Full batch traceability: PO -> Receipt -> Issue -> Waste |

## 12. Use Case liên quan
- **Include**: UC-15 Cập nhật đơn hàng với nguồn nguyên liệu (<<include>> từ UC-14)
- **Related**: UC-10 Quản lý nguyên liệu, UC-11 Đặt hàng nguyên liệu, UC-14 Lấy nguyên liệu

## 13. Lịch sử thay đổi
| Phiên bản | Ngày | Người tạo | Mô tả |
|-----------|------|-----------|-------|
| 1.0 | 2026-09-22 | System Analyst | Tạo mới |