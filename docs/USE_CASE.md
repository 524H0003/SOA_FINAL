# Đặc tả Use Case — SOA_FINAL

## Mục lục

- [1. Thông tin tài liệu](#1-thông-tin-tài-liệu)
- [2. Giới thiệu](#2-giới-thiệu)
- [3. Tác nhân](#3-tác-nhân)
- [4. Tổng quan Use Case](#4-tổng-quan-use-case)
- [5. Đặc tả Use Case](#5-đặc-tả-use-case)
- [6. Ma trận quan hệ](#6-ma-trận-quan hệ)
- [7. Ma trận truy vết yêu cầu](#7-ma-trận-truy-vết-yêu-cầu)
- [8. Tóm tắt quy tắc nghiệp vụ](#8-tóm-tắt-quy-tắc-nghiệp-vụ)
- [9. Kiểm tra chất lượng](#9-kiểm-tra-chất-lượng)
- [10. Yêu cầu phi chức năng (NFR)](#10-yêu-cầu-phi-chức-năng-nfr)

## 1. Thông tin tài liệu

| Trường | Nội dung |
| --- | --- |
| Tên tài liệu | Đặc tả Use Case — Tổng quan và chỉ mục thiết kế |
| Tên dự án | SOA_FINAL — Hệ thống quản lý nhà hàng lẩu theo hướng service |
| Phiên bản | 2.0 |
| Trạng thái | Đã đồng bộ với Frontend |
| Ngày tạo | 2026-11-22 |
| Ngày cập nhật | 2026-11-23 |
| Người viết | Nhóm phát triển SOA_FINAL |
| Vai trò tài liệu | Định nghĩa ACT, UC, FR, BR và quan hệ giữa chúng. Đặc tả chi tiết nằm trong sáu tài liệu service ở phần 5. |

## 2. Giới thiệu

### Mục đích

Tài liệu này là tổng quan và chỉ mục chung của **42 Use Case** hệ thống (`UC-001`–`UC-042`). Các Use Case thuộc sáu miền nghiệp vụ: User, Restaurant, Order, Inventory, Payment và Promotion. Email là service hỗ trợ gửi thông báo onboarding, không có Use Case nghiệp vụ riêng. Độc giả gồm chuyên viên phân tích, kiến trúc sư, lập trình viên, kỹ sư kiểm thử và người phê duyệt nghiệp vụ.

Hành vi và luồng trong tài liệu mô tả mục tiêu thiết kế đã đồng bộ với giao diện Frontend hiện tại. Giả định và chính sách đã chốt được ghi trực tiếp trong trường quy tắc nghiệp vụ và luồng.

### Phạm vi

Luồng chính gồm: chọn món → chuẩn bị đơn → kiểm tra giá, món và phiên bàn → giữ nguyên liệu và voucher nếu có → xác nhận báo giá → khóa thanh toán và bảo vệ hold → thu tiền → xác minh kết quả → tiêu thụ tồn hoặc lượt ưu đãi → xác nhận đơn → bếp KDS hoàn tất món → đóng phiên và gửi phản hồi khách hàng.

Phạm vi gồm **tài khoản khách hàng (tự đăng ký, tự sửa hồ sơ)**, tài khoản nhân sự, quyền, chi nhánh, thực đơn, bàn, phản hồi khách hàng, đơn, công việc bếp KDS, kho mặc định, nguyên liệu, bảng giá NVL, kiểm soát hạn sử dụng / in tem Date, xuất hủy kho, thanh toán, ưu đãi và báo cáo Doanh thu & Ma trận Cost. Order sở hữu đơn và báo giá. Payment sở hữu giao dịch tiền, không sở hữu nội dung đơn. Email sở hữu dữ liệu email đã gửi.

Kế toán, hóa đơn thuế, giao nhận bên thứ ba, đặt bàn theo lịch, mua hàng và phê duyệt nhà cung cấp nằm ngoài đặc tả chi tiết.

### Thuật ngữ và viết tắt

| Thuật ngữ | Định nghĩa |
| --- | --- |
| Use Case nghiệp vụ | Mục tiêu của tổ chức. Dùng để nhóm mục tiêu nghiệp vụ, không tạo UC trùng. |
| Use Case hệ thống | Tác nhân tương tác với hệ thống để đạt một kết quả rõ ràng. `UC-002`–`UC-042` thuộc loại này. |
| Yêu cầu chức năng / FR | Nghĩa vụ hành vi có thể kiểm thử và truy vết đến UC. Một FR liên quan nhiều UC. |
| Giữ chỗ / Hold | Giữ nguyên liệu khả dụng hoặc lượt voucher. Chưa trừ tồn vật lý và chưa tiêu thụ lượt. |
| Báo giá / Quote | Bản chụp báo giá có phiên bản do Order quản lý. Bản chụp gồm món, giá, giảm giá, thuế, tiền tệ và tổng phải trả. |
| Lần thử thanh toán | Một lần thử thu tiền gắn với báo giá đã khóa. Retry cùng định danh không tự trở thành lần thu mới. |
| Tính idempotent | Yêu cầu hoặc sự kiện lặp cùng định danh và nội dung không tạo thêm tác động nghiệp vụ. |
| BOM / RBAC | Định mức nguyên liệu món ăn / phân quyền theo vai trò Bitmask 8-bit. |
| Include / Extend / Generalization | Hành vi bắt buộc dùng lại / mở rộng có điều kiện / chuyên biệt hóa. |

Nhóm mục tiêu tổ chức: phục vụ và thu tiền lượt khách (`UC-006`–`UC-007`, `UC-010`–`UC-018`, `UC-029`–`UC-033`, `UC-042`); quản trị chi nhánh, thực đơn và bảng giá/kho (`UC-008`–`UC-009`, `UC-019`–`UC-028`, `UC-038`–`UC-040`); vận hành ưu đãi và báo cáo (`UC-034`–`UC-037`, `UC-041`); kiểm soát truy cập nhân sự (`UC-001`–`UC-005`).

### Tài liệu tham chiếu

| Mã | Tài liệu tham chiếu | Cách dùng |
| --- | --- | --- |
| R01 | [README](../README.md), [AGENTS](../AGENTS.md) | Giới thiệu dự án và quy chuẩn tài liệu. |
| R02 | [Tổng quan Use Case hệ thống](diagrams/04-use-cases/00-system-overview.puml), [Use Case theo service](diagrams/04-use-cases/) | Tham chiếu tác nhân, mục tiêu và quan hệ thiết kế. |
| R03 | [Hoạt động theo service](diagrams/05-activities/) | Tham chiếu luồng thiết kế. Thời điểm khóa và giữ chỗ đã chốt. |
| R04 | [Đặc tả User](usecase/user-service.md), [Restaurant](usecase/restaurant-service.md), [Order](usecase/order-service.md) | Ba tệp đầu trong chuỗi 41 đặc tả 14 trường. |
| R05 | [Đặc tả Inventory](usecase/inventory-service.md), [Payment](usecase/payment-service.md), [Promotion](usecase/promotion-service.md) | Ba tệp còn lại trong chuỗi 41 đặc tả 14 trường. |
| R06 | [Sơ đồ trình tự theo service](diagrams/06-sequences/), [Checkout & Payment Sequence](diagrams/06-sequences/checkout_payment_sequence.puml) | Tham chiếu tương tác liên service và hợp đồng sự kiện thiết kế. |
| R07 | [Sơ đồ thành phần](diagrams/07-architecture/component-diagram.puml), [Choreography Flow](diagrams/07-architecture/choreography-flow.puml), [Order & Payment Design Class](diagrams/07-architecture/order_payment_design_class.puml) | Tham chiếu phân rã service, broker và luồng điều phối. |
| R08 | [ERD theo service](diagrams/07-architecture/erd/) | Tham chiếu cấu trúc dữ liệu database-per-service. |
| R09 | [Quote State](diagrams/07-architecture/state-machines/quote-state.puml), [Voucher Hold State](diagrams/07-architecture/state-machines/voucher-hold-state.puml), [Order State](diagrams/07-architecture/state-machines/order-state.puml), [Payment Attempt State](diagrams/07-architecture/state-machines/payment-attempt-state.puml), [Inventory Hold State](diagrams/07-architecture/state-machines/inventory-hold-state.puml), [User State](diagrams/07-architecture/state-machines/user-state.puml), [Menu Item State](diagrams/07-architecture/state-machines/menu-item-state.puml), [Email State](diagrams/07-architecture/state-machines/email-state.puml) | Tham chiếu vòng đời và chuyển trạng thái hợp lệ. |
| R10 | [Kiến trúc](ARCHITECTURE.md), [Triển khai và giám sát](DEPLOYMENT_MONITORING.md), [Tích hợp và bảo mật](INTEGRATION_SECURITY.md) | Tham chiếu thiết kế bổ sung hướng tới rubric 9.0–10.0. |
| R11 | [Kế hoạch kiểm thử](TEST_PLAN.md), [Runbook demo](DEMO_RUNBOOK.md), [Rubric](assignment_resources/rubric.md) | Tham chiếu truy vết kiểm thử, kịch bản demo và tiêu chí đánh giá. |
| R12 | Phạm vi thiết kế được yêu cầu | Sáu service nghiệp vụ, tách Order và Payment, cộng Email service hỗ trợ. Mỗi service sở hữu DB. Giao tiếp qua REST/gRPC hoặc broker. |

### Phạm vi Core MVP và Extended

Phân loại dưới đây là ưu tiên triển khai/demo để đạt điểm rubric cao nhất trong thời gian có hạn.

**Core MVP** (ưu tiên cao, demo được trong runbook):
- `UC-001`–`UC-003`: Đăng nhập, đăng xuất, quản lý hồ sơ cá nhân (khách hàng tự sửa)
- `UC-004`/`UC-005`: Quản trị tài khoản nhân sự (tạo, sửa, khóa, xóa mềm, email onboarding), phân quyền Bitmask
- `UC-006`: **Đăng ký tài khoản khách hàng**
- `UC-011`/`UC-012`: Mở/đóng phiên phục vụ bàn
- `UC-013`/`UC-014`: Chuẩn bị đơn, chốt báo giá
- `UC-017`/`UC-018`: Theo dõi đơn, xử lý bếp trên KDS
- `UC-024`: Kiểm kê tồn kho và chốt sổ cuối ngày
- `UC-027`–`UC-032`: Giữ nguyên liệu, chốt/giải phóng giữ, thanh toán đơn, trực tuyến, tiền mặt, xác nhận kết quả
- `UC-035`/`UC-036`: Áp mã, giữ/chốt lượt voucher

**Extended/Deferred** (đã có giao diện vận hành bổ sung):
- `UC-008`–`UC-010`: Quản lý chi nhánh, thực đơn, bàn
- `UC-015`/`UC-016`: Sửa/hủy đơn chưa thanh toán
- `UC-019`–`UC-023`, `UC-025`/`UC-026`: Quản lý nguyên liệu, kho mặc định chi nhánh, BOM, nhập/xuất, điều chỉnh sai lệch, tra cứu tồn kho
- `UC-033`: Tra cứu giao dịch và biên nhận
- `UC-034`/`UC-037`: Quản lý chiến dịch, báo cáo sử dụng ưu đãi
- `UC-038`–`UC-042`: Quản lý bảng giá NVL, kiểm soát Date & in tem Date, xuất hủy kho, báo cáo Doanh thu & Ma trận Cost theo ngày, gửi & xem phản hồi khách hàng
- `FR-044`/`BR-021`: Cấu hình và định tuyến nhiều cổng thanh toán; sepay.vn vẫn là cổng demo mặc định.

Hệ thống sử dụng dải ID **`UC-001`–`UC-042`** (42 Use Case). Khách hàng có thể tự đăng ký tài khoản (`UC-006`), tự sửa hồ sơ (`UC-003`), và gọi món qua QR/phiên bàn.

### Tổng quan hệ thống

| Miền | Trách nhiệm thiết kế | Dữ liệu sở hữu |
| --- | --- | --- |
| User | Danh tính, phiên, **quản lý hồ sơ (khách hàng tự sửa)**, quản trị tài khoản nhân sự và quyền. | Tài khoản, thông tin xác thực, phiên, quyền. |
| Restaurant | Chi nhánh, thực đơn, giá, trạng thái bán, phục vụ bàn và phản hồi khách hàng. | Chi nhánh, món/danh mục, bàn, phiên phục vụ, phản hồi khách hàng. |
| Order | Chuẩn bị đơn, chốt/sửa/hủy đơn, quote và tiến độ chế biến KDS. | Đơn, dòng món, quote có phiên bản, tiến độ phục vụ. |
| Inventory | Nguyên liệu, bảng giá NVL, kho mặc định, BOM, nhập/xuất/xuất hủy, tem Date, kiểm kê và giữ tồn. | Danh mục, lịch sử giá NVL, lô/nguồn, tồn, ledger, quy chuẩn & tem Date, xuất hủy, định mức và hold. |
| Payment | Lần thử thu tiền, xác minh kết quả và biên nhận. | Attempt, giao dịch, chứng cứ và sự kiện kết quả. |
| Promotion | Chiến dịch, điều kiện giảm giá, giữ/chốt lượt và báo cáo ưu đãi / doanh thu-cost. | Cấu hình ưu đãi, hold voucher và lịch sử sử dụng. |
| Email | Gửi email onboarding nhân sự và thông báo hệ thống qua Message Broker. | Email đã gửi, trạng thái gửi và mẫu email. |

Mỗi service chỉ đọc và ghi DB của mình. Không đọc hoặc JOIN DB chéo. Không tạo khóa ngoại hay giao dịch DB xuyên service. Giao tiếp qua REST/gRPC hoặc sự kiện qua broker. HTTP liên service dùng Client kế thừa BaseClient. Broker chỉ chuyển sự kiện, không quyết định kết quả thanh toán.

**Nguyên tắc cố định của luồng liên service:**

- `UC-014` xác nhận snapshot; `UC-029` khóa báo giá phục vụ thu tiền. Trình tự khóa: (1) Order chốt snapshot → (2) Inventory giữ chỗ (reserve) → (3) Payment khóa giao dịch (attempt).
- Trước thu tiền phải xác minh và bảo vệ hold nguyên liệu cùng lượt voucher nếu có; reserve không trừ tồn vật lý.
- Tiền chưa rõ thì giữ `PAYMENT_PENDING`, đối soát và không tự expire/release hold dù quá TTL gốc.
- Thành công đáng tin cậy dẫn đến chuyển lượng giữ sang trạng thái chờ đối soát cuối ngày; thất bại/hủy cuối cùng hợp lệ hoặc hết hạn đủ điều kiện chỉ release hold chưa xác nhận.
- Order chỉ xác nhận đơn khi payment thành công **và** Inventory xác nhận giữ tồn; physical stock chỉ giảm sau khi Quản lý chốt sổ cuối ngày hoặc lập phiếu xuất hủy (`UC-040`). Pick vật lý sau khi giữ tồn được xác nhận không trừ tồn lần hai.
- Dedup, thay đổi nghiệp vụ và outbox được ghi nhất quán trong giao dịch nội bộ; ack sau commit. Không tự phục hồi tồn/voucher khi tiền chưa rõ; chỉ xử lý theo kết quả đối soát.
- **Trừ tồn kho vật lý**: Thực hiện cuối ngày khi nhà hàng đóng cửa hoặc khi xuất hủy NVL hỏng/hết hạn (`UC-040`). Trong ngày, đơn bán chỉ trừ `available` (reserved), không trừ `physical`.
- **Thanh toán**: Payment Service ghi nhận và tạo biên nhận; sepay.vn là cổng demo/mặc định cho Core MVP. Hệ thống chỉ nhận tiền, không hỗ trợ hoàn tiền.

## 3. Tác nhân

### Quy ước đồng bộ thiết kế

| Chủ đề | Quyết định chốt | Nguồn chốt |
| --- | --- | --- |
| Định danh | Sử dụng 42 Use Case (`UC-001`–`UC-042`), `ACT-01`–`ACT-15`, `FR-002`–`FR-049`; **hỗ trợ tự đăng ký tài khoản khách hàng**. | Tài liệu này, TEST_PLAN.md |
| Quyền khách hàng | Khách hàng **có thể tự đăng ký tài khoản (UC-006)**, tự sửa hồ sơ (UC-003), gọi món qua QR / phiên bàn; gửi đánh giá trực tiếp sau khi dùng bữa (`UC-042`). | BR-002, INTEGRATION_SECURITY.md |
| Hồ sơ cá nhân | `UC-003` cho phép **khách hàng xem và sửa hồ sơ** (họ tên, SĐT, ngày sinh) qua Avatar (`GET/PUT /api/v1/users/me`); nhân sự chỉ xem, không sửa. | FR-004, UC-003 |
| Actor vận hành | `UC-008`/`UC-009`/`UC-038`/`UC-039` do `ACT-05` (Quản trị HTTT) chủ trì; `ACT-03` (Quản lý) bật/tắt trạng thái bán, vận hành kho, xuất hủy (`UC-040`), xem báo cáo (`UC-041`) và phản hồi (`UC-042`); `ACT-06` là Bếp (KDS). | Bảng UC phần 4 |
| REST và sự kiện | Endpoint dùng `/api/v1/...`; tên sự kiện bỏ hậu tố Event. | INTEGRATION_SECURITY.md |
| Thanh toán | sepay.vn là cổng demo/mặc định; nhiều cổng là khả năng mở rộng qua `FR-044`/`BR-021`. | FR-031, FR-044, BR-021 |

| Mã tác nhân | Tên tác nhân | Mô tả | Loại | Trách nhiệm |
| --- | --- | --- | --- | --- |
| ACT-01 | Khách hàng | Người **tự đăng ký tài khoản**, tự sửa hồ sơ, xem thực đơn, gọi món qua QR tại bàn, thanh toán và gửi đánh giá. | Tác nhân chính | **Đăng ký tài khoản (UC-006), sửa hồ sơ (UC-003),** xem món, đặt/xác nhận đơn, chọn phương thức thanh toán, gửi phản hồi. |
| ACT-02 | Nhân viên phục vụ | Nhân viên phục vụ kiêm thu ngân tại điểm bán (POS). | Tác nhân chính | Quản lý bàn, mở/đóng phiên bàn, hỗ trợ đơn, xác nhận thu tiền mặt. |
| ACT-03 | Quản lý | Người quản lý vận hành chi nhánh và kho hàng. | Tác nhân chính | Quản lý kho, nguyên liệu, BOM, nhập/xuất, kiểm kê, xuất hủy, bật/tắt trạng thái bán món, xem báo cáo & phản hồi. |
| ACT-04 | Nhân viên marketing | Người vận hành chương trình khuyến mãi. | Tác nhân chính | Thiết lập chiến dịch, mã giảm giá và theo dõi báo cáo sử dụng ưu đãi. |
| ACT-05 | Quản trị HTTT | Quản trị hệ thống thông tin và cấu hình tổng thể. | Tác nhân chính | Quản trị tài khoản nhân sự, phân quyền RBAC, quản lý chi nhánh, thực đơn, bảng giá NVL, cấu hình quy chuẩn Date, xem báo cáo & phản hồi. |
| ACT-06 | Bếp (KDS) | Bộ phận bếp vận hành màn hình KDS. | Tác nhân chính | Nhận đơn đã xác nhận, tick xong từng món hoặc xong toàn đơn (`SERVED` → `COMPLETED`), in tem Date NVL/BTP, xác nhận lấy nguyên liệu. |
| ACT-07 | User Service | Bên cung cấp danh tính cho service nghiệp vụ. | Hệ thống hỗ trợ | Xác thực phiên, cung cấp quyền đáng tin cậy. |
| ACT-08 | Restaurant Service | Bên cung cấp chi nhánh/bàn/món/giá/phản hồi. | Hệ thống hỗ trợ | Xác thực dữ liệu phục vụ checkout và lưu phản hồi khách hàng. |
| ACT-09 | Order Service | Chủ đơn và báo giá. | Hệ thống hỗ trợ | Yêu cầu giữ chỗ, cung cấp bản chụp, đồng bộ trạng thái đơn & KDS. |
| ACT-10 | Inventory Service | Chủ tồn, bảng giá NVL, Date và reservation. | Hệ thống hỗ trợ | Giữ, giải phóng hoặc tiêu thụ nguyên liệu, lưu giá NVL, in tem Date và xuất hủy kho. |
| ACT-11 | Payment Service | Chủ giao dịch tiền. | Hệ thống hỗ trợ | Khởi tạo thu, xác minh kết quả, phát sự kiện. |
| ACT-12 | Promotion Service | Chủ điều kiện và lượt ưu đãi. | Hệ thống hỗ trợ | Tính giảm giá, giữ và chốt lượt ưu đãi, tổng hợp báo cáo. |
| ACT-13 | Cổng/hệ thống thanh toán ngoài | Nhóm cổng thanh toán bên thứ ba; sepay.vn là cổng demo mặc định. | Hệ thống hỗ trợ | Trả kết quả xác minh theo cấu hình riêng. Hỗ trợ đối soát. |
| ACT-14 | Message Broker | Hạ tầng chuyển sự kiện (RabbitMQ). | Hệ thống hỗ trợ | Chuyển và phát lại sự kiện. Không bảo đảm exactly-once nếu thiếu dedup. |
| ACT-15 | Email Service | Service hỗ trợ gửi email hệ thống. | Hệ thống hỗ trợ | Nhận sự kiện từ broker để gửi email onboarding tài khoản nhân sự và lưu lịch sử gửi. |

## 4. Tổng quan Use Case

| Mã UC | Tên Use Case | Mô-đun | Tác nhân chính | Mô tả | Ưu tiên |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Đăng nhập hệ thống | User | ACT-01–ACT-06 | Xác thực và bắt đầu phiên có thời hạn cho khách hàng và nhân sự. | Cao |
| UC-002 | Đăng xuất phiên | User | ACT-01–ACT-06 | Kết thúc và thu hồi hiệu lực phiên. | Cao |
| UC-003 | Quản lý hồ sơ cá nhân | User | ACT-01–ACT-06 | Xem và sửa (khách hàng) / chỉ xem (nhân sự) thông tin tài khoản qua Avatar. | Trung bình |
| UC-004 | Quản trị tài khoản nhân sự | User | ACT-05 | Tạo (gửi email onboarding), điều chỉnh, khóa hoặc xóa mềm tài khoản nhân sự. | Cao |
| UC-005 | Phân quyền người dùng | User | ACT-05 | Cấp hoặc thu hồi vai trò công việc theo Bitmask 8-bit. | Cao |
| UC-006 | Đăng ký tài khoản khách hàng | User | ACT-01 | Khách hàng tự đăng ký tài khoản, nhận email chào mừng. | Cao |
| UC-007 | Xem thực đơn | Restaurant | ACT-01, ACT-02 | Xem chi nhánh, món, giá và trạng thái bán. Không cần đăng nhập. | Cao |
| UC-008 | Quản lý chi nhánh | Restaurant | ACT-05 | Khai báo hoặc cập nhật chi nhánh phục vụ. | Trung bình |
| UC-009 | Quản lý thực đơn | Restaurant | ACT-05 | Quản lý món, danh mục, giá; Quản lý chỉ bật/tắt trạng thái bán. | Cao |
| UC-010 | Quản lý bàn | Restaurant | ACT-02 | Cấu hình và theo dõi bàn kèm mã QR đặt món. | Trung bình |
| UC-011 | Mở phiên phục vụ bàn | Restaurant | ACT-02 | Bắt đầu lượt phục vụ gắn với bàn và chi nhánh. | Cao |
| UC-012 | Đóng phiên phục vụ bàn | Restaurant | ACT-02 | Kết thúc lượt phục vụ khi đủ điều kiện. | Cao |
| UC-013 | Chuẩn bị đơn | Order | ACT-01, ACT-02 | Chọn, sửa số lượng hoặc bỏ món. | Cao |
| UC-014 | Chốt báo giá | Order | ACT-01, ACT-02 | Xác thực dữ liệu, giữ tồn và xác nhận báo giá. | Cao |
| UC-015 | Sửa đơn chưa khóa | Order | ACT-01, ACT-02 | Sửa nội dung, báo giá lại và thay hold an toàn. | Trung bình |
| UC-016 | Hủy đơn | Order | ACT-01, ACT-02 | Vô hiệu báo giá và giải phóng cam kết đủ điều kiện. | Cao |
| UC-017 | Theo dõi đơn | Order | ACT-01, ACT-02 | Xem tiến độ và kết quả tiền, tồn nhất quán. | Cao |
| UC-018 | Xử lý bếp | Order | ACT-06 | Tiếp nhận đơn trên KDS, tick xong từng món hoặc xong toàn đơn (`SERVED` → `COMPLETED`). | Cao |
| UC-019 | Quản lý nguyên liệu | Inventory | ACT-03 | Khai báo/sửa NVL, tự gán kho mặc định chi nhánh, bắt buộc HSD khi tồn > 0. | Cao |
| UC-020 | Quản lý kho | Inventory | ACT-03, ACT-05 | Khai báo và lấy kho mặc định theo mô hình 1 chi nhánh = 1 kho mặc định. | Trung bình |
| UC-021 | Thiết lập định mức | Inventory | ACT-03 | Quản lý BOM có phiên bản và đơn vị rõ ràng. | Cao |
| UC-022 | Nhận hàng và ghi nguồn nguyên liệu | Inventory | ACT-03 | Nhập theo chứng từ, nguồn và lô. | Cao |
| UC-023 | Xuất và lấy nguyên liệu | Inventory | ACT-03, ACT-06 | Xuất hoặc lấy có truy vết. Không trừ tồn hai lần. | Cao |
| UC-024 | Kiểm kê tồn kho | Inventory | ACT-03 | Ghi số đếm, sai lệch và chốt sổ cuối ngày. | Trung bình |
| UC-025 | Điều chỉnh sai lệch tồn | Inventory | ACT-03 | Điều chỉnh được duyệt. Bảo vệ hold và lịch sử. | Cao |
| UC-026 | Tra cứu tồn kho | Inventory | ACT-03, ACT-05 | Xem tồn vật lý, tồn giữ và tồn khả dụng theo kho chi nhánh. | Cao |
| UC-027 | Giữ nguyên liệu cho checkout | Inventory | ACT-09 | Giữ nguyên tử theo BOM và có thời hạn. | Cao |
| UC-028 | Chốt hoặc giải phóng giữ nguyên liệu | Inventory | ACT-09 hoặc ACT-11 | Bảo vệ trạng thái chờ. Tiêu thụ hoặc giải phóng đúng điều kiện. | Cao |
| UC-029 | Thanh toán đơn hàng | Payment | ACT-01 hoặc ACT-02 | Khóa báo giá, bảo vệ hold và tạo lần thử thu. | Cao |
| UC-030 | Thanh toán trực tuyến | Payment | ACT-01 hoặc ACT-02 | Thu qua cổng và theo dõi kết quả đáng tin cậy. | Cao |
| UC-031 | Ghi nhận thanh toán tiền mặt | Payment | ACT-02 | Nhân viên phục vụ xác nhận tiền mặt thực nhận. | Cao |
| UC-032 | Xác nhận kết quả thanh toán | Payment | ACT-13 hoặc ACT-02 | Xác minh, lưu kết quả và phát sự kiện. | Cao |
| UC-033 | Tra cứu giao dịch và biên nhận | Payment | ACT-01 hoặc ACT-02 | Xem các lần thử thu và biên nhận đủ điều kiện. | Trung bình |
| UC-034 | Quản lý chiến dịch và voucher | Promotion | ACT-04, ACT-03, ACT-05 | Cấu hình ưu đãi. Bảo toàn cam kết và lịch sử. | Trung bình |
| UC-035 | Áp dụng mã khuyến mãi | Promotion | ACT-01 hoặc ACT-02 | Kiểm tra điều kiện và xác nhận báo giá giảm giá. | Cao |
| UC-036 | Giữ và chốt lượt voucher | Promotion | ACT-09 hoặc ACT-11 | Giữ, bảo vệ, tiêu thụ hoặc giải phóng lượt không trùng. | Cao |
| UC-037 | Xem báo cáo sử dụng ưu đãi | Promotion | ACT-04, ACT-03, ACT-05 | Phân biệt lượt giữ, lượt dùng và lượt giải phóng theo kỳ. | Thấp |
| UC-038 | Quản lý Bảng giá NVL | Inventory | ACT-05, ACT-03 | Quản trị HTTT điều chỉnh đơn giá NVL và lưu lịch sử giá; Quản lý xem kiểm soát. | Trung bình |
| UC-039 | Kiểm soát Date & In tem Date | Inventory | ACT-05, ACT-06 | HTTT cấu hình quy chuẩn Date NVL/BTP; Bếp (KDS) tra cứu và in tem Date. | Trung bình |
| UC-040 | Xuất hủy / Hao hụt kho | Inventory | ACT-03 | Quản lý lập phiếu xuất hủy NVL hỏng/hết hạn, trừ tồn kho và ghi ledger. | Trung bình |
| UC-041 | Xem Báo cáo Doanh thu & Ma trận Cost theo ngày | Promotion | ACT-03, ACT-05 | Quản lý và Quản trị HTTT theo dõi doanh thu, giá vốn BOM và lợi nhuận gộp theo ngày. | Trung bình |
| UC-042 | Gửi và xem phản hồi khách hàng | Restaurant | ACT-01, ACT-03, ACT-05 | Khách hàng gửi đánh giá sau dùng bữa; Quản lý và HTTT xem tổng hợp phản hồi. | Trung bình |

## 5. Đặc tả Use Case

Đọc [Danh mục đặc tả service](usecase/README.md) để điều hướng. Các liên kết dưới đây chứa đặc tả chi tiết của từng UC. Tài liệu trung tâm không lặp lại các bảng đó.

| Service | Mã UC | Đặc tả chi tiết |
| --- | --- | --- |
| User | UC-001–UC-006 | [User Service](usecase/user-service.md) |
| Restaurant | UC-007–UC-012, UC-042 | [Restaurant Service](usecase/restaurant-service.md) |
| Order | UC-013–UC-018 | [Order Service](usecase/order-service.md) |
| Inventory | UC-019–UC-028, UC-038–UC-040 | [Inventory Service](usecase/inventory-service.md) |
| Payment | UC-029–UC-033 | [Payment Service](usecase/payment-service.md) |
| Promotion | UC-034–UC-037, UC-041 | [Promotion Service](usecase/promotion-service.md) |

**Quy ước trình bày:** Mỗi Use Case dùng một bảng Markdown với hai cột: `Trường thông tin | Nội dung chi tiết`. Bảng có đúng 14 trường theo thứ tự theo quy chuẩn tài liệu dự án. Yêu cầu phi chức năng được tập trung tại phần 10; bảng đặc tả Use Case không lặp lại NFR.

## 6. Ma trận quan hệ

| UC nguồn | Quan hệ | UC đích | Mô tả |
| --- | --- | --- | --- |
| UC-014 | Include | UC-027 | Checkout phải giữ đủ nguyên liệu; không hoàn tất nếu giữ thất bại. |
| UC-015 | Include | UC-014 | Sửa đơn chưa khóa phải checkout và xác nhận báo giá lại. |
| UC-025 | Extend | UC-024 | Tại bước 4 xử lý kiểm kê, chỉ điều chỉnh khi có sai lệch được duyệt. |
| UC-035 | Extend | UC-014 | Điểm mở rộng bước 4 trước khóa quote, khi người dùng chọn mã. |
| UC-035 | Extend | UC-029 | Điểm mở rộng bước 3 trước khóa giá/thu tiền; mã là tùy chọn. |
| UC-035 | Include | UC-036 | Tái sử dụng nhánh reserve tại bước 4, không tiêu thụ tồn vật lý đồng bộ khi áp mã. |
| UC-030 | Generalization | UC-029 | Thanh toán trực tuyến chuyên biệt hóa thanh toán đơn, kế thừa quote/hold. |
| UC-031 | Generalization | UC-029 | Tiền mặt chuyên biệt hóa thanh toán đơn, chứng cứ từ Nhân viên phục vụ có quyền. |
| UC-031 | Include | UC-032 | Xác nhận thu tiền mặt phải ghi kết quả đáng tin cậy, audit và sự kiện. |

Quan hệ Extend đi từ UC mở rộng đến UC cơ sở. Quan hệ Generalization đi từ UC chuyên biệt đến UC tổng quát. `UC-032` → `UC-028`/`UC-036`/`UC-017` là phụ thuộc sự kiện, không phải Include.

## 7. Ma trận truy vết yêu cầu

Trạng thái bao phủ chỉ thể hiện truy vết thiết kế. `Thiết kế` nghĩa là đã có đặc tả liên quan.

| Mã yêu cầu | Mô tả yêu cầu | Mã UC | Trạng thái bao phủ |
| --- | --- | --- | --- |
| FR-002 | Đăng nhập bằng email hoặc điện thoại. Cấp phiên được bảo vệ. Xử lý xác thực thất bại. | UC-001 | Thiết kế |
| FR-003 | Kết thúc hoặc thu hồi phiên. Phiên hết hạn sau 5 phút không hoạt động. Refresh có hiệu lực 60 ngày. | UC-002 | Thiết kế |
| FR-004 | Xem và sửa (khách hàng) / chỉ xem (nhân sự) thông tin hồ sơ tài khoản cá nhân đang đăng nhập. | UC-003 | Thiết kế |
| FR-005 | Quản trị tạo (kèm gửi email onboarding), điều chỉnh, khóa và xóa mềm tài khoản nhân sự theo quyền. | UC-004 | Thiết kế |
| FR-006 | Gán hoặc thu hồi vai trò công việc theo RBAC Bitmask 8-bit. Ngăn tự nâng quyền trái thẩm quyền. | UC-005 | Thiết kế |
| FR-007 | Khách hàng tự đăng ký tài khoản, nhận email chào mừng. | UC-006 | Thiết kế |
| FR-008 | Liệt kê và xem chi tiết chi nhánh hoặc món được công bố. | UC-007 | Thiết kế |
| FR-009 | Quản trị HTTT tạo, xem và cập nhật chi nhánh. | UC-008 | Thiết kế |
| FR-010 | Quản trị HTTT quản lý món, danh mục, giá; Quản lý bật/tắt trạng thái bán. | UC-009 | Thiết kế |
| FR-010 | Cấu hình và theo dõi bàn. Bàn có định danh và mã QR đặt món. | UC-010 | Thiết kế |
| FR-011 | Mở phiên bàn không xung đột. Cho phép gộp hoặc chuyển bàn trong phiên. | UC-011 | Thiết kế |
| FR-012 | Đóng phiên khi đã thanh toán và bếp xong. Cho phép gộp hoặc chuyển bàn. | UC-012 | Thiết kế |
| FR-013 | Chuẩn bị đơn và quản lý dòng món. | UC-013 | Thiết kế |
| FR-014 | Xác thực giá, món và bàn. Tính tổng và chốt bản chụp có phiên bản. Khóa thanh toán tại FR-030. | UC-014 | Thiết kế |
| FR-015 | Sửa đơn chưa khóa và checkout lại. Giữ hold mới rồi giải phóng hold cũ. Xác nhận sau khi commit. | UC-015 | Thiết kế |
| FR-016 | Hủy trước khi thu tiền. Giải phóng hold an toàn. Không hủy khi tiền chưa rõ. | UC-016 | Thiết kế |
| FR-017 | Tra cứu đơn và trạng thái thanh toán, tồn nhất quán. | UC-017 | Thiết kế |
| FR-018 | Bếp (KDS) tiếp nhận đơn đã xác nhận, tick xong từng món hoặc xong toàn đơn (`SERVED` → `COMPLETED`). | UC-018 | Thiết kế |
| FR-019 | Đọc danh sách, chi tiết dòng món và tổng dòng trong phạm vi quyền. | UC-013, UC-017 | Thiết kế |
| FR-020 | Quản lý danh mục nguyên liệu, kho mặc định và ràng buộc HSD khi tồn ban đầu > 0. | UC-019 | Thiết kế |
| FR-021 | Quản lý kho theo mô hình 1 chi nhánh = 1 kho mặc định. | UC-020 | Thiết kế |
| FR-022 | Quản lý BOM món, phiên bản và quy đổi đơn vị. | UC-021 | Thiết kế |
| FR-023 | Nhập kho theo chứng từ, lô và nguồn. Cập nhật tồn nhất quán. | UC-022 | Thiết kế |
| FR-024 | Xuất hoặc lấy nguyên liệu có truy vết. Không trừ tồn hai lần. | UC-023 | Thiết kế |
| FR-025 | Ghi kiểm kê và sai lệch. Chưa tự thay tồn. | UC-024 | Thiết kế |
| FR-026 | Duyệt điều chỉnh tồn có audit và ledger. Bảo vệ hold. | UC-025 | Thiết kế |
| FR-027 | Tra tồn vật lý, tồn đang giữ và tồn khả dụng theo kho chi nhánh. | UC-026 | Thiết kế |
| FR-028 | Giữ nguyên liệu nguyên tử. Có TTL và chống trùng. | UC-027 | Thiết kế |
| FR-029 | Bảo vệ trạng thái chờ. Đánh dấu tiêu thụ reserved sau khi thành công; physical stock chỉ giảm sau khi Quản lý chốt sổ cuối ngày. | UC-024, UC-028 | Thiết kế |
| FR-030 | Tạo lần thử thu từ báo giá tin cậy. Khóa thanh toán, bảo vệ hold và chọn phương thức. | UC-029 | Thiết kế |
| FR-031 | Thu qua cổng cấu hình được; sepay.vn là cổng demo mặc định. Định tuyến theo FR-044/BR-021. | UC-030 | Thiết kế |
| FR-032 | Nhân viên phục vụ có quyền xác nhận tiền mặt thực nhận. | UC-031 | Thiết kế |
| FR-033 | Xác minh kết quả. Chuyển trạng thái hợp lệ. Giữ `paid_at` ổn định và ghi outbox. | UC-032 | Thiết kế |
| FR-034 | Tra giao dịch theo payment, order hoặc transaction. Cung cấp biên nhận đủ điều kiện. | UC-033 | Thiết kế |
| FR-035 | Cấu hình ưu đãi. Tra mã và trạng thái kích hoạt. Sửa hoặc ngừng chiến dịch. | UC-034 | Thiết kế |
| FR-036 | Kiểm tra điều kiện ưu đãi. Tính giảm giá và xác nhận báo giá. | UC-035 | Thiết kế |
| FR-037 | Giữ, bảo vệ, tiêu thụ hoặc giải phóng lượt. Ngăn vượt hạn mức. | UC-036 | Thiết kế |
| FR-038 | Báo cáo lượt dùng theo trạng thái và kỳ. Nêu giới hạn và độ trễ. | UC-037 | Thiết kế |
| FR-039 | Kiểm tra phân quyền, sở hữu và phạm vi cho mọi thao tác nghiệp vụ. | UC-003, UC-004, UC-005, UC-014, UC-025, UC-031, UC-033, UC-034, UC-035 | Thiết kế |
| FR-040 | Chỉ xác nhận đơn sau khi thanh toán thành công và Inventory xác nhận giữ tồn; physical stock chốt cuối ngày. | UC-017, UC-024, UC-028, UC-032 | Thiết kế |
| FR-041 | Mỗi service sở hữu DB. Giao tiếp qua REST, gRPC hoặc sự kiện. HTTP dùng Client kế thừa BaseClient. | UC-014, UC-027, UC-028, UC-029, UC-032, UC-036, UC-037 | Thiết kế |
| FR-042 | Dùng dedup, outbox và retry. Không hết hạn hold khi tiền chưa rõ. Giữ `PAYMENT_PENDING` khi kết quả trễ. | UC-027, UC-028, UC-029, UC-030, UC-032, UC-036 | Thiết kế |
| FR-043 | Bảo toàn lịch sử tài chính, tồn và ưu đãi. Ghi audit. Lưu vĩnh viễn và dùng xóa mềm. | UC-005, UC-019, UC-022, UC-023, UC-025, UC-033, UC-034, UC-035, UC-036 | Thiết kế |
| FR-044 | Cấu hình và định tuyến cổng thanh toán theo phương thức/provider, ưu tiên và trạng thái active. | UC-030, UC-032 | Thiết kế |
| FR-045 | Quản trị HTTT điều chỉnh đơn giá nguyên liệu và lưu lịch sử biến động giá; Quản lý tra cứu bảng giá. | UC-038 | Thiết kế |
| FR-046 | Quản trị HTTT cấu hình quy chuẩn Date NVL/BTP; Bếp (KDS) tra cứu quy chuẩn và in tem Date. | UC-039 | Thiết kế |
| FR-047 | Quản lý lập phiếu xuất hủy NVL hỏng/hết hạn, giảm tồn kho vật lý và ghi sổ ledger. | UC-040 | Thiết kế |
| FR-048 | Quản lý và Quản trị HTTT xem báo cáo Doanh thu & Ma trận Cost theo ngày. | UC-041 | Thiết kế |
| FR-049 | Khách hàng gửi đánh giá dịch vụ/món ăn; Quản lý và Quản trị HTTT xem danh sách phản hồi. | UC-042 | Thiết kế |

Có **48 FR** thiết kế hoạt động liên tục từ `FR-002` đến `FR-049`. Tất cả **41 UC (`UC-002`–`UC-042`)** đều được truy vết bởi FR thiết kế.

## 8. Tóm tắt quy tắc nghiệp vụ

| Mã BR | Tên quy tắc nghiệp vụ | Mô tả | UC liên quan |
| --- | --- | --- | --- |
| BR-001 | Định danh không trùng | Email/SĐT là duy nhất cho tài khoản nhân sự; chuẩn hóa email (lowercase) và SĐT vùng VN. Mật khẩu tối thiểu 8 ký tự. | UC-005 |
| BR-002 | Bảo vệ credential và quyền khởi tạo | Băm mật khẩu, không trả hash hoặc ghi mật khẩu/token rõ. Khách hàng tự phục vụ bằng phiên QR tại bàn, không cần tài khoản đăng nhập. | UC-002, UC-005 |
| BR-003 | An toàn và vòng đời phiên | Cookie HttpOnly/Secure/SameSite là cơ chế xác thực duy nhất. Phiên lưu trong DB, hết hạn sau 5 phút không hoạt động, refresh hiệu lực 60 ngày, thu hồi qua `revoked_at`. | UC-002, UC-003, UC-004, UC-006 |
| BR-004 | Phân quyền và scope | Kiểm tra danh tính, sở hữu, quyền Bitmask 8-bit và chi nhánh; chặn tự nâng quyền, tự xóa hoặc xóa Quản trị HTTT cuối cùng. Vai trò: Nhân viên phục vụ, Quản lý, Marketing, Quản trị HTTT, Bếp (KDS). | UC-004, UC-005, UC-006, UC-008, UC-009, UC-010, UC-018, UC-019, UC-025, UC-031, UC-033, UC-034, UC-035, UC-037, UC-038–UC-042 |
| BR-005 | Nguồn dữ liệu Restaurant | Restaurant quyết định giá/món/chi nhánh/bàn/phiên và phản hồi khách hàng; Order xác minh qua giao diện. | UC-007, UC-008, UC-009, UC-013, UC-014, UC-042 |
| BR-006 | Nhất quán bàn và phiên | Tối đa một phiên hoạt động/bàn; cho phép gộp/chuyển bàn trong phiên. | UC-010, UC-011, UC-012, UC-014 |
| BR-007 | Quote và khóa giá | `UC-014` chốt snapshot có phiên bản; `UC-029` khóa yếu tố tiền của attempt. Order quản lý tổng/discount/currency (VNĐ). | UC-013, UC-014, UC-015, UC-029, UC-035 |
| BR-008 | Bảo toàn tồn và hold | Available = physical − reserved; reserve nguyên tử trước thu. Trong ngày chỉ trừ available; physical stock giảm khi chốt sổ cuối ngày hoặc xuất hủy. | UC-014, UC-023, UC-024, UC-025, UC-026, UC-027, UC-028, UC-029, UC-040 |
| BR-009 | Chưa rõ tiền không là thất bại | `PAYMENT_PENDING` không tự expire/release stock hoặc voucher dù quá TTL; đối soát để có kết quả cuối. | UC-016, UC-028, UC-029, UC-030, UC-032, UC-036 |
| BR-010 | Idempotency và giao nhận | Kiến trúc Choreography, Message Broker làm trung tâm. Request/event có định danh ổn định; dedup và outbox cùng giao dịch nội bộ. | UC-014, UC-016, UC-022, UC-023, UC-025, UC-027–UC-032, UC-035–UC-037 |
| BR-011 | Điều kiện xác nhận đơn | Chỉ confirmed khi payment thành công và Inventory xác nhận giữ tồn; physical stock được chốt cuối ngày. | UC-017, UC-018, UC-024, UC-028, UC-031, UC-032 |
| BR-012 | Đơn vị, BOM và truy xuất | Kho mặc định chi nhánh, đơn vị, phiên bản định mức và lô/HSD phải nhất quán; pick sau khi giữ tồn được xác nhận không trừ tồn lần hai. | UC-019, UC-020, UC-021, UC-022, UC-023, UC-027, UC-039 |
| BR-013 | [Đã bỏ] Theo dõi tồn kho | Đã loại bỏ cơ chế ngưỡng tối thiểu tự động; `UC-026` chỉ thực hiện tra cứu tồn vật lý, tồn đang giữ và tồn khả dụng. | UC-026 |
| BR-014 | Điều kiện ưu đãi tùy chọn | Kiểm tra lại điều kiện trước khóa/thu; người dùng được phép bỏ mã không hợp lệ hoặc hủy. | UC-014, UC-029, UC-034, UC-035, UC-036 |
| BR-015 | Bảo toàn lượt voucher | Reserved + consumed không vượt hạn mức của chiến dịch; cho phép cộng dồn theo thứ tự ưu tiên. | UC-034, UC-035, UC-036, UC-037 |
| BR-016 | Kiểm kê không tự điều chỉnh | Lưu số đếm/sai lệch trước; đổi tồn qua điều chỉnh được duyệt. | UC-024, UC-025 |
| BR-017 | Bảo toàn lịch sử | Thực hiện xóa mềm (soft delete) trên tất cả DB; không xóa vĩnh viễn. | UC-005, UC-008, UC-009, UC-019, UC-020, UC-022, UC-023, UC-025, UC-026, UC-033, UC-034, UC-035, UC-037, UC-038, UC-040 |
| BR-018 | Ownership service | Mỗi service sở hữu DB riêng; không JOIN chéo. SLA: phản hồi p95 < 500ms ở mức tải thiết kế 50–100 người dùng đồng thời trên Docker Compose local. | UC-014, UC-027, UC-028, UC-029, UC-032, UC-037 |
| BR-019 | Phân loại định mức nguyên liệu | Nguyên liệu có định mức BOM được tự giữ và tiêu thụ sau `PaymentSucceeded`. Nguyên liệu không định mức do Quản lý kiểm kê/xuất hủy cuối ngày. | UC-021, UC-024, UC-027, UC-028, UC-040 |
| BR-020 | Vai trò và luồng Bếp (KDS) | `UC-018` do `ACT-06` (Bếp KDS) thực hiện với quyền `ORDER_PROCESS`. Bỏ trạng thái trung gian; Bếp tick xong từng món hoặc `Xong tất cả món` để chuyển `CONFIRMED` → `SERVED` (gửi `ORDER_READY` cho Nhân viên phục vụ) → `COMPLETED`. | UC-018 |
| BR-021 | Định tuyến cổng thanh toán | Payment chọn cổng active theo method/provider và priority; sepay.vn là mặc định demo. Không hỗ trợ hoàn tiền. | UC-029, UC-030, UC-032, UC-033 |

## 9. Kiểm tra chất lượng

| Kiểm tra | Tiêu chí rà soát | Tham chiếu |
| --- | --- | --- |
| Phạm vi | Sáu miền nghiệp vụ; Order quản lý đơn/quote/KDS, Payment quản lý tiền, Email gửi onboarding nhân sự qua broker. | Phần 2 |
| Định danh | 15 ACT, **42 UC (`UC-001`–`UC-042`)**, 48 FR hoạt động (`FR-002`–`FR-049`) và 21 BR. | Phần 3–4, 7–8 |
| Choreography | Tuân thủ State Machine và hợp đồng sự kiện qua Message Broker. | [Choreography Flow](diagrams/07-architecture/choreography-flow.puml) |
| An toàn | Xóa mềm, bảo vệ hold, chặn tự xóa / xóa HTTT cuối cùng, cookie HttpOnly/Secure/SameSite và RBAC Bitmask 8-bit. | BR-003, BR-004, BR-008, BR-017 |
| Hiệu năng | SLA phản hồi p95 < 500ms, 50–100 người dùng đồng thời trên Docker Compose local. | BR-018, phần 10 |

## 10. Yêu cầu phi chức năng (NFR)

Yêu cầu phi chức năng được quản lý tập trung tại phần này. Bảng đặc tả Use Case không lặp lại NFR.

| Mã NFR | Nhóm | Yêu cầu | Tham chiếu |
| --- | --- | --- | --- |
| NFR-001 | Hiệu năng | Mỗi API nội bộ phản hồi p95 dưới 500ms ở mức tải thiết kế 50–100 người dùng đồng thời trên Docker Compose local. | BR-018 |
| NFR-002 | Khả năng mở rộng | Mỗi service mở rộng độc lập theo số lượng phiên bàn, đơn hàng và giao dịch thanh toán; trạng thái lưu trong DB hoặc broker. | Kiến trúc phần 2, BR-018 |
| NFR-003 | Bảo mật | Mọi API nghiệp vụ kiểm tra phiên cookie HttpOnly/Secure/SameSite, phạm vi chi nhánh và quyền Bitmask RBAC theo BR-004. | BR-002, BR-003, BR-004 |
| NFR-004 | Tính toàn vẹn dữ liệu | Giao dịch nội bộ ghi dedup, thay đổi nghiệp vụ và outbox trong cùng một giao dịch; ack sau commit. Không giao dịch DB xuyên service. | BR-010, BR-018 |
| NFR-005 | Độ tin cậy | Sự kiện lặp cùng định danh không tạo thêm tác động nghiệp vụ. Kết quả thanh toán chỉ xác minh từ Payment hoặc cổng thanh toán. | BR-009, BR-010 |
| NFR-006 | Khả dụng | Database và service có healthcheck; service phụ thuộc database healthy trước khi khởi động. | Kiến trúc hệ thống |
| NFR-007 | Khả năng quan sát | Mỗi service cung cấp endpoint `/health`; metrics được thu thập cho Prometheus và hiển thị trên Grafana theo [thiết kế triển khai và giám sát](DEPLOYMENT_MONITORING.md). | Kiến trúc hệ thống |
| NFR-008 | Tích hợp | HTTP liên service dùng Client kế thừa BaseClient; giao tiếp sự kiện qua RabbitMQ; sepay.vn là cổng mặc định theo `FR-044`/`BR-021`. | BR-010, BR-018, BR-021 |
| NFR-009 | Khả năng bảo trì | Mã nguồn và tài liệu dùng chung một bộ định danh UC/ACT/FR/BR/NFR; mỗi thay đổi thiết kế cập nhật đồng thời sơ đồ và đặc tả liên quan. | Phần 3–8 |
