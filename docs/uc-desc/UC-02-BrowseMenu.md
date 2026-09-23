# UC-02: Xem thực đơn (Browse Menu)

## 1. Mô tả chung
| Thuộc tính | Giá trị |
|------------|---------|
| **Mã Use Case** | UC-02 |
| **Tên Use Case** | Xem thực đơn |
| **Actor chính** | Khách hàng (Customer) |
| **Actor thứ cấp** | Restaurant Service, Menu Service |
| **Mức độ** | User Goal |
| **Trạng thái** | Hoàn thiện |

## 2. Tóm tắt
Cho phép khách hàng xem danh sách món ăn, đồ uống được phân loại theo danh mục, kèm theo hình ảnh, mô tả, giá cả và trạng thái có sẵn. Khách hàng có thể lọc, tìm kiếm và xem chi tiết từng món.

## 3. Điều kiện tiên quyết
- Hệ thống có dữ liệu thực đơn (menu items) đã được quản lý bởi Manager/Admin
- Restaurant Service và Menu Service đang hoạt động
- Khách hàng có kết nối mạng

## 4. Điều kiện sau
- Khách hàng xem được danh sách món ăn đầy đủ
- Thông tin món ăn hiển thị chính xác (giá, mô tả, hình ảnh, trạng thái)
- Khách hàng có thể chuyển sang UC-03 Đặt món

## 5. Luồng sự kiện chính
| Bước | Actor | Hệ thống |
|------|-------|----------|
| 1 | Khách hàng truy cập trang thực đơn (web/app/QR code tại bàn) | |
| 2 | | Gọi API lấy danh sách danh mục (categories) |
| 3 | | Gọi API lấy danh sách món ăn theo danh mục (có phân trang) |
| 4 | | Lọc bỏ các món INACTIVE/OUT_OF_STOCK (tùy config) |
| 5 | | Trả về dữ liệu: id, name, description, price, image_url, category, is_available, allergens, nutrition_info |
| 6 | Khách hàng xem danh sách, lọc theo danh mục, tìm kiếm từ khóa | |
| 7 | Khách hàng nhấn vào món để xem chi tiết | |
| 8 | | Trả về chi tiết món: mô tả đầy đủ, hình ảnh nhiều góc, biến thể (size, topping), thông tin dị ứng, calories |

## 6. Luồng thay thế
### 6.1 Lọc theo danh mục
- Tại bước 6: Khách hàng chọn danh mục (Món chính, Đồ uống, Tráng miệng...)
- Hệ thống lọc và hiển thị chỉ món thuộc danh mục đó

### 6.2 Tìm kiếm
- Tại bước 6: Khách hàng nhập từ khóa vào ô tìm kiếm
- Hệ thống tìm kiếm theo tên, mô tả, tag
- Hiển thị kết quả phù hợp

### 6.3 Món hết hàng
- Nếu món có `is_available = false` hoặc `stock = 0`
- Hệ thống hiển thị badge "Hết hàng" hoặc ẩn món (tùy cấu hình)
- Khách hàng không thể thêm món này vào giỏ

### 6.4 Xem theo bàn (QR Code)
- Khách hàng quét QR code tại bàn
- Hệ thống tự động gán `table_id` vào session
- Hiển thị thực đơn kèm thông tin bàn

## 7. Luồng ngoại lệ
- **Lỗi tải menu**: Hiển thị thông báo "Không thể tải thực đơn. Vui lòng thử lại."
- **Dữ liệu trống**: Hiển thị "Chưa có món ăn nào trong danh mục này"
- **Hình ảnh không load**: Hiển thị placeholder image

## 8. Quy tắc nghiệp vụ
| Mã | Quy tắc |
|----|---------|
| BR-01 | Chỉ hiển thị món có status = ACTIVE |
| BR-02 | Giá hiển thị đã bao gồm thuế (VAT) |
| BR-03 | Món OUT_OF_STOCK tự động ẩn sau khi Inventory Service cập nhật |
| BR-04 | Hỗ trợ đa ngôn ngữ (VN/EN) cho tên và mô tả món |
| BR-05 | Phân trang: mặc định 20 món/trang |
| BR-06 | Sắp xếp: Mặc định theo thứ tự hiển thị (display_order), có thể sort theo giá, tên |

## 9. Dữ liệu liên quan
### Input
- Category ID (optional)
- Search keyword (optional)
- Page, limit (pagination)
- Language (optional, default: vi)
- Table ID (optional, từ QR code)

### Output
- Danh sách categories: id, name, display_order, image_url
- Danh sách menu items: id, name, description, price, image_url, category_id, is_available, display_order, allergens[], tags[], variants[]
- Chi tiết món: thêm nutrition_info, preparation_time, ingredients[]

## 10. Giao diện liên quan
- Trang thực đơn (/menu)
- Modal chi tiết món ăn
- Thanh tìm kiếm, bộ lọc danh mục
- Trang chủ (featured items)

## 11. Yêu cầu phi chức năng
| Yêu cầu | Chi tiết |
|---------|----------|
| **Hiệu năng** | Tải trang < 1s, API response < 300ms |
| **Cache** | Cache menu 5-10 phút, invalidate khi Manager cập nhật |
| **Hình ảnh** | CDN cho hình ảnh, WebP format, responsive images |
| **Khả dụng** | 99.9% |

## 12. Use Case liên quan
- **Extend**: UC-03 Đặt món (từ xem thực đơn chuyển sang đặt)
- **Related**: UC-08 Quản lý thực đơn (Manager/Admin)

## 13. Lịch sử thay đổi
| Phiên bản | Ngày | Người tạo | Mô tả |
|-----------|------|-----------|-------|
| 1.0 | 2026-09-22 | System Analyst | Tạo mới |