# UC-09: Quản lý thực đơn (Manage Menu)

## 1. Mô tả chung
| Thuộc tính | Giá trị |
|------------|---------|
| **Mã Use Case** | UC-09 |
| **Tên Use Case** | Quản lý thực đơn |
| **Actor chính** | Quản lý (Manager), Quản trị viên (Admin) |
| **Actor thứ cấp** | Restaurant Service, Menu Service, Inventory Service, Kitchen |
| **Mức độ** | User Goal |
| **Trạng thái** | Hoàn thiện |

## 2. Tóm tắt
Cho phép quản lý tạo, sửa, xóa, ẩn/hiện món ăn và danh mục. Quản lý biến thể (size, topping), giá, hình ảnh, mô tả, thông tin dị ứng, dinh dưỡng. Thay đổi tự động đồng bộ đến Kitchen và Inventory.

## 3. Điều kiện tiên quyết
- Actor có quyền Manager hoặc Admin
- Restaurant Service, Menu Service hoạt động
- Danh mục (categories) đã được thiết lập (ít nhất 1)

## 4. Điều kiện sau
- Thực đơn cập nhật chính xác
- Thay đổi phản ánh real-time cho khách hàng (UC-02) và bếp
- Inventory Service được notify để cập nhật nguyên liệu liên quan

## 5. Luồng sự kiện chính
| Bước | Actor | Hệ thống |
|------|-------|----------|
| 1 | Actor truy cập Menu Management | |
| 2 | | Load danh sách categories và menu items (có phân trang, filter) |
| 3 | Actor chọn hành động: Tạo mới / Sửa / Xóa / Ẩn-Hiện / Sắp xếp | |
| 4a | **Tạo mới**: Nhập tên, giá, danh mục, mô tả, upload ảnh, thiết lập variants, modifiers, allergens, nutrition | |
| 4b | **Sửa**: Chọn item -> Sửa thông tin -> Lưu | |
| 4c | **Xóa/Ẩn**: Chọn item -> Xác nhận -> Mark INACTIVE/ARCHIVED | |
| 4d | **Sắp xếp**: Drag-drop thay đổi display_order | |
| 5 | | Validate dữ liệu (giá > 0, tên unique trong category, category tồn tại) |
| 6 | | Persist vào database |
| 7 | | Publish event "MenuUpdated" (WebSocket/Message Queue) |
| 8 | | Notify Kitchen Service (cập nhật KDS) |
| 9 | | Notify Inventory Service (nếu thay đổi ingredients) |
| 10 | | Invalidate cache menu (UC-02) |
| 11 | | Trả về kết quả thành công |

## 6. Luồng thay thế
### 6.1 Tạo món với biến thể (Variants)
- Ví dụ: Phở Bò - Size: S (50k), M (65k), L (80k)
- Mỗi variant có price_modifier, is_default, display_order
- Inventory: mỗi variant có thể map khác nguyên liệu

### 6.2 Tạo món với tùy chọn (Modifiers)
- Topping thêm: Trứng (+5k), Bò thêm (+15k)
- Modifier group: Single select / Multi select
- Required/Optional, max selections

### 6.3 Quản lý danh mục (Categories)
- Tạo/Sửa/Xóa category: name, description, image, display_order, parent_category
- Hỗ trợ nested categories (Ví dụ: Đồ uống -> Nóng / Lạnh)

### 6.4 Import/Export menu
- Import từ Excel/CSV (bulk create/update)
- Export template, export current menu

### 6.5 Menu theo thời gian (Time-based menu)
- Menu sáng/trưa/tối, menu cuối tuần
- Schedule: start_time, end_time, days_of_week
- Tự động chuyển đổi

## 7. Luồng ngoại lệ
### 7.1 Validation lỗi
- Tên trùng trong cùng category
- Giá <= 0
- Category không tồn tại
- Hình ảnh quá lớn (>5MB) hoặc sai format

### 7.2 Xóa món đang có trong đơn active
- Không cho xóa (hard delete)
- Chỉ cho ẩn (soft delete: status = INACTIVE)
- Món INACTIVE không hiển thị cho khách nhưng giữ lịch sử order

### 7.3 Lỗi sync Kitchen/Inventory
- Log error, retry 3 lần
- Alert Manager nếu fail
- Menu vẫn cập nhật local

## 8. Quy tắc nghiệp vụ
| Mã | Quy tắc |
|----|---------|
| BR-01 | Tên món unique trong cùng category (case-insensitive) |
| BR-02 | Giá >= 0, cho phép giá = 0 (món quà tặng) |
| BR-03 | Status: ACTIVE, INACTIVE, ARCHIVED |
| BR-04 | Món INACTIVE: không hiển thị UC-02, không cho đặt mới, giữ lịch sử |
| BR-05 | Variant: ít nhất 1 variant (mặc định), tối đa 10 |
| BR-06 | Modifier group: tối đa 5 groups/món, tối đa 20 options/group |
| BR-07 | Allergens: multi-select từ danh sách chuẩn (14 allergen phổ biến) |
| BR-08 | Nutrition: calories, protein, carb, fat (optional) |
| BR-09 | Hình ảnh: WebP, max 1920px, CDN storage |
| BR-10 | Display_order: số nguyên, sắp xếp tăng dần |

## 9. Dữ liệu liên quan
### Input (Create/Update)
- name, description, price, category_id
- image_urls[], thumbnail_url
- status: ACTIVE/INACTIVE
- variants[]: name, price_modifier, is_default, display_order, ingredient_mapping[]
- modifiers[]: group_name, selection_type, required, max_select, options[]
- allergens[]: enum
- nutrition_info: calories, protein, carb, fat, fiber
- preparation_time (minutes)
- tags[]: vegetarian, vegan, spicy, signature, kids
- schedule: start_time, end_time, days[] (optional)

### Output
- menu_item_id
- Updated item data
- Event published

## 10. Giao diện liên quan
- Trang quản lý thực đơn (/admin/menu)
- Form tạo/sửa món (modal/page)
- Upload hình ảnh (drag-drop, crop)
- Quản lý variants, modifiers (nested forms)
- Danh sách danh mục
- Import/Export toolbar

## 11. Yêu cầu phi chức năng
| Yêu cầu | Chi tiết |
|---------|----------|
| **Hiệu năng** | Load danh sách < 1s (pagination 50/page) |
| **Real-time** | Cập nhật menu cho khách < 1s sau khi save |
| **Hình ảnh** | Auto-resize, WebP, CDN |
| **Audit** | Log mọi thay đổi: field, old_value, new_value, actor |

## 12. Use Case liên quan
- **Related**: UC-02 Xem thực đơn, UC-03 Đặt món, UC-10 Quản lý kho, UC-16 Quy trình bếp

## 13. Lịch sử thay đổi
| Phiên bản | Ngày | Người tạo | Mô tả |
|-----------|------|-----------|-------|
| 1.0 | 2026-09-22 | System Analyst | Tạo mới |