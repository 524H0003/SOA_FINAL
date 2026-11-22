# Danh mục Use Case theo Service

Tài liệu này tập trung vào **thiết kế phần mềm**, không mô tả hiện trạng mã nguồn hay kết quả kiểm thử. Mỗi service có một file đặc tả riêng với 38 use case theo quy chuẩn **Use Case Description 15 trường** tại `CONSTRAINTS.md` §13.9. Mỗi UC là một bảng Markdown hai cột `Field | Description`, dùng thống nhất giữa các service.

Các bảng gồm đúng 15 trường: thông tin nhận diện và trạng thái, tác nhân, mục tiêu, điều kiện, luồng cơ bản, luồng thay thế, luồng ngoại lệ, quy tắc nghiệp vụ và yêu cầu phi chức năng. Nội dung dữ liệu và tiêu chí nghiệm thu được tích hợp vào các trường phù hợp, không tạo thêm dòng ngoài template.

## Danh sách service

| Service | File | UC ID | Mô tả ngắn |
| --- | --- | --- | --- |
| User | [user-service.md](user-service.md) | UC-001–UC-006 | Đăng ký, đăng nhập, đăng xuất, hồ sơ, quản trị tài khoản và phân quyền. |
| Restaurant | [restaurant-service.md](restaurant-service.md) | UC-007–UC-012 | Xem nhà hàng/đơn, quản lý chi nhánh, thực đơn, bàn và phiên phục vụ. |
| Cart | [cart-service.md](cart-service.md) | UC-013–UC-018 | Chuẩn bị giỏ, chốt báo giá, sửa/hủy đơn, theo dõi và xử lý công việc bếp. |
| Inventory | [inventory-service.md](inventory-service.md) | UC-019–UC-028 | Danh mục nguyên liệu, kho, định mức, nhập/xuất, kiểm kê, giữ và chốt tồn. |
| Payment | [payment-service.md](payment-service.md) | UC-029–UC-034 | Thanh toán đơn, thanh toán trực tuyến, tiền mặt, xác nhận kết quả, tra cứu và hoàn tiền. |
| Promotion | [promotion-service.md](promotion-service.md) | UC-035–UC-038 | Chiến dịch, áp dụng mã, giữ/chốt lượt và báo cáo sử dụng. |

## Đọc từ đầu

1. [Tổng quan chung](../USE_CASE.md) — actors, business rules, yêu cầu truy vết, vấn đề mở và kiểm tra chất lượng.
2. [Sơ đồ use-case](../use-case-diagram.puml) và [sơ đồ theo service](../diagrams/04-use-cases/) — ý định thiết kế, không chứng minh triển khai.
3. [Sơ đồ hoạt động](../diagrams/05-activities/) — luồng giữ chỗ, khóa báo giá và thanh toán.
4. Mỗi file service — chi tiết từng use case theo bảng.

## Quy ước

- **TBD** — chính sách chưa được phê duyệt; không tự điền ngưỡng, tiền tệ, thời gian hay quyền. Hiện không còn TBD mở trong các đặc tả; mọi chính sách đã chốt được ghi tại mục “Quyết định đã chốt” trong [tổng quan](../USE_CASE.md).
- **Design** — yêu cầu đề xuất cần stakeholder duyệt trước nghiệm thu.
- **Assumption** — giả định mô hình, cần xác nhận.
- Các ID UC, AF, EF, AC, BR, FR, OI, ACT giữ nguyên giữa các tài liệu; không tạo mới hay thay đổi ý nghĩa.
- Không đề cập hiện trạng mã nguồn, endpoint, schema hay kết quả kiểm thử trong các file này.

# Use Case Descriptions

## Kiến trúc và thiết kế

Các hình bên dưới được sinh từ PlantUML, không dùng Mermaid và không có styling. Nguồn `.puml` nằm trong [docs/diagrams](../diagrams/).

![Component Diagram](../public/07-architecture/component-diagram.png)

#### Domain Class Diagram (theo service)

![User Auth Domain](../public/07-architecture/domain/user-service.png)
![Restaurant Domain](../public/07-architecture/domain/restaurant-service.png)
![Cart Domain](../public/07-architecture/domain/cart-service.png)
![Inventory Domain](../public/07-architecture/domain/inventory-service.png)
![Payment Domain](../public/07-architecture/domain/payment-service.png)
![Promotion Domain](../public/07-architecture/domain/promotion-service.png)
![Email Domain](../public/07-architecture/domain/email-service.png)

![State Machine Diagram](../public/07-architecture/state-machine-diagram.png)

#### Layered Class Diagram (theo service)

![User Auth Layered](../public/07-architecture/layered/user-service.png)
![Restaurant Layered](../public/07-architecture/layered/restaurant-service.png)
![Cart Layered](../public/07-architecture/layered/cart-service.png)
![Inventory Layered](../public/07-architecture/layered/inventory-service.png)
![Payment Layered](../public/07-architecture/layered/payment-service.png)
![Promotion Layered](../public/07-architecture/layered/promotion-service.png)
![Email Layered](../public/07-architecture/layered/email-service.png)

![User Auth ERD](../public/07-architecture/erd/user-service-erd.png)

![Restaurant ERD](../public/07-architecture/erd/restaurant-service-erd.png)

![Order/Cart ERD](../public/07-architecture/erd/cart-service-erd.png)

![Inventory ERD](../public/07-architecture/erd/inventory-service-erd.png)

![Payment ERD](../public/07-architecture/erd/payment-service-erd.png)

![Promotion ERD](../public/07-architecture/erd/promotion-service-erd.png)

## Activity and sequence diagrams

Each use case has an activity diagram and, where defined, a sequence diagram. The complete service-organized source and rendered image trees are available here:

- [Activity diagrams](../diagrams/05-activities/)
- [Activity diagram images](../public/05-activities/)
- [Sequence diagrams](../diagrams/06-sequences/)
- [Sequence diagram images](../public/06-sequences/)
