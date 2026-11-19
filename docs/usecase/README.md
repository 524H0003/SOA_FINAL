# Danh mục Use Case theo Service

Tài liệu này tập trung vào **thiết kế phần mềm**, không mô tả hiện trạng mã nguồn hay kết quả kiểm thử. Mỗi service có một file đặc tả riêng với 38 use case theo convention **fully dressed** — mỗi UC là một bảng liên tục hai cột `Field | Description`.

Convention này là lựa chọn dự án, không phải định dạng bắt buộc quốc tế. Các cột bao gồm thông tin UC, các bước chính, luồng phụ, luồng ngoại lệ, quy tắc nghiệp vụ, dữ liệu và tiêu chí nghiệm thu, ghi trong cùng một bảng.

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
3. [Sơ đồ hoạt động](../diagrams/05-activities/) — luồng giữ chỗ, khóa báo giá và thanh toán; có bất nhất được ghi ở OI-007.
4. Mỗi file service — chi tiết từng use case theo bảng.

## Quy ước

- **TBD** — chính sách chưa được phê duyệt; không tự điền ngưỡng, tiền tệ, thời gian hay quyền.
- **Design** — yêu cầu đề xuất cần stakeholder duyệt trước nghiệm thu.
- **Assumption** — giả định mô hình, cần xác nhận.
- Các ID UC, AF, EF, AC, BR, FR, OI, ACT giữ nguyên giữa các tài liệu; không tạo mới hay thay đổi ý nghĩa.
- Không đề cập hiện trạng mã nguồn, endpoint, schema hay kết quả kiểm thử trong các file này.
