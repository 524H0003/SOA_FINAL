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

## 1. Thông tin tài liệu

| Trường | Nội dung |
| --- | --- |
| Tên tài liệu | Đặc tả Use Case — Tổng quan và chỉ mục thiết kế |
| Tên dự án | SOA_FINAL — Hệ thống quản lý nhà hàng theo hướng service |
| Phiên bản | 1.1 |
| Trạng thái | Nháp — Chờ nghiệp vụ phê duyệt |
| Ngày tạo | 2026-11-22 |
| Người viết | AI Agent |
| Vai trò tài liệu | Định nghĩa ACT, UC, FR, BR và quan hệ giữa chúng. Đặc tả chi tiết nằm trong sáu tài liệu service ở phần 5. |

## 2. Giới thiệu

### Mục đích

Tài liệu này là tổng quan và chỉ mục chung của 38 Use Case hệ thống. Các Use Case thuộc sáu miền: User, Restaurant, Cart, Inventory, Payment và Promotion. Độc giả gồm chuyên viên phân tích, kiến trúc sư, lập trình viên, kỹ sư kiểm thử và người phê duyệt nghiệp vụ.

Hành vi và luồng trong tài liệu mô tả mục tiêu thiết kế. Tài liệu không báo cáo kết quả vận hành hay kết quả kiểm thử. Giả định và chính sách đã duyệt được ghi trực tiếp trong trường quy tắc nghiệp vụ và luồng. Không còn mục TBD mở.

### Phạm vi

Luồng chính gồm: chọn món → chuẩn bị giỏ → kiểm tra giá, món và phiên bàn → giữ nguyên liệu và voucher nếu có → xác nhận báo giá → khóa thanh toán và bảo vệ hold → thu tiền → xác minh kết quả → tiêu thụ tồn hoặc lượt ưu đãi → xác nhận đơn.

Phạm vi gồm tài khoản, quyền, chi nhánh, thực đơn, bàn, giỏ, đơn, công việc bếp, kho, nguyên liệu, thanh toán và ưu đãi. Cart sở hữu giỏ, đơn và báo giá. Payment sở hữu giao dịch tiền, không sở hữu nội dung đơn.

Kế toán, hóa đơn thuế, giao nhận bên thứ ba, đặt bàn theo lịch, mua hàng và phê duyệt nhà cung cấp nằm ngoài đặc tả chi tiết. Mỗi mở rộng cần một quyết định phạm vi riêng. Năng lực vận hành và ràng buộc chất lượng không trở thành Use Case nghiệp vụ riêng.

### Thuật ngữ và viết tắt

| Thuật ngữ | Định nghĩa |
| --- | --- |
| Use Case nghiệp vụ | Mục tiêu của tổ chức. Mục tiêu này có thể gồm công việc ngoài phần mềm. Dùng để nhóm mục tiêu, không tạo UC trùng. |
| Use Case hệ thống | Tác nhân tương tác với hệ thống để đạt một kết quả rõ ràng. UC-001–UC-038 thuộc loại này, kể cả tích hợp khi xét ranh giới một service. |
| Yêu cầu chức năng / FR | Nghĩa vụ hành vi có thể kiểm thử và truy vết đến UC. Một FR có thể liên quan nhiều UC. |
| Giả định / TBD | Giả định đề xuất hoặc quyết định còn mở. Không xem là chính sách đã duyệt. Hiện không còn TBD mở. Quy tắc hiện hành được ghi trong trường quy tắc nghiệp vụ và luồng. |
| Giữ chỗ / Hold | Giữ nguyên liệu khả dụng hoặc lượt voucher. Chưa trừ tồn vật lý và chưa tiêu thụ lượt. |
| Báo giá / Quote | Bản chụp báo giá có phiên bản do Cart quản lý. Bản chụp gồm món, giá, giảm giá, thuế, tiền tệ và tổng phải trả. |
| Lần thử thanh toán | Một lần thử thu tiền gắn với báo giá đã khóa. Retry cùng định danh không tự trở thành lần thu mới. |
| Tính idempotent | Yêu cầu hoặc sự kiện lặp cùng định danh và nội dung không tạo thêm tác động nghiệp vụ. |
| BOM / RBAC | Định mức nguyên liệu món ăn / phân quyền theo vai trò. |
| Include / Extend / Generalization | Hành vi bắt buộc dùng lại / mở rộng có điều kiện / chuyên biệt hóa. Các quan hệ này không chỉ thể hiện thứ tự thời gian. |
| Đã rút | ID đã rút. ID chỉ giữ chỗ và truy vết lịch sử. ID không còn nghĩa vụ thiết kế và không được dùng lại. |

Nhóm mục tiêu tổ chức: phục vụ và thu tiền lượt khách (UC-007, UC-010–UC-018, UC-029–UC-034); bảo đảm nguyên liệu và truy xuất (UC-019–UC-028); vận hành ưu đãi (UC-035–UC-038); kiểm soát truy cập (UC-001–UC-006).

### Tài liệu tham chiếu

| Mã | Tài liệu tham chiếu | Cách dùng |
| --- | --- | --- |
| R01 | [README](../README.md), [AGENTS](../AGENTS.md), [CONSTRAINTS](../CONSTRAINTS.md) | Giới thiệu dự án, quy chuẩn tài liệu và chính sách kỹ thuật có thẩm quyền. |
| R02 | [Tổng quan Use Case hệ thống](diagrams/04-use-cases/00-system-overview.puml), [Use Case theo service](diagrams/04-use-cases/) | Tham chiếu tác nhân, mục tiêu và quan hệ thiết kế. |
| R03 | [Hoạt động theo service](diagrams/05-activities/) | Tham chiếu luồng thiết kế. Thời điểm khóa và giữ chỗ đã chốt. |
| R12 | Phạm vi thiết kế được yêu cầu | Sáu service, tách Cart và Payment. Mỗi service sở hữu DB. Giao tiếp qua REST/gRPC hoặc broker. |

Hệ thống giữ nguyên dải ID UC-001–UC-038. Không tự thay bằng ID dạng UC-01 ở tài liệu khác. Bảng chuyển đổi định danh đã chốt.

### Tổng quan hệ thống

| Miền | Trách nhiệm thiết kế | Dữ liệu sở hữu |
| --- | --- | --- |
| User | Danh tính, phiên, hồ sơ, quản trị tài khoản và quyền. | Tài khoản, thông tin xác thực, phiên, quyền. |
| Restaurant | Chi nhánh, thực đơn, giá, trạng thái bán và phục vụ bàn. | Chi nhánh, món/danh mục, bàn, phiên phục vụ. |
| Cart | Chuẩn bị giỏ, chốt/sửa/hủy đơn, quote và tiến độ bếp. | Giỏ, đơn, dòng món, quote có phiên bản, tiến độ phục vụ. |
| Inventory | Nguyên liệu, kho, BOM, nhập/xuất/kiểm kê và giữ tồn. | Danh mục, lô/nguồn, tồn, ledger, định mức và hold. |
| Payment | Lần thử thu tiền, xác minh kết quả, biên nhận và hoàn tiền. | Attempt, giao dịch, chứng cứ, refund và sự kiện kết quả. |
| Promotion | Chiến dịch, điều kiện giảm giá, giữ/chốt lượt và báo cáo. | Cấu hình ưu đãi, hold voucher và lịch sử sử dụng. |

Mỗi service chỉ đọc và ghi DB của mình. Không đọc hoặc JOIN DB chéo. Không tạo khóa ngoại hay giao dịch DB xuyên service. Giao tiếp qua REST/gRPC hoặc sự kiện qua broker. HTTP liên service dùng Client kế thừa BaseClient theo [CONSTRAINTS](../CONSTRAINTS.md). Broker chỉ chuyển sự kiện, không quyết định kết quả thanh toán.

**Nguyên tắc cố định của luồng liên service:**

- UC-014 xác nhận snapshot; UC-029 khóa báo giá phục vụ thu tiền. Trình tự khóa: (1) Cart chốt snapshot → (2) Inventory giữ chỗ (reserve) → (3) Payment khóa giao dịch (attempt). Đã phê duyệt.
- Trước thu tiền phải xác minh và bảo vệ hold nguyên liệu cùng lượt voucher nếu có; reserve không trừ tồn vật lý.
- Tiền chưa rõ thì giữ `PAYMENT_PENDING`, đối soát và không tự expire/release hold dù quá TTL gốc.
- Thành công đáng tin cậy dẫn đến consume; thất bại/hủy cuối cùng hợp lệ hoặc hết hạn đủ điều kiện chỉ release hold chưa consume.
- Cart chỉ xác nhận đơn khi payment thành công **và** Inventory xác nhận consume; pick vật lý sau consume không trừ tồn lần hai.
- Dedup, thay đổi nghiệp vụ và outbox được ghi nhất quán trong giao dịch nội bộ; ack sau commit. Refund không tự phục hồi tồn/voucher; chính sách hoàn đã chốt.
- **Trừ tồn kho vật lý**: Thực hiện cuối ngày khi nhà hàng đóng cửa, nhân viên kiểm tra và đối chiếu số liệu. Trong ngày, chỉ trừ `available` (reserved), không trừ `physical`.
- **Thanh toán**: Payment Service ghi nhận và tạo hóa đơn; tích hợp nhiều cổng thanh toán cấu hình được, định tuyến theo phương thức, hoàn về cổng gốc.

## 3. Tác nhân

| Mã tác nhân | Tên tác nhân | Mô tả | Loại | Trách nhiệm |
| --- | --- | --- | --- | --- |
| ACT-01 | Khách hàng | Người xem thực đơn, đặt và trả tiền; đăng ký không cần có phiên. | Tác nhân chính | Quản lý dữ liệu của mình, xác nhận món/giá, chọn thanh toán. |
| ACT-02 | Nhân viên phục vụ / Thu ngân | Vai trò phục vụ và thu ngân; xác nhận tiền mặt và duyệt hoàn tiền. | Tác nhân chính | Giỏ/phiên bàn, hỗ trợ đơn, xác nhận tiền mặt, duyệt hoàn tiền. |
| ACT-03 | Quản lý kho | Người vận hành nguyên liệu và tồn. | Tác nhân chính | Danh mục, nhập/xuất/kiểm kê, truy xuất nguồn, cảnh báo. |
| ACT-04 | Nhân viên marketing | Người vận hành ưu đãi. | Tác nhân chính | Chiến dịch, mã, điều kiện và báo cáo sử dụng. |
| ACT-05 | Quản trị IT | Quản trị tài khoản, quyền; quản trị toàn hệ thống. | Tác nhân chính | Cấp quyền, cấu hình chi nhánh/món, chọn nhà cung cấp email/cổng thanh toán. |
| ACT-06 | Nhân viên bếp | Vai trò bếp riêng đã được phê duyệt. | Tác nhân chính | Nhận việc, xác nhận lấy nguyên liệu và tiến độ chế biến. |
| ACT-07 | User Service | Bên cung cấp danh tính cho service nghiệp vụ. | Hệ thống hỗ trợ | Xác thực phiên, cung cấp quyền đáng tin cậy. |
| ACT-08 | Restaurant Service | Bên cung cấp chi nhánh/bàn/món/giá. | Hệ thống hỗ trợ | Xác thực dữ liệu phục vụ checkout. |
| ACT-09 | Cart Service | Chủ giỏ, đơn và báo giá. | Hệ thống hỗ trợ | Yêu cầu giữ chỗ, cung cấp bản chụp, đồng bộ trạng thái đơn. |
| ACT-10 | Inventory Service | Chủ tồn và reservation. | Hệ thống hỗ trợ | Giữ, giải phóng hoặc tiêu thụ nguyên liệu. Thông báo kết quả. |
| ACT-11 | Payment Service | Chủ giao dịch tiền. | Hệ thống hỗ trợ | Khởi tạo thu, xác minh kết quả, phát sự kiện và hoàn tiền. |
| ACT-12 | Promotion Service | Chủ điều kiện và lượt ưu đãi. | Hệ thống hỗ trợ | Tính giảm giá, giữ và chốt lượt ưu đãi. |
| ACT-13 | Cổng/hệ thống thanh toán ngoài | Nhóm các cổng thanh toán bên thứ ba được cấu hình; ACT-11 định tuyến theo phương thức. | Hệ thống hỗ trợ | Trả kết quả có thể xác minh. Hỗ trợ đối soát và hoàn tiền. |
| ACT-14 | Message Broker | Hạ tầng chuyển sự kiện. | Hệ thống hỗ trợ | Chuyển và phát lại sự kiện. Không bảo đảm exactly-once cho tác động nghiệp vụ. |
| ACT-15 | Người duyệt kiểm kê / hoàn tiền | Đã rút — ACT-02 duyệt hoàn tiền. ACT-03 tự duyệt sai lệch tồn. | Đã rút | Chỉ giữ mã để truy vết lịch sử. Không còn là tác nhân hiệu lực. |

Một người có thể đóng nhiều vai trò. Tác nhân không đồng nghĩa với một tài khoản hay một quyền riêng lẻ. Service nội bộ chỉ đóng vai tác nhân khi xét ranh giới service được đặc tả. Service nội bộ không trở thành người dùng ngoài của toàn hệ thống.

## 4. Tổng quan Use Case

Độ ưu tiên chỉ là giá trị lập kế hoạch. Độ ưu tiên không phải cam kết đã duyệt. Mỗi Use Case có một đặc tả chi tiết ở phần 5.

| Mã UC | Tên Use Case | Mô-đun | Tác nhân chính | Mô tả | Ưu tiên |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Đăng ký tài khoản | User | ACT-01 | Tạo danh tính duy nhất, bảo vệ thông tin xác thực. | Cao |
| UC-002 | Đăng nhập hệ thống | User | ACT-01–ACT-06 | Xác thực và bắt đầu phiên có thời hạn. | Cao |
| UC-003 | Đăng xuất phiên | User | ACT-01–ACT-06 | Kết thúc và thu hồi hiệu lực phiên. | Cao |
| UC-004 | Xem và cập nhật hồ sơ | User | ACT-01–ACT-06 | Xem hoặc sửa hồ sơ đúng chủ thể. | Trung bình |
| UC-005 | Quản trị tài khoản người dùng | User | ACT-05 | Tạo, điều chỉnh hoặc khóa tài khoản theo quyền. | Cao |
| UC-006 | Phân quyền người dùng | User | ACT-05 | Cấp hoặc thu hồi quyền có kiểm soát. | Cao |
| UC-007 | Xem nhà hàng và thực đơn | Restaurant | ACT-01, ACT-02 | Xem chi nhánh, món, giá và trạng thái bán. Không cần đăng nhập. | Cao |
| UC-008 | Quản lý chi nhánh | Restaurant | ACT-05 | Khai báo hoặc cập nhật điểm phục vụ. | Trung bình |
| UC-009 | Quản lý thực đơn và trạng thái bán | Restaurant | ACT-05 | Quản lý món, danh mục, giá và khả năng bán. | Cao |
| UC-010 | Quản lý bàn | Restaurant | ACT-02 | Cấu hình và theo dõi bàn. Bàn có định danh và mã QR đặt món. | Trung bình |
| UC-011 | Mở phiên phục vụ bàn | Restaurant | ACT-02 | Bắt đầu lượt phục vụ gắn với bàn và chi nhánh. | Cao |
| UC-012 | Đóng phiên phục vụ bàn | Restaurant | ACT-02 | Kết thúc lượt phục vụ khi đủ điều kiện. | Cao |
| UC-013 | Chuẩn bị giỏ hàng | Cart | ACT-01, ACT-02 | Chọn, sửa số lượng hoặc bỏ món. | Cao |
| UC-014 | Chốt đơn và báo giá | Cart | ACT-01, ACT-02 | Xác thực dữ liệu, giữ tồn và xác nhận báo giá. | Cao |
| UC-015 | Chỉnh sửa đơn chưa khóa | Cart | ACT-01, ACT-02 | Sửa nội dung, báo giá lại và thay hold an toàn. | Trung bình |
| UC-016 | Hủy đơn chưa thanh toán | Cart | ACT-01, ACT-02 | Vô hiệu báo giá và giải phóng cam kết đủ điều kiện. | Cao |
| UC-017 | Theo dõi đơn hàng | Cart | ACT-01, ACT-02 | Xem tiến độ và kết quả tiền, tồn nhất quán. | Cao |
| UC-018 | Xử lý công việc bếp | Cart | ACT-06 | Nhận chế biến và cập nhật tiến độ hợp lệ. | Cao |
| UC-019 | Quản lý danh mục nguyên liệu | Inventory | ACT-03 | Quản lý nguyên liệu, đơn vị và nguồn tham chiếu. | Cao |
| UC-020 | Quản lý kho lưu trữ | Inventory | ACT-03 | Khai báo kho và phạm vi phục vụ. | Trung bình |
| UC-021 | Thiết lập định mức món | Inventory | ACT-03 | Quản lý BOM có phiên bản và đơn vị rõ ràng. | Cao |
| UC-022 | Nhận hàng và ghi nguồn nguyên liệu | Inventory | ACT-03 | Nhập theo chứng từ, nguồn và lô. | Cao |
| UC-023 | Xuất và lấy nguyên liệu | Inventory | ACT-03, ACT-06 | Xuất hoặc lấy có truy vết. Không trừ tồn hai lần. | Cao |
| UC-024 | Kiểm kê tồn kho | Inventory | ACT-03 | Ghi số đếm và sai lệch. | Trung bình |
| UC-025 | Điều chỉnh sai lệch tồn | Inventory | ACT-03 | Điều chỉnh được duyệt. Bảo vệ hold và lịch sử. | Cao |
| UC-026 | Tra cứu tồn và cảnh báo thiếu | Inventory | ACT-03 | Xem tồn vật lý, tồn giữ, tồn khả dụng và cảnh báo. | Cao |
| UC-027 | Giữ nguyên liệu cho checkout | Inventory | ACT-09 | Giữ nguyên tử theo BOM và có thời hạn. | Cao |
| UC-028 | Chốt hoặc giải phóng giữ nguyên liệu | Inventory | ACT-09 hoặc ACT-11 | Bảo vệ trạng thái chờ. Tiêu thụ hoặc giải phóng đúng điều kiện. | Cao |
| UC-029 | Thanh toán đơn hàng | Payment | ACT-01 hoặc ACT-02 | Khóa báo giá, bảo vệ hold và tạo lần thử thu. | Cao |
| UC-030 | Thanh toán trực tuyến | Payment | ACT-01 hoặc ACT-02 | Thu qua cổng và theo dõi kết quả đáng tin cậy. | Cao |
| UC-031 | Ghi nhận thanh toán tiền mặt | Payment | ACT-02 | Thu ngân xác nhận tiền thực nhận. | Cao |
| UC-032 | Xác nhận kết quả thanh toán | Payment | ACT-13 hoặc ACT-02 | Xác minh, lưu kết quả và phát sự kiện. | Cao |
| UC-033 | Tra cứu giao dịch và biên nhận | Payment | ACT-01 hoặc ACT-02 | Xem các lần thử thu và biên nhận đủ điều kiện. | Trung bình |
| UC-034 | Hoàn tiền giao dịch | Payment | ACT-02 | Đề nghị, duyệt và xác minh hoàn tiền. | Trung bình |
| UC-035 | Quản lý chiến dịch và voucher | Promotion | ACT-04 | Cấu hình ưu đãi. Bảo toàn cam kết và lịch sử. | Trung bình |
| UC-036 | Áp dụng mã khuyến mãi | Promotion | ACT-01 hoặc ACT-02 | Kiểm tra điều kiện và xác nhận báo giá giảm giá. | Cao |
| UC-037 | Giữ và chốt lượt voucher | Promotion | ACT-09 hoặc ACT-11 | Giữ, bảo vệ, tiêu thụ hoặc giải phóng lượt không trùng. | Cao |
| UC-038 | Xem báo cáo sử dụng ưu đãi | Promotion | ACT-04 | Phân biệt lượt giữ, lượt dùng và lượt giải phóng theo kỳ. | Thấp |

## 5. Đặc tả Use Case

Đọc [Danh mục đặc tả service](usecase/README.md) để điều hướng. Các liên kết dưới đây chứa đặc tả chi tiết của từng UC. Tài liệu trung tâm không lặp lại các bảng đó.

| Service | Mã UC | Đặc tả chi tiết |
| --- | --- | --- |
| User | UC-001–UC-006 | [User Service](usecase/user-service.md) |
| Restaurant | UC-007–UC-012 | [Restaurant Service](usecase/restaurant-service.md) |
| Cart | UC-013–UC-018 | [Cart Service](usecase/cart-service.md) |
| Inventory | UC-019–UC-028 | [Inventory Service](usecase/inventory-service.md) |
| Payment | UC-029–UC-034 | [Payment Service](usecase/payment-service.md) |
| Promotion | UC-035–UC-038 | [Promotion Service](usecase/promotion-service.md) |

**Quy ước trình bày:** Mỗi Use Case dùng một bảng Markdown với hai cột: `Trường thông tin | Nội dung chi tiết`. Bảng có đúng 15 trường theo thứ tự trong `CONSTRAINTS.md` §13.9. Đây là quy ước trình bày của dự án. Đây không phải định dạng ISO hay tiêu chuẩn quốc tế.

Định nghĩa ACT và BR được dùng chung trong tài liệu này. Mỗi Use Case giải thích cách áp dụng quy tắc. Use Case không tạo mã mới. Chính sách đã duyệt được ghi trực tiếp trong các trường đặc tả.

## 6. Ma trận quan hệ

| UC nguồn | Quan hệ | UC đích | Mô tả |
| --- | --- | --- | --- |
| UC-014 | Include | UC-027 | Checkout phải giữ đủ nguyên liệu; không hoàn tất nếu giữ thất bại. |
| UC-015 | Include | UC-014 | Sửa đơn chưa khóa phải checkout và xác nhận báo giá lại. |
| UC-025 | Extend | UC-024 | Tại bước 4 xử lý kiểm kê, chỉ điều chỉnh khi có sai lệch được duyệt. |
| UC-036 | Extend | UC-014 | Điểm mở rộng bước 4 trước khóa quote, khi người dùng chọn mã. |
| UC-036 | Extend | UC-029 | Điểm mở rộng bước 3 trước khóa giá/thu tiền; mã là tùy chọn. |
| UC-036 | Include | UC-037 | Tái sử dụng nhánh reserve tại bước 4, không consume đồng bộ khi áp mã. |
| UC-030 | Generalization | UC-029 | Thanh toán trực tuyến chuyên biệt hóa thanh toán đơn, kế thừa quote/hold. |
| UC-031 | Generalization | UC-029 | Tiền mặt chuyên biệt hóa thanh toán đơn, chứng cứ từ thu ngân có quyền. |
| UC-031 | Include | UC-032 | Xác nhận thu tiền mặt phải ghi kết quả đáng tin cậy, audit và sự kiện. |

Quan hệ Extend đi từ UC mở rộng đến UC cơ sở. Quan hệ Generalization đi từ UC chuyên biệt đến UC tổng quát. UC-032 → UC-028/UC-037/UC-017 là phụ thuộc sự kiện, không phải Include. Đăng nhập thường là tiền điều kiện, không tự Include vào mọi UC. Hai điểm áp mã trong cùng một checkout dùng lại kết quả và phiên bản. Giảm giá không áp dụng hai lần.

## 7. Ma trận truy vết yêu cầu

Trạng thái bao phủ chỉ thể hiện truy vết thiết kế. Trạng thái này không thể hiện kết quả kiểm thử hay việc phê duyệt chính sách. `Thiết kế` nghĩa là đã có đặc tả liên quan. `Đã rút` chỉ giữ mã và liên kết truy vết lịch sử. ID này không còn nội dung yêu cầu hiệu lực và không tạo nghĩa vụ mới cho UC liên quan.

| Mã yêu cầu | Mô tả yêu cầu | Mã UC | Trạng thái bao phủ |
| --- | --- | --- | --- |
| FR-001 | Đăng ký, chống trùng định danh, băm mật khẩu, không tự cấp quyền nghiệp vụ. | UC-001 | Thiết kế |
| FR-002 | Đăng nhập bằng email hoặc điện thoại. Cấp phiên được bảo vệ. Xử lý xác thực thất bại. | UC-002 | Thiết kế |
| FR-003 | Kết thúc hoặc thu hồi phiên. Phiên hết hạn sau 5 phút không hoạt động. Refresh có hiệu lực 60 ngày. | UC-003 | Thiết kế |
| FR-004 | Xem và sửa hồ sơ hoặc địa chỉ có kiểm soát. | UC-004 | Thiết kế |
| FR-005 | Quản trị việc tạo, điều chỉnh và khóa tài khoản theo quyền. | UC-005 | Thiết kế |
| FR-006 | Cấp hoặc thu hồi quyền. Ngăn tự nâng quyền trái thẩm quyền. | UC-006 | Thiết kế |
| FR-007 | Liệt kê và xem chi tiết chi nhánh hoặc món được công bố. | UC-007 | Thiết kế |
| FR-008 | Tạo, xem và cập nhật chi nhánh. | UC-008 | Thiết kế |
| FR-009 | Quản lý món, danh mục, giá và trạng thái bán. | UC-009 | Thiết kế |
| FR-010 | Cấu hình và theo dõi bàn. Bàn có định danh và mã QR đặt món. | UC-010 | Thiết kế |
| FR-011 | Mở phiên bàn không xung đột. Cho phép gộp hoặc chuyển bàn trong phiên. | UC-011 | Thiết kế |
| FR-012 | Đóng phiên khi đã thanh toán và bếp xong. Cho phép gộp hoặc chuyển bàn. | UC-012 | Thiết kế |
| FR-013 | Chuẩn bị giỏ và quản lý dòng món. | UC-013 | Thiết kế |
| FR-014 | Xác thực giá, món và bàn. Tính tổng và chốt bản chụp có phiên bản. Khóa thanh toán tại FR-031. | UC-014 | Thiết kế |
| FR-015 | Sửa đơn chưa khóa và checkout lại. Giữ hold mới rồi giải phóng hold cũ. Xác nhận sau khi commit. | UC-015 | Thiết kế |
| FR-016 | Hủy trước khi thu tiền. Giải phóng hold an toàn. Không hủy khi tiền chưa rõ. | UC-016 | Thiết kế |
| FR-017 | Tra cứu đơn và trạng thái thanh toán, tồn nhất quán. | UC-017 | Thiết kế |
| FR-018 | Nhận việc bếp. Cập nhật tiến độ qua chuyển trạng thái hợp lệ. | UC-018 | Thiết kế |
| FR-019 | Đọc danh sách, chi tiết dòng món và tổng dòng trong phạm vi quyền. | UC-013, UC-017 | Thiết kế |
| FR-020 | Quản lý danh mục nguyên liệu, đơn vị và nguồn tham chiếu. | UC-019 | Thiết kế |
| FR-021 | Quản lý kho và phạm vi lưu trữ. | UC-020 | Thiết kế |
| FR-022 | Quản lý BOM món, phiên bản và quy đổi đơn vị. | UC-021 | Thiết kế |
| FR-023 | Nhập kho theo chứng từ, lô và nguồn. Cập nhật tồn nhất quán. | UC-022 | Thiết kế |
| FR-024 | Xuất hoặc lấy nguyên liệu có truy vết. Không trừ tồn hai lần. | UC-023 | Thiết kế |
| FR-025 | Ghi kiểm kê và sai lệch. Chưa tự thay tồn. | UC-024 | Thiết kế |
| FR-026 | Duyệt điều chỉnh tồn có audit và ledger. Bảo vệ hold. | UC-025 | Thiết kế |
| FR-027 | Tra tồn và tồn khả dụng. Cảnh báo khi tồn dưới ngưỡng. | UC-026 | Thiết kế |
| FR-028 | Mã dành riêng. Không dùng lại. | UC-019, UC-026 | Đã rút |
| FR-029 | Giữ nguyên liệu nguyên tử. Có TTL và chống trùng. | UC-027 | Thiết kế |
| FR-030 | Bảo vệ trạng thái chờ. Tiêu thụ sau khi thành công. Giải phóng đúng điều kiện. | UC-028 | Thiết kế |
| FR-031 | Tạo lần thử thu từ báo giá tin cậy. Khóa thanh toán, bảo vệ hold và chọn phương thức. Khóa trước khi gửi cổng. | UC-029 | Thiết kế |
| FR-032 | Thu qua nhiều cổng cấu hình được. Định tuyến theo phương thức. Hoàn về cổng gốc. ACT-11 đối soát. | UC-030 | Thiết kế |
| FR-033 | Thu ngân có quyền xác nhận tiền mặt thực nhận. | UC-031 | Thiết kế |
| FR-034 | Xác minh kết quả. Chuyển trạng thái hợp lệ. Giữ `paid_at` ổn định và ghi outbox. | UC-032 | Thiết kế |
| FR-035 | Tra giao dịch theo payment, order hoặc transaction. Cung cấp biên nhận đủ điều kiện. | UC-033 | Thiết kế |
| FR-036 | Mã dành riêng. Không dùng lại. | UC-032, UC-033 | Đã rút |
| FR-037 | Hoàn tiền theo giao dịch. Cho hoàn một phần, không hạn mức. Cần biên nhận và xác nhận bếp chưa chế biến. Áp dụng idempotency. | UC-034 | Thiết kế |
| FR-038 | Cấu hình ưu đãi. Tra mã và trạng thái kích hoạt. Sửa hoặc ngừng chiến dịch. | UC-035 | Thiết kế |
| FR-039 | Kiểm tra điều kiện ưu đãi. Tính giảm giá và xác nhận báo giá. | UC-036 | Thiết kế |
| FR-040 | Giữ, bảo vệ, tiêu thụ hoặc giải phóng lượt. Ngăn vượt hạn mức. | UC-037 | Thiết kế |
| FR-041 | Báo cáo lượt dùng theo trạng thái và kỳ. Nêu giới hạn và độ trễ. | UC-038 | Thiết kế |
| FR-042 | Mã dành riêng. Không dùng lại. | UC-035, UC-037 | Đã rút |
| FR-043 | Kiểm tra phân quyền, sở hữu và phạm vi cho mọi thao tác nghiệp vụ. | UC-004, UC-005, UC-006, UC-014, UC-025, UC-031, UC-033, UC-034, UC-035 | Thiết kế |
| FR-044 | Chỉ xác nhận đơn sau khi thanh toán thành công và Inventory xác nhận tiêu thụ tồn. | UC-017, UC-028, UC-032 | Thiết kế |
| FR-045 | Mỗi service sở hữu DB. Giao tiếp qua REST, gRPC hoặc sự kiện. HTTP dùng Client kế thừa BaseClient. | UC-014, UC-027, UC-028, UC-029, UC-032, UC-037, UC-038 | Thiết kế |
| FR-046 | Dùng dedup, outbox và retry. Không hết hạn hold khi tiền chưa rõ. Giữ `PAYMENT_PENDING` khi kết quả trễ hoặc mâu thuẫn. | UC-027, UC-028, UC-029, UC-030, UC-032, UC-034, UC-037 | Thiết kế |
| FR-047 | Bảo toàn lịch sử tài chính, tồn và ưu đãi. Ghi audit. Lưu vĩnh viễn, không ẩn danh và dùng xóa mềm. | UC-019, UC-022, UC-023, UC-025, UC-033, UC-034, UC-035, UC-037 | Thiết kế |

FR-028, FR-036 và FR-042 không tính vào độ bao phủ yêu cầu có hiệu lực. Có 44 FR thiết kế và ba mã dành riêng. Tất cả 38 UC đều được truy vết bởi FR thiết kế.

## 8. Tóm tắt quy tắc nghiệp vụ

| Mã BR | Tên quy tắc nghiệp vụ | Mô tả | UC liên quan |
| --- | --- | --- | --- |
| BR-001 | Định danh không trùng | Email/SĐT là duy nhất và có thể thay đổi; chuẩn hóa email (lowercase) và SĐT vùng VN. Mật khẩu tối thiểu 8 ký tự. | UC-001, UC-004, UC-005 |
| BR-002 | Bảo vệ credential và quyền khởi tạo | Băm mật khẩu, không trả hash hoặc ghi mật khẩu/token rõ; tài khoản mới không tự có quyền nghiệp vụ. | UC-001, UC-002, UC-005 |
| BR-003 | An toàn và vòng đời phiên | Sử dụng JWT (Access 5m sau request cuối, Refresh 60d). Refresh token lưu ID vào DB, có thể revoke. Phân quyền Bitmask RBAC. | UC-002, UC-003, UC-004, UC-006 |
| BR-004 | Phân quyền và scope | Kiểm tra danh tính, sở hữu, mọi quyền bắt buộc và chi nhánh; không tự cấp quyền. Mô hình vai trò: Phục vụ, Thu ngân, Kho, Marketing, Bếp. | UC-004, UC-005, UC-006, UC-008, UC-009, UC-010, UC-018, UC-019, UC-025, UC-031, UC-033, UC-034, UC-035, UC-038 |
| BR-005 | Nguồn dữ liệu Restaurant | Restaurant quyết định giá/món/chi nhánh/bàn/phiên; Cart xác minh qua giao diện. Thuế cấu hình tại Restaurant Service; không phí dịch vụ; không làm tròn. | UC-007, UC-008, UC-009, UC-013, UC-014 |
| BR-006 | Nhất quán bàn và phiên | Tối đa một phiên hoạt động/bàn; cho phép gộp/chuyển bàn trong phiên. | UC-010, UC-011, UC-012, UC-014 |
| BR-007 | Quote và khóa giá | UC-014 chốt snapshot có phiên bản; UC-029 khóa yếu tố tiền của attempt. Cart quản lý tổng/discount/currency (VNĐ); không chia nhỏ thanh toán. | UC-013, UC-014, UC-015, UC-029, UC-036 |
| BR-008 | Bảo toàn tồn và hold | Available = physical − reserved; reserve nguyên tử trước thu. Trừ physical chỉ cuối ngày khi đối chiếu; trong ngày chỉ trừ available. | UC-014, UC-023, UC-025, UC-026, UC-027, UC-028, UC-029 |
| BR-009 | Chưa rõ tiền không là thất bại | PAYMENT_PENDING không tự expire/release stock hoặc voucher dù quá TTL; đối soát để có kết quả cuối đáng tin cậy. | UC-016, UC-028, UC-029, UC-030, UC-032, UC-037 |
| BR-010 | Idempotency và giao nhận | Kiến trúc Choreography, Message Broker làm trung tâm. Request/event có định danh ổn định; dedup và outbox cùng giao dịch nội bộ. | UC-014, UC-016, UC-022, UC-023, UC-025, UC-027, UC-028, UC-029, UC-030, UC-031, UC-032, UC-034, UC-036, UC-037 |
| BR-011 | Điều kiện xác nhận đơn | Chỉ confirmed khi payment thành công và Inventory xác nhận consume. | UC-017, UC-018, UC-028, UC-031, UC-032 |
| BR-012 | Đơn vị, BOM và truy xuất | Kho, đơn vị, phiên bản định mức và lô/nguồn phải nhất quán; pick sau consume không trừ tồn lần hai. | UC-019, UC-020, UC-021, UC-022, UC-023, UC-027 |
| BR-013 | Ngưỡng cảnh báo | Đánh giá available dưới min; gửi cảnh báo cho Quản lý kho. Inventory từ chối xác nhận đơn khi tới ngưỡng. | UC-022, UC-023, UC-025, UC-026, UC-028 |
| BR-014 | Điều kiện ưu đãi tùy chọn | Kiểm tra lại điều kiện trước khóa/thu; có thể bỏ mã không hợp lệ hoặc hủy. | UC-014, UC-029, UC-035, UC-036, UC-037 |
| BR-015 | Bảo toàn lượt voucher | Reserved + consumed không vượt hạn mức; cho phép cộng dồn theo thứ tự ưu tiên. | UC-035, UC-036, UC-037, UC-038 |
| BR-016 | Hủy khác hoàn tiền | Hủy trước thu chỉ release cam kết; đã thu phải theo quy trình hoàn. | UC-016, UC-034 |
| BR-017 | Kiểm kê không tự điều chỉnh | Lưu số đếm/sai lệch trước; đổi tồn qua điều chỉnh được duyệt. | UC-024, UC-025 |
| BR-018 | Bảo toàn lịch sử | Thực hiện xóa mềm (soft delete) trên tất cả DB; không xóa vĩnh viễn. | UC-005, UC-008, UC-009, UC-019, UC-020, UC-022, UC-023, UC-025, UC-026, UC-033, UC-034, UC-035, UC-038 |
| BR-019 | Xác minh tiền và refund | Hoàn tiền chỉ khi bếp xác nhận chưa chế biến. Payment Service ghi nhận/hóa đơn; cổng bên thứ ba xử lý giao dịch. | UC-029, UC-030, UC-031, UC-032, UC-033, UC-034 |
| BR-020 | Ownership service | Mỗi service sở hữu DB riêng; không JOIN chéo. SLA: Phản hồi < 500ms, 10.000 người dùng đồng thời. | UC-014, UC-027, UC-028, UC-029, UC-032, UC-038 |

## 9. Kiểm tra chất lượng

| Kiểm tra | Tiêu chí rà soát | Tham chiếu |
| --- | --- | --- |
| Phạm vi | Sáu miền; Cart quản lý giỏ/đơn/quote, Payment quản lý tiền. | Phần 2 |
| Định danh | Giữ nguyên 14 ACT hiệu lực, 1 ACT đã rút, 38 UC, 47 FR và 20 BR. | Phần 3–4, 7–8 |
| Choreography | Tuân thủ State Machine và hợp đồng sự kiện qua Message Broker. | [Choreography Flow](diagrams/07-architecture/choreography-flow.puml) |
| An toàn | Xóa mềm, bảo vệ hold, không trừ tồn hai lần, xác thực JWT/Bitmask. | BR-003, BR-008, BR-018 |
| Hiệu năng | SLA phản hồi < 500ms, 10.000 người dùng đồng thời. | BR-020 |

