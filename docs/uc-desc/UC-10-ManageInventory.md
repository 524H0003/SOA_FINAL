# UC-10: Quản lý nguyên liệu (Manage Inventory)

## 1. Mô tả chung
| Thuộc tính | Giá trị |
|------------|---------|
| **Mã Use Case** | UC-10 |
| **Tên Use Case** | Quản lý nguyên liệu |
| **Actor chính** | Quản lý (Manager), Quản trị viên (Admin) |
| **Actor thứ cấp** | Inventory Service, Supplier Service |
| **Mức độ** | User Goal |
| **Trạng thái** | Hoàn thiện |

## 2. Tóm tắt
Cho phép quản lý nguyên liệu (ingredients): tạo/sửa/xóa nguyên liệu, thiết lập đơn vị đo, ngưỡng cảnh báo, mapping với nhà cung cấp, quản lý kho theo warehouse, xem tồn kho real-time.

## 3. Điều kiện tiên quyết
- Actor có quyền Manager trở lên
- Inventory Service hoạt động
- Danh sách nhà cung cấp (suppliers) đã có (ít nhất 1)

## 4. Điều kiện sau
- Danh mục nguyên liệu cập nhật chính xác
- Ngưỡng cảnh báo (reorder point) được thiết lập
- Mapping supplier - ingredient sẵn sàng cho đặt hàng (UC-11)

## 5. Luồng sự kiện chính
| Bước | Actor | Hệ thống |
|------|-------|----------|
| 1 | Actor truy cập Inventory Management | |
| 2 | | Load danh sách nguyên liệu (filter, search, pagination) |
| 3 | Actor chọn hành động: Tạo mới / Sửa / Xóa / Xem chi tiết / Cấu hình kho | |
| 4a | **Tạo mới**: Nhập tên, đơn vị cơ bản (kg, l, cái), đơn vị mua, tỷ lệ quy đổi, category, ngưỡng min/max, shelf life, allergen info | |
| 4b | **Sửa**: Cập nhật thông tin, ngưỡng, supplier mapping | |
| 4c | **Xóa**: Chỉ cho ARCHIVE nếu đã có transaction, không cho hard delete | |
| 4d | **Cấu hình kho**: Thiết lập stock level per warehouse, reorder point per warehouse | |
| 5 | | Validate: tên unique, đơn vị hợp lệ, ngưỡng min < max |
| 6 | | Persist |
| 7 | | Nếu thay đổi ingredient mapping với menu: notify Menu Service |
| 8 | | Trả về kết quả |

## 6. Luồng thay thế
### 6.1 Quản lý đơn vị đo (UoM)
- Base UoM: kg, l, pcs (dùng cho tính toán, trừ kho)
- Purchase UoM: box, bag, carton (dùng cho PO, nhập kho)
- Conversion rate: 1 box = 10 kg
- Hỗ trợ multiple purchase UoM per ingredient

### 6.2 Ngưỡng cảnh báo (Reorder Points)
- Min stock (reorder point): khi stock <= min -> alert, auto-create PO suggestion
- Max stock: tối đa lưu trữ (dựa trên diện tích kho, shelf life)
- Safety stock: buffer cho lead time variability
- Cấu hình riêng per warehouse

### 6.3 Mapping Supplier - Ingredient
- 1 ingredient có thể có multiple suppliers (primary, backup)
- Mỗi supplier: lead_time, min_order_qty, price_per_purchase_uom, payment_terms
- Price history tracking

### 6.4 Quản lý Warehouse (Kho)
- Tạo/Sửa/Xóa warehouse: name, type (CENTRAL, BRANCH, PREP), location, manager
- Stock level per ingredient per warehouse
- Transfer giữa các warehouse (Stock Transfer)

### 6.5 Xem tồn kho real-time
- Dashboard: ingredient, current_stock (base UoM), status (OK, LOW, OUT), warehouse
- Filter by warehouse, category, status
- Stock movement history (RECEIPT, ISSUE, ADJUSTMENT, TRANSFER, WASTE)

## 7. Luồng ngoại lệ
### 7.1 Xóa nguyên liệu đang dùng
- Nếu ingredient có trong menu item (active) hoặc có stock > 0 hoặc có transaction history
- Chỉ cho ARCHIVE (status = ARCHIVED)
- Không hiển thị trong danh sách tạo PO, nhưng giữ lịch sử

### 7.2 Lỗi validation
- Tên trùng (case-insensitive)
- Conversion rate <= 0
- Min >= Max

## 8. Quy tắc nghiệp vụ
| Mã | Quy tắc |
|----|---------|
| BR-01 | Ingredient name unique (case-insensitive) |
| BR-02 | Base UoM bắt buộc, Purchase UoM optional |
| BR-03 | Conversion rate > 0 |
| BR-04 | Min stock >= 0, Max stock > Min stock |
| BR-05 | Shelf life (days) > 0 cho nguyên liệu tươi |
| BR-06 | Status: ACTIVE, INACTIVE, ARCHIVED |
| BR-07 | Allergen info: multi-select từ danh sách chuẩn |
| BR-08 | Category: VEGETABLE, MEAT, SEAFOOD, DAIRY, DRY_GOODS, BEVERAGE, SPICE, OTHER |
| BR-09 | Stock tracking: FEFO (First Expired First Out) per batch per warehouse |

## 9. Dữ liệu liên quan
### Input (Create/Update)
- name, description, category, base_uom, purchase_uom, conversion_rate
- min_stock, max_stock, safety_stock, shelf_life_days
- allergens[], tags[]
- supplier_mappings[]: supplier_id, is_primary, lead_time_days, min_order_qty, price, currency
- warehouse_configs[]: warehouse_id, min_stock, max_stock

### Output
- ingredient_id
- Updated ingredient data
- Current stock levels per warehouse

## 10. Giao diện liên quan
- Trang quản lý nguyên liệu (/admin/inventory/ingredients)
- Form tạo/sửa nguyên liệu
- Dashboard tồn kho (Stock Overview)
- Cấu hình kho per warehouse
- Mapping nhà cung cấp
- Lịch sử biến động kho (Stock Movements)

## 11. Yêu cầu phi chức năng
| Yêu cầu | Chi tiết |
|---------|----------|
| **Hiệu năng** | Load danh sách 1000+ ingredients < 1s |
| **Real-time** | Stock level cập nhật < 500ms sau transaction |
| **Audit** | Log mọi thay đổi config, stock adjustment |

## 12. Use Case liên quan
- **Related**: UC-11 Đặt hàng nguyên liệu, UC-12 Nhập kho, UC-14 Lấy nguyên liệu, UC-09 Quản lý thực đơn

## 13. Lịch sử thay đổi
| Phiên bản | Ngày | Người tạo | Mô tả |
|-----------|------|-----------|-------|
| 1.0 | 2026-09-22 | System Analyst | Tạo mới |