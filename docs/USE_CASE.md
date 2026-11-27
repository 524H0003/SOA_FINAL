# Đặc tả Use Case — SOA_FINAL

## Mục lục

- [1. Thông tin tài liệu](#1-thông-tin-tài-liệu)
- [2. Giới thiệu](#2-giới-thiệu)
- [3. Tác nhân](#3-tác-nhân)
- [4. Tổng quan Use Case](#4-tổng-quan-use-case)
- [5. Đặc tả Use Case](#5-đặc-tả-use-case)
- [6. Ma trận quan hệ](#6-ma-trận-quan-hệ)
- [7. Ma trận truy vết yêu cầu](#7-ma-trận-truy-vết-yêu-cầu)
- [8. Tóm tắt quy tắc nghiệp vụ](#8-tóm-tắt-quy-tắc-nghiệp-vụ)
- [9. Kiểm tra chất lượng](#9-kiểm-tra-chất-lượng)
- [10. Yêu cầu phi chức năng (NFR)](#10-yêu-cầu-phi-chức-năng-nfr)

## 1. Thông tin tài liệu

| Trường | Nội dung |
| --- | --- |
| Tên tài liệu | Đặc tả Use Case — Tổng quan và chỉ mục thiết kế |
| Tên dự án | SOA_FINAL — Hệ thống quản lý nhà hàng theo hướng service |
| Phiên bản | 1.2 |
| Trạng thái | Baseline thiết kế |
| Ngày tạo | 2026-11-22 |
| Ngày cập nhật | 2026-11-23 |
| Người viết | Nhóm phát triển SOA_FINAL |
| Vai trò tài liệu | Định nghĩa ACT, UC, FR, BR và quan hệ giữa chúng. Đặc tả chi tiết nằm trong sáu tài liệu service ở phần 5. |

## 2. Giới thiệu

### Mục đích

Tài liệu này là tổng quan và chỉ mục chung của 37 Use Case hệ thống. Các Use Case thuộc sáu miền nghiệp vụ: User, Restaurant, Order, Inventory, Payment và Promotion. Email là service hỗ trợ gửi thông báo, không có Use Case nghiệp vụ riêng. Độc giả gồm chuyên viên phân tích, kiến trúc sư, lập trình viên, kỹ sư kiểm thử và người phê duyệt nghiệp vụ.

Hành vi và luồng trong tài liệu mô tả mục tiêu thiết kế. Tài liệu không báo cáo kết quả vận hành hay kết quả kiểm thử. Giả định và chính sách đã chốt được ghi trực tiếp trong trường quy tắc nghiệp vụ và luồng. Các giá trị kỹ thuật được ghi là baseline thiết kế cho phạm vi đồ án.

### Phạm vi

Luồng chính gồm: chọn món → chuẩn bị đơn → kiểm tra giá, món và phiên bàn → giữ nguyên liệu và voucher nếu có → xác nhận báo giá → khóa thanh toán và bảo vệ hold → thu tiền → xác minh kết quả → tiêu thụ tồn hoặc lượt ưu đãi → xác nhận đơn.

Phạm vi gồm tài khoản, quyền, chi nhánh, thực đơn, bàn, đơn, công việc bếp, kho, nguyên liệu, thanh toán và ưu đãi. Order sở hữu đơn và báo giá. Payment sở hữu giao dịch tiền, không sở hữu nội dung đơn. Email sở hữu dữ liệu email đã gửi.

Kế toán, hóa đơn thuế, giao nhận bên thứ ba, đặt bàn theo lịch, mua hàng và phê duyệt nhà cung cấp nằm ngoài đặc tả chi tiết. Mỗi mở rộng cần một quyết định phạm vi riêng. Năng lực vận hành và ràng buộc chất lượng không trở thành Use Case nghiệp vụ riêng.

### Thuật ngữ và viết tắt

| Thuật ngữ | Định nghĩa |
| --- | --- |
| Use Case nghiệp vụ | Mục tiêu của tổ chức. Mục tiêu này bao gồm công việc ngoài phần mềm. Dùng để nhóm mục tiêu, không tạo UC trùng. |
| Use Case hệ thống | Tác nhân tương tác với hệ thống để đạt một kết quả rõ ràng. UC-001–UC-037 thuộc loại này, kể cả tích hợp khi xét ranh giới một service. |
| Yêu cầu chức năng / FR | Nghĩa vụ hành vi có thể kiểm thử và truy vết đến UC. Một FR liên quan nhiều UC. |
| Giả định | Giả định đã chốt trong lập kế hoạch và được phản ánh trong baseline thiết kế. |
| Giữ chỗ / Hold | Giữ nguyên liệu khả dụng hoặc lượt voucher. Chưa trừ tồn vật lý và chưa tiêu thụ lượt. |
| Báo giá / Quote | Bản chụp báo giá có phiên bản do Order quản lý. Bản chụp gồm món, giá, giảm giá, thuế, tiền tệ và tổng phải trả. |
| Lần thử thanh toán | Một lần thử thu tiền gắn với báo giá đã khóa. Retry cùng định danh không tự trở thành lần thu mới. |
| Tính idempotent | Yêu cầu hoặc sự kiện lặp cùng định danh và nội dung không tạo thêm tác động nghiệp vụ. |
| BOM / RBAC | Định mức nguyên liệu món ăn / phân quyền theo vai trò. |
| Include / Extend / Generalization | Hành vi bắt buộc dùng lại / mở rộng có điều kiện / chuyên biệt hóa. Các quan hệ này không chỉ thể hiện thứ tự thời gian. |

Nhóm mục tiêu tổ chức: phục vụ và thu tiền lượt khách (UC-007, UC-010–UC-018, UC-029–UC-033); bảo đảm nguyên liệu và truy xuất (UC-019–UC-028); vận hành ưu đãi (UC-034–UC-037); kiểm soát truy cập (UC-001–UC-006).

### Tài liệu tham chiếu

| Mã | Tài liệu tham chiếu | Cách dùng |
| --- | --- | --- |
| R01 | [README](../README.md), [AGENTS](../AGENTS.md) | Giới thiệu dự án và quy chuẩn tài liệu. |
| R02 | [Tổng quan Use Case hệ thống](diagrams/04-use-cases/00-system-overview.puml), [Use Case theo service](diagrams/04-use-cases/) | Tham chiếu tác nhân, mục tiêu và quan hệ thiết kế. |
| R03 | [Hoạt động theo service](diagrams/05-activities/) | Tham chiếu luồng thiết kế. Thời điểm khóa và giữ chỗ đã chốt. |
| R04 | [Đặc tả User](usecase/user-service.md), [Restaurant](usecase/restaurant-service.md), [Order](usecase/order-service.md) | Ba tệp đầu trong chuỗi 37 đặc tả 14 trường. |
| R05 | [Đặc tả Inventory](usecase/inventory-service.md), [Payment](usecase/payment-service.md), [Promotion](usecase/promotion-service.md) | Ba tệp còn lại trong chuỗi 37 đặc tả 14 trường. |
| R06 | [Sơ đồ trình tự theo service](diagrams/06-sequences/), [Checkout & Payment Sequence](diagrams/06-sequences/checkout_payment_sequence.puml) | Tham chiếu tương tác liên service và hợp đồng sự kiện thiết kế. |
| R07 | [Sơ đồ thành phần](diagrams/07-architecture/component-diagram.puml), [Choreography Flow](diagrams/07-architecture/choreography-flow.puml), [Order & Payment Design Class](diagrams/07-architecture/order_payment_design_class.puml) | Tham chiếu phân rã service, broker và luồng điều phối. |
| R08 | [ERD theo service](diagrams/07-architecture/erd/) | Tham chiếu cấu trúc dữ liệu database-per-service. |
| R09 | [Quote State](diagrams/07-architecture/state-machines/quote-state.puml), [Voucher Hold State](diagrams/07-architecture/state-machines/voucher-hold-state.puml), [Order State](diagrams/07-architecture/state-machines/order-state.puml), [Payment Attempt State](diagrams/07-architecture/state-machines/payment-attempt-state.puml), [Inventory Hold State](diagrams/07-architecture/state-machines/inventory-hold-state.puml), [User State](diagrams/07-architecture/state-machines/user-state.puml), [Menu Item State](diagrams/07-architecture/state-machines/menu-item-state.puml), [Email State](diagrams/07-architecture/state-machines/email-state.puml) | Tham chiếu vòng đời và chuyển trạng thái hợp lệ. |
| R10 | [Kiến trúc](ARCHITECTURE.md), [Triển khai và giám sát](DEPLOYMENT_MONITORING.md), [Tích hợp và bảo mật](INTEGRATION_SECURITY.md) | Tham chiếu thiết kế bổ sung hướng tới rubric 9.0–10.0. |
| R11 | [Kế hoạch kiểm thử](TEST_PLAN.md), [Runbook demo](DEMO_RUNBOOK.md), [Rubric](assignment_resources/rubric.md) | Tham chiếu truy vết kiểm thử, kịch bản demo và tiêu chí đánh giá. |
| R12 | Phạm vi thiết kế được yêu cầu | Sáu service nghiệp vụ, tách Order và Payment, cộng Email service hỗ trợ. Mỗi service sở hữu DB. Giao tiếp qua REST/gRPC hoặc broker. |

### Phạm vi Core MVP và Extended

Phân loại dưới đây là ưu tiên triển khai/demo để đạt điểm rubric cao nhất trong thời gian có hạn. Không phải báo cáo trạng thái triển khai hiện tại. Không ghi trạng thái “đã triển khai/chưa triển khai” vào tài liệu thiết kế theo quy chuẩn tài liệu dự án.

**Core MVP** (ưu tiên cao, demo được trong runbook):
- UC-001–UC-004: Đăng ký, đăng nhập, đăng xuất, hồ sơ
- UC-005/UC-006 (tối thiểu): Quản trị tài khoản, phân quyền
- UC-007: Xem thực đơn
- UC-011/UC-012: Mở/đóng phiên phục vụ bàn
- UC-013/UC-014: Chuẩn bị đơn, chốt báo giá
- UC-017/UC-018: Theo dõi đơn, xử lý công việc bếp
- UC-024: Kiểm kê tồn kho
- UC-027–UC-032: Giữ nguyên liệu, chốt/giải phóng giữ, thanh toán đơn, trực tuyến, tiền mặt, xác nhận kết quả
- UC-035/UC-036: Áp mã, giữ/chốt lượt voucher

**Extended/Deferred** (ưu tiên thấp, demo sau hoặc mô phỏng):
- UC-008–UC-010: Quản lý chi nhánh, thực đơn, bàn
- UC-015/UC-016: Sửa/hủy đơn chưa thanh toán
- UC-019–UC-023: Quản lý nguyên liệu, kho, BOM, nhập/xuất
- UC-025/UC-026: Điều chỉnh sai lệch, tra cứu tồn
- UC-033: Tra cứu giao dịch và biên nhận
- UC-034/UC-037: Quản lý chiến dịch, báo cáo sử dụng ưu đãi
- FR-044/BR-021: Cấu hình và định tuyến nhiều cổng thanh toán; sepay.vn vẫn là cổng demo mặc định. Khả năng mở rộng được mô hình hóa trong thiết kế nhưng không demo provider thứ hai.

Hệ thống giữ nguyên dải ID UC-001–UC-037. Không tự thay bằng ID dạng UC-01 ở tài liệu khác. Bảng chuyển đổi định danh đã chốt.

### Tổng quan hệ thống

| Miền | Trách nhiệm thiết kế | Dữ liệu sở hữu |
| --- | --- | --- |
| User | Danh tính, phiên, hồ sơ, quản trị tài khoản và quyền. | Tài khoản, thông tin xác thực, phiên, quyền. |
| Restaurant | Chi nhánh, thực đơn, giá, trạng thái bán và phục vụ bàn. | Chi nhánh, món/danh mục, bàn, phiên phục vụ. |
| Order | Chuẩn bị đơn, chốt/sửa/hủy đơn, quote và tiến độ đơn hàng. | Đơn, dòng món, quote có phiên bản, tiến độ phục vụ. |
| Inventory | Nguyên liệu, kho, BOM, nhập/xuất/kiểm kê và giữ tồn. | Danh mục, lô/nguồn, tồn, ledger, định mức và hold. |
| Payment | Lần thử thu tiền, xác minh kết quả và biên nhận. | Attempt, giao dịch, chứng cứ và sự kiện kết quả. |
| Promotion | Chiến dịch, điều kiện giảm giá, giữ/chốt lượt và báo cáo. | Cấu hình ưu đãi, hold voucher và lịch sử sử dụng. |
| Email | Gửi email giao dịch và thông báo hệ thống cho các service khác. | Email đã gửi, trạng thái gửi và cấu hình nhà cung cấp. |

Mỗi service chỉ đọc và ghi DB của mình. Không đọc hoặc JOIN DB chéo. Không tạo khóa ngoại hay giao dịch DB xuyên service. Giao tiếp qua REST/gRPC hoặc sự kiện qua broker. HTTP liên service dùng Client kế thừa BaseClient. Broker chỉ chuyển sự kiện, không quyết định kết quả thanh toán.

**Nguyên tắc cố định của luồng liên service:**

- UC-014 xác nhận snapshot; UC-029 khóa báo giá phục vụ thu tiền. Trình tự khóa: (1) Order chốt snapshot → (2) Inventory giữ chỗ (reserve) → (3) Payment khóa giao dịch (attempt).
- Trước thu tiền phải xác minh và bảo vệ hold nguyên liệu cùng lượt voucher nếu có; reserve không trừ tồn vật lý.
- Tiền chưa rõ thì giữ `PAYMENT_PENDING`, đối soát và không tự expire/release hold dù quá TTL gốc.
- Thành công đáng tin cậy dẫn đến chuyển lượng giữ sang trạng thái chờ đối soát cuối ngày; thất bại/hủy cuối cùng hợp lệ hoặc hết hạn đủ điều kiện chỉ release hold chưa xác nhận.
- Order chỉ xác nhận đơn khi payment thành công **và** Inventory xác nhận giữ tồn; physical stock chỉ giảm sau khi Quản lý chốt sổ cuối ngày. Pick vật lý sau khi giữ tồn được xác nhận không trừ tồn lần hai.
- Dedup, thay đổi nghiệp vụ và outbox được ghi nhất quán trong giao dịch nội bộ; ack sau commit. Không tự phục hồi tồn/voucher khi tiền chưa rõ; chỉ xử lý theo kết quả đối soát.
- **Trừ tồn kho vật lý**: Thực hiện cuối ngày khi nhà hàng đóng cửa, nhân viên kiểm tra và đối chiếu số liệu. Trong ngày, chỉ trừ `available` (reserved), không trừ `physical`. Inventory xác nhận giữ tồn và chuyển sang trạng thái chờ đối soát cuối ngày, chưa giảm physical.
- **Thanh toán**: Payment Service ghi nhận và tạo biên nhận; sepay.vn là cổng demo/mặc định cho Core MVP. Kiến trúc cho phép thêm cổng khác trong tương lai qua cấu hình FR-044/BR-021, định tuyến theo phương thức và provider. Hệ thống chỉ nhận tiền, không hỗ trợ hoàn tiền.

## 3. Tác nhân

### Quy ước đồng bộ thiết kế

| Chủ đề | Quyết định chốt | Nguồn chốt |
| --- | --- | --- |
| Định danh | Giữ nguyên UC-001–UC-037, ACT-01–ACT-15, TC-001–TC-040; bổ sung FR-044 và BR-021 theo quyết định đã chốt trong lập kế hoạch. | Tài liệu này, TEST_PLAN.md |
| Quyền khách hàng | CUSTOMER giữ bitmask 0; khách tự phục vụ bằng phiên hợp lệ và ownership; ORDER_CREATE chỉ dành nhân viên/service nội bộ. | BR-002, INTEGRATION_SECURITY.md |
| Địa chỉ khách | Không lưu địa chỉ giao hàng của khách hàng; UC-004 chỉ quản lý hồ sơ cá nhân. Địa chỉ chi nhánh UC-008 vẫn hợp lệ. | FR-004, UC-004 |
| Actor vận hành | UC-008/UC-009 = ACT-03; UC-034/UC-037 = ACT-04; ACT-05 giữ quản trị tài khoản/quyền/cấu hình hệ thống. | Bảng UC phần 4 |
| REST và sự kiện | Endpoint dùng /api/v1/...; tên sự kiện bỏ hậu tố Event. | INTEGRATION_SECURITY.md |
| Thanh toán | sepay.vn là cổng demo/mặc định; nhiều cổng là khả năng mở rộng qua FR-044/BR-021, xếp Extended/Deferred nhưng được mô hình hóa ngay. | FR-031, FR-044, BR-021 |
| Trạng thái tài liệu | Các giá trị thiết kế đã nêu là baseline thiết kế cho phạm vi đồ án; mọi giá trị được ghi là quyết định đã chốt trong lập kế hoạch. | Quy chuẩn tài liệu dự án |

| Mã tác nhân | Tên tác nhân | Mô tả | Loại | Trách nhiệm |
| --- | --- | --- | --- | --- |
| ACT-01 | Khách hàng | Người xem thực đơn, đặt và trả tiền; đăng ký không cần có phiên. | Tác nhân chính | Quản lý dữ liệu của mình, xác nhận món/giá, chọn thanh toán. |
| ACT-02 | Thu ngân | Vai trò thu ngân; xác nhận tiền mặt. | Tác nhân chính | Đơn/phiên bàn, hỗ trợ đơn, xác nhận tiền mặt. |
| ACT-03 | Quản lý | Người vận hành kho, nhà hàng và thực đơn. | Tác nhân chính | Quản lý kho, nhà hàng, menu; nhập/xuất/kiểm kê, truy xuất nguồn, cảnh báo. |
| ACT-04 | Nhân viên marketing | Người vận hành ưu đãi. | Tác nhân chính | Chiến dịch, mã, điều kiện và báo cáo sử dụng. |
| ACT-05 | Quản trị IT | Quản trị tài khoản, quyền; quản trị toàn hệ thống. | Tác nhân chính | Cấp quyền, cấu hình hệ thống và lựa chọn nhà cung cấp email; không phải actor chính của UC-008/UC-009. |
| ACT-06 | Quản lý đơn hàng | Vai trò quản lý đơn hàng trong bếp. | Tác nhân chính | Quản lý orders trong bếp: nhận việc, xác nhận lấy nguyên liệu và tiến độ chế biến. |
| ACT-07 | User Service | Bên cung cấp danh tính cho service nghiệp vụ. | Hệ thống hỗ trợ | Xác thực phiên, cung cấp quyền đáng tin cậy. |
| ACT-08 | Restaurant Service | Bên cung cấp chi nhánh/bàn/món/giá. | Hệ thống hỗ trợ | Xác thực dữ liệu phục vụ checkout. |
| ACT-09 | Order Service | Chủ đơn và báo giá. | Hệ thống hỗ trợ | Yêu cầu giữ chỗ, cung cấp bản chụp, đồng bộ trạng thái đơn. |
| ACT-10 | Inventory Service | Chủ tồn và reservation. | Hệ thống hỗ trợ | Giữ, giải phóng hoặc tiêu thụ nguyên liệu. Thông báo kết quả. |
| ACT-11 | Payment Service | Chủ giao dịch tiền. | Hệ thống hỗ trợ | Khởi tạo thu, xác minh kết quả, phát sự kiện. |
| ACT-12 | Promotion Service | Chủ điều kiện và lượt ưu đãi. | Hệ thống hỗ trợ | Tính giảm giá, giữ và chốt lượt ưu đãi. |
| ACT-13 | Cổng/hệ thống thanh toán ngoài | Nhóm cổng/hệ thống thanh toán bên thứ ba; sepay.vn là provider demo mặc định, provider khác là khả năng mở rộng. | Hệ thống hỗ trợ | Trả kết quả xác minh được theo cấu hình riêng. Hỗ trợ đối soát. |
| ACT-14 | Message Broker | Hạ tầng chuyển sự kiện. | Hệ thống hỗ trợ | Chuyển và phát lại sự kiện. Không bảo đảm exactly-once cho tác động nghiệp vụ. |
| ACT-15 | Email Service | Service hỗ trợ gửi email giao dịch và thông báo. | Hệ thống hỗ trợ | Nhận yêu cầu gửi email, lưu email đã gửi và trả trạng thái gửi. |

Một người đóng nhiều vai trò. Tác nhân không đồng nghĩa với một tài khoản hay một quyền riêng lẻ. Service nội bộ chỉ đóng vai tác nhân khi xét ranh giới service được đặc tả. Service nội bộ không trở thành người dùng ngoài của toàn hệ thống.

## 4. Tổng quan Use Case

Độ ưu tiên chỉ là giá trị lập kế hoạch. Độ ưu tiên không phải cam kết triển khai. Mỗi Use Case có một đặc tả chi tiết ở phần 5.

| Mã UC | Tên Use Case | Mô-đun | Tác nhân chính | Mô tả | Ưu tiên |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Đăng ký tài khoản | User | ACT-01 | Tạo danh tính duy nhất, bảo vệ thông tin xác thực. | Cao |
| UC-002 | Đăng nhập hệ thống | User | ACT-01–ACT-06 | Xác thực và bắt đầu phiên có thời hạn. | Cao |
| UC-003 | Đăng xuất phiên | User | ACT-01–ACT-06 | Kết thúc và thu hồi hiệu lực phiên. | Cao |
| UC-004 | Xem và cập nhật hồ sơ | User | ACT-01–ACT-06 | Xem hoặc sửa hồ sơ đúng chủ thể. | Trung bình |
| UC-005 | Quản trị tài khoản người dùng | User | ACT-05 | Tạo, điều chỉnh hoặc khóa tài khoản theo quyền. | Cao |
| UC-006 | Phân quyền người dùng | User | ACT-05 | Cấp hoặc thu hồi quyền có kiểm soát. | Cao |
| UC-007 | Xem thực đơn | Restaurant | ACT-01, ACT-02 | Xem chi nhánh, món, giá và trạng thái bán. Không cần đăng nhập. | Cao |
| UC-008 | Quản lý chi nhánh | Restaurant | ACT-03 | Khai báo hoặc cập nhật điểm phục vụ. | Trung bình |
| UC-009 | Quản lý thực đơn | Restaurant | ACT-03 | Quản lý món, danh mục, giá và khả năng bán. | Cao |
| UC-010 | Quản lý bàn | Restaurant | ACT-02 | Cấu hình và theo dõi bàn. Bàn có định danh và mã QR đặt món. | Trung bình |
| UC-011 | Mở phiên phục vụ bàn | Restaurant | ACT-02 | Bắt đầu lượt phục vụ gắn với bàn và chi nhánh. | Cao |
| UC-012 | Đóng phiên phục vụ bàn | Restaurant | ACT-02 | Kết thúc lượt phục vụ khi đủ điều kiện. | Cao |
| UC-013 | Chuẩn bị đơn | Order | ACT-01, ACT-02 | Chọn, sửa số lượng hoặc bỏ món. | Cao |
| UC-014 | Chốt báo giá | Order | ACT-01, ACT-02 | Xác thực dữ liệu, giữ tồn và xác nhận báo giá. | Cao |
| UC-015 | Sửa đơn chưa khóa | Order | ACT-01, ACT-02 | Sửa nội dung, báo giá lại và thay hold an toàn. | Trung bình |
| UC-016 | Hủy đơn | Order | ACT-01, ACT-02 | Vô hiệu báo giá và giải phóng cam kết đủ điều kiện. | Cao |
| UC-017 | Theo dõi đơn | Order | ACT-01, ACT-02 | Xem tiến độ và kết quả tiền, tồn nhất quán. | Cao |
| UC-018 | Xử lý bếp | Order | ACT-06 | Nhận chế biến và cập nhật tiến độ hợp lệ. | Cao |
| UC-019 | Quản lý nguyên liệu | Inventory | ACT-03 | Quản lý nguyên liệu, đơn vị và nguồn tham chiếu. | Cao |
| UC-020 | Quản lý kho | Inventory | ACT-03 | Khai báo kho và phạm vi phục vụ. | Trung bình |
| UC-021 | Thiết lập định mức | Inventory | ACT-03 | Quản lý BOM có phiên bản và đơn vị rõ ràng. | Cao |
| UC-022 | Nhận hàng và ghi nguồn nguyên liệu | Inventory | ACT-03 | Nhập theo chứng từ, nguồn và lô. | Cao |
| UC-023 | Xuất và lấy nguyên liệu | Inventory | ACT-03, ACT-06 | Xuất hoặc lấy có truy vết. Không trừ tồn hai lần. | Cao |
| UC-024 | Kiểm kê tồn kho | Inventory | ACT-03 | Ghi số đếm, sai lệch và chốt sổ cuối ngày theo hai cơ chế. | Trung bình |
| UC-025 | Điều chỉnh sai lệch tồn | Inventory | ACT-03 | Điều chỉnh được duyệt. Bảo vệ hold và lịch sử. | Cao |
| UC-026 | Tra cứu tồn và cảnh báo thiếu | Inventory | ACT-03 | Xem tồn vật lý, tồn giữ, tồn khả dụng và cảnh báo. | Cao |
| UC-027 | Giữ nguyên liệu cho checkout | Inventory | ACT-09 | Giữ nguyên tử theo BOM và có thời hạn. | Cao |
| UC-028 | Chốt hoặc giải phóng giữ nguyên liệu | Inventory | ACT-09 hoặc ACT-11 | Bảo vệ trạng thái chờ. Tiêu thụ hoặc giải phóng đúng điều kiện. | Cao |
| UC-029 | Thanh toán đơn hàng | Payment | ACT-01 hoặc ACT-02 | Khóa báo giá, bảo vệ hold và tạo lần thử thu. | Cao |
| UC-030 | Thanh toán trực tuyến | Payment | ACT-01 hoặc ACT-02 | Thu qua cổng và theo dõi kết quả đáng tin cậy. | Cao |
| UC-031 | Ghi nhận thanh toán tiền mặt | Payment | ACT-02 | Thu ngân xác nhận tiền thực nhận. | Cao |
| UC-032 | Xác nhận kết quả thanh toán | Payment | ACT-13 hoặc ACT-02 | Xác minh, lưu kết quả và phát sự kiện. | Cao |
| UC-033 | Tra cứu giao dịch và biên nhận | Payment | ACT-01 hoặc ACT-02 | Xem các lần thử thu và biên nhận đủ điều kiện. | Trung bình |
| UC-034 | Quản lý chiến dịch và voucher | Promotion | ACT-04 | Cấu hình ưu đãi. Bảo toàn cam kết và lịch sử. | Trung bình |
| UC-035 | Áp dụng mã khuyến mãi | Promotion | ACT-01 hoặc ACT-02 | Kiểm tra điều kiện và xác nhận báo giá giảm giá. | Cao |
| UC-036 | Giữ và chốt lượt voucher | Promotion | ACT-09 hoặc ACT-11 | Giữ, bảo vệ, tiêu thụ hoặc giải phóng lượt không trùng. | Cao |
| UC-037 | Xem báo cáo sử dụng ưu đãi | Promotion | ACT-04 | Phân biệt lượt giữ, lượt dùng và lượt giải phóng theo kỳ. | Thấp |

## 5. Đặc tả Use Case

Đọc [Danh mục đặc tả service](usecase/README.md) để điều hướng. Các liên kết dưới đây chứa đặc tả chi tiết của từng UC. Tài liệu trung tâm không lặp lại các bảng đó.

| Service | Mã UC | Đặc tả chi tiết |
| --- | --- | --- |
| User | UC-001–UC-006 | [User Service](usecase/user-service.md) |
| Restaurant | UC-007–UC-012 | [Restaurant Service](usecase/restaurant-service.md) |
| Order | UC-013–UC-018 | [Order Service](usecase/order-service.md) |
| Inventory | UC-019–UC-028 | [Inventory Service](usecase/inventory-service.md) |
| Payment | UC-029–UC-033 | [Payment Service](usecase/payment-service.md) |
| Promotion | UC-034–UC-037 | [Promotion Service](usecase/promotion-service.md) |

**Quy ước trình bày:** Mỗi Use Case dùng một bảng Markdown với hai cột: `Trường thông tin | Nội dung chi tiết`. Bảng có đúng 14 trường theo thứ tự theo quy chuẩn tài liệu dự án. Đây là quy ước trình bày của dự án. Đây không phải định dạng ISO hay tiêu chuẩn quốc tế. Yêu cầu phi chức năng được tập trung tại phần 10; bảng đặc tả Use Case không lặp lại NFR.

Định nghĩa ACT và BR được dùng chung trong tài liệu này. Mỗi Use Case giải thích cách áp dụng quy tắc. Mọi họ mã thiết kế và kiểm thử chỉ được tạo, đổi hoặc xóa theo quyết định đã chốt trong lập kế hoạch, với đánh số liên tục và tham chiếu nhất quán giữa các tài liệu. Chính sách đã chốt được ghi trực tiếp trong các trường đặc tả.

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
| UC-031 | Generalization | UC-029 | Tiền mặt chuyên biệt hóa thanh toán đơn, chứng cứ từ thu ngân có quyền. |
| UC-031 | Include | UC-032 | Xác nhận thu tiền mặt phải ghi kết quả đáng tin cậy, audit và sự kiện. |

Quan hệ Extend đi từ UC mở rộng đến UC cơ sở. Quan hệ Generalization đi từ UC chuyên biệt đến UC tổng quát. UC-032 → UC-028/UC-036/UC-017 là phụ thuộc sự kiện, không phải Include. Đăng nhập thường là tiền điều kiện, không tự Include vào mọi UC. Hai điểm áp mã trong cùng một checkout dùng lại kết quả và phiên bản. Giảm giá không áp dụng hai lần.

Chín quan hệ trong bảng trên được biểu diễn bằng stereotype `<<include>>`, `<<extend>>` và `<<generalization>>` trong các sơ đồ nguồn [tổng quan hệ thống](diagrams/04-use-cases/00-system-overview.puml), [Restaurant hệ thống](diagrams/04-use-cases/01-restaurant-system.puml), [User](diagrams/04-use-cases/02-user-service.puml), [Restaurant service](diagrams/04-use-cases/03-restaurant-service.puml), [Inventory](diagrams/04-use-cases/04-inventory-service.puml), [Order](diagrams/04-use-cases/05-order-service.puml), [Payment](diagrams/04-use-cases/06-payment-service.puml) và [Promotion](diagrams/04-use-cases/07-promotion-service.puml). Hình ảnh tương ứng nằm tại [docs/public/04-use-cases](public/04-use-cases/) theo cùng basename.

## 7. Ma trận truy vết yêu cầu

Trạng thái bao phủ chỉ thể hiện truy vết thiết kế. Trạng thái này không thể hiện kết quả kiểm thử hay việc phê duyệt chính sách. `Thiết kế` nghĩa là đã có đặc tả liên quan.

| Mã yêu cầu | Mô tả yêu cầu | Mã UC | Trạng thái bao phủ |
| --- | --- | --- | --- |
| FR-001 | Đăng ký, chống trùng định danh, băm mật khẩu, không tự cấp quyền nghiệp vụ. | UC-001 | Thiết kế |
| FR-002 | Đăng nhập bằng email hoặc điện thoại. Cấp phiên được bảo vệ. Xử lý xác thực thất bại. | UC-002 | Thiết kế |
| FR-003 | Kết thúc hoặc thu hồi phiên. Phiên hết hạn sau 5 phút không hoạt động. Refresh có hiệu lực 60 ngày. | UC-003 | Thiết kế |
| FR-004 | Xem và sửa hồ sơ cá nhân có kiểm soát. | UC-004 | Thiết kế |
| FR-005 | Quản trị việc tạo, điều chỉnh và khóa tài khoản theo quyền. | UC-005 | Thiết kế |
| FR-006 | Gán hoặc thu hồi vai trò công việc. Ngăn tự nâng quyền trái thẩm quyền. | UC-006 | Thiết kế |
| FR-007 | Liệt kê và xem chi tiết chi nhánh hoặc món được công bố. | UC-007 | Thiết kế |
| FR-008 | Tạo, xem và cập nhật chi nhánh. | UC-008 | Thiết kế |
| FR-009 | Quản lý món, danh mục, giá và trạng thái bán. | UC-009 | Thiết kế |
| FR-010 | Cấu hình và theo dõi bàn. Bàn có định danh và mã QR đặt món. | UC-010 | Thiết kế |
| FR-011 | Mở phiên bàn không xung đột. Cho phép gộp hoặc chuyển bàn trong phiên. | UC-011 | Thiết kế |
| FR-012 | Đóng phiên khi đã thanh toán và bếp xong. Cho phép gộp hoặc chuyển bàn. | UC-012 | Thiết kế |
| FR-013 | Chuẩn bị đơn và quản lý dòng món. | UC-013 | Thiết kế |
| FR-014 | Xác thực giá, món và bàn. Tính tổng và chốt bản chụp có phiên bản. Khóa thanh toán tại FR-030. | UC-014 | Thiết kế |
| FR-015 | Sửa đơn chưa khóa và checkout lại. Giữ hold mới rồi giải phóng hold cũ. Xác nhận sau khi commit. | UC-015 | Thiết kế |
| FR-016 | Hủy trước khi thu tiền. Giải phóng hold an toàn. Không hủy khi tiền chưa rõ. | UC-016 | Thiết kế |
| FR-017 | Tra cứu đơn và trạng thái thanh toán, tồn nhất quán. | UC-017 | Thiết kế |
| FR-018 | Nhận việc quản lý đơn hàng trong bếp. Cập nhật tiến độ qua chuyển trạng thái hợp lệ. | UC-018 | Thiết kế |
| FR-019 | Đọc danh sách, chi tiết dòng món và tổng dòng trong phạm vi quyền. | UC-013, UC-017 | Thiết kế |
| FR-020 | Quản lý danh mục nguyên liệu, đơn vị và nguồn tham chiếu. | UC-019 | Thiết kế |
| FR-021 | Quản lý kho và phạm vi lưu trữ. | UC-020 | Thiết kế |
| FR-022 | Quản lý BOM món, phiên bản và quy đổi đơn vị. | UC-021 | Thiết kế |
| FR-023 | Nhập kho theo chứng từ, lô và nguồn. Cập nhật tồn nhất quán. | UC-022 | Thiết kế |
| FR-024 | Xuất hoặc lấy nguyên liệu có truy vết. Không trừ tồn hai lần. | UC-023 | Thiết kế |
| FR-025 | Ghi kiểm kê và sai lệch. Chưa tự thay tồn. | UC-024 | Thiết kế |
| FR-026 | Duyệt điều chỉnh tồn có audit và ledger. Bảo vệ hold. | UC-025 | Thiết kế |
| FR-027 | Tra tồn và tồn khả dụng. Cảnh báo khi tồn dưới ngưỡng. | UC-026 | Thiết kế |
| FR-028 | Giữ nguyên liệu nguyên tử. Có TTL và chống trùng. | UC-027 | Thiết kế |
| FR-029 | Bảo vệ trạng thái chờ. Đánh dấu tiêu thụ reserved sau khi thành công; physical stock chỉ giảm sau khi Quản lý chốt sổ cuối ngày. Giải phóng đúng điều kiện. | UC-024, UC-028 | Thiết kế |
| FR-030 | Tạo lần thử thu từ báo giá tin cậy. Khóa thanh toán, bảo vệ hold và chọn phương thức. Khóa trước khi gửi cổng. | UC-029 | Thiết kế |
| FR-031 | Thu qua cổng cấu hình được; sepay.vn là cổng demo mặc định. Định tuyến theo FR-044/BR-021. Không hỗ trợ hoàn tiền; ACT-11 đối soát. | UC-030 | Thiết kế |
| FR-032 | Thu ngân có quyền xác nhận tiền mặt thực nhận. | UC-031 | Thiết kế |
| FR-033 | Xác minh kết quả. Chuyển trạng thái hợp lệ. Giữ `paid_at` ổn định và ghi outbox. | UC-032 | Thiết kế |
| FR-034 | Tra giao dịch theo payment, order hoặc transaction. Cung cấp biên nhận đủ điều kiện. | UC-033 | Thiết kế |
| FR-035 | Cấu hình ưu đãi. Tra mã và trạng thái kích hoạt. Sửa hoặc ngừng chiến dịch. | UC-034 | Thiết kế |
| FR-036 | Kiểm tra điều kiện ưu đãi. Tính giảm giá và xác nhận báo giá. | UC-035 | Thiết kế |
| FR-037 | Giữ, bảo vệ, tiêu thụ hoặc giải phóng lượt. Ngăn vượt hạn mức. | UC-036 | Thiết kế |
| FR-038 | Báo cáo lượt dùng theo trạng thái và kỳ. Nêu giới hạn và độ trễ. | UC-037 | Thiết kế |
| FR-039 | Kiểm tra phân quyền, sở hữu và phạm vi cho mọi thao tác nghiệp vụ. | UC-004, UC-005, UC-006, UC-014, UC-025, UC-031, UC-033, UC-034, UC-035 | Thiết kế |
| FR-040 | Chỉ xác nhận đơn sau khi thanh toán thành công và Inventory xác nhận giữ tồn; physical stock chỉ giảm sau khi Quản lý chốt sổ cuối ngày. | UC-017, UC-024, UC-028, UC-032 | Thiết kế |
| FR-041 | Mỗi service sở hữu DB. Giao tiếp qua REST, gRPC hoặc sự kiện. HTTP dùng Client kế thừa BaseClient. | UC-014, UC-027, UC-028, UC-029, UC-032, UC-036, UC-037 | Thiết kế |
| FR-042 | Dùng dedup, outbox và retry. Không hết hạn hold khi tiền chưa rõ. Giữ `PAYMENT_PENDING` khi kết quả trễ hoặc mâu thuẫn. | UC-027, UC-028, UC-029, UC-030, UC-032, UC-036 | Thiết kế |
| FR-043 | Bảo toàn lịch sử tài chính, tồn và ưu đãi. Ghi audit. Lưu vĩnh viễn, không ẩn danh và dùng xóa mềm. | UC-019, UC-022, UC-023, UC-025, UC-033, UC-034, UC-035, UC-036 | Thiết kế |
| FR-044 | Cấu hình và định tuyến cổng thanh toán theo phương thức/provider, có độ ưu tiên, trạng thái active và tham chiếu cấu hình an toàn; sepay.vn là cổng mặc định. | UC-030, UC-032 | Thiết kế |

Có 44 FR thiết kế liên tục từ FR-001 đến FR-044. Tất cả 37 UC đều được truy vết bởi FR thiết kế.

## 8. Tóm tắt quy tắc nghiệp vụ

| Mã BR | Tên quy tắc nghiệp vụ | Mô tả | UC liên quan |
| --- | --- | --- | --- |
| BR-001 | Định danh không trùng | Email/SĐT là duy nhất và được phép thay đổi; chuẩn hóa email (lowercase) và SĐT vùng VN. Mật khẩu tối thiểu 8 ký tự. | UC-001, UC-004, UC-005 |
| BR-002 | Bảo vệ credential và quyền khởi tạo | Băm mật khẩu, không trả hash hoặc ghi mật khẩu/token rõ. Tài khoản mới không tự có quyền nghiệp vụ; khách hàng tự phục vụ theo ownership của phiên xác thực. | UC-001, UC-002, UC-005 |
| BR-003 | An toàn và vòng đời phiên | Cookie HttpOnly/Secure/SameSite là cơ chế xác thực duy nhất được mô tả. Phiên lưu trong DB, refresh rotation, không hoạt động quá 5 phút thì hết hạn, refresh có hiệu lực 60 ngày, thu hồi ngay qua `revoked_at`. Phân quyền Bitmask RBAC. | UC-002, UC-003, UC-004, UC-006 |
| BR-004 | Phân quyền và scope | Kiểm tra danh tính, sở hữu, mọi quyền bắt buộc và chi nhánh; không tự cấp quyền. Mô hình vai trò: Thu ngân, Quản lý, Marketing, Quản lý đơn hàng. | UC-004, UC-005, UC-006, UC-008, UC-009, UC-010, UC-018, UC-019, UC-025, UC-031, UC-033, UC-034, UC-035, UC-037 |
| BR-005 | Nguồn dữ liệu Restaurant | Restaurant quyết định giá/món/chi nhánh/bàn/phiên; Order xác minh qua giao diện. Thuế cấu hình tại Restaurant Service; không phí dịch vụ; không làm tròn. | UC-007, UC-008, UC-009, UC-013, UC-014 |
| BR-006 | Nhất quán bàn và phiên | Tối đa một phiên hoạt động/bàn; cho phép gộp/chuyển bàn trong phiên. | UC-010, UC-011, UC-012, UC-014 |
| BR-007 | Quote và khóa giá | UC-014 chốt snapshot có phiên bản; UC-029 khóa yếu tố tiền của attempt. Order quản lý tổng/discount/currency (VNĐ); không chia nhỏ thanh toán. | UC-013, UC-014, UC-015, UC-029, UC-035 |
| BR-008 | Bảo toàn tồn và hold | Available = physical − reserved; reserve nguyên tử trước thu. Trong ngày chỉ trừ available; physical stock chỉ giảm sau khi Quản lý xác nhận đối soát cuối ngày. | UC-014, UC-023, UC-024, UC-025, UC-026, UC-027, UC-028, UC-029 |
| BR-009 | Chưa rõ tiền không là thất bại | PAYMENT_PENDING không tự expire/release stock hoặc voucher dù quá TTL; đối soát để có kết quả cuối đáng tin cậy. | UC-016, UC-028, UC-029, UC-030, UC-032, UC-036 |
| BR-010 | Idempotency và giao nhận | Kiến trúc Choreography, Message Broker làm trung tâm. Request/event có định danh ổn định; dedup và outbox cùng giao dịch nội bộ. | UC-014, UC-016, UC-022, UC-023, UC-025, UC-027, UC-028, UC-029, UC-030, UC-031, UC-032, UC-035, UC-036, UC-037 |
| BR-011 | Điều kiện xác nhận đơn | Chỉ confirmed khi payment thành công và Inventory xác nhận giữ tồn; physical stock được chốt cuối ngày. Inventory xác nhận giữ tồn và chuyển sang trạng thái chờ đối soát cuối ngày, chưa giảm physical. | UC-017, UC-018, UC-024, UC-028, UC-031, UC-032 |
| BR-012 | Đơn vị, BOM và truy xuất | Kho, đơn vị, phiên bản định mức và lô/nguồn phải nhất quán; pick sau khi giữ tồn được xác nhận không trừ tồn lần hai. | UC-019, UC-020, UC-021, UC-022, UC-023, UC-027 |
| BR-013 | Ngưỡng cảnh báo | Đánh giá available dưới min; gửi cảnh báo cho Quản lý. Inventory từ chối xác nhận đơn khi tới ngưỡng. | UC-022, UC-023, UC-025, UC-026, UC-028 |
| BR-014 | Điều kiện ưu đãi tùy chọn | Kiểm tra lại điều kiện trước khóa/thu; người dùng được phép bỏ mã không hợp lệ hoặc hủy. | UC-014, UC-029, UC-034, UC-035, UC-036 |
| BR-015 | Bảo toàn lượt voucher | Reserved + consumed không vượt hạn mức của chiến dịch; cho phép cộng dồn không giới hạn theo thứ tự ưu tiên. | UC-034, UC-035, UC-036, UC-037 |
| BR-016 | Kiểm kê không tự điều chỉnh | Lưu số đếm/sai lệch trước; đổi tồn qua điều chỉnh được duyệt. | UC-024, UC-025 |
| BR-017 | Bảo toàn lịch sử | Thực hiện xóa mềm (soft delete) trên tất cả DB; không xóa vĩnh viễn. | UC-005, UC-008, UC-009, UC-019, UC-020, UC-022, UC-023, UC-025, UC-026, UC-033, UC-034, UC-035, UC-037 |
| BR-018 | Ownership service | Mỗi service sở hữu DB riêng; không JOIN chéo. SLA: phản hồi p95 < 500ms ở mức tải thiết kế 50–100 người dùng đồng thời trên Docker Compose local. | UC-014, UC-027, UC-028, UC-029, UC-032, UC-037 |
| BR-019 | Phân loại định mức nguyên liệu | Nguyên liệu có định mức số lượng và đơn vị rõ ràng trong BOM được phân loại là định lượng; Inventory tự động tính lượng cần giữ theo BOM khi checkout và tự động chuyển phần đã giữ sang tiêu thụ sau `PaymentSucceeded` đáng tin cậy. Nguyên liệu không có định mức số lượng do Quản lý nhập tồn hoặc hao hụt thủ công khi chốt sổ. Physical stock chỉ giảm sau khi Quản lý xác nhận chốt sổ cuối ngày. | UC-021, UC-024, UC-027, UC-028 |
| BR-020 | Vai trò và trạng thái xử lý đơn | UC-018 do ACT-06 thực hiện với quyền `ORDER_PROCESS`; không tách vai trò bếp phụ. Tiến độ món dùng `PREPARING`/`READY`/`SERVED`; khi tất cả món `READY`, đơn chuyển `READY_TO_SERVE` và gửi `ORDER_READY` cho Thu ngân. | UC-018 |
| BR-021 | Định tuyến cổng thanh toán | Payment chọn cổng active theo method/provider và priority; sepay.vn là mặc định demo. Mỗi provider có cấu hình, webhook secret reference, currency được hỗ trợ và chứng cứ xác minh riêng; không trộn chứng cứ giữa các cổng; không hoàn tiền. | UC-029, UC-030, UC-032, UC-033 |

## 9. Kiểm tra chất lượng

| Kiểm tra | Tiêu chí rà soát | Tham chiếu |
| --- | --- | --- |
| Phạm vi | Sáu miền nghiệp vụ; Order quản lý đơn/quote, Payment quản lý tiền, Email hỗ trợ gửi thông báo. | Phần 2 |
| Định danh | Giữ nguyên 15 ACT, 37 UC, 44 FR thiết kế liên tục và 21 BR liên tục. | Phần 3–4, 7–8 |
| Choreography | Tuân thủ State Machine và hợp đồng sự kiện qua Message Broker. | [Choreography Flow](diagrams/07-architecture/choreography-flow.puml) |
| An toàn | Xóa mềm, bảo vệ hold, không trừ tồn hai lần, xác thực bằng cookie HttpOnly/Secure/SameSite và Bitmask. | BR-003, BR-008, BR-017 |
| Hiệu năng | SLA phản hồi p95 < 500ms, 50–100 người dùng đồng thời trên Docker Compose local. | BR-018, phần 10 |

## 10. Yêu cầu phi chức năng (NFR)

Yêu cầu phi chức năng được quản lý tập trung tại phần này. Bảng đặc tả Use Case không lặp lại NFR. Các yêu cầu dưới đây áp dụng chung cho toàn hệ thống; khi một Use Case có ràng buộc đặc thù, ràng buộc đó được ghi trong luồng hoặc quy tắc nghiệp vụ tương ứng, không tạo dòng NFR riêng trong bảng Use Case.

| Mã NFR | Nhóm | Yêu cầu | Tham chiếu |
| --- | --- | --- | --- |
| NFR-001 | Hiệu năng | Mỗi API nội bộ phản hồi p95 dưới 500ms ở mức tải thiết kế 50–100 người dùng đồng thời trên Docker Compose local. | BR-018 |
| NFR-002 | Khả năng mở rộng | Mỗi service mở rộng độc lập theo số lượng phiên bàn, đơn hàng và giao dịch thanh toán; trạng thái phiên nghiệp vụ được lưu trong DB hoặc broker, không lưu trong bộ nhớ tiến trình. | Kiến trúc phần 2, BR-018 |
| NFR-003 | Bảo mật | Mọi API nghiệp vụ kiểm tra phiên cookie HttpOnly/Secure/SameSite, phạm vi chi nhánh và quyền Bitmask RBAC theo BR-004; không trả credential hoặc token rõ. | BR-002, BR-003, BR-004 |
| NFR-004 | Tính toàn vẹn dữ liệu | Giao dịch nội bộ ghi dedup, thay đổi nghiệp vụ và outbox trong cùng một giao dịch; ack sau commit. Không dùng giao dịch DB xuyên service. | BR-010, BR-018 |
| NFR-005 | Độ tin cậy | Sự kiện lặp cùng định danh không tạo thêm tác động nghiệp vụ. Broker chuyển sự kiện và hỗ trợ phát lại; kết quả thanh toán chỉ được xác minh từ Payment hoặc cổng thanh toán. | BR-009, BR-010 |
| NFR-006 | Khả dụng | Hệ thống thiết kế theo hướng không có điểm lỗi đơn lẻ ở tầng service; database và service có healthcheck; service phụ thuộc database healthy trước khi khởi động. | Kiến trúc hệ thống |
| NFR-007 | Khả năng quan sát | Mỗi service cung cấp endpoint `/health`; metrics được thu thập cho Prometheus và hiển thị trên Grafana theo [thiết kế triển khai và giám sát](DEPLOYMENT_MONITORING.md). | Kiến trúc hệ thống, [rubric](assignment_resources/rubric.md) |
| NFR-008 | Tích hợp | HTTP liên service dùng Client kế thừa BaseClient; giao tiếp sự kiện qua RabbitMQ; sepay.vn là cổng mặc định, định tuyến theo cấu hình FR-044/BR-021; provider khác là mở rộng. | BR-010, BR-018, BR-021, Kiến trúc hệ thống |
| NFR-009 | Khả năng bảo trì | Mã nguồn và tài liệu dùng chung một bộ định danh UC/ACT/FR/BR/NFR; mỗi thay đổi thiết kế cập nhật đồng thời sơ đồ và PNG tham chiếu. | Phần 3–8, Quy chuẩn tài liệu dự án |

