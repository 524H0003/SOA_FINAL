# UC-15: Cập nhật đơn hàng với nguồn nguyên liệu (Record Ingredient Source)

## 1. Mô tả chung
| Thuộc tính | Giá trị |
|------------|---------|
| **Mã Use Case** | UC-15 |
| **Tên Use Case** | Cập nhật đơn hàng với nguồn nguyên liệu |
| **Actor chính** | Hệ thống (System) - tự động sau UC-14 |
| **Actor thứ cấp** | Order Service, Inventory Service, Traceability Service |
| **Mức độ** | Subfunction (được include bởi UC-14) |
| **Trạng thái** | Hoàn thiện |

## 2. Tóm tắt
Use case nội bộ (system-level) ghi nhận chi tiết nguồn gốc nguyên liệu cho từng món trong đơn hàng. Được trigger tự động sau khi UC-14 (Pick Ingredients) hoàn tất. Lưu mapping: order_item -> ingredient -> batch -> receipt -> PO -> supplier. Hỗ trợ truy xuất nguồn gốc (traceability) và tínhต้น liệu chính xác.

## 3. Điều kiện tiên quyết
- UC-14 Pick Ingredients đã hoàn tất thành công
- Có picks_recorded với batch_id, warehouse_id, qty_picked
- Order Service, Traceability Service hoạt động

## 4. Điều kiện sau
- OrderIngredientSource records được tạo cho từng order_item
- Traceability chain hoàn chỉnh: Order -> Item -> Ingredient -> Batch -> Receipt -> PO -> Supplier
- Actual cost per order item được tính toán (dựa trên batch cost)

## 5. Luồng sự kiện chính
| Bước | Actor | Hệ thống |
|------|-------|----------|
| 1 | (Triggered by UC-14 completion) | |
| 2 | | Lấy picks_recorded từ UC-14 |
| 3 | | Với mỗi order_item: xác định ingredients cần thiết (từ recipe) |
| 4 | | Map picks -> order_item ingredients (theo recipe ratio) |
| 5 | | Tạo OrderIngredientSource records: order_id, order_item_id, ingredient_id, batch_id, warehouse_id, qty_used, unit_cost, total_cost |
| 6 | | Tính actual_cost cho order_item = sum(ingredient_qty * batch_unit_cost) |
| 7 | | Cập nhật order_item.actual_cost, order_item.source_recorded = true |
| 8 | | Nếu có substitution: ghi nhận ingredient_thay_thế, reason |
| 9 | | Publish event "IngredientSourceRecorded" cho Traceability Service |
| 10 | | Trả về summary |

## 6. Luồng thay thế
### 6.1 Recipe-based allocation
- 1 order_item (món) dùng nhiều ingredient
- 1 ingredient có thể từ nhiều batch (nếu qty lớn)
- Hệ thống allocate theo FEFO: batch sớm hết hạn dùng trước

### 6.2 Substitution tracking
- Nếu UC-14 có substitution
- Ghi nhận: original_ingredient_id, substituted_ingredient_id, substitution_reason, cost_variance

### 6.3 Partial pick allocation
- Nếu UC-14 partial pick (chỉ lấy cho 1 vài món)
- Chỉ record source cho các món đã pick
- Còn lại record khi pick phase sau

## 7. Luồng ngoại lệ
### 7.1 Recipe không khớp
- Order item recipe thay đổi sau khi order đặt
- Dùng recipe snapshot tại thời điểm order (UC-03)
- Log warning nếu recipe hiện tại khác snapshot

### 7.2 Batch cost không có
- Batch từ walk-in receive (không qua PO) -> không có unit_cost
- Dùng latest standard cost / average cost
- Flag: cost_estimated = true

## 8. Quy tắc nghiệp vụ
| Mã | Quy tắc |
|----|---------|
| BR-01 | Mỗi order_item có 1+ OrderIngredientSource records |
| BR-02 | Unit cost = batch unit cost (từ receipt/PO) |
| BR-03 | Nếu batch không có cost: dùng moving average cost của ingredient |
| BR-04 | Substitution: cost variance = (sub_cost - orig_cost) * qty |
| BR-05 | Traceability: phải truy ngược được đến Supplier |
| BR-06 | Actual cost dùng cho: COGS, menu profitability analysis, pricing |

## 9. Dữ liệu liên quan
### Input (từ UC-14)
- order_id
- picks_recorded[]: ingredient_id, qty_picked, batch_id, warehouse_id, substitution_info

### Output
- order_ingredient_sources[]: order_id, order_item_id, ingredient_id, batch_id, warehouse_id, qty_used, unit_cost, total_cost, substitution_flag
- order_items_updated[]: order_item_id, actual_cost, source_recorded=true
- traceability_chain per order_item

## 10. Giao diện liên quan
- Không có UI trực tiếp (system use case)
- Xem qua: Order Detail -> Ingredient Sources tab (Manager/Admin)
- Traceability Report
- COGS Report

## 11. Yêu cầu phi chức năng
| Yêu cầu | Chi tiết |
|---------|----------|
| **Hiệu năng** | Record source < 500ms cho đơn 50 món |
| **Độ tin cậy** | Transactional với UC-14 (cùng saga) |
| **Audit** | Immutable records, không cho sửa/xóa |

## 12. Use Case liên quan
- **Included by**: UC-14 Lấy nguyên liệu (<<include>>)
- **Related**: UC-12 Nhập kho, UC-11 Đặt hàng nguyên liệu, Traceability, COGS Reporting

## 13. Lịch sử thay đổi
| Phiên bản | Ngày | Người tạo | Mô tả |
|-----------|------|-----------|-------|
| 1.0 | 2026-09-22 | System Analyst | Tạo mới |