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
| Tên dự án | SOA_FINAL — Hệ thống quản lý nhà hàng lẩu theo hướng service |
| Phiên bản | 3.0 |
| Trạng thái | Đã chốt cơ sở thiết kế |
| Ngày tạo | 2026-11-22 |
| Ngày cập nhật | 2026-11-28 |
| Người viết | Nhóm phát triển SOA_FINAL |
| Vai trò tài liệu | Định nghĩa ACT, SYS, UC, FR, BR, NFR và quan hệ giữa chúng. Đặc tả chi tiết nằm trong sáu tài liệu service ở phần 5. |

## 2. Giới thiệu

### Mục đích

Tài liệu này là tổng quan và chỉ mục chung của **44 Use Case** hệ thống (`UC-001`–`UC-044`). Các Use Case thuộc sáu miền nghiệp vụ: User, Restaurant, Order, Inventory, Payment và Promotion. Độc giả gồm chuyên viên phân tích, kiến trúc sư, lập trình viên, kỹ sư kiểm thử và người phê duyệt nghiệp vụ.

Hành vi và luồng trong tài liệu mô tả mục tiêu thiết kế độc lập. Các giả định và chính sách đã chốt được ghi trực tiếp trong quy tắc nghiệp vụ và luồng xử lý.

### Phạm vi

Luồng chính gồm: chọn món → chuẩn bị đơn theo đợt → kiểm tra giá, món và phiên bàn → giữ nguyên liệu và mã ưu đãi (khi áp dụng) → xác nhận báo giá → khóa thanh toán đơn lẻ hoặc thanh toán gộp phiên bàn kèm tùy chọn tiền tip và bảo vệ giữ chỗ → thu tiền → xác minh kết quả → tiêu thụ tồn hoặc lượt ưu đãi → xác nhận đơn → bếp KDS hoàn tất món theo phân khu → hỗ trợ yêu cầu phục vụ tại bàn → đóng phiên và gửi đánh giá khách hàng.

Phạm vi gồm tài khoản khách hàng (tự sửa hồ sơ), tài khoản nhân sự, phân quyền RBAC Bitmask 16-bit, chi nhánh, thực đơn (kèm nhãn nổi bật, khóa ảnh, phân khu bếp và hướng dẫn chế biến SOP), bàn và khu vực bàn, yêu cầu phục vụ tại bàn, đánh giá khách hàng, đơn theo đợt, công việc bếp KDS, kho mặc định, nguyên liệu kèm ngưỡng tồn thấp, nhà cung cấp và đơn đặt hàng nhập kho (PO), bảng giá NVL, kiểm soát hạn sử dụng / mẫu sơ chế BTP / cấu hình và in tem hạn sử dụng nhiệt, xuất hủy kho, thanh toán đơn lẻ và gộp phiên bàn kèm quỹ tiền tip, ưu đãi và báo cáo Doanh thu, Ma trận Giá vốn & quỹ tiền tip. Order sở hữu đơn và báo giá. Payment sở hữu giao dịch tiền và quỹ tiền tip, không sở hữu nội dung đơn. Media Service hỗ trợ `UC-006` và `UC-008` bằng cách quản lý đối tượng ảnh và tạo URL phân phối; Restaurant sở hữu khóa ảnh lưu trong dữ liệu thực đơn.

Kế toán tổng hợp, hóa đơn thuế điện tử, giao nhận bên thứ ba và tính lương nhân viên nằm ngoài phạm vi đặc tả.

### Thuật ngữ và viết tắt

| Thuật ngữ | Định nghĩa |
| --- | --- |
| Use Case nghiệp vụ | Mục tiêu của tổ chức. Dùng để nhóm mục tiêu nghiệp vụ, không tạo UC trùng. |
| Use Case hệ thống | Tác nhân tương tác với hệ thống để đạt một kết quả rõ ràng. Toàn bộ `UC-001`–`UC-044` thuộc loại này. |
| Yêu cầu chức năng / FR | Nghĩa vụ hành vi kiểm thử được và truy vết đến UC. Một FR liên kết một hoặc nhiều UC. |
| Giữ chỗ | Giữ nguyên liệu khả dụng hoặc lượt mã ưu đãi. Chưa trừ tồn vật lý và chưa tiêu thụ lượt. |
| Báo giá | Bản chụp báo giá có phiên bản do Order quản lý. Bản chụp gồm món, giá, giảm giá, thuế, tiền tệ và tổng phải trả. |
| Lần thử thanh toán | Một lần thử thu tiền gắn với báo giá hoặc phiên bàn đã khóa. Thử lại cùng định danh không tự trở thành lần thu mới. |
| Tính idempotent | Yêu cầu hoặc sự kiện lặp cùng định danh và nội dung không tạo thêm tác động nghiệp vụ. |
| BOM / RBAC | Định mức nguyên liệu món ăn / phân quyền theo vai trò Bitmask 16-bit. |
| BTP / SOP | Bán thành phẩm sơ chế (`PrepTemplate`) / quy trình chế biến và trình bày chuẩn (`recipe_steps`). |
| Khóa ảnh / URL ảnh | `image_key` là định danh đối tượng ảnh do Media Service quản lý; `image_url` là địa chỉ phân phối ảnh được tạo từ khóa đó khi hệ thống trả dữ liệu thực đơn. |
| Bao gồm / Mở rộng / Tổng quát hóa | Hành vi bắt buộc dùng lại / mở rộng có điều kiện / chuyên biệt hóa. |

Nhóm mục tiêu tổ chức: phục vụ và thu tiền lượt khách (`UC-006`, `UC-009`–`UC-017`, `UC-028`–`UC-032`, `UC-041`, `UC-043`, `UC-044`); quản trị chi nhánh, thực đơn, nhà cung cấp, bảng giá và kho (`UC-007`–`UC-008`, `UC-018`–`UC-027`, `UC-037`–`UC-039`, `UC-042`); vận hành ưu đãi và báo cáo tổng hợp (`UC-033`–`UC-036`, `UC-040`); kiểm soát truy cập nhân sự và khách hàng (`UC-001`–`UC-005`).

### Tài liệu tham chiếu

| Mã | Tài liệu tham chiếu | Cách dùng |
| --- | --- | --- |
| R01 | [README](../README.md), [AGENTS](../AGENTS.md) | Giới thiệu dự án và hướng dẫn vận hành repository. |
| R02 | [Tổng quan Use Case hệ thống](diagrams/04-use-cases/00-system-overview.puml), [Use Case theo service](diagrams/04-use-cases/) | Tham chiếu tác nhân, mục tiêu và quan hệ thiết kế. |
| R03 | [Hoạt động theo service](diagrams/05-activities/) | Tham chiếu luồng thiết kế, thời điểm khóa và giữ chỗ đã chốt. |
| R04 | [Đặc tả User](usecase/user-service.md), [Restaurant](usecase/restaurant-service.md), [Order](usecase/order-service.md) | Ba tệp đầu trong bộ 45 đặc tả 14 trường. |
| R05 | [Đặc tả Inventory](usecase/inventory-service.md), [Payment](usecase/payment-service.md), [Promotion](usecase/promotion-service.md) | Ba tệp còn lại trong bộ 45 đặc tả 14 trường. |
| R06 | [Sơ đồ trình tự theo service](diagrams/06-sequences/), [Trình tự chốt đơn & thanh toán](diagrams/06-sequences/checkout_payment_sequence.puml) | Tham chiếu tương tác liên service và hợp đồng sự kiện thiết kế. |
| R07 | [Sơ đồ thành phần](diagrams/07-architecture/component-diagram.puml), [Luồng điều phối](diagrams/07-architecture/choreography-flow.puml), [Lớp thiết kế Order & Payment](diagrams/07-architecture/order_payment_design_class.puml) | Tham chiếu phân rã service, bộ trung chuyển và luồng điều phối. |
| R08 | [ERD theo service](diagrams/07-architecture/erd/) | Tham chiếu cấu trúc dữ liệu của cơ sở dữ liệu riêng cho từng service. |
| R09 | [Trạng thái báo giá](diagrams/07-architecture/state-machines/quote-state.puml), [Trạng thái giữ mã ưu đãi](diagrams/07-architecture/state-machines/voucher-hold-state.puml), [Trạng thái đơn](diagrams/07-architecture/state-machines/order-state.puml), [Trạng thái lần thử thanh toán](diagrams/07-architecture/state-machines/payment-attempt-state.puml), [Trạng thái giữ tồn](diagrams/07-architecture/state-machines/inventory-hold-state.puml), [Trạng thái người dùng](diagrams/07-architecture/state-machines/user-state.puml), [Trạng thái món](diagrams/07-architecture/state-machines/menu-item-state.puml) | Tham chiếu vòng đời và chuyển trạng thái hợp lệ. |
| R10 | [Kiến trúc](ARCHITECTURE.md), [Triển khai và giám sát](DEPLOYMENT_MONITORING.md), [Tích hợp và bảo mật](INTEGRATION_SECURITY.md) | Tham chiếu thiết kế kiến trúc, hạ tầng, giám sát và bảo mật. |
| R11 | [Kế hoạch kiểm thử](TEST_PLAN.md), [Sổ tay demo](DEMO_RUNBOOK.md), [Tiêu chí đánh giá](assignment_resources/rubric.md) | Tham chiếu truy vết kiểm thử, kịch bản demo và tiêu chí đánh giá. |
| R12 | Phạm vi thiết kế mục tiêu | Sáu service nghiệp vụ, tách Order và Payment. Mỗi service sở hữu DB riêng. Giao tiếp qua REST hoặc trung chuyển thông điệp. Media Service là hạ tầng hỗ trợ lưu trữ và phân phối ảnh cho thực đơn. |

### Phạm vi MVP cốt lõi và vận hành mở rộng

Phân loại dưới đây xác định thứ tự ưu tiên xây dựng và trình diễn kịch bản chính:

**MVP cốt lõi** (ưu tiên cao, luồng chính trong sổ tay demo):

- `UC-001`–`UC-005`: Đăng nhập, đăng xuất, hồ sơ cá nhân, quản trị nhân sự (tạo, sửa, khóa, xóa mềm), phân quyền Bitmask 16-bit
- `UC-006`, `UC-010`, `UC-011`: Xem thực đơn, mở/đóng phiên phục vụ bàn kèm mã QR chống IDOR
- `UC-012`, `UC-013`, `UC-016`, `UC-017`: Chuẩn bị đơn theo đợt, chốt báo giá, theo dõi đơn, xử lý bếp KDS theo phân khu và từng dòng món
- `UC-023`, `UC-026`, `UC-027`: Kiểm kê chốt sổ cuối ngày, giữ nguyên liệu và chốt/giải phóng giữ chỗ
- `UC-028`–`UC-031`, `UC-044`: Thanh toán đơn hàng, thanh toán trực tuyến (`sepay.vn`), tiền mặt, xác nhận kết quả, thanh toán gộp phiên bàn và ghi nhận tiền tip
- `UC-034`, `UC-035`: Áp mã khuyến mãi, giữ và chốt lượt mã ưu đãi

**Vận hành mở rộng**:

- `UC-007`–`UC-009`: Quản lý chi nhánh, thực đơn (kèm nhãn nổi bật, phân khu bếp, SOP), bàn và khu vực bàn kèm đặt bàn trước
- `UC-014`, `UC-015`: Sửa đơn chưa khóa, hủy đơn chưa thanh toán
- `UC-018`–`UC-022`, `UC-024`, `UC-025`: Quản lý nguyên liệu, kho mặc định chi nhánh, BOM, nhập/xuất, điều chỉnh sai lệch, tra cứu tồn kho và cảnh báo tồn thấp
- `UC-032`: Tra cứu giao dịch và biên nhận
- `UC-033`, `UC-036`: Quản lý chiến dịch/mã ưu đãi (`is_public`), báo cáo sử dụng ưu đãi
- `UC-037`–`UC-043`: Quản lý bảng giá NVL, kiểm soát hạn sử dụng / mẫu BTP / mẫu tem nhiệt & in tem hạn sử dụng, xuất hủy kho, báo cáo Doanh thu / Ma trận Giá vốn / quỹ tiền tip theo ngày, gửi & xem đánh giá khách hàng, quản lý nhà cung cấp & đơn đặt hàng nhập kho (PO), yêu cầu phục vụ tại bàn
- `UC-045`: Quản lý phân cấp kho MAIN/KITCHEN (1 MAIN + nhiều KITCHEN mỗi chi nhánh, KITCHEN bắt buộc parent MAIN, chỉ MAIN được is_default)
- `UC-046`: Chuyển kho MAIN→KITCHEN (Manager tạo phiếu DRAFT, duyệt/complete ghi TRANSFER_OUT/IN, kế thừa lot_no/supplier_ref/expiry_date)
- `UC-047`: Truy vết ngược Order → Lô → NCC (GET /api/v1/traceability/order/{order_id} trả chuỗi đầy đủ)
- `UC-048`: KDS chỉ lấy từ KITCHEN (StockIssue validate warehouse type KITCHEN, StockReceipt validate warehouse type MAIN)
- `FR-044` / `BR-021`: Cấu hình và định tuyến đa cổng thanh toán; `sepay.vn` là cổng demo mặc định.

Hệ thống sử dụng dải định danh liên tục **`UC-001`–`UC-048`** (48 Use Case). Khách hàng được phép tự sửa hồ sơ (`UC-003`) hoặc gọi món trực tiếp qua mã QR phiên bàn.

### Tổng quan hệ thống

| Miền | Trách nhiệm thiết kế | Dữ liệu sở hữu |
| --- | --- | --- |
| User | Danh tính, phiên, quản lý hồ sơ (khách hàng tự sửa, nhân sự chỉ xem), quản trị tài khoản nhân sự và phân quyền RBAC 16-bit. | Tài khoản (`users`), thông tin xác thực, phiên (`sessions`), bảng tra cứu quyền (`user_role`). |
| Restaurant | Chi nhánh, thực đơn (kèm nhãn nổi bật, ảnh, phân khu bếp, SOP), giá, trạng thái bán, khu vực bàn, bàn/đặt bàn, phiên phục vụ, yêu cầu phục vụ tại bàn và đánh giá khách hàng. | Chi nhánh, danh mục, món/tùy chọn món, thuế, bàn/khu vực, phiên phục vụ, thao tác bàn, `service_calls`, `customer_reviews`. |
| Order | Chuẩn bị đơn theo đợt (`round_number`), chốt/sửa/hủy đơn, báo giá có phiên bản và tiến độ chế biến KDS theo phân khu và từng dòng món. | Đơn, dòng món (`is_ready`, `station`, `modifier_name`), báo giá có phiên bản, tiến độ phục vụ. |
| Inventory | Nguyên liệu (nhóm hàng, `min_threshold`, `opened_shelf_life_hours`), bảng giá NVL, kho mặc định, nhà cung cấp & PO nhập kho, BOM, nhập/xuất/xuất hủy, quy chuẩn & mẫu BTP / mẫu tem nhiệt & tem hạn sử dụng, kiểm kê (kèm lịch sử) và giữ tồn. | Nguyên liệu, lịch sử giá NVL, nhà cung cấp, đơn đặt hàng PO, kho mặc định, tồn & sổ cái, `prep_templates`, `label_template_configs`, `shelf_life_rules`, `shelf_life_labels`, `waste_disposals`, BOM, kiểm kê và giữ chỗ. |
| Payment | Lần thử thu tiền đơn lẻ và thanh toán gộp phiên bàn, ghi nhận quỹ tiền tip, xác minh kết quả và xuất biên nhận. | Cấu hình cổng thanh toán, attempt, `session_settlements`, `tip_records`, kết quả xác minh, biên nhận và outbox sự kiện tiền. |
| Promotion | Chiến dịch, điều kiện giảm giá, mã ưu đãi công khai/riêng tư, giữ/chốt lượt ưu đãi và tầng tổng hợp báo cáo chỉ đọc (Doanh thu, Ma trận Giá vốn & quỹ tiền tip). | Cấu hình chiến dịch/mã ưu đãi, giữ chỗ mã ưu đãi và lịch sử sử dụng. |

Mỗi service chỉ đọc và ghi DB của mình. Không đọc hoặc JOIN DB chéo. Không tạo khóa ngoại hay giao dịch DB xuyên service. Giao tiếp qua REST hoặc sự kiện qua RabbitMQ. HTTP liên service dùng Client kế thừa `BaseClient`. Bộ trung chuyển chỉ chuyển sự kiện, không quyết định kết quả thanh toán.

**Nguyên tắc cố định của luồng liên service:**

- `UC-013` xác nhận bản chụp; `UC-028` hoặc `UC-044` khóa báo giá phục vụ thu tiền. Trình tự khóa: (1) Order chốt bản chụp → (2) Inventory giữ chỗ → (3) Payment khóa giao dịch.
- Trước thu tiền phải xác minh và bảo vệ giữ chỗ nguyên liệu cùng lượt mã ưu đãi (khi có); giữ chỗ không trừ tồn vật lý.
- Tiền chưa rõ thì giữ `PAYMENT_PENDING`, đối soát và không tự hết hạn/giải phóng giữ chỗ dù quá TTL gốc.
- Thành công đáng tin cậy dẫn đến chuyển lượng giữ sang trạng thái chờ đối soát cuối ngày; thất bại/hủy cuối cùng hợp lệ hoặc hết hạn đủ điều kiện chỉ giải phóng giữ chỗ chưa xác nhận.
- Order chỉ xác nhận đơn khi thanh toán thành công **và** Inventory xác nhận giữ tồn; tồn vật lý chỉ giảm sau khi Quản lý chốt sổ cuối ngày (`UC-023`), duyệt hủy lô hết hạn (`UC-038`) hoặc lập phiếu xuất hủy (`UC-039`). Lấy vật lý sau khi giữ tồn được xác nhận không trừ tồn lần hai.
- Loại bỏ trùng lặp, thay đổi nghiệp vụ và outbox được ghi nhất quán trong giao dịch nội bộ; xác nhận sau cam kết. Không tự phục hồi tồn/mã ưu đãi khi tiền chưa rõ; chỉ xử lý theo kết quả đối soát.
- **Thanh toán**: Payment Service ghi nhận tiền đơn hàng và tiền tip tách biệt, phát hành biên nhận; `sepay.vn` là cổng demo mặc định cho thanh toán trực tuyến (xác thực `Authorization: Apikey <key>` theo chế độ từ chối mặc định). Hệ thống chỉ nhận tiền, không hỗ trợ hoàn tiền.

## 3. Tác nhân

### Quy ước đồng bộ thiết kế

| Chủ đề | Quyết định chốt | Nguồn chốt |
| --- | --- | --- |
| Định danh | Sử dụng **48 Use Case (`UC-001`–`UC-048`)**, 6 tác nhân người (`ACT-01`–`ACT-06`), 8 tác nhân hệ thống (`SYS-01`–`SYS-08`), **56 yêu cầu chức năng (`FR-002`–`FR-057`)** và **27 quy tắc nghiệp vụ (`BR-001`–`BR-027`)**. | Tài liệu này, TEST_PLAN.md |
| Quyền khách hàng | Khách hàng được phép tự sửa hồ sơ (`UC-003`), gọi món qua QR / phiên bàn, gửi yêu cầu phục vụ tại bàn (`UC-043`), chọn tiền tip (`UC-044`) và gửi đánh giá (`UC-041`). | BR-002, INTEGRATION_SECURITY.md |
| Hồ sơ cá nhân | `UC-003` cho phép khách hàng xem và sửa hồ sơ (họ tên, SĐT, ngày sinh) qua `GET/PUT /api/v1/users/me`; nhân sự chỉ xem, không tự sửa. | FR-004, UC-003 |
| RBAC Bitmask | Sử dụng RBAC Bitmask **16-bit (bits 0–15)** qua bảng tra cứu `user_role(role_name, role_bitmask)` gồm 12 quyền tường minh và 4 bit dự phòng. | BR-004, INTEGRATION_SECURITY.md |
| Tác nhân vận hành | `ACT-05` (Quản trị HTTT) chủ trì nhân sự/phân quyền (`UC-004`, `UC-005`), chi nhánh (`UC-007`), thực đơn & SOP (`UC-008`), bảng giá NVL (`UC-037`), quy chuẩn hạn sử dụng/BTP/mẫu tem (`UC-038`); `ACT-03` (Quản lý) bật/tắt trạng thái bán, vận hành kho, nhà cung cấp & PO (`UC-042`), duyệt hủy tem/xuất hủy (`UC-038`, `UC-039`), xem báo cáo (`UC-040`) và đánh giá (`UC-041`); `ACT-06` là Bếp (KDS). | Bảng UC phần 4 |
| REST và sự kiện | Endpoint dùng `/api/v1/...`; tên sự kiện bỏ hậu tố sự kiện. Đánh giá khách hàng thống nhất tại `GET /api/v1/reviews?branch_id={branchId}&rating={star}`. | INTEGRATION_SECURITY.md |
| Thanh toán | `sepay.vn` là cổng demo mặc định (xác thực `Apikey` theo chế độ từ chối mặc định); đa cổng hỗ trợ thêm HMAC theo nhà cung cấp dịch vụ qua `FR-044` / `BR-021`. Tiền tip tách khỏi doanh thu món ăn theo `BR-023`. | FR-031, FR-044, BR-021, BR-023 |

| Mã tác nhân | Tên tác nhân | Mô tả | Loại | Trách nhiệm |
| --- | --- | --- | --- | --- |
| ACT-01 | Khách hàng | Thực khách sử dụng cổng khách hàng hoặc phiên bàn QR. | Tác nhân chính | Sửa hồ sơ (`UC-003`), xem thực đơn, đặt/xác nhận đơn theo đợt, gửi yêu cầu phục vụ tại bàn (`UC-043`), thanh toán kèm tùy chọn tip (`UC-028`, `UC-029`, `UC-044`), gửi đánh giá (`UC-041`). |
| ACT-02 | Nhân viên phục vụ | Nhân viên phục vụ kiêm thu ngân tại điểm bán (POS). | Tác nhân chính | Quản lý bàn và khu vực bàn, đặt bàn trước, mở/đóng phiên bàn, tiếp nhận và xử lý yêu cầu phục vụ tại bàn (`UC-043`), hỗ trợ đơn, xác nhận thu tiền mặt và tất toán gộp phiên bàn (`UC-030`, `UC-044`). |
| ACT-03 | Quản lý | Người quản lý vận hành chi nhánh và kho hàng. | Tác nhân chính | Quản lý kho, nguyên liệu, nhà cung cấp và PO (`UC-042`), BOM, nhập/xuất, kiểm kê, duyệt hủy lô hết hạn và xuất hủy (`UC-038`, `UC-039`), bật/tắt trạng thái bán món, xem báo cáo Doanh thu/Giá vốn/Quỹ tiền tip (`UC-040`) và đánh giá (`UC-041`). |
| ACT-04 | Nhân viên marketing | Người vận hành chương trình khuyến mãi. | Tác nhân chính | Thiết lập chiến dịch, mã ưu đãi công khai/riêng tư và theo dõi báo cáo sử dụng ưu đãi. |
| ACT-05 | Quản trị HTTT | Quản trị hệ thống thông tin và cấu hình tổng thể. | Tác nhân chính | Quản trị tài khoản nhân sự, phân quyền RBAC 16-bit, quản lý chi nhánh, thực đơn/SOP, bảng giá NVL, cấu hình quy chuẩn hạn sử dụng/BTP/mẫu tem nhiệt và hủy tem lỗi, xem báo cáo và đánh giá. |
| ACT-06 | Bếp (KDS) | Bộ phận bếp và quầy pha chế vận hành KDS theo phân khu (`HOT_POT`, `COLD_PREP`, `BAR`). | Tác nhân chính | Nhận đơn đã xác nhận, tick xong từng dòng món hoặc xong toàn đơn (`SERVED` → `COMPLETED`), in tem hạn sử dụng NVL/BTP và báo hủy lô hết hạn (`UC-038`), xác nhận lấy nguyên liệu (`UC-022`). |
| SYS-01 | User Service | Bên cung cấp danh tính và xác thực phiên. | Hệ thống hỗ trợ | Xác thực phiên cookie, cung cấp thông tin chi nhánh và quyền Bitmask 16-bit đáng tin cậy. |
| SYS-02 | Restaurant Service | Bên cung cấp chi nhánh, bàn, khu vực, thực đơn, yêu cầu phục vụ và đánh giá. | Hệ thống hỗ trợ | Xác thực dữ liệu phục vụ khâu thanh toán, lưu yêu cầu phục vụ tại bàn và đánh giá khách hàng. |
| SYS-03 | Order Service | Chủ đơn và báo giá. | Hệ thống hỗ trợ | Yêu cầu giữ chỗ, cung cấp bản chụp đơn/báo giá theo đợt, đồng bộ trạng thái đơn và KDS. |
| SYS-04 | Inventory Service | Chủ tồn kho, nhà cung cấp/PO, bảng giá NVL, hạn sử dụng/BTP và giữ chỗ. | Hệ thống hỗ trợ | Giữ, giải phóng hoặc tiêu thụ nguyên liệu; quản lý NCC/PO, giá NVL, tem hạn sử dụng, cảnh báo tồn thấp và xuất hủy kho. |
| SYS-05 | Payment Service | Chủ giao dịch tiền và quỹ tiền tip. | Hệ thống hỗ trợ | Khởi tạo thu đơn lẻ/gộp phiên bàn, tách hạch toán tiền tip, xác minh kết quả, xuất biên nhận và phát sự kiện. |
| SYS-06 | Promotion Service | Chủ điều kiện, lượt ưu đãi và tầng tổng hợp báo cáo chỉ đọc. | Hệ thống hỗ trợ | Tính giảm giá, giữ và chốt lượt mã ưu đãi, tổng hợp báo cáo sử dụng ưu đãi và Ma trận Doanh thu / Giá vốn / Quỹ tiền tip. |
| SYS-07 | Cổng thanh toán ngoài | Nhóm cổng thanh toán bên thứ ba; `sepay.vn` là cổng demo mặc định. | Hệ thống hỗ trợ | Sinh mã VietQR, gửi webhook xác thực `Apikey`/HMAC và hỗ trợ đối soát giao dịch. |
| SYS-08 | Bộ trung chuyển thông điệp | Hạ tầng chuyển sự kiện (`RabbitMQ`). | Hệ thống hỗ trợ | Chuyển và phát lại sự kiện có kiểm soát qua outbox và DLQ; không quyết định kết quả nghiệp vụ. |

## 4. Tổng quan Use Case

| Mã UC | Tên Use Case | Mô-đun | Tác nhân chính | Mô tả | Ưu tiên |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Đăng nhập hệ thống | User | ACT-01–ACT-06 | Xác thực bằng email/SĐT và mật khẩu để bắt đầu phiên cookie có thời hạn. | Cao |
| UC-002 | Đăng xuất phiên | User | ACT-01–ACT-06 | Kết thúc và thu hồi hiệu lực phiên hiện tại. | Cao |
| UC-003 | Quản lý hồ sơ cá nhân | User | ACT-01–ACT-06 | Khách hàng xem và sửa hồ sơ cá nhân; nhân sự chỉ xem hồ sơ. | Trung bình |
| UC-004 | Quản trị tài khoản nhân sự | User | ACT-05 | Tạo, điều chỉnh, khóa hoặc xóa mềm tài khoản nhân sự gắn chi nhánh. | Cao |
| UC-005 | Phân quyền người dùng | User | ACT-05 | Cấp hoặc thu hồi vai trò theo RBAC Bitmask 16-bit. | Cao |
| UC-006 | Xem thực đơn | Restaurant | ACT-01, ACT-02 | Xem chi nhánh, danh mục, món (kèm ảnh, nhãn nổi bật, phân khu, tùy chọn món), giá và trạng thái bán. | Cao |
| UC-007 | Quản lý chi nhánh | Restaurant | ACT-05 | Khai báo, cập nhật hoặc bật/tắt trạng thái hoạt động của chi nhánh. | Trung bình |
| UC-008 | Quản lý thực đơn | Restaurant | ACT-05 | Quản lý món, danh mục, giá, nhãn nổi bật, phân khu bếp và hướng dẫn chế biến SOP; Quản lý bật/tắt trạng thái bán. | Cao |
| UC-009 | Quản lý bàn và khu vực bàn | Restaurant | ACT-02 | Cấu hình bàn, khu vực bàn, đổi tên khu vực, mã QR và quản lý trạng thái đặt bàn `RESERVED`. | Trung bình |
| UC-010 | Mở phiên phục vụ bàn | Restaurant | ACT-02 | Bắt đầu lượt phục vụ gắn bàn/chi nhánh, cấp `qr_token` chống IDOR và theo dõi số đợt gọi món. | Cao |
| UC-011 | Đóng phiên phục vụ bàn | Restaurant | ACT-02 | Kết thúc lượt phục vụ khi toàn bộ đơn đã tất toán và bếp hoàn tất. | Cao |
| UC-012 | Chuẩn bị đơn | Order | ACT-01, ACT-02 | Chọn, sửa số lượng, tùy chọn món/ghi chú hoặc bỏ món theo đợt (`round_number`). | Cao |
| UC-013 | Chốt báo giá | Order | ACT-01, ACT-02 | Xác thực món/giá/phiên bàn, giữ tồn theo BOM và chốt bản chụp báo giá có phiên bản. | Cao |
| UC-014 | Sửa đơn chưa khóa | Order | ACT-01, ACT-02 | Sửa nội dung đơn trước khi khóa thu tiền, báo giá lại và thay giữ chỗ an toàn. | Trung bình |
| UC-015 | Hủy đơn | Order | ACT-01, ACT-02 | Vô hiệu báo giá và giải phóng giữ chỗ chưa tiêu thụ cho đơn chưa thanh toán. | Cao |
| UC-016 | Theo dõi đơn | Order | ACT-01, ACT-02 | Xem danh sách, chi tiết đợt đơn và trạng thái thanh toán/tồn kho nhất quán. | Cao |
| UC-017 | Xử lý bếp (KDS) | Order | ACT-06 | Lọc đơn theo phân khu (`HOT_POT`, `COLD_PREP`, `BAR`), đánh dấu từng dòng món `is_ready` và chuyển `SERVED` → `COMPLETED`. | Cao |
| UC-018 | Quản lý nguyên liệu | Inventory | ACT-03 | Khai báo/sửa NVL (nhóm hàng, `min_threshold`, `opened_shelf_life_hours`), tự gán kho mặc định, bắt buộc HSD khi tồn > 0. | Cao |
| UC-019 | Quản lý kho | Inventory | ACT-03, ACT-05 | Khai báo và truy xuất kho mặc định theo mô hình 1 chi nhánh = 1 kho mặc định. | Trung bình |
| UC-020 | Thiết lập định mức món (BOM) | Inventory | ACT-03 | Quản lý công thức định lượng NVL theo món có phiên bản và đơn vị quy đổi rõ ràng. | Cao |
| UC-021 | Nhận hàng và ghi nguồn nguyên liệu | Inventory | ACT-03 | Nhập kho theo chứng từ, lô, nguồn, HSD và đối chiếu đơn đặt hàng PO (khi có). | Cao |
| UC-022 | Xuất và lấy nguyên liệu | Inventory | ACT-03, ACT-06 | Xuất kho hoặc xác nhận lấy nguyên liệu có truy vết, không trừ tồn hai lần. | Cao |
| UC-023 | Kiểm kê tồn kho và chốt sổ cuối ngày | Inventory | ACT-03 | Ghi số đếm, sai lệch, chốt sổ trừ physical cuối ngày và lưu lịch sử biên bản kiểm kê. | Trung bình |
| UC-024 | Điều chỉnh sai lệch tồn | Inventory | ACT-03 | Áp dụng điều chỉnh sai lệch đã duyệt có kiểm toán và sổ cái, bảo vệ giữ chỗ. | Cao |
| UC-025 | Tra cứu tồn kho và cảnh báo tồn thấp | Inventory | ACT-03, ACT-05 | Tra cứu physical, reserved, available và lọc cảnh báo NVL có `available <= min_threshold`. | Cao |
| UC-026 | Giữ nguyên liệu cho khâu thanh toán | Inventory | SYS-03 | Giữ nguyên tử theo BOM có TTL và chống trùng yêu cầu. | Cao |
| UC-027 | Chốt hoặc giải phóng giữ nguyên liệu | Inventory | SYS-03, SYS-05 | Bảo vệ trạng thái chờ thu tiền; tiêu thụ hoặc giải phóng giữ chỗ theo kết quả cuối. | Cao |
| UC-028 | Thanh toán đơn hàng | Payment | ACT-01, ACT-02 | Khóa báo giá, bảo vệ giữ chỗ và tạo lần thử thu tiền có idempotency key. | Cao |
| UC-029 | Thanh toán trực tuyến | Payment | ACT-01, ACT-02 | Sinh VietQR qua `sepay.vn` (hoặc cổng cấu hình), tiếp nhận webhook xác thực `Apikey`/HMAC. | Cao |
| UC-030 | Ghi nhận thanh toán tiền mặt | Payment | ACT-02 | Nhân viên phục vụ xác nhận số tiền mặt thực nhận tại quầy. | Cao |
| UC-031 | Xác nhận kết quả thanh toán | Payment | SYS-07, ACT-02 | Xác minh bằng chứng, chốt trạng thái `SUCCEEDED`/`FAILED`, ghi outbox và hỗ trợ đối soát. | Cao |
| UC-032 | Tra cứu giao dịch và biên nhận | Payment | ACT-01, ACT-02 | Xem lịch sử lần thử thu và xuất biên nhận cho giao dịch đã thành công. | Trung bình |
| UC-033 | Quản lý chiến dịch và mã ưu đãi | Promotion | ACT-04, ACT-03, ACT-05 | Cấu hình chiến dịch và mã ưu đãi (gồm `is_public`, phạm vi chi nhánh, trần giảm giá). | Trung bình |
| UC-034 | Áp dụng mã khuyến mãi | Promotion | ACT-01, ACT-02 | Kiểm tra điều kiện ưu đãi, tính mức giảm và cập nhật báo giá. | Cao |
| UC-035 | Giữ và chốt lượt mã ưu đãi | Promotion | SYS-03, SYS-05 | Giữ, bảo vệ, tiêu thụ hoặc giải phóng lượt ưu đãi không vượt hạn mức. | Cao |
| UC-036 | Xem báo cáo sử dụng ưu đãi | Promotion | ACT-04, ACT-03, ACT-05 | Phân biệt lượt `HELD`, `CONSUMED`, `RELEASED` và tổng giảm giá theo kỳ. | Thấp |
| UC-037 | Quản lý bảng giá nguyên vật liệu | Inventory | ACT-05, ACT-03 | Quản trị HTTT điều chỉnh đơn giá NVL và lưu lịch sử biến động giá; Quản lý xem chỉ đọc. | Trung bình |
| UC-038 | Kiểm soát hạn sử dụng, mẫu sơ chế và in tem hạn sử dụng | Inventory | ACT-05, ACT-06, ACT-03 | HTTT cấu hình quy chuẩn hạn sử dụng, mẫu BTP sơ chế và mẫu tem nhiệt; Bếp in tem và báo hủy; Quản lý duyệt hủy; HTTT hủy tem lỗi. | Trung bình |
| UC-039 | Xuất hủy và ghi nhận hao hụt kho | Inventory | ACT-03 | Quản lý lập phiếu xuất hủy NVL hỏng/hết hạn theo nhóm lý do, trừ tồn vật lý và ghi sổ cái. | Trung bình |
| UC-040 | Xem báo cáo doanh thu, ma trận giá vốn và quỹ tiền tip theo ngày | Promotion | ACT-03, ACT-05 | Tầng tổng hợp chỉ đọc theo dõi doanh thu thuần, giảm giá mã ưu đãi, giá vốn BOM, lợi nhuận gộp và quỹ tiền tip theo ngày. | Trung bình |
| UC-041 | Gửi và xem đánh giá khách hàng | Restaurant | ACT-01, ACT-03, ACT-05 | Khách hàng gửi đánh giá 1–5 sao theo chủ đề sau dùng bữa; Quản lý và HTTT xem tổng hợp theo chi nhánh. | Trung bình |
| UC-042 | Quản lý nhà cung cấp và đơn đặt hàng nhập kho | Inventory | ACT-03, ACT-05 | Khai báo nhà cung cấp ký hợp đồng, lập PO nhập hàng, kiểm đếm nhận hàng vào kho hoặc hủy PO. | Trung bình |
| UC-043 | Tạo và xử lý yêu cầu phục vụ tại bàn | Restaurant | ACT-01, ACT-02 | Khách hàng gửi yêu cầu hỗ trợ từ màn hình QR bàn; Nhân viên phục vụ tiếp nhận và xác nhận hoàn tất. | Trung bình |
| UC-044 | Thanh toán gộp phiên bàn và ghi nhận tiền tip | Payment | ACT-01, ACT-02 | Gộp toàn bộ đơn chưa thanh toán của phiên bàn, tùy chọn ghi nhận tiền tip tách vào quỹ tiền tip và tất toán kèm đóng phiên bàn. | Cao |

## 5. Đặc tả Use Case

Đọc [Danh mục đặc tả service](usecase/README.md) để điều hướng. Các liên kết dưới đây chứa đặc tả chi tiết 14 trường của từng UC. Tài liệu trung tâm không lặp lại các bảng đó.

| Service | Mã UC | Đặc tả chi tiết |
| --- | --- | --- |
| User | UC-001–UC-005 | [User Service](usecase/user-service.md) |
| Restaurant | UC-006–UC-011, UC-041, UC-043 | [Restaurant Service](usecase/restaurant-service.md) |
| Order | UC-012–UC-017 | [Order Service](usecase/order-service.md) |
| Inventory | UC-018–UC-027, UC-037–UC-039, UC-042 | [Inventory Service](usecase/inventory-service.md) |
| Payment | UC-028–UC-032, UC-044 | [Payment Service](usecase/payment-service.md) |
| Promotion | UC-033–UC-036, UC-040 | [Promotion Service](usecase/promotion-service.md) |

**Quy ước trình bày:** Mỗi Use Case dùng một bảng Markdown hai cột (`Trường thông tin | Nội dung chi tiết`) gồm đúng 14 trường theo thứ tự chuẩn. Yêu cầu phi chức năng được tập trung tại phần 10; bảng đặc tả Use Case không lặp lại NFR.

## 6. Ma trận quan hệ

| UC nguồn | Quan hệ | UC đích | Mô tả |
| --- | --- | --- | --- |
| UC-013 | Bao gồm | UC-026 | Khâu thanh toán bắt buộc giữ đủ nguyên liệu; không hoàn tất khi giữ thất bại. |
| UC-014 | Bao gồm | UC-013 | Sửa đơn chưa khóa bắt buộc khâu thanh toán và xác nhận báo giá lại. |
| UC-024 | Mở rộng | UC-023 | Tại bước 4 xử lý kiểm kê, chỉ điều chỉnh khi có sai lệch được duyệt. |
| UC-034 | Mở rộng | UC-013 | Điểm mở rộng bước 4 trước khóa báo giá khi người dùng chọn mã ưu đãi. |
| UC-034 | Mở rộng | UC-028 | Điểm mở rộng bước 3 trước khóa giá/thu tiền; áp mã là tùy chọn. |
| UC-034 | Bao gồm | UC-035 | Tái sử dụng nhánh giữ chỗ tại bước 4, không tiêu thụ đồng bộ khi áp mã. |
| UC-029 | Tổng quát hóa | UC-028 | Thanh toán trực tuyến chuyên biệt hóa thanh toán đơn, kế thừa báo giá/giữ chỗ. |
| UC-030 | Tổng quát hóa | UC-028 | Tiền mặt chuyên biệt hóa thanh toán đơn, chứng cứ từ Nhân viên phục vụ có quyền. |
| UC-030 | Bao gồm | UC-031 | Xác nhận thu tiền mặt bắt buộc ghi kết quả đáng tin cậy, kiểm toán và sự kiện. |
| UC-042 | Bao gồm | UC-021 | Xác nhận nhận hàng của đơn đặt hàng PO gọi luồng ghi phiếu nhập kho và tăng tồn nhất quán. |
| UC-044 | Bao gồm | UC-028 | Thanh toán gộp phiên bàn tái sử dụng cơ chế khóa giá, bảo vệ giữ chỗ và tạo lần thử thu. |
| UC-044 | Mở rộng | UC-011 | Điểm mở rộng tùy chọn tự động đóng phiên bàn ngay sau khi tất toán thành công toàn bộ đơn của phiên. |

Quan hệ Mở rộng đi từ UC mở rộng đến UC cơ sở. Quan hệ Tổng quát hóa đi từ UC chuyên biệt đến UC tổng quát. `UC-031` → `UC-027` / `UC-035` / `UC-016` là phụ thuộc sự kiện bất đồng bộ qua RabbitMQ, không phải Bao gồm.

## 7. Ma trận truy vết yêu cầu

Trạng thái bao phủ thể hiện truy vết thiết kế. `Thiết kế` nghĩa là đã có đặc tả liên quan.

| Mã yêu cầu | Mô tả yêu cầu | Mã UC | Trạng thái bao phủ |
| --- | --- | --- | --- |
| FR-002 | Đăng nhập bằng email hoặc SĐT; cấp phiên cookie được bảo vệ; xử lý xác thực thất bại an toàn. | UC-001 | Thiết kế |
| FR-003 | Kết thúc hoặc thu hồi phiên qua `revoked_at`; phiên hết hạn sau 5 phút không hoạt động; refresh hiệu lực 60 ngày có xoay vòng. | UC-002 | Thiết kế |
| FR-004 | Xem và sửa hồ sơ cá nhân cho khách hàng; nhân sự chỉ xem thông tin tài khoản đang đăng nhập. | UC-003 | Thiết kế |
| FR-005 | Quản trị HTTT tạo, điều chỉnh, khóa và xóa mềm tài khoản nhân sự theo chi nhánh và quyền. | UC-004 | Thiết kế |
| FR-006 | Gán hoặc thu hồi vai trò theo RBAC Bitmask 16-bit; ngăn tự nâng quyền trái thẩm quyền. | UC-005 | Thiết kế |
| FR-007 | Liệt kê và xem chi tiết chi nhánh, danh mục, món công bố (kèm ảnh, nhãn nổi bật, phân khu, tùy chọn món). | UC-006 | Thiết kế |
| FR-008 | Quản trị HTTT tạo, xem, cập nhật và bật/tắt trạng thái chi nhánh. | UC-007 | Thiết kế |
| FR-009 | Quản trị HTTT quản lý món, danh mục, giá, nhãn nổi bật, phân khu bếp và SOP chế biến; Quản lý bật/tắt trạng thái bán. | UC-008 | Thiết kế |
| FR-010 | Cấu hình bàn, khu vực bàn (`area_name`), đổi tên khu vực, mã QR đặt món và trạng thái đặt bàn `RESERVED`. | UC-009 | Thiết kế |
| FR-011 | Mở phiên bàn không xung đột, sinh `qr_token` chống IDOR, theo dõi `round_count` và hỗ trợ gộp/chuyển bàn. | UC-010 | Thiết kế |
| FR-012 | Đóng phiên khi toàn bộ đơn đã thanh toán và bếp hoàn tất; hỗ trợ gộp/chuyển bàn. | UC-011 | Thiết kế |
| FR-013 | Chuẩn bị đơn và quản lý dòng món theo đợt (`round_number`), tùy chọn món và ghi chú bếp. | UC-012 | Thiết kế |
| FR-014 | Xác thực giá, món và phiên bàn; tính tổng và chốt bản chụp báo giá có phiên bản. | UC-013 | Thiết kế |
| FR-015 | Sửa đơn chưa khóa và khâu thanh toán lại; tạo giữ chỗ mới trước khi giải phóng giữ chỗ cũ; xác nhận sau cam kết. | UC-014 | Thiết kế |
| FR-016 | Hủy đơn chưa thanh toán; vô hiệu báo giá và giải phóng giữ chỗ an toàn; không hủy khi tiền chưa rõ. | UC-015 | Thiết kế |
| FR-017 | Tra cứu đơn và trạng thái thanh toán, tồn kho nhất quán. | UC-016 | Thiết kế |
| FR-018 | Bếp (KDS) lọc đơn theo phân khu (`HOT_POT`, `COLD_PREP`, `BAR`), đánh dấu xong từng dòng món `is_ready` và chuyển `SERVED` → `COMPLETED`. | UC-017 | Thiết kế |
| FR-019 | Đọc danh sách, chi tiết dòng món và tổng dòng trong phạm vi quyền. | UC-012, UC-016 | Thiết kế |
| FR-020 | Quản lý danh mục nguyên liệu, nhóm hàng, `min_threshold`, `opened_shelf_life_hours`, kho mặc định và ràng buộc HSD khi tồn ban đầu > 0. | UC-018 | Thiết kế |
| FR-021 | Quản lý kho theo mô hình 1 chi nhánh = 1 kho mặc định. | UC-019 | Thiết kế |
| FR-022 | Quản lý BOM món có phiên bản và quy đổi đơn vị. | UC-020 | Thiết kế |
| FR-023 | Nhập kho theo chứng từ, lô, nguồn, HSD và liên kết PO (khi có); cập nhật tồn nhất quán. | UC-021 | Thiết kế |
| FR-024 | Xuất hoặc lấy nguyên liệu có truy vết; không trừ tồn hai lần sau khi tiêu thụ. | UC-022 | Thiết kế |
| FR-025 | Ghi kiểm kê, sai lệch, chốt sổ cuối ngày và lưu lịch sử biên bản kiểm kê. | UC-023 | Thiết kế |
| FR-026 | Duyệt điều chỉnh tồn có kiểm toán và sổ cái; bảo vệ giữ chỗ hiện có. | UC-024 | Thiết kế |
| FR-027 | Tra cứu tồn vật lý, tồn đang giữ, tồn khả dụng và cảnh báo tồn thấp (`available <= min_threshold`). | UC-025 | Thiết kế |
| FR-028 | Giữ nguyên liệu nguyên tử theo BOM có TTL và chống trùng yêu cầu. | UC-026 | Thiết kế |
| FR-029 | Bảo vệ giữ chỗ trạng thái chờ; đánh dấu tiêu thụ giữ chỗ sau thành công; physical stock chỉ giảm khi chốt sổ cuối ngày hoặc xuất hủy. | UC-023, UC-027 | Thiết kế |
| FR-030 | Tạo lần thử thu từ báo giá khóa, bảo vệ giữ chỗ và chọn phương thức thu tiền. | UC-028 | Thiết kế |
| FR-031 | Thu qua cổng cấu hình (`sepay.vn` mặc định, xác thực `Apikey` theo chế độ từ chối mặc định hoặc HMAC theo nhà cung cấp dịch vụ); định tuyến theo `FR-044`/`BR-021`. | UC-029 | Thiết kế |
| FR-032 | Nhân viên phục vụ có quyền xác nhận thu tiền mặt thực nhận tại quầy. | UC-030 | Thiết kế |
| FR-033 | Xác minh kết quả thanh toán, chuyển trạng thái hợp lệ, giữ `paid_at` ổn định và ghi outbox. | UC-031 | Thiết kế |
| FR-034 | Tra cứu giao dịch theo lần thu, đơn hoặc giao dịch; xuất biên nhận cho giao dịch `SUCCEEDED`. | UC-032 | Thiết kế |
| FR-035 | Cấu hình chiến dịch và mã ưu đãi (gồm `is_public`, phạm vi chi nhánh, trần giảm giá); bảo toàn lịch sử. | UC-033 | Thiết kế |
| FR-036 | Kiểm tra điều kiện ưu đãi, tính giảm giá và xác nhận báo giá. | UC-034 | Thiết kế |
| FR-037 | Giữ, bảo vệ, tiêu thụ hoặc giải phóng lượt mã ưu đãi không vượt hạn mức. | UC-035 | Thiết kế |
| FR-038 | Báo cáo lượt dùng theo trạng thái `HELD`/`CONSUMED`/`RELEASED` và kỳ. | UC-036 | Thiết kế |
| FR-039 | Kiểm tra phân quyền RBAC Bitmask 16-bit, sở hữu và phạm vi chi nhánh cho mọi thao tác nghiệp vụ. | UC-003–UC-005, UC-007–UC-011, UC-013, UC-017–UC-025, UC-030, UC-032–UC-034, UC-036–UC-044 | Thiết kế |
| FR-040 | Chỉ xác nhận đơn sau khi thanh toán thành công và Inventory xác nhận giữ tồn; physical stock chốt cuối ngày. | UC-016, UC-023, UC-027, UC-031 | Thiết kế |
| FR-041 | Mỗi service sở hữu DB riêng; giao tiếp qua REST dùng Client kế thừa `BaseClient` và sự kiện qua RabbitMQ. | UC-013, UC-026–UC-028, UC-031, UC-035, UC-036, UC-040, UC-044 | Thiết kế |
| FR-042 | Dùng loại bỏ trùng lặp, outbox và thử lại; không hết hạn giữ chỗ khi tiền chưa rõ; giữ `PAYMENT_PENDING` khi kết quả trễ. | UC-026–UC-029, UC-031, UC-035, UC-044 | Thiết kế |
| FR-043 | Bảo toàn lịch sử tài chính, tồn kho, nhà cung cấp và ưu đãi; ghi kiểm toán và xóa mềm. | UC-004, UC-018, UC-021, UC-022, UC-024, UC-032–UC-035, UC-037, UC-039, UC-041, UC-042 | Thiết kế |
| FR-044 | Cấu hình và định tuyến đa cổng thanh toán theo phương thức, nhà cung cấp dịch vụ, ưu tiên và trạng thái đang hoạt động. | UC-029, UC-031 | Thiết kế |
| FR-045 | Quản trị HTTT điều chỉnh đơn giá nguyên liệu và lưu `IngredientPriceHistory`; Quản lý xem chỉ đọc. | UC-037 | Thiết kế |
| FR-046 | Quản trị HTTT cấu hình `ShelfLifeRule`, mẫu BTP `PrepTemplate` và mẫu tem nhiệt `LabelTemplateConfig`; Bếp in tem và báo hủy (`PENDING_DISPOSAL`); Quản lý duyệt hủy (`DISPOSED`); HTTT hủy tem lỗi. | UC-038 | Thiết kế |
| FR-047 | Quản lý lập phiếu xuất hủy NVL hỏng/hết hạn theo nhóm lý do, giảm tồn vật lý và ghi `StockLedger`. | UC-039 | Thiết kế |
| FR-048 | Tầng báo cáo tổng hợp chỉ đọc Báo cáo Doanh thu, Ma trận Giá vốn (BOM) và quỹ tiền tip theo chi nhánh và ngày. | UC-040 | Thiết kế |
| FR-049 | Khách hàng gửi đánh giá sao 1–5 kèm chủ đề và nhận xét (`POST /api/v1/reviews`); Quản lý và HTTT tra cứu thống kê (`GET /api/v1/reviews?branch_id={branchId}&rating={star}`). | UC-041 | Thiết kế |
| FR-050 | Quản lý nhà cung cấp ký hợp đồng (`Supplier`) và đơn đặt hàng nhập kho (`PurchaseOrder`: `PENDING → RECEIVED / CANCELLED`) liên kết tăng tồn kho. | UC-042 | Thiết kế |
| FR-051 | Khách hàng tại phiên bàn QR gửi yêu cầu phục vụ (`ServiceCall`) và Nhân viên phục vụ tiếp nhận, đánh dấu đã xử lý. | UC-043 | Thiết kế |
| FR-052 | Thanh toán gộp toàn bộ đợt đơn chưa thanh toán trong một phiên bàn, tùy chọn ghi nhận tiền tip tách khỏi doanh thu món ăn và tùy chọn đóng phiên bàn. | UC-044 | Thiết kế |
| FR-053 | Quản lý phân cấp kho: 1 MAIN (is_default) + nhiều KITCHEN (parent=MAIN) mỗi chi nhánh; KITCHEN bắt buộc có parent MAIN cùng branch; MAIN không được có parent; chỉ MAIN được is_default; xóa mềm chặn khi MAIN có KITCHEN con hoặc kho đang dùng. | UC-045 | Thiết kế |
| FR-054 | Chuyển kho MAIN→KITCHEN: Manager (INVENTORY_MAN) tạo phiếu DRAFT (source=MAIN, dest=KITCHEN, cùng branch, document_no duy nhất); duyệt/complete trừ source stock, cộng dest stock, ghi 2 StockLedger (TRANSFER_OUT/IN), kế thừa lot_no/supplier_ref/expiry_date từ source; chặn khi source stock không đủ. | UC-046 | Thiết kế |
| FR-055 | Truy vết ngược Order → Lô → NCC: GET /api/v1/traceability/order/{order_id} trả chuỗi đầy đủ: Order → StockHold/Issue → StockLedger(HOLD_CONSUME/ISSUE) → StockTransferLine → StockReceiptLine (lot_no, supplier_ref, expiry_date) → StockReceipt (supplier_ref/PO) → Supplier. | UC-047 | Thiết kế |
| FR-056 | KDS chỉ lấy từ KITCHEN: StockIssue validate warehouse_id phải type KITCHEN; KDS (ORDER_PROCESS) không thể tạo StockIssue từ MAIN; StockReceipt validate warehouse_id phải type MAIN. | UC-048 | Thiết kế |
| FR-057 | Ghi StockLedger type HOLD_CONSUME khi consume hold (trừ physical); không ghi ledger khi chỉ reserve/release hold (chỉ cập nhật reserved_quantity). | UC-027 | Thiết kế |

Có **56 FR** hoạt động liên tục từ `FR-002` đến `FR-057`. Toàn bộ **48 UC (`UC-001`–`UC-048`)** đều được truy vết đầy đủ bởi FR thiết kế.

## 8. Tóm tắt quy tắc nghiệp vụ

| Mã BR | Tên quy tắc nghiệp vụ | Mô tả | UC liên quan |
| --- | --- | --- | --- |
| BR-001 | Định danh không trùng và mật khẩu | Email/SĐT là duy nhất cho tài khoản khách hàng và nhân sự; chuẩn hóa email (chữ thường) và SĐT vùng VN. Mật khẩu tối thiểu 8 ký tự. | UC-003, UC-004 |
| BR-002 | Bảo vệ thông tin xác thực và quy chế khởi tạo | Băm mật khẩu, không trả hash hoặc ghi mật khẩu/token rõ. Khách hàng gọi món trực tiếp bằng phiên QR tại bàn; toàn bộ tài khoản nhân sự do Quản trị HTTT cấp qua `UC-004`. | UC-001, UC-004 |
| BR-003 | An toàn và vòng đời phiên | Cookie HttpOnly/Secure/SameSite là cơ chế xác thực duy nhất. Phiên lưu trong DB, hết hạn sau 5 phút không hoạt động, refresh hiệu lực 60 ngày có xoay vòng, thu hồi qua `revoked_at`. | UC-001, UC-002, UC-003, UC-004, UC-005 |
| BR-004 | Phân quyền RBAC 16-bit và phạm vi | Kiểm tra danh tính, sở hữu, quyền Bitmask 16-bit (bits 0–15) và `branch_id`; chặn tự nâng quyền, tự xóa hoặc xóa Quản trị HTTT cuối cùng. Vai trò: `CUSTOMER`, `WAITER_CASHIER`, `MANAGER`, `MARKETING`, `IT_ADMIN`, `KITCHEN_KDS`. | UC-003–UC-005, UC-007–UC-011, UC-017–UC-025, UC-030, UC-032–UC-034, UC-036–UC-044 |
| BR-005 | Nguồn dữ liệu Restaurant | Restaurant quyết định chi nhánh, thực đơn, giá, nhãn nổi bật, SOP, bàn/khu vực, phiên, yêu cầu phục vụ tại bàn và đánh giá khách hàng; Order xác minh qua REST client. | UC-006–UC-008, UC-012, UC-013, UC-041, UC-043 |
| BR-006 | Nhất quán bàn, khu vực và phiên | Tối đa một phiên hoạt động/bàn; bàn thuộc một khu vực (`area_name`) và hỗ trợ trạng thái `RESERVED`; cho phép gộp/chuyển bàn trong phiên. | UC-009, UC-010, UC-011, UC-013, UC-043, UC-044 |
| BR-007 | Báo giá và khóa giá | `UC-013` chốt bản chụp có phiên bản; `UC-028` và `UC-044` khóa yếu tố tiền của attempt. Order quản lý tổng, giảm giá và tiền tệ (VNĐ). | UC-012, UC-013, UC-014, UC-028, UC-034, UC-044 |
| BR-008 | Bảo toàn tồn và giữ chỗ | `available = physical − reserved`; giữ chỗ nguyên tử trước thu. Trong ngày chỉ trừ `available`; `physical` giảm khi chốt sổ cuối ngày (`UC-023`), duyệt hủy lô hết hạn (`UC-038`) hoặc xuất hủy (`UC-039`). | UC-013, UC-022–UC-028, UC-038, UC-039 |
| BR-009 | Chưa rõ tiền không là thất bại | `PAYMENT_PENDING` không tự hết hạn/giải phóng tồn hoặc mã ưu đãi dù quá TTL; đối soát để có kết quả cuối. | UC-015, UC-027–UC-029, UC-031, UC-035, UC-044 |
| BR-010 | Tính idempotent và giao nhận | Kiến trúc điều phối với RabbitMQ làm trung tâm. Yêu cầu/sự kiện có định danh ổn định; loại bỏ trùng lặp và outbox ghi trong cùng giao dịch nội bộ. | UC-013, UC-015, UC-021, UC-022, UC-024, UC-026–UC-031, UC-034–UC-036, UC-042, UC-044 |
| BR-011 | Điều kiện xác nhận đơn | Chỉ chuyển `CONFIRMED` khi payment thành công và Inventory xác nhận giữ tồn; physical stock chốt cuối ngày. | UC-016, UC-017, UC-023, UC-027, UC-030, UC-031, UC-044 |
| BR-012 | Đơn vị, BOM, HSD và truy xuất | Kho mặc định chi nhánh, đơn vị, phiên bản định mức và lô/HSD phải nhất quán; hạn dùng hiệu lực tem hạn sử dụng tính theo `effective_expiry_at = min(primary_expiry_date, started_at + shelf_life_hours)`; lấy sau khi tiêu thụ không trừ tồn lần hai. | UC-018–UC-022, UC-026, UC-038, UC-042 |
| BR-013 | Cảnh báo ngưỡng tồn kho tối thiểu | Mỗi nguyên liệu lưu `min_threshold >= 0`; hệ thống đánh dấu cảnh báo tồn thấp khi `available <= min_threshold` tại `UC-025`, không tự động sinh PO. | UC-018, UC-025 |
| BR-014 | Điều kiện ưu đãi tùy chọn | Kiểm tra lại điều kiện trước khóa/thu; người dùng được phép bỏ mã không hợp lệ hoặc hủy áp mã. | UC-013, UC-028, UC-033, UC-034, UC-035 |
| BR-015 | Bảo toàn lượt mã ưu đãi | `reserved + consumed` không vượt `usage_limit` của chiến dịch; hỗ trợ mã ưu đãi công khai/riêng tư và cộng dồn theo ưu tiên. | UC-033, UC-034, UC-035, UC-036 |
| BR-016 | Kiểm kê không tự điều chỉnh | Lưu số đếm, sai lệch và biên bản lịch sử trước; đổi tồn qua điều chỉnh được duyệt hoặc xác nhận chốt sổ cuối ngày. | UC-023, UC-024 |
| BR-017 | Bảo toàn lịch sử và xóa mềm | Thực hiện xóa mềm (`is_deleted = true`) trên tất cả DB nghiệp vụ; không xóa phá hủy dữ liệu lịch sử. | UC-004, UC-007, UC-008, UC-018, UC-019, UC-021, UC-022, UC-024, UC-025, UC-032–UC-034, UC-036, UC-037, UC-039, UC-041, UC-042 |
| BR-018 | Quyền sở hữu service và thỏa thuận mức dịch vụ | Mỗi service sở hữu DB riêng; không JOIN chéo. Thỏa thuận mức dịch vụ: phản hồi `p95 < 500ms` ở mức tải thiết kế 50–100 người dùng đồng thời trên Docker Compose local. | UC-013, UC-026–UC-028, UC-031, UC-036, UC-040, UC-044 |
| BR-019 | Phân loại định mức nguyên liệu | Nguyên liệu có định mức BOM được tự giữ và tiêu thụ sau `PaymentSucceeded`. Nguyên liệu không định mức do Quản lý kiểm kê hoặc xuất hủy cuối ngày. | UC-020, UC-023, UC-026, UC-027, UC-039 |
| BR-020 | Vai trò, phân khu và luồng Bếp (KDS) | `UC-017` do `ACT-06` thực hiện với quyền `ORDER_PROCESS`, lọc theo phân khu `HOT_POT`, `COLD_PREP`, `BAR`. Bếp đánh dấu từng dòng món (`is_ready`) hoặc xong toàn đơn để chuyển `CONFIRMED` → `SERVED` → `COMPLETED`. | UC-017 |
| BR-021 | Định tuyến và xác thực cổng thanh toán | Payment chọn cổng đang hoạt động theo phương thức/nhà cung cấp dịch vụ và ưu tiên; `sepay.vn` là mặc định demo, xác thực webhook bằng `Authorization: Apikey <key>` (từ chối mặc định) và hỗ trợ HMAC theo nhà cung cấp dịch vụ. Không hỗ trợ hoàn tiền. | UC-028, UC-029, UC-031, UC-032, UC-044 |
| BR-022 | Nhà cung cấp và vòng đời PO nhập kho | Đơn đặt hàng PO chỉ chuyển `PENDING → RECEIVED` hoặc `PENDING → CANCELLED`; xác nhận nhận hàng thực đếm ghi đồng bộ `stock_receipts`, `stock_ledger` và cập nhật tồn kho trong cùng giao dịch nội bộ, chống nhận hàng trùng. | UC-021, UC-042 |
| BR-023 | Thanh toán gộp phiên bàn và quỹ tiền tip | Thanh toán gộp khóa toàn bộ đơn chưa thanh toán của phiên bàn theo một `idempotency_key`; `tip_amount >= 0` hạch toán tách biệt hoàn toàn khỏi doanh thu món ăn để tổng hợp vào quỹ tiền tip. | UC-011, UC-040, UC-044 |
| BR-024 | Phân cấp kho MAIN/KITCHEN | 1 branch = 1 MAIN (is_default) + nhiều KITCHEN (parent=MAIN); KITCHEN bắt buộc parent MAIN cùng branch; MAIN không được có parent; chỉ MAIN được is_default; xóa mềm chặn khi MAIN có KITCHEN con hoặc kho đang dùng. | UC-045 |
| BR-025 | Chuyển kho MAIN→KITCHEN có sổ cái | Manager (INVENTORY_MAN) tạo phiếu DRAFT (source=MAIN, dest=KITCHEN, cùng branch, document_no duy nhất); duyệt/complete trừ source, cộng dest, ghi 2 StockLedger (TRANSFER_OUT/IN), kế thừa lot_no/supplier_ref/expiry_date; chặn khi source stock không đủ. | UC-046 |
| BR-026 | Truy vết ngược Order → Lô → NCC | GET /api/v1/traceability/order/{order_id} trả chuỗi đầy đủ: Order → StockHold/Issue → StockLedger(HOLD_CONSUME/ISSUE) → StockTransferLine → StockReceiptLine (lot_no, supplier_ref, expiry_date) → StockReceipt (supplier_ref/PO) → Supplier. | UC-047 |
| BR-027 | KDS chỉ lấy từ KITCHEN; Nhập chỉ vào MAIN | StockIssue validate warehouse_id phải type KITCHEN; KDS (ORDER_PROCESS) không thể tạo StockIssue từ MAIN; StockReceipt validate warehouse_id phải type MAIN. | UC-048 |

## 9. Kiểm tra chất lượng

| Kiểm tra | Tiêu chí rà soát | Tham chiếu |
| --- | --- | --- |
| Phạm vi | Sáu miền nghiệp vụ; Order quản lý đơn/báo giá/KDS, Payment quản lý tiền và quỹ tiền tip. | Phần 2 |
| Định danh | 6 ACT (`ACT-01`–`ACT-06`), 8 SYS (`SYS-01`–`SYS-08`), **48 UC (`UC-001`–`UC-048`)**, **56 FR (`FR-002`–`FR-057`)** và **27 BR (`BR-001`–`BR-027`)** đánh số liên tục, không trùng, không bỏ trống. | Phần 3–4, 7–8 |
| Điều phối | Tuân thủ máy trạng thái và hợp đồng sự kiện qua RabbitMQ. | [Luồng điều phối](diagrams/07-architecture/choreography-flow.puml) |
| An toàn | Xóa mềm, bảo vệ giữ chỗ, chặn tự xóa / xóa HTTT cuối cùng, cookie HttpOnly/Secure/SameSite, webhook từ chối mặc định và RBAC Bitmask 16-bit. | BR-003, BR-004, BR-008, BR-017, BR-021 |
| Hiệu năng | Thỏa thuận mức dịch vụ phản hồi `p95 < 500ms`, 50–100 người dùng đồng thời trên Docker Compose local. | BR-018, phần 10 |

## 10. Yêu cầu phi chức năng (NFR)

Yêu cầu phi chức năng được quản lý tập trung tại phần này. Bảng đặc tả Use Case không lặp lại NFR.

| Mã NFR | Nhóm | Yêu cầu | Tham chiếu |
| --- | --- | --- | --- |
| NFR-001 | Hiệu năng | Mỗi API nội bộ phản hồi `p95 < 500ms` ở mức tải thiết kế 50–100 người dùng đồng thời trên Docker Compose local. | BR-018 |
| NFR-002 | Khả năng mở rộng | Mỗi service mở rộng độc lập theo số lượng phiên bàn, đơn hàng và giao dịch thanh toán; trạng thái lưu trong DB hoặc bộ trung chuyển. | Kiến trúc phần 2, BR-018 |
| NFR-003 | Bảo mật | Mọi API nghiệp vụ kiểm tra phiên cookie HttpOnly/Secure/SameSite, phạm vi chi nhánh và quyền Bitmask RBAC 16-bit theo `BR-004`; webhook thanh toán xác thực theo chế độ từ chối mặc định theo `BR-021`. | BR-002, BR-003, BR-004, BR-021 |
| NFR-004 | Tính toàn vẹn dữ liệu | Giao dịch nội bộ ghi loại bỏ trùng lặp, thay đổi nghiệp vụ và outbox trong cùng một giao dịch; xác nhận sau cam kết. Không giao dịch DB xuyên service. | BR-010, BR-018, BR-022 |
| NFR-005 | Độ tin cậy | Sự kiện lặp cùng định danh không tạo thêm tác động nghiệp vụ. Kết quả thanh toán chỉ xác minh từ Payment hoặc cổng thanh toán. | BR-009, BR-010 |
| NFR-006 | Khả dụng | Cơ sở dữ liệu và service có kiểm tra sức khỏe; service phụ thuộc cơ sở dữ liệu khỏe mạnh trước khi khởi động. | Kiến trúc hệ thống |
| NFR-007 | Khả năng quan sát | Mỗi service cung cấp endpoint `/health` và `/metrics`; Prometheus thu thập và Grafana hiển thị theo [thiết kế triển khai và giám sát](DEPLOYMENT_MONITORING.md). | Kiến trúc hệ thống |
| NFR-008 | Tích hợp | HTTP liên service dùng Client kế thừa `BaseClient`; giao tiếp sự kiện qua RabbitMQ; `sepay.vn` là cổng thanh toán mặc định theo `FR-044`/`BR-021`. | BR-010, BR-018, BR-021 |
| NFR-009 | Khả năng bảo trì | Tài liệu và sơ đồ dùng chung một bộ định danh `UC`/`ACT`/`SYS`/`FR`/`BR`/`NFR`; mỗi thay đổi thiết kế cập nhật đồng thời sơ đồ và đặc tả liên quan. | Phần 3–8 |
