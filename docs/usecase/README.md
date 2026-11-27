# Mô tả Use Case

Tài liệu này là chỉ mục các đặc tả thiết kế. Mỗi service nghiệp vụ có một tệp đặc tả riêng cho **42 Use Case (`UC-001`–`UC-042`)** dùng mẫu 14 trường (`Trường thông tin | Nội dung chi tiết`).

Mỗi bảng có đúng 14 trường theo thứ tự bắt buộc. Các trường gồm định danh, trạng thái, tác nhân, mục tiêu, điều kiện, luồng chính, luồng thay thế, luồng ngoại lệ và quy tắc nghiệp vụ. Yêu cầu phi chức năng được tập trung tại [USE_CASE.md](../USE_CASE.md), không lặp lại trong bảng Use Case.

## Phạm vi Core MVP và Extended

Phân loại dưới đây là ưu tiên triển khai/demo, đồng bộ hoàn toàn với giao diện Frontend hiện tại.

- **Core MVP**: `UC-001`–`UC-006` (đăng nhập, đăng xuất, quản lý hồ sơ, quản trị tài khoản nhân sự + xóa mềm + email onboarding, phân quyền, **đăng ký khách hàng**), `UC-011`/`UC-012`, `UC-013`/`UC-014`, `UC-017`/`UC-018` (KDS), `UC-024`, `UC-027`–`UC-032`, `UC-035`/`UC-036`.
- **Extended / Vận hành mở rộng**: `UC-007`–`UC-010`, `UC-015`/`UC-016`, `UC-019`–`UC-023`, `UC-025`/`UC-026`, `UC-033`, `UC-034`/`UC-037`, `UC-038`–`UC-042` (Bảng giá NVL, Kiểm soát Date & in tem Date, Xuất hủy kho, Báo cáo Doanh thu & Ma trận Cost theo ngày, Phản hồi khách hàng), `FR-044`/`BR-021`.

## Các service

| Service | Tệp | Mã UC | Mô tả ngắn |
| --- | --- | --- | --- |
| User | [user-service.md](user-service.md) | UC-001–UC-006 | Đăng nhập, đăng xuất, quản lý hồ sơ cá nhân (khách hàng tự sửa), quản trị tài khoản nhân sự, phân quyền, **đăng ký khách hàng**. |
| Restaurant | [restaurant-service.md](restaurant-service.md) | UC-007–UC-012, UC-042 | Xem thực đơn, quản lý chi nhánh, thực đơn, bàn, phiên phục vụ và phản hồi khách hàng. |
| Order | [order-service.md](order-service.md) | UC-013–UC-018 | Chuẩn bị đơn, chốt báo giá, sửa hoặc hủy đơn, theo dõi đơn và xử lý đơn trên KDS. |
| Inventory | [inventory-service.md](inventory-service.md) | UC-019–UC-028, UC-038–UC-040 | Nguyên liệu, kho mặc định, bảng giá NVL, kiểm soát Date/tem Date, BOM, nhập/xuất/xuất hủy, kiểm kê và giữ tồn. |
| Payment | [payment-service.md](payment-service.md) | UC-029–UC-033 | Thanh toán đơn, trực tuyến và tiền mặt, xác nhận kết quả, tra cứu giao dịch. Không hoàn tiền. |
| Promotion | [promotion-service.md](promotion-service.md) | UC-034–UC-037, UC-041 | Quản lý chiến dịch, áp mã, giữ/chốt lượt ưu đãi, báo cáo sử dụng và ma trận Doanh thu & Cost theo ngày. |

## Thứ tự đọc

1. [Tổng quan chung](../USE_CASE.md) — tác nhân, quy tắc nghiệp vụ, truy vết và NFR.
2. [Tổng quan Use Case hệ thống](../diagrams/04-use-cases/00-system-overview.puml) và [Use Case theo service](../diagrams/04-use-cases/) — ý định thiết kế và quan hệ.
3. [Sơ đồ hoạt động](../diagrams/05-activities/) — luồng giữ chỗ, khóa báo giá và thanh toán.
4. Tệp từng service — đặc tả chi tiết trong bảng 14 trường.
5. [Kiến trúc](../ARCHITECTURE.md) — trách nhiệm service, dữ liệu và giao tiếp.
6. [Triển khai và giám sát](../DEPLOYMENT_MONITORING.md) — topology baseline, truy cập Internet, Prometheus và Grafana.
7. [Tích hợp và bảo mật](../INTEGRATION_SECURITY.md) — REST/event contract, RBAC qua `user_role`, xác thực cookie HttpOnly và bảo vệ API.
8. [Kế hoạch kiểm thử](../TEST_PLAN.md) — truy vết FR/UC sang ca kiểm thử.
9. [Runbook demo](../DEMO_RUNBOOK.md) — luồng happy path, luồng lỗi và hướng dẫn xem dashboard.

## Quy ước

- **Giá trị đã chốt** — chính sách được quyết định trong lập kế hoạch và ghi trực tiếp trong các trường.
- **Thiết kế** — yêu cầu trong baseline thiết kế cho phạm vi đồ án.
- Mọi thay đổi mã (`UC`, `FR`, `BR`, `ACT`) được đồng bộ nhất quán giữa tài liệu đặc tả và các sơ đồ liên quan.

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
![Miền Email](../public/07-architecture/domain/email-service.png)

### Sơ đồ trạng thái

![Sơ đồ trạng thái](../public/07-architecture/state-machines/inventory-hold-state.png)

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

![ERD Email](../public/07-architecture/erd/email-service-erd.png)

## Sơ đồ hoạt động và trình tự

Mỗi Use Case có một sơ đồ hoạt động và một sơ đồ trình tự tương ứng tại:

- [Sơ đồ hoạt động](../diagrams/05-activities/)
- [Hình ảnh sơ đồ hoạt động](../public/05-activities/)
- [Sơ đồ trình tự](../diagrams/06-sequences/)
- [Hình ảnh sơ đồ trình tự](../public/06-sequences/)
