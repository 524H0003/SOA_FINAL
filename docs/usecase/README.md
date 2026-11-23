# Mô tả Use Case

Tài liệu này là chỉ mục các đặc tả thiết kế. Mỗi service nghiệp vụ có một tệp đặc tả riêng. 37 Use Case dùng mẫu 14 trường theo `CONSTRAINTS.md` §13.9. Mỗi Use Case là một bảng Markdown có hai cột: `Trường thông tin | Nội dung chi tiết`.

Mỗi bảng có đúng 14 trường theo thứ tự bắt buộc. Các trường gồm định danh, trạng thái, tác nhân, mục tiêu, điều kiện, luồng chính, luồng thay thế, luồng ngoại lệ, quy tắc nghiệp vụ và yêu cầu phi chức năng được tập trung tại tài liệu tổng quan. Dữ liệu và thông tin chấp nhận được ghi trong các trường liên quan. Mẫu không có dòng thừa.

## Các service

| Service | Tệp | Mã UC | Mô tả ngắn |
| --- | --- | --- | --- |
| User | [user-service.md](user-service.md) | UC-001–UC-006 | Đăng ký, đăng nhập, đăng xuất, quản lý hồ sơ, quản trị tài khoản và phân quyền. |
| Restaurant | [restaurant-service.md](restaurant-service.md) | UC-007–UC-012 | Xem nhà hàng và thực đơn. Quản lý chi nhánh, thực đơn, bàn và phiên phục vụ. |
| Order | [order-service.md](order-service.md) | UC-013–UC-018 | Chuẩn bị đơn, chốt báo giá, sửa hoặc hủy đơn, theo dõi đơn và xử lý đơn hàng trong bếp. |
| Inventory | [inventory-service.md](inventory-service.md) | UC-019–UC-028 | Quản lý nguyên liệu, kho, định mức, nhập xuất, kiểm kê, giữ chỗ, tiêu thụ tồn và đối soát cuối ngày. |
| Payment | [payment-service.md](payment-service.md) | UC-029–UC-033 | Thanh toán đơn, xử lý trực tuyến và tiền mặt, xác nhận kết quả, tra cứu giao dịch. Không hỗ trợ hoàn tiền. |
| Promotion | [promotion-service.md](promotion-service.md) | UC-034–UC-037 | Quản lý chiến dịch, áp mã, giữ và chốt lượt ưu đãi, báo cáo sử dụng. |

## Thứ tự đọc

1. [Tổng quan chung](../USE_CASE.md) — tác nhân, quy tắc nghiệp vụ, truy vết, vấn đề mở và kiểm tra chất lượng.
2. [Tổng quan Use Case hệ thống](../diagrams/04-use-cases/00-system-overview.puml) và [Use Case theo service](../diagrams/04-use-cases/) — ý định thiết kế và quan hệ.
3. [Sơ đồ hoạt động](../diagrams/05-activities/) — luồng giữ chỗ, khóa báo giá và thanh toán.
4. Tệp từng service — đặc tả chi tiết trong bảng 14 trường.

## Quy ước

- **TBD** — chính sách chưa được duyệt. Không tự thêm ngưỡng, tiền tệ, thời gian hoặc quyền. Hiện không còn TBD mở. Chính sách đã duyệt được ghi trực tiếp trong các trường.
- **Thiết kế** — yêu cầu đề xuất. Các bên liên quan phải phê duyệt trước khi chấp nhận.
- **Giả định** — giả định khi mô hình hóa. Các bên liên quan phải xác nhận.
- Mã UC, AF, EF, AC, BR, FR và ACT giữ nguyên giữa các tài liệu. Không tạo mã mới và không đổi nghĩa mã cũ.

## Kiến trúc và thiết kế

Các hình dưới đây được tạo từ nguồn PlantUML. Dự án không dùng Mermaid hay kiểu tùy biến. Nguồn `.puml` nằm trong [docs/diagrams](../diagrams/).

![Sơ đồ thành phần](../public/07-architecture/component-diagram.png)

### Sơ đồ lớp miền theo service

![Miền User Auth](../public/07-architecture/domain/user-service.png)
![Miền Restaurant](../public/07-architecture/domain/restaurant-service.png)
![Miền Order](../public/07-architecture/domain/order-service.png)
![Miền Inventory](../public/07-architecture/domain/inventory-service.png)
![Miền Payment](../public/07-architecture/domain/payment-service.png)
![Miền Promotion](../public/07-architecture/domain/promotion-service.png)
![Miền Email](../public/07-architecture/domain/email-service.png)

### Sơ đồ trạng thái

![Sơ đồ trạng thái](../public/07-architecture/state-machine-diagram.png)

### Sơ đồ lớp phân tầng theo service

![User Auth phân tầng](../public/07-architecture/layered/user-service.png)
![Restaurant phân tầng](../public/07-architecture/layered/restaurant-service.png)
![Order phân tầng](../public/07-architecture/layered/order-service.png)
![Inventory phân tầng](../public/07-architecture/layered/inventory-service.png)
![Payment phân tầng](../public/07-architecture/layered/payment-service.png)
![Promotion phân tầng](../public/07-architecture/layered/promotion-service.png)
![Email phân tầng](../public/07-architecture/layered/email-service.png)

### Sơ đồ thực thể quan hệ

![ERD User Auth](../public/07-architecture/erd/user-service-erd.png)

![ERD Restaurant](../public/07-architecture/erd/restaurant-service-erd.png)

![ERD Order](../public/07-architecture/erd/order-service-erd.png)

![ERD Inventory](../public/07-architecture/erd/inventory-service-erd.png)

![ERD Payment](../public/07-architecture/erd/payment-service-erd.png)

![ERD Promotion](../public/07-architecture/erd/promotion-service-erd.png)

## Sơ đồ hoạt động và trình tự

Mỗi Use Case có một sơ đồ hoạt động. Sơ đồ trình tự được tạo khi đã định nghĩa. Toàn bộ nguồn và hình ảnh được tổ chức theo service tại đây:

- [Sơ đồ hoạt động](../diagrams/05-activities/)
- [Hình ảnh sơ đồ hoạt động](../public/05-activities/)
- [Sơ đồ trình tự](../diagrams/06-sequences/)
- [Hình ảnh sơ đồ trình tự](../public/06-sequences/)
