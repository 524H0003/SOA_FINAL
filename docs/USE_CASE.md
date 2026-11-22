# USE CASE SPECIFICATION — SOA_FINAL

## Table of Contents

- [1. Document Information](#1-document-information)
- [2. Introduction](#2-introduction)
- [3. Actors](#3-actors)
- [4. Use Case Overview](#4-use-case-overview)
- [5. Use Case Specification](#5-use-case-specification)
- [6. Relationship Matrix](#6-relationship-matrix)
- [7. Requirement Traceability Matrix](#7-requirement-traceability-matrix)
- [8. Business Rules Summary](#8-business-rules-summary)
- [9. Open Issues & Assumptions](#9-open-issues--assumptions)
- [10. Quality Check](#10-quality-check)

## 1. Document Information

| Field | Description |
| --- | --- |
| Document Name | Use Case Specification — Tổng quan và danh mục thiết kế |
| Project Name | SOA_FINAL — Hệ thống quản lý nhà hàng theo kiến trúc service |
| Version | 1.1 |
| Status | Draft — Design-only; chờ phê duyệt nghiệp vụ |
| Created Date | 2026-11-22 |
| Author | AI Agent |
| Document Role | Định nghĩa chung ACT, UC, FR, BR, OI và quan hệ; đặc tả chi tiết thuộc sáu tài liệu service tại phần 5. |

## 2. Introduction

### Purpose

Tài liệu là **tổng quan thiết kế dùng chung và chỉ mục** cho 38 system use case thuộc sáu miền User, Restaurant, Cart, Inventory, Payment và Promotion. Đối tượng sử dụng gồm BA, SA, nhóm phát triển, QA và người phê duyệt nghiệp vụ.

Các hành vi, luồng và Acceptance Criteria mô tả mục tiêu thiết kế. Tài liệu không xác nhận kết quả vận hành hoặc kiểm thử. Các chính sách đề xuất, Assumption đã được phê duyệt; không còn mục TBD.

### Scope

Luồng trọng tâm: chọn món → chuẩn bị giỏ → xác thực giá/món/phiên bàn → giữ nguyên liệu và tùy chọn voucher → xác nhận báo giá → khóa thanh toán và bảo vệ hold → thu tiền → xác minh kết quả → tiêu thụ tồn/lượt ưu đãi → xác nhận đơn.

Phạm vi bao gồm tài khoản và quyền, chi nhánh/thực đơn/bàn, giỏ/đơn/bếp, kho/nguyên liệu, thanh toán và khuyến mãi. **Cart** sở hữu giỏ, đơn và báo giá; Payment sở hữu giao dịch tiền, không sở hữu nội dung đơn.

Kế toán, hóa đơn thuế, giao vận bên thứ ba, đặt bàn theo lịch, mua vật tư và phê duyệt nhà cung cấp nằm ngoài đặc tả chi tiết; việc mở rộng cần quyết định phạm vi riêng (OI-014 đã chốt: 1 chi nhánh trước, mở rộng sau). Năng lực vận hành và ràng buộc chất lượng không được tạo thành UC nghiệp vụ độc lập.

### Definitions and Abbreviations

| Term | Definition |
| --- | --- |
| Business Use Case | Mục tiêu tổ chức, có thể gồm công việc ngoài phần mềm; dùng để nhóm các mục tiêu, không tạo bản ghi UC trùng. |
| System Use Case | Tương tác tác nhân–hệ thống đạt mục tiêu quan sát được; UC-001–UC-038 thuộc loại này, kể cả tích hợp khi xét ranh giới một service. |
| Functional Requirement / FR | Nghĩa vụ hành vi kiểm thử được, truy vết đến UC; một FR có thể liên quan nhiều UC. |
| Assumption / TBD | Giả định đề xuất / quyết định còn để ngỏ; không mặc định là chính sách đã được duyệt. Hiện không còn mục TBD mở; mọi quyết định đã chốt được ghi tại mục “Quyết định đã chốt”. |
| Reservation / Hold | Giữ lượng nguyên liệu khả dụng hoặc lượt voucher; chưa trừ tồn vật lý hoặc tiêu thụ lượt. |
| Quote | Snapshot báo giá có phiên bản do Cart quản lý: món, giá, giảm giá, thuế, tiền tệ và tổng phải trả. |
| Payment attempt | Một lần thử thanh toán gắn quote đã khóa; retry cùng định danh không tự trở thành lần thu mới. |
| Idempotency | Yêu cầu hoặc sự kiện lặp cùng định danh và nội dung không tạo thêm tác động nghiệp vụ. |
| BOM / RBAC | Định mức nguyên liệu món ăn / phân quyền theo vai trò. |
| Include / Extend / Generalization | Hành vi bắt buộc tái sử dụng / mở rộng có điều kiện / chuyên biệt hóa; không biểu diễn đơn thuần thứ tự thời gian. |
| Withdrawn | ID đã rút, chỉ giữ chỗ và truy vết; không chứa nghĩa vụ thiết kế có hiệu lực và không được tái sử dụng. |

Nhóm mục tiêu tổ chức: phục vụ và thu tiền lượt khách (UC-007, UC-010–UC-018, UC-029–UC-034); bảo đảm nguyên liệu và truy xuất (UC-019–UC-028); vận hành ưu đãi (UC-035–UC-038); kiểm soát truy cập (UC-001–UC-006).

### References

| Ref | Reference | Cách sử dụng |
| --- | --- | --- |
| R01 | [README](../README.md), [AGENTS](../AGENTS.md), [CONSTRAINTS](../CONSTRAINTS.md) | Giới thiệu dự án, quy chuẩn tài liệu và chính sách kỹ thuật có thẩm quyền. |
| R02 | [Use-case tổng quát](use-case-diagram.puml), [use-case theo service](diagrams/04-use-cases/) | Tham chiếu mô hình tác nhân, mục tiêu và quan hệ thiết kế. |
| R03 | [Activity theo service](diagrams/05-activities/) | Tham chiếu luồng thiết kế; thời điểm khóa/hold đã chốt (OI-007: khóa trước khi gửi cổng). |
| R12 | Phạm vi thiết kế được yêu cầu | Sáu service, tách Cart/Payment, mỗi service sở hữu DB; giao tiếp REST/gRPC hoặc broker. |

Namespace UC-001–UC-038 được bảo toàn; không tự thay thế ID UC-01… trong tài liệu khác. Bảng chuyển đổi định danh đã chốt (OI-015: lập bảng chuyển đổi ID và duy trì liên kết phiên bản tài liệu).

### System Overview

| Domain | Trách nhiệm thiết kế | Dữ liệu sở hữu |
| --- | --- | --- |
| User | Danh tính, phiên, hồ sơ, quản trị tài khoản và quyền. | Tài khoản, thông tin xác thực, phiên, quyền. |
| Restaurant | Chi nhánh, thực đơn, giá, trạng thái bán và phục vụ bàn. | Chi nhánh, món/danh mục, bàn, phiên phục vụ. |
| Cart | Chuẩn bị giỏ, chốt/sửa/hủy đơn, quote và tiến độ bếp. | Giỏ, đơn, dòng món, quote có phiên bản, tiến độ phục vụ. |
| Inventory | Nguyên liệu, kho, BOM, nhập/xuất/kiểm kê và giữ tồn. | Danh mục, lô/nguồn, tồn, ledger, định mức và hold. |
| Payment | Lần thử thu tiền, xác minh kết quả, biên nhận và hoàn tiền. | Attempt, giao dịch, chứng cứ, refund và sự kiện kết quả. |
| Promotion | Chiến dịch, điều kiện giảm giá, giữ/chốt lượt và báo cáo. | Cấu hình ưu đãi, hold voucher và lịch sử sử dụng. |

Mỗi service chỉ đọc/ghi DB của mình; không đọc hoặc JOIN DB chéo, không tạo khóa ngoại hay giao dịch DB xuyên service. Giao tiếp qua REST/gRPC hoặc sự kiện qua broker; HTTP liên service qua Client kế thừa BaseClient theo [CONSTRAINTS](../CONSTRAINTS.md). Broker chuyển sự kiện, không quyết định kết quả thanh toán.

**Bất biến của luồng liên service:**

- UC-014 xác nhận snapshot; UC-029 khóa báo giá phục vụ thu tiền. Trình tự khóa: (1) Cart chốt snapshot → (2) Inventory giữ chỗ (reserve) → (3) Payment khóa giao dịch (attempt). Đã phê duyệt.
- Trước thu tiền phải xác minh và bảo vệ hold nguyên liệu cùng lượt voucher nếu có; reserve không trừ tồn vật lý.
- Tiền chưa rõ thì giữ `PAYMENT_PENDING`, đối soát và không tự expire/release hold dù quá TTL gốc.
- Thành công đáng tin cậy dẫn đến consume; thất bại/hủy cuối cùng hợp lệ hoặc hết hạn đủ điều kiện chỉ release hold chưa consume.
- Cart chỉ xác nhận đơn khi payment thành công **và** Inventory xác nhận consume; pick vật lý sau consume không trừ tồn lần hai.
- Dedup, thay đổi nghiệp vụ và outbox được ghi nhất quán trong giao dịch nội bộ; ack sau commit. Refund không tự phục hồi tồn/voucher; chính sách hoàn đã chốt (OI-011: cho một phần, không hạn mức, cần biên nhận + bếp chưa chế biến, không phục hồi tồn/voucher).
- **Trừ tồn kho vật lý**: Thực hiện cuối ngày khi nhà hàng đóng cửa, nhân viên kiểm tra và đối chiếu số liệu (OI-010 đã chốt: trừ physical cuối ngày, trong ngày chỉ trừ available). Trong ngày, chỉ trừ `available` (reserved), không trừ `physical`.
- **Thanh toán**: Payment Service ghi nhận và tạo hóa đơn; tích hợp nhiều cổng thanh toán cấu hình được, định tuyến theo phương thức, hoàn về cổng gốc (OI-022 đã chốt).

## 3. Actors

| Actor ID | Actor Name | Description | Type | Responsibilities |
| --- | --- | --- | --- | --- |
| ACT-01 | Khách hàng | Người xem thực đơn, đặt và trả tiền; đăng ký không cần có phiên. | Primary Actor | Quản lý dữ liệu của mình, xác nhận món/giá, chọn thanh toán. |
| ACT-02 | Nhân viên phục vụ / Thu ngân | Vai trò phục vụ và thu ngân; xác nhận tiền mặt và duyệt hoàn tiền. | Primary Actor | Giỏ/phiên bàn, hỗ trợ đơn, xác nhận tiền mặt, duyệt hoàn tiền. |
| ACT-03 | Quản lý kho | Người vận hành nguyên liệu và tồn. | Primary Actor | Danh mục, nhập/xuất/kiểm kê, truy xuất nguồn, cảnh báo. |
| ACT-04 | Nhân viên marketing | Người vận hành ưu đãi. | Primary Actor | Chiến dịch, mã, điều kiện và báo cáo sử dụng. |
| ACT-05 | Quản trị IT | Quản trị tài khoản, quyền; quản trị toàn hệ thống. | Primary Actor | Cấp quyền, cấu hình chi nhánh/món, chọn nhà cung cấp email/cổng thanh toán. |
| ACT-06 | Nhân viên bếp | Vai trò bếp riêng đã được phê duyệt. | Primary Actor | Nhận việc, xác nhận lấy nguyên liệu và tiến độ chế biến. |
| ACT-07 | User Service | Bên cung cấp danh tính cho service nghiệp vụ. | Supporting System | Xác thực phiên, cung cấp quyền đáng tin cậy. |
| ACT-08 | Restaurant Service | Bên cung cấp chi nhánh/bàn/món/giá. | Supporting System | Xác thực dữ liệu phục vụ checkout. |
| ACT-09 | Cart Service | Chủ giỏ, đơn và báo giá. | Supporting System | Yêu cầu giữ chỗ, cung cấp snapshot, đồng bộ trạng thái đơn. |
| ACT-10 | Inventory Service | Chủ tồn và reservation. | Supporting System | Giữ/giải phóng/tiêu thụ nguyên liệu, thông báo kết quả. |
| ACT-11 | Payment Service | Chủ giao dịch tiền. | Supporting System | Khởi tạo thu, xác minh kết quả, phát sự kiện, hoàn tiền. |
| ACT-12 | Promotion Service | Chủ điều kiện và lượt ưu đãi. | Supporting System | Tính giảm giá, giữ và chốt lượt. |
| ACT-13 | Cổng/hệ thống thanh toán ngoài | Nhóm các cổng thanh toán bên thứ ba được cấu hình; ACT-11 định tuyến theo phương thức. | Supporting System | Trả kết quả có thể xác minh, hỗ trợ đối soát/hoàn tiền. |
| ACT-14 | Message Broker | Hạ tầng chuyển sự kiện. | Supporting System | Chuyển/phát lại; không bảo đảm exactly-once cho tác động nghiệp vụ. |
| ACT-15 | Người duyệt kiểm kê / hoàn tiền | Withdrawn — duyệt hoàn tiền do ACT-02 thực hiện; sai lệch tồn do ACT-03 tự duyệt. | Withdrawn | Chỉ giữ ID để truy vết lịch sử; không còn actor active. |

Một người có thể đóng nhiều vai trò; actor không đồng nghĩa tài khoản hay quyền riêng lẻ. Service nội bộ chỉ đóng vai actor khi xét ranh giới service được đặc tả, không trở thành người dùng ngoài toàn hệ thống.

## 4. Use Case Overview

Priority là đề xuất lập kế hoạch, không phải cam kết đã được stakeholder phê duyệt. Mỗi UC có đúng một đặc tả chi tiết tại phần 5.

| UC ID | Use Case Name | Module | Primary Actor | Description | Priority |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Đăng ký tài khoản | User | ACT-01 | Tạo danh tính duy nhất, bảo vệ thông tin xác thực. | High |
| UC-002 | Đăng nhập hệ thống | User | ACT-01–ACT-06 | Xác thực và bắt đầu phiên có thời hạn. | High |
| UC-003 | Đăng xuất phiên | User | ACT-01–ACT-06 | Kết thúc và thu hồi hiệu lực phiên. | High |
| UC-004 | Xem và cập nhật hồ sơ | User | ACT-01–ACT-06 | Xem/sửa hồ sơ đúng chủ thể. | Medium |
| UC-005 | Quản trị tài khoản người dùng | User | ACT-05 | Tạo, điều chỉnh hoặc khóa tài khoản theo quyền. | High |
| UC-006 | Phân quyền người dùng | User | ACT-05 | Cấp/thu hồi quyền có kiểm soát. | High |
| UC-007 | Xem nhà hàng và thực đơn | Restaurant | ACT-01, ACT-02 | Xem chi nhánh, món, giá và trạng thái bán; công khai, không cần đăng nhập. | High |
| UC-008 | Quản lý chi nhánh | Restaurant | ACT-05 | Khai báo/cập nhật điểm phục vụ. | Medium |
| UC-009 | Quản lý thực đơn và trạng thái bán | Restaurant | ACT-05 | Quản lý món, danh mục, giá và khả năng bán. | High |
| UC-010 | Quản lý bàn | Restaurant | ACT-02 | Cấu hình và theo dõi bàn; bàn có định danh và mã QR đặt món. | Medium |
| UC-011 | Mở phiên phục vụ bàn | Restaurant | ACT-02 | Bắt đầu lượt phục vụ gắn bàn/chi nhánh. | High |
| UC-012 | Đóng phiên phục vụ bàn | Restaurant | ACT-02 | Kết thúc lượt phục vụ đủ điều kiện. | High |
| UC-013 | Chuẩn bị giỏ hàng | Cart | ACT-01, ACT-02 | Chọn, sửa số lượng hoặc bỏ món. | High |
| UC-014 | Chốt đơn và báo giá | Cart | ACT-01, ACT-02 | Xác thực dữ liệu, giữ tồn, xác nhận quote. | High |
| UC-015 | Chỉnh sửa đơn chưa khóa | Cart | ACT-01, ACT-02 | Sửa nội dung, báo giá lại và thay hold an toàn. | Medium |
| UC-016 | Hủy đơn chưa thanh toán | Cart | ACT-01, ACT-02 | Vô hiệu quote, giải phóng cam kết đủ điều kiện. | High |
| UC-017 | Theo dõi đơn hàng | Cart | ACT-01, ACT-02 | Xem tiến độ và kết quả tiền/tồn nhất quán. | High |
| UC-018 | Xử lý công việc bếp | Cart | ACT-06 | Nhận chế biến, cập nhật tiến độ hợp lệ. | High |
| UC-019 | Quản lý danh mục nguyên liệu | Inventory | ACT-03 | Quản lý nguyên liệu, đơn vị và tham chiếu nguồn. | High |
| UC-020 | Quản lý kho lưu trữ | Inventory | ACT-03 | Khai báo kho và phạm vi phục vụ. | Medium |
| UC-021 | Thiết lập định mức món | Inventory | ACT-03 | Quản lý BOM có phiên bản và đơn vị rõ ràng. | High |
| UC-022 | Nhận hàng và ghi nguồn nguyên liệu | Inventory | ACT-03 | Nhập theo chứng từ, nguồn và lô. | High |
| UC-023 | Xuất và lấy nguyên liệu | Inventory | ACT-03, ACT-06 | Xuất/pick có truy vết, không trừ tồn hai lần. | High |
| UC-024 | Kiểm kê tồn kho | Inventory | ACT-03 | Ghi số đếm và sai lệch. | Medium |
| UC-025 | Điều chỉnh sai lệch tồn | Inventory | ACT-03 | Điều chỉnh được duyệt, bảo vệ hold và lịch sử. | High |
| UC-026 | Tra cứu tồn và cảnh báo thiếu | Inventory | ACT-03 | Xem physical/reserved/available và cảnh báo. | High |
| UC-027 | Giữ nguyên liệu cho checkout | Inventory | ACT-09 | Giữ nguyên tử theo BOM, có thời hạn. | High |
| UC-028 | Chốt hoặc giải phóng giữ nguyên liệu | Inventory | ACT-09 hoặc ACT-11 | Bảo vệ pending, consume/release đúng điều kiện. | High |
| UC-029 | Thanh toán đơn hàng | Payment | ACT-01 hoặc ACT-02 | Khóa quote, bảo vệ hold và tạo attempt. | High |
| UC-030 | Thanh toán trực tuyến | Payment | ACT-01 hoặc ACT-02 | Thu qua cổng, theo dõi kết quả đáng tin cậy. | High |
| UC-031 | Ghi nhận thanh toán tiền mặt | Payment | ACT-02 | Thu ngân xác nhận tiền thực nhận; trả trước khi nhận món không cần xác nhận món. | High |
| UC-032 | Xác nhận kết quả thanh toán | Payment | ACT-13 hoặc ACT-02 | Xác minh, lưu kết quả và phát sự kiện; trả cuối phiên cần xác nhận món khi gọi. | High |
| UC-033 | Tra cứu giao dịch và biên nhận | Payment | ACT-01 hoặc ACT-02 | Xem attempt và biên nhận đủ điều kiện. | Medium |
| UC-034 | Hoàn tiền giao dịch | Payment | ACT-02 | Đề nghị, duyệt và xác minh hoàn; cho hoàn một phần, không hạn mức, cần biên nhận + xác nhận bếp chưa chế biến. | Medium |
| UC-035 | Quản lý chiến dịch và voucher | Promotion | ACT-04 | Cấu hình ưu đãi, bảo toàn cam kết/lịch sử. | Medium |
| UC-036 | Áp dụng mã khuyến mãi | Promotion | ACT-01 hoặc ACT-02 | Kiểm tra điều kiện và xác nhận quote giảm giá. | High |
| UC-037 | Giữ và chốt lượt voucher | Promotion | ACT-09 hoặc ACT-11 | Reserve/protect/consume/release lượt không trùng. | High |
| UC-038 | Xem báo cáo sử dụng ưu đãi | Promotion | ACT-04 | Phân biệt lượt giữ, dùng, giải phóng theo kỳ. | Low |

## 5. Use Case Specification

Đọc [Danh mục đặc tả service](usecase/README.md) để điều hướng. Các liên kết dưới đây là nơi duy nhất chứa đặc tả chi tiết từng UC; tài liệu trung tâm không lặp lại các khối đó.

| Service | UC IDs | Detailed Specification |
| --- | --- | --- |
| User | UC-001–UC-006 | [User Service](usecase/user-service.md) |
| Restaurant | UC-007–UC-012 | [Restaurant Service](usecase/restaurant-service.md) |
| Cart | UC-013–UC-018 | [Cart Service](usecase/cart-service.md) |
| Inventory | UC-019–UC-028 | [Inventory Service](usecase/inventory-service.md) |
| Payment | UC-029–UC-034 | [Payment Service](usecase/payment-service.md) |
| Promotion | UC-035–UC-038 | [Promotion Service](usecase/promotion-service.md) |

**Quy ước fully dressed:** mỗi UC dùng **một bảng Markdown duy nhất, hai cột `Field | Description`**, chứa thông tin UC, trigger, preconditions/postconditions, main flow, alternative/exception flows, BR, data requirements và acceptance criteria. Đây là convention trình bày của dự án để mô tả đầy đủ mục tiêu và các nhánh, **không phải định dạng bảng bắt buộc theo ISO hay một chuẩn quốc tế duy nhất**.

ACT/BR/OI dùng định nghĩa chung tại đây; dòng BR trong từng UC diễn giải cách áp dụng, không cấp ID mới. Priority và AC là đề xuất; Frequency là ngữ cảnh kích hoạt, tải định lượng chưa đo. Mọi chính sách đã được phê duyệt và ghi tại mục “Quyết định đã chốt”.

## 6. Relationship Matrix

| Source UC | Relationship | Target UC | Description |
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

Extend hướng từ UC mở rộng tới UC cơ sở; Generalization từ chuyên biệt tới tổng quát. UC-032 → UC-028/UC-037/UC-017 là phụ thuộc sự kiện, không phải Include. Đăng nhập thường là tiền điều kiện, không tự Include vào mọi UC. Hai điểm áp mã của cùng checkout tái sử dụng kết quả/phiên bản, không giảm giá hai lần.

## 7. Requirement Traceability Matrix

Coverage Status chỉ biểu thị **truy vết đặc tả thiết kế**, không phải kết quả kiểm thử hoặc phê duyệt chính sách. `Design` nghĩa là có đặc tả liên quan; các quyết định đã chốt áp dụng. `Withdrawn` chỉ giữ ID và liên kết truy vết lịch sử, không giữ nội dung yêu cầu và không tạo nghĩa vụ mới cho UC liên quan.

| Requirement ID | Requirement Description | Use Case ID | Coverage Status |
| --- | --- | --- | --- |
| FR-001 | Đăng ký, chống trùng định danh, băm mật khẩu, không tự cấp quyền nghiệp vụ. | UC-001 | Design |
| FR-002 | Đăng nhập email/điện thoại, cấp phiên bảo vệ, xử lý xác thực thất bại. | UC-002 | Design |
| FR-003 | Kết thúc/thu hồi phiên; phiên hết hạn sau 5 phút không hoạt động, Refresh 60 ngày. | UC-003 | Design |
| FR-004 | Xem và sửa hồ sơ/địa chỉ có kiểm soát. | UC-004 | Design |
| FR-005 | Quản trị việc tạo, điều chỉnh và khóa tài khoản theo quyền. | UC-005 | Design |
| FR-006 | Cấp/thu hồi quyền, ngăn tự nâng quyền trái thẩm quyền. | UC-006 | Design |
| FR-007 | Liệt kê và xem chi tiết chi nhánh/món được công bố. | UC-007 | Design |
| FR-008 | Tạo, xem và cập nhật chi nhánh. | UC-008 | Design |
| FR-009 | Quản lý món, danh mục, giá và trạng thái bán. | UC-009 | Design |
| FR-010 | Cấu hình và theo dõi bàn; bàn có định danh và mã QR đặt món. | UC-010 | Design |
| FR-011 | Mở phiên bàn không xung đột; cho phép gộp/chuyển bàn trong phiên. | UC-011 | Design |
| FR-012 | Đóng phiên chỉ khi đã thanh toán và bếp xong; cho phép gộp/chuyển bàn. | UC-012 | Design |
| FR-013 | Chuẩn bị giỏ và quản lý dòng món. | UC-013 | Design |
| FR-014 | Xác thực giá/món/bàn, tính tổng, chốt snapshot có phiên bản; khóa thanh toán tại FR-031. | UC-014 | Design |
| FR-015 | Sửa đơn chưa khóa, checkout lại; giữ hold mới rồi release hold cũ, ack sau commit. | UC-015 | Design |
| FR-016 | Hủy trước thu và release hold an toàn, không hủy khi tiền chưa rõ. | UC-016 | Design |
| FR-017 | Tra cứu đơn và trạng thái thanh toán/tồn nhất quán. | UC-017 | Design |
| FR-018 | Nhận việc bếp, cập nhật tiến độ qua chuyển trạng thái hợp lệ. | UC-018 | Design |
| FR-019 | Đọc danh sách/chi tiết dòng món và tổng dòng trong phạm vi quyền. | UC-013, UC-017 | Design |
| FR-020 | Quản lý danh mục nguyên liệu, đơn vị và tham chiếu nguồn. | UC-019 | Design |
| FR-021 | Quản lý kho và phạm vi lưu trữ. | UC-020 | Design |
| FR-022 | BOM món, phiên bản và quy đổi đơn vị. | UC-021 | Design |
| FR-023 | Nhập kho theo chứng từ/lô/nguồn, cập nhật tồn nhất quán. | UC-022 | Design |
| FR-024 | Xuất/pick có truy vết, không trừ tồn hai lần. | UC-023 | Design |
| FR-025 | Ghi kiểm kê và sai lệch, chưa tự thay tồn. | UC-024 | Design |
| FR-026 | Duyệt điều chỉnh tồn với audit/ledger và bảo vệ hold. | UC-025 | Design |
| FR-027 | Tra tồn/available và cảnh báo dưới ngưỡng. | UC-026 | Design |
| FR-028 | ID dành riêng; không tái sử dụng. | UC-019, UC-026 | Withdrawn |
| FR-029 | Reserve nguyên liệu nguyên tử, có TTL và chống trùng. | UC-027 | Design |
| FR-030 | Bảo vệ pending, consume sau success, release đúng điều kiện. | UC-028 | Design |
| FR-031 | Tạo attempt từ quote tin cậy, khóa thanh toán, bảo vệ hold và chọn phương thức; khóa trước khi gửi cổng. | UC-029 | Design |
| FR-032 | Thu qua nhiều cổng thanh toán cấu hình được; định tuyến theo phương thức, hoàn về cổng gốc, ACT-11 đối soát. | UC-030 | Design |
| FR-033 | Thu ngân có quyền xác nhận tiền mặt thực nhận. | UC-031 | Design |
| FR-034 | Xác minh kết quả, chuyển trạng thái hợp lệ, paid_at ổn định và outbox. | UC-032 | Design |
| FR-035 | Tra giao dịch theo payment/order/transaction và cung cấp biên nhận đủ điều kiện. | UC-033 | Design |
| FR-036 | ID dành riêng; không tái sử dụng. | UC-032, UC-033 | Withdrawn |
| FR-037 | Hoàn tiền theo giao dịch; cho hoàn một phần, không hạn mức, cần biên nhận + xác nhận bếp chưa chế biến, idempotency. | UC-034 | Design |
| FR-038 | Cấu hình ưu đãi, tra mã/trạng thái kích hoạt, sửa/ngừng chiến dịch. | UC-035 | Design |
| FR-039 | Kiểm tra điều kiện ưu đãi, tính giảm và xác nhận quote. | UC-036 | Design |
| FR-040 | Reserve/protect/consume/release lượt, ngăn vượt hạn mức. | UC-037 | Design |
| FR-041 | Báo cáo lượt dùng theo trạng thái/kỳ, nêu giới hạn và độ trễ. | UC-038 | Design |
| FR-042 | ID dành riêng; không tái sử dụng. | UC-035, UC-037 | Withdrawn |
| FR-043 | Phân quyền, sở hữu và phạm vi cho mọi thao tác nghiệp vụ. | UC-004, UC-005, UC-006, UC-014, UC-025, UC-031, UC-033, UC-034, UC-035 | Design |
| FR-044 | Chỉ xác nhận đơn sau payment success và stock consumed. | UC-017, UC-028, UC-032 | Design |
| FR-045 | Mỗi service sở hữu DB; REST/gRPC/events, HTTP qua Client kế thừa BaseClient. | UC-014, UC-027, UC-028, UC-029, UC-032, UC-037, UC-038 | Design |
| FR-046 | Dedup/outbox/retry, không hết hạn hold khi tiền chưa rõ; giữ PAYMENT_PENDING khi kết quả trễ/mâu thuẫn. | UC-027, UC-028, UC-029, UC-030, UC-032, UC-034, UC-037 | Design |
| FR-047 | Bảo toàn lịch sử tài chính/tồn/ưu đãi và audit; lưu vĩnh viễn, giữ nguyên mọi dữ liệu, không ẩn danh, soft delete. | UC-019, UC-022, UC-023, UC-025, UC-033, UC-034, UC-035, UC-037 | Design |

FR-028, FR-036, FR-042 không tính vào độ bao phủ yêu cầu có hiệu lực. Có 44 FR thiết kế và ba ID dành riêng; tất cả 38 UC đều được truy vết bởi FR thiết kế. Phạm vi mở rộng theo OI-014 (đã chốt: 1 chi nhánh trước, mở rộng sau) và ràng buộc chất lượng theo OI-020 (đã chốt: không tạo UC nghiệp vụ độc lập) không tạo thêm UC.

## 8. Business Rules Summary

| BR ID | Business Rule Name | Description | Related UC |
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

## 9. Closed Decisions

Các vấn đề thiết kế đã được phê duyệt và chốt; không còn mục Pending.

| ID | Description | Impact | Status | Approved Date | Approved By |
| --- | --- | --- | --- | --- | --- |
| OI-002 | Phân quyền phiên/đăng nhập/đăng xuất; ACT-02 duyệt hoàn tiền; ACT-05 quản trị toàn hệ thống. | UC-002, UC-003, UC-004, UC-005, UC-006, UC-034. | Closed | 2026-11-22 | Chủ tài liệu |
| OI-003 | Định danh email/SĐT; không lưu địa chỉ khi đăng ký; bỏ giao hàng. | UC-001, UC-004. | Closed | 2026-11-22 | Chủ tài liệu |
| OI-004 | Gộp/chuyển bàn; đóng phiên chỉ khi đã thanh toán và bếp xong. | UC-011, UC-012. | Closed | 2026-11-22 | Chủ tài liệu |
| OI-005 | Giá lựa chọn món do ACT-05 chốt; ngưỡng kho do ACT-03 chốt theo từng nguyên liệu. | UC-009, UC-021, UC-026. | Closed | 2026-11-22 | Chủ tài liệu |
| OI-006 | Hợp đồng trạng thái/sự kiện liên service; khóa trước khi gửi cổng. | UC-014, UC-027, UC-029. | Closed | 2026-11-22 | Chủ tài liệu |
| OI-007 | Thời điểm khóa báo giá: trước khi gửi cổng thanh toán. | UC-014, UC-029. | Closed | 2026-11-22 | Chủ tài liệu |
| OI-008 | Bù trừ khi sửa đơn: giữ hold mới rồi release hold cũ, ack sau commit. | UC-015, UC-036. | Closed | 2026-11-22 | Chủ tài liệu |
| OI-010 | Trừ tồn vật lý cuối ngày; trong ngày chỉ trừ available. | UC-023, UC-025, UC-028. | Closed | 2026-11-22 | Chủ tài liệu |
| OI-011 | Hoàn tiền: cho một phần, không hạn mức, cần biên nhận + bếp chưa chế biến, không phục hồi tồn/voucher. | UC-034. | Closed | 2026-11-22 | Chủ tài liệu |
| OI-013 | Lưu vĩnh viễn, giữ nguyên mọi dữ liệu, không ẩn danh, soft delete. | UC-005, UC-008, UC-009, UC-019, UC-020, UC-022, UC-023, UC-025, UC-026, UC-033, UC-034, UC-035, UC-038. | Closed | 2026-11-22 | Chủ tài liệu |
| OI-014 | Phạm vi 1 chi nhánh trước, mở rộng nhiều chi nhánh sau; bàn có định danh + QR. | UC-007, UC-008, UC-010, UC-011. | Closed | 2026-11-22 | Chủ tài liệu |
| OI-015 | Lập bảng chuyển đổi ID và duy trì liên kết phiên bản tài liệu. | Truy vết lịch sử. | Closed | 2026-11-22 | Chủ tài liệu |
| OI-016 | ACT-06 (Nhân viên bếp) giữ lại như actor đã phê duyệt. | UC-018, UC-023. | Closed | 2026-11-22 | Chủ tài liệu |
| OI-017 | Giới hạn phiên chờ: cho phép gộp/chuyển bàn, không tạo phiên chờ riêng. | UC-011. | Closed | 2026-11-22 | Chủ tài liệu |
| OI-018 | SLA <500ms, 10.000 người dùng đồng thời giữ nguyên như BR-020. | Toàn hệ thống. | Closed | 2026-11-22 | Chủ tài liệu |
| OI-020 | Ràng buộc chất lượng không tạo UC nghiệp vụ độc lập. | Toàn hệ thống. | Closed | 2026-11-22 | Chủ tài liệu |
| OI-022 | Cổng thanh toán: nhiều cổng cấu hình được, định tuyến theo phương thức, hoàn về cổng gốc. | UC-030, UC-032. | Closed | 2026-11-22 | Chủ tài liệu |
| OI-023 | Ngưỡng cảnh báo kho: ACT-03 chốt theo từng nguyên liệu; cảnh báo trong ứng dụng, dedup theo nguyên liệu–kho. | UC-026. | Closed | 2026-11-22 | Chủ tài liệu |

## 10. Quality Check

| Check | Tiêu chí rà soát | Tham chiếu |
| --- | --- | --- |
| Phạm vi | Sáu miền; Cart quản lý giỏ/đơn/quote, Payment quản lý tiền. | Phần 2 |
| Định danh | Bảo toàn 14 ACT active + 1 withdrawn, 38 UC, 47 FR, 20 BR. | Phần 3–4, 7–8 |
| Choreography | Tuân thủ State Machine và hợp đồng sự kiện qua Message Broker. | [Choreography Flow](diagrams/07-architecture/choreography-flow.puml) |
| An toàn | Xóa mềm, bảo vệ hold, không trừ tồn hai lần, xác thực JWT/Bitmask. | BR-003, BR-008, BR-018 |
| Hiệu năng | SLA phản hồi < 500ms, 10.000 người dùng đồng thời. | BR-020 |
| UI/UX | Stack: Vite, Shadcn, React, Tailwind. Phân tách giao diện Khách và Quản trị. | [UI Design](usecase/README.md) |

Bước tiếp theo: Hoàn thiện các sơ đồ State Machine chi tiết và Choreography Flow. Tài liệu đã chốt các quyết định thiết kế; không còn Pending Decisions.
