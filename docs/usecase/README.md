# Mô tả Use Case

Tài liệu này là chỉ mục các đặc tả thiết kế. Mỗi service nghiệp vụ có một tệp đặc tả riêng cho **44 Use Case (`UC-001`–`UC-005`, `UC-007`–`UC-045`, lược bỏ `UC-006`)** dùng mẫu 14 trường (`Trường thông tin | Nội dung chi tiết`).

Mỗi bảng có đúng 14 trường theo thứ tự bắt buộc. Các trường gồm định danh, tên, phiên bản/trạng thái, ưu tiên, tác nhân chính/phụ, mô tả, sự kiện kích hoạt, điều kiện, luồng chính, luồng thay thế, luồng ngoại lệ và quy tắc nghiệp vụ. Yêu cầu phi chức năng được tập trung tại [USE_CASE.md](../USE_CASE.md), không lặp lại trong bảng Use Case.

## Phạm vi Core MVP và Extended

Phân loại dưới đây xác định mức ưu tiên xây dựng và trình diễn kịch bản chính:

- **Core MVP**: `UC-001`–`UC-005` (đăng nhập, đăng xuất, hồ sơ nhân sự, quản trị nhân sự + xóa mềm, phân quyền RBAC 16-bit; lược bỏ `UC-006`), `UC-007`, `UC-011`–`UC-012`, `UC-013`–`UC-014`, `UC-017`–`UC-018` (KDS theo phân khu), `UC-024`, `UC-027`–`UC-032`, `UC-035`–`UC-036`, `UC-045` (thanh toán gộp phiên bàn và ghi nhận tiền tip).
- **Extended / Vận hành mở rộng**: `UC-008` *(mở rộng đa chi nhánh sau này — mặc định 1 chi nhánh đơn lẻ)*, `UC-009`–`UC-010`, `UC-015`–`UC-016`, `UC-019`–`UC-023`, `UC-025`–`UC-026` (kèm cảnh báo tồn thấp), `UC-033`, `UC-034`, `UC-037`, `UC-038`–`UC-044` (bảng giá NVL, kiểm soát Date / mẫu BTP / mẫu tem nhiệt & in tem Date, xuất hủy kho, báo cáo Doanh thu / Ma trận Giá vốn / Quỹ Tip, đánh giá khách hàng, nhà cung cấp & PO nhập kho, yêu cầu phục vụ tại bàn), `FR-044` / `BR-021`.

## Các service

| Service | Tệp | Mã UC | Mô tả ngắn |
| --- | --- | --- | --- |
| User | [user-service.md](user-service.md) | UC-001–UC-005 | Đăng nhập, đăng xuất, xem hồ sơ nhân sự, quản trị nhân sự và phân quyền RBAC 16-bit (lược bỏ `UC-006`). |
| Restaurant | [restaurant-service.md](restaurant-service.md) | UC-007–UC-012, UC-042, UC-044 | Thực đơn (ảnh, nhãn nổi bật, phân khu, SOP), chi nhánh, bàn/khu vực/đặt bàn, phiên phục vụ QR, yêu cầu phục vụ tại bàn và đánh giá khách hàng. |
| Order | [order-service.md](order-service.md) | UC-013–UC-018 | Chuẩn bị đơn theo đợt, chốt báo giá, sửa hoặc hủy đơn, theo dõi đơn và xử lý KDS theo phân khu. |
| Inventory | [inventory-service.md](inventory-service.md) | UC-019–UC-028, UC-038–UC-040, UC-043 | Nguyên liệu kèm ngưỡng tồn thấp, kho mặc định, NCC & PO nhập kho, bảng giá NVL, Date/BTP/tem nhiệt, BOM, nhập/xuất/xuất hủy, kiểm kê và giữ tồn. |
| Payment | [payment-service.md](payment-service.md) | UC-029–UC-033, UC-045 | Thanh toán đơn lẻ, trực tuyến (`sepay.vn`), tiền mặt, xác nhận kết quả, giao dịch/biên nhận, thanh toán gộp phiên bàn và Quỹ Tip Pool. Không hoàn tiền. |
| Promotion | [promotion-service.md](promotion-service.md) | UC-034–UC-037, UC-041 | Chiến dịch và voucher công khai/riêng tư, áp mã, giữ/chốt lượt ưu đãi, báo cáo sử dụng và báo cáo tổng hợp Doanh thu / Giá vốn / Quỹ Tip. |

## Thứ tự đọc

1. [Tổng quan chung](../USE_CASE.md) — tác nhân, quy tắc nghiệp vụ, truy vết và NFR.
2. [Tổng quan Use Case hệ thống](../diagrams/04-use-cases/00-system-overview.puml) và [Use Case theo service](../diagrams/04-use-cases/) — ý định thiết kế và quan hệ.
3. [Sơ đồ hoạt động](../diagrams/05-activities/) — luồng giữ chỗ, khóa báo giá, thanh toán, PO và kiểm soát Date.
4. Tệp từng service — đặc tả chi tiết trong bảng 14 trường.
5. [Kiến trúc](../ARCHITECTURE.md) — trách nhiệm service, dữ liệu và giao tiếp.
6. [Triển khai và giám sát](../DEPLOYMENT_MONITORING.md) — topology baseline, truy cập Internet, Prometheus và Grafana.
7. [Tích hợp và bảo mật](../INTEGRATION_SECURITY.md) — REST/event contract, RBAC 16-bit qua `user_role`, xác thực cookie HttpOnly và bảo vệ API.
8. [Kế hoạch kiểm thử](../TEST_PLAN.md) — truy vết FR/UC sang 49 ca kiểm thử (`TC-001`–`TC-049`).
9. [Runbook demo](../DEMO_RUNBOOK.md) — luồng happy path, luồng lỗi và hướng dẫn xem dashboard.

## Quy ước

- **Giá trị đã chốt** — chính sách được quyết định trong lập kế hoạch và ghi trực tiếp trong các trường.
- **Thiết kế** — yêu cầu trong baseline thiết kế cho phạm vi đồ án.
- Mọi thay đổi mã (`UC`, `FR`, `BR`, `ACT`, `SYS`, `TC`) được đồng bộ nhất quán giữa tài liệu đặc tả và các sơ đồ liên quan.

## Kiến trúc và thiết kế

Các hình dưới đây được tạo từ nguồn PlantUML nằm trong [docs/diagrams](../diagrams/).

![Sơ đồ thành phần](../public/07-architecture/component-diagram.png)

![Sơ đồ triển khai](../public/07-architecture/deployment-diagram.png)

### Sơ đồ lớp miền theo service

![Miền User Auth](../public/07-architecture/domain/user-service.png)
![Miền Restaurant](../public/07-architecture/domain/restaurant-service.png)
![Miền Order](../public/07-architecture/domain/order-service.png)
![Miền Inventory](../public/07-architecture/domain/inventory-service.png)
![Miền Payment](../public/07-architecture/domain/payment-service.png)
![Miền Promotion](../public/07-architecture/domain/promotion-service.png)

### Sơ đồ trạng thái

![Sơ đồ trạng thái](../public/07-architecture/state-machines/inventory-hold-state.png)

### Sơ đồ lớp phân tầng theo service

![User Auth phân tầng](../public/07-architecture/layered/user-service.png)
![Restaurant phân tầng](../public/07-architecture/layered/restaurant-service.png)
![Order phân tầng](../public/07-architecture/layered/order-service.png)
![Inventory phân tầng](../public/07-architecture/layered/inventory-service.png)
![Payment phân tầng](../public/07-architecture/layered/payment-service.png)
![Promotion phân tầng](../public/07-architecture/layered/promotion-service.png)

### Sơ đồ thực thể quan hệ

![ERD User Auth](../public/07-architecture/erd/user-service-erd.png)

![ERD Restaurant](../public/07-architecture/erd/restaurant-service-erd.png)

![ERD Order](../public/07-architecture/erd/order-service-erd.png)

![ERD Inventory](../public/07-architecture/erd/inventory-service-erd.png)

![ERD Payment](../public/07-architecture/erd/payment-service-erd.png)

![ERD Promotion](../public/07-architecture/erd/promotion-service-erd.png)

## Sơ đồ hoạt động và trình tự

Mỗi Use Case có một sơ đồ hoạt động và một sơ đồ trình tự tương ứng tại:

- [Sơ đồ hoạt động](../diagrams/05-activities/)
- [Hình ảnh sơ đồ hoạt động](../public/05-activities/)
- [Sơ đồ trình tự](../diagrams/06-sequences/)
- [Hình ảnh sơ đồ trình tự](../public/06-sequences/)
