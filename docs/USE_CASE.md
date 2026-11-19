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
| Created Date | TBD — ngày phát hành do chủ tài liệu xác nhận |
| Author | AI Agent |
| Document Role | Định nghĩa chung ACT, UC, FR, BR, OI và quan hệ; đặc tả chi tiết thuộc sáu tài liệu service tại phần 5. |

## 2. Introduction

### Purpose

Tài liệu là **tổng quan thiết kế dùng chung và chỉ mục** cho 38 system use case thuộc sáu miền User, Restaurant, Cart, Inventory, Payment và Promotion. Đối tượng sử dụng gồm BA, SA, nhóm phát triển, QA và người phê duyệt nghiệp vụ.

Các hành vi, luồng và Acceptance Criteria mô tả mục tiêu thiết kế. Tài liệu không xác nhận kết quả vận hành hoặc kiểm thử. Các chính sách đề xuất, Assumption và mục TBD phải được phê duyệt trước khi dùng làm điều kiện nghiệm thu đã chốt.

### Scope

Luồng trọng tâm: chọn món → chuẩn bị giỏ → xác thực giá/món/phiên bàn → giữ nguyên liệu và tùy chọn voucher → xác nhận báo giá → khóa thanh toán và bảo vệ hold → thu tiền → xác minh kết quả → tiêu thụ tồn/lượt ưu đãi → xác nhận đơn.

Phạm vi bao gồm tài khoản và quyền, chi nhánh/thực đơn/bàn, giỏ/đơn/bếp, kho/nguyên liệu, thanh toán và khuyến mãi. **Cart** sở hữu giỏ, đơn và báo giá; Payment sở hữu giao dịch tiền, không sở hữu nội dung đơn.

Kế toán, hóa đơn thuế, giao vận bên thứ ba, đặt bàn theo lịch, mua vật tư và phê duyệt nhà cung cấp nằm ngoài đặc tả chi tiết; việc mở rộng cần quyết định phạm vi riêng tại OI-014. Năng lực vận hành và ràng buộc chất lượng không được tạo thành UC nghiệp vụ độc lập.

### Definitions and Abbreviations

| Term | Definition |
| --- | --- |
| Business Use Case | Mục tiêu tổ chức, có thể gồm công việc ngoài phần mềm; dùng để nhóm các mục tiêu, không tạo bản ghi UC trùng. |
| System Use Case | Tương tác tác nhân–hệ thống đạt mục tiêu quan sát được; UC-001–UC-038 thuộc loại này, kể cả tích hợp khi xét ranh giới một service. |
| Functional Requirement / FR | Nghĩa vụ hành vi kiểm thử được, truy vết đến UC; một FR có thể liên quan nhiều UC. |
| Assumption / TBD | Giả định đề xuất / quyết định còn để ngỏ; không mặc định là chính sách đã được duyệt. |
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
| R03 | [Activity theo service](diagrams/05-activities/) | Tham chiếu luồng thiết kế; quyết định thời điểm khóa/hold theo OI-007. |
| R12 | Phạm vi thiết kế được yêu cầu | Sáu service, tách Cart/Payment, mỗi service sở hữu DB; giao tiếp REST/gRPC hoặc broker. |

Namespace UC-001–UC-038 được bảo toàn; không tự thay thế ID UC-01… trong tài liệu khác. Bảng chuyển đổi định danh cần chủ tài liệu duyệt tại OI-015.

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

- UC-014 xác nhận snapshot; UC-029 khóa báo giá phục vụ thu tiền. Chi tiết thời điểm khóa và trạng thái trung gian còn TBD tại OI-007.
- Trước thu tiền phải xác minh và bảo vệ hold nguyên liệu cùng lượt voucher nếu có; reserve không trừ tồn vật lý.
- Tiền chưa rõ thì giữ `PAYMENT_PENDING`, đối soát và không tự expire/release hold dù quá TTL gốc.
- Thành công đáng tin cậy dẫn đến consume; thất bại/hủy cuối cùng hợp lệ hoặc hết hạn đủ điều kiện chỉ release hold chưa consume.
- Cart chỉ xác nhận đơn khi payment thành công **và** Inventory xác nhận consume; pick vật lý sau consume không trừ tồn lần hai.
- Dedup, thay đổi nghiệp vụ và outbox được ghi nhất quán trong giao dịch nội bộ; ack sau commit. Refund không tự phục hồi tồn/voucher; chính sách hoàn và kiểm soát chi tiết chờ OI-011/OI-022.

## 3. Actors

| Actor ID | Actor Name | Description | Type | Responsibilities |
| --- | --- | --- | --- | --- |
| ACT-01 | Khách hàng | Người xem thực đơn, đặt và trả tiền; đăng ký không cần có phiên. | Primary Actor | Quản lý dữ liệu của mình, xác nhận món/giá, chọn thanh toán. |
| ACT-02 | Nhân viên phục vụ / Thu ngân | Vai trò phục vụ và thu ngân; phân tách quyền TBD. | Primary Actor | Giỏ/phiên bàn, hỗ trợ đơn, xác nhận tiền mặt, tra cứu/đề nghị hoàn. |
| ACT-03 | Quản lý kho | Người vận hành nguyên liệu và tồn. | Primary Actor | Danh mục, nhập/xuất/kiểm kê, truy xuất nguồn, cảnh báo. |
| ACT-04 | Nhân viên marketing | Người vận hành ưu đãi. | Primary Actor | Chiến dịch, mã, điều kiện và báo cáo sử dụng. |
| ACT-05 | Quản trị IT | Quản trị tài khoản, quyền; phạm vi quản lý nhà hàng TBD. | Primary Actor | Cấp quyền, cấu hình chi nhánh/món theo phân công được duyệt. |
| ACT-06 | Nhân viên bếp | Vai trò bếp riêng là đề xuất tại OI-016. | Primary Actor | Nhận việc, xác nhận lấy nguyên liệu và tiến độ chế biến. |
| ACT-07 | User Service | Bên cung cấp danh tính cho service nghiệp vụ. | Supporting System | Xác thực phiên, cung cấp quyền đáng tin cậy. |
| ACT-08 | Restaurant Service | Bên cung cấp chi nhánh/bàn/món/giá. | Supporting System | Xác thực dữ liệu phục vụ checkout. |
| ACT-09 | Cart Service | Chủ giỏ, đơn và báo giá. | Supporting System | Yêu cầu giữ chỗ, cung cấp snapshot, đồng bộ trạng thái đơn. |
| ACT-10 | Inventory Service | Chủ tồn và reservation. | Supporting System | Giữ/giải phóng/tiêu thụ nguyên liệu, thông báo kết quả. |
| ACT-11 | Payment Service | Chủ giao dịch tiền. | Supporting System | Khởi tạo thu, xác minh kết quả, phát sự kiện, hoàn tiền. |
| ACT-12 | Promotion Service | Chủ điều kiện và lượt ưu đãi. | Supporting System | Tính giảm giá, giữ và chốt lượt. |
| ACT-13 | Cổng thanh toán | Hệ thống ngoài xử lý giao dịch trực tuyến; nhà cung cấp TBD. | Supporting System | Trả kết quả có thể xác minh, hỗ trợ đối soát/hoàn tiền. |
| ACT-14 | Message Broker | Hạ tầng chuyển sự kiện. | Supporting System | Chuyển/phát lại; không bảo đảm exactly-once cho tác động nghiệp vụ. |
| ACT-15 | Người duyệt kiểm kê / hoàn tiền | Người phê duyệt, có thể kiêm vai trò khác; phân công TBD. | Secondary Actor | Duyệt sai lệch/hoàn tiền theo thẩm quyền và hạn mức TBD. |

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
| UC-007 | Xem nhà hàng và thực đơn | Restaurant | ACT-01, ACT-02 | Xem chi nhánh, món, giá và trạng thái bán. | High |
| UC-008 | Quản lý chi nhánh | Restaurant | ACT-05 | Khai báo/cập nhật điểm phục vụ. | Medium |
| UC-009 | Quản lý thực đơn và trạng thái bán | Restaurant | ACT-05 | Quản lý món, danh mục, giá và khả năng bán. | High |
| UC-010 | Quản lý bàn | Restaurant | ACT-02 | Cấu hình và theo dõi bàn. | Medium |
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
| UC-031 | Ghi nhận thanh toán tiền mặt | Payment | ACT-02 | Thu ngân xác nhận tiền thực nhận. | High |
| UC-032 | Xác nhận kết quả thanh toán | Payment | ACT-13 hoặc ACT-02 | Xác minh, lưu kết quả và phát sự kiện. | High |
| UC-033 | Tra cứu giao dịch và biên nhận | Payment | ACT-01 hoặc ACT-02 | Xem attempt và biên nhận đủ điều kiện. | Medium |
| UC-034 | Hoàn tiền giao dịch | Payment | ACT-02 | Đề nghị, duyệt và xác minh hoàn theo chính sách TBD. | Medium |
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

ACT/BR/OI dùng định nghĩa chung tại đây; dòng BR trong từng UC diễn giải cách áp dụng, không cấp ID mới. Priority và AC là đề xuất; Frequency là ngữ cảnh kích hoạt, tải định lượng TBD. Luồng và tiêu chí phụ thuộc chính sách chưa chốt phải giữ nhãn TBD/đề xuất.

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

Coverage Status chỉ biểu thị **truy vết đặc tả thiết kế**, không phải kết quả kiểm thử hoặc phê duyệt chính sách. `Design` nghĩa là có đặc tả liên quan; các TBD vẫn áp dụng. `Withdrawn` chỉ giữ ID và liên kết truy vết lịch sử, không giữ nội dung yêu cầu và không tạo nghĩa vụ mới cho UC liên quan.

| Requirement ID | Requirement Description | Use Case ID | Coverage Status |
| --- | --- | --- | --- |
| FR-001 | Đăng ký, chống trùng định danh, băm mật khẩu, không tự cấp quyền nghiệp vụ. | UC-001 | Design |
| FR-002 | Đăng nhập email/điện thoại, cấp phiên bảo vệ, xử lý xác thực thất bại. | UC-002 | Design |
| FR-003 | Kết thúc/thu hồi phiên; chính sách OI-002. | UC-003 | Design |
| FR-004 | Xem và sửa hồ sơ/địa chỉ có kiểm soát. | UC-004 | Design |
| FR-005 | Quản trị việc tạo, điều chỉnh và khóa tài khoản theo quyền. | UC-005 | Design |
| FR-006 | Cấp/thu hồi quyền, ngăn tự nâng quyền trái thẩm quyền. | UC-006 | Design |
| FR-007 | Liệt kê và xem chi tiết chi nhánh/món được công bố. | UC-007 | Design |
| FR-008 | Tạo, xem và cập nhật chi nhánh. | UC-008 | Design |
| FR-009 | Quản lý món, danh mục, giá và trạng thái bán. | UC-009 | Design |
| FR-010 | Cấu hình và theo dõi bàn theo chính sách TBD. | UC-010 | Design |
| FR-011 | Mở phiên bàn không xung đột; giới hạn phiên chờ OI-004/OI-017. | UC-011 | Design |
| FR-012 | Đóng phiên theo điều kiện tất toán/công việc chờ duyệt tại OI-004. | UC-012 | Design |
| FR-013 | Chuẩn bị giỏ và quản lý dòng món. | UC-013 | Design |
| FR-014 | Xác thực giá/món/bàn, tính tổng, chốt snapshot có phiên bản; khóa thanh toán tại FR-031. | UC-014 | Design |
| FR-015 | Sửa đơn chưa khóa, checkout lại; bù trừ TBD tại OI-008. | UC-015 | Design |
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
| FR-031 | Tạo attempt từ quote tin cậy, khóa thanh toán, bảo vệ hold và chọn phương thức; OI-007. | UC-029 | Design |
| FR-032 | Thu qua cổng và đối soát timeout; nhà cung cấp TBD. | UC-030 | Design |
| FR-033 | Thu ngân có quyền xác nhận tiền mặt thực nhận. | UC-031 | Design |
| FR-034 | Xác minh kết quả, chuyển trạng thái hợp lệ, paid_at ổn định và outbox. | UC-032 | Design |
| FR-035 | Tra giao dịch theo payment/order/transaction và cung cấp biên nhận đủ điều kiện. | UC-033 | Design |
| FR-036 | ID dành riêng; không tái sử dụng. | UC-032, UC-033 | Withdrawn |
| FR-037 | Hoàn tiền theo giao dịch/hạn mức; duyệt, idempotency và chứng cứ đề xuất chờ OI-011/OI-022. | UC-034 | Design |
| FR-038 | Cấu hình ưu đãi, tra mã/trạng thái kích hoạt, sửa/ngừng chiến dịch. | UC-035 | Design |
| FR-039 | Kiểm tra điều kiện ưu đãi, tính giảm và xác nhận quote. | UC-036 | Design |
| FR-040 | Reserve/protect/consume/release lượt, ngăn vượt hạn mức. | UC-037 | Design |
| FR-041 | Báo cáo lượt dùng theo trạng thái/kỳ, nêu giới hạn và độ trễ. | UC-038 | Design |
| FR-042 | ID dành riêng; không tái sử dụng. | UC-035, UC-037 | Withdrawn |
| FR-043 | Phân quyền, sở hữu và phạm vi cho mọi thao tác nghiệp vụ. | UC-004, UC-005, UC-006, UC-014, UC-025, UC-031, UC-033, UC-034, UC-035 | Design |
| FR-044 | Chỉ xác nhận đơn sau payment success và stock consumed. | UC-017, UC-028, UC-032 | Design |
| FR-045 | Mỗi service sở hữu DB; REST/gRPC/events, HTTP qua Client kế thừa BaseClient. | UC-014, UC-027, UC-028, UC-029, UC-032, UC-037, UC-038 | Design |
| FR-046 | Dedup/outbox/retry, không hết hạn hold khi tiền chưa rõ; retry/idempotency refund chờ OI-011/OI-022. | UC-027, UC-028, UC-029, UC-030, UC-032, UC-034, UC-037 | Design |
| FR-047 | Bảo toàn lịch sử tài chính/tồn/ưu đãi và audit; chính sách lưu/xóa TBD. | UC-019, UC-022, UC-023, UC-025, UC-033, UC-034, UC-035, UC-037 | Design |

FR-028, FR-036, FR-042 không tính vào độ bao phủ yêu cầu có hiệu lực. Có 44 FR thiết kế và ba ID dành riêng; tất cả 38 UC đều được truy vết bởi FR thiết kế. Phạm vi mở rộng theo OI-014 và ràng buộc chất lượng theo OI-020 không tạo thêm UC.

## 8. Business Rules Summary

| BR ID | Business Rule Name | Description | Related UC |
| --- | --- | --- | --- |
| BR-001 | Định danh không trùng | Email/điện thoại có giá trị phải duy nhất; chuẩn hóa, giá trị rỗng và đổi định danh TBD tại OI-003. | UC-001, UC-004, UC-005 |
| BR-002 | Bảo vệ credential và quyền khởi tạo | Băm mật khẩu, không trả hash hoặc ghi mật khẩu/token rõ; tài khoản mới không tự có quyền nghiệp vụ. | UC-001, UC-002, UC-005 |
| BR-003 | An toàn và vòng đời phiên | Bảo vệ phiên, giới hạn thời hạn và thu hồi khi đăng xuất; thời hạn/gia hạn, chống giả mạo và hiệu lực thay quyền TBD tại OI-002. | UC-002, UC-003, UC-004, UC-006 |
| BR-004 | Phân quyền và scope | Kiểm tra danh tính, sở hữu, mọi quyền bắt buộc và chi nhánh; không tự cấp quyền. Mapping vai trò/phạm vi TBD. | UC-004, UC-005, UC-006, UC-008, UC-009, UC-010, UC-018, UC-019, UC-025, UC-031, UC-033, UC-034, UC-035, UC-038 |
| BR-005 | Nguồn dữ liệu Restaurant | Restaurant quyết định giá/món/chi nhánh/bàn/phiên; Cart xác minh qua giao diện, không tin giá client tự khai. | UC-007, UC-008, UC-009, UC-013, UC-014 |
| BR-006 | Nhất quán bàn và phiên | Tối đa một phiên hoạt động/bàn và điều kiện tất toán/công việc khi đóng là đề xuất; chuyển/gộp/tách bàn TBD tại OI-004/OI-017. | UC-010, UC-011, UC-012, UC-014 |
| BR-007 | Quote và khóa giá | UC-014 chốt snapshot có phiên bản; UC-029 khóa yếu tố tiền của attempt, kể cả pending. Cart quản lý tổng/discount/currency; thời điểm khóa, thuế/làm tròn/TTL TBD. | UC-013, UC-014, UC-015, UC-029, UC-036 |
| BR-008 | Bảo toàn tồn và hold | Available = physical − reserved; reserve nguyên tử trước thu, không giảm physical. Xác minh/bảo vệ hold trước thu; consume sau success, release không giảm physical. | UC-014, UC-023, UC-025, UC-026, UC-027, UC-028, UC-029 |
| BR-009 | Chưa rõ tiền không là thất bại | PAYMENT_PENDING không tự expire/release stock hoặc voucher dù quá TTL; đối soát để có kết quả cuối đáng tin cậy. | UC-016, UC-028, UC-029, UC-030, UC-032, UC-037 |
| BR-010 | Idempotency và giao nhận | Request/event có định danh ổn định, kiểm tra nội dung; dedup, thay đổi và outbox cùng giao dịch nội bộ, ack sau commit; không nhân đôi tác động. Refund chờ OI-011/OI-022. | UC-014, UC-016, UC-022, UC-023, UC-025, UC-027, UC-028, UC-029, UC-030, UC-031, UC-032, UC-034, UC-036, UC-037 |
| BR-011 | Điều kiện xác nhận đơn | Chỉ confirmed khi payment thành công và Inventory xác nhận consume; tách tiến độ phục vụ khỏi tiền/tồn. Chuyển trạng thái chi tiết TBD. | UC-017, UC-018, UC-028, UC-031, UC-032 |
| BR-012 | Đơn vị, BOM và truy xuất | Kho, đơn vị, phiên bản định mức và lô/nguồn phải nhất quán; pick sau consume không trừ tồn lần hai. | UC-019, UC-020, UC-021, UC-022, UC-023, UC-027 |
| BR-013 | Ngưỡng cảnh báo | Đánh giá available dưới min sau biến động; kênh, người nhận, chống lặp và cách dùng max TBD tại OI-023. | UC-022, UC-023, UC-025, UC-026, UC-028 |
| BR-014 | Điều kiện ưu đãi tùy chọn | Kiểm tra lại điều kiện trước khóa/thu; có thể bỏ mã không hợp lệ hoặc hủy. Kích hoạt/thời hạn chưa đủ bảo đảm đơn đủ điều kiện. | UC-014, UC-029, UC-035, UC-036, UC-037 |
| BR-015 | Bảo toàn lượt voucher | Reserved + consumed không vượt hạn mức áp dụng; reserve/protect/consume/release nguyên tử và idempotent; cộng dồn và hạn mức theo khách TBD. | UC-035, UC-036, UC-037, UC-038 |
| BR-016 | Hủy khác hoàn tiền | Hủy trước thu chỉ release cam kết đủ điều kiện; đã thu phải theo quy trình hoàn. Refund không tự phục hồi tồn/voucher; chi tiết TBD. | UC-016, UC-034 |
| BR-017 | Kiểm kê không tự điều chỉnh | Lưu số đếm/sai lệch trước; đổi tồn qua điều chỉnh được duyệt, có phiên bản/audit và kiểm tra hold. | UC-024, UC-025 |
| BR-018 | Bảo toàn lịch sử | Không xóa dấu vết tài chính/tồn/ưu đãi đang tham chiếu; lưu giữ, khóa/ngừng dùng, ẩn danh/xóa theo chính sách TBD tại OI-013. | UC-005, UC-008, UC-009, UC-019, UC-020, UC-022, UC-023, UC-025, UC-026, UC-033, UC-034, UC-035, UC-038 |
| BR-019 | Xác minh tiền và refund | Amount/currency từ quote tin cậy; xác minh cổng hoặc thu ngân có quyền, paid_at ổn định. Hoàn không vượt phần được phép; duyệt/chứng cứ/hoàn phần chờ OI-011/OI-022. | UC-029, UC-030, UC-031, UC-032, UC-033, UC-034 |
| BR-020 | Ownership service | Mỗi service chỉ đọc/ghi DB mình; không đọc/JOIN DB chéo. REST/gRPC hoặc broker; HTTP qua Client kế thừa BaseClient theo CONSTRAINTS. | UC-014, UC-027, UC-028, UC-029, UC-032, UC-038 |

Related UC là các điểm truy vết chính, không giới hạn tính áp dụng xuyên suốt của bảo mật, lịch sử và ownership. Chính sách kỹ thuật theo CONSTRAINTS là bắt buộc; các giả định và chi tiết nghiệp vụ chưa được duyệt vẫn là TBD.

## 9. Open Issues & Assumptions

Mỗi ID được bảo toàn. Open Question/Assumption là quyết định thiết kế cần phê duyệt, không phải báo cáo lỗi. OI-009 chỉ giữ chỗ, không có nội dung hoặc tác động nghiệp vụ có hiệu lực.

| ID | Type | Description | Impact | Status |
| --- | --- | --- | --- | --- |
| OI-001 | Open Question | Làm rõ trách nhiệm Cart đối với giỏ, đơn, quote, điều phối checkout/hold và tiến độ bếp; phân định với Payment/Restaurant/Inventory/Promotion. | UC-013–UC-018 và hợp đồng liên service. | TBD — BA/SA/chủ dự án. |
| OI-002 | Open Question | Chính sách xác thực, quyền/sở hữu/chi nhánh, truy cập công khai, bảo vệ phiên/chống giả mạo, gia hạn/thu hồi và hiệu lực thay quyền. | Bảo mật và vòng đời phiên của mọi UC. | TBD — chủ nghiệp vụ/bảo mật. |
| OI-003 | Open Question | Chuẩn hóa email/điện thoại, quy tắc mật khẩu, chọn định danh đăng nhập, đổi định danh và tiếp nhận/cập nhật địa chỉ. | UC-001, UC-002, UC-004, UC-005. | TBD — chính sách dữ liệu tài khoản. |
| OI-004 | Open Question | Điều kiện mở/đóng phiên, tất toán, việc bếp còn dở, cấu hình/chuyển/gộp/tách bàn và thanh toán nhiều đơn một bàn. | UC-010–UC-012, UC-014. | TBD — quản lý vận hành. |
| OI-005 | Open Question | Tiền tệ, thuế/phí, làm tròn, giá âm/0, tiền thừa, chia nhỏ thanh toán và giá lựa chọn bổ sung. | Quote, giao dịch, discount/refund. | TBD — nghiệp vụ tài chính. |
| OI-006 | Open Question | Hợp đồng trạng thái đơn/payment/stock/voucher, nhiều attempt, cạnh tranh, TTL/retry/backoff, phiên bản sự kiện và kết quả trễ. | UC-014–UC-018, UC-027–UC-034, UC-037. | TBD — SA/chủ nghiệp vụ. |
| OI-007 | Open Question | Đề xuất phân biệt chốt snapshot tại UC-014 và khóa thanh toán tại UC-029; thống nhất thời điểm khóa/trạng thái trung gian, luôn xác minh và bảo vệ hold trước thu. | Quyền sửa đơn, cạnh tranh và phục hồi thanh toán. | TBD — phê duyệt trình tự thiết kế. |
| OI-008 | Open Question | Thứ tự tạo hold mới, release hold cũ, khôi phục quote khi sửa đơn/đổi mã/checkout lại thất bại. | UC-015, UC-036; tránh mất cam kết hoặc giữ đôi. | TBD — quy trình bù trừ. |
| OI-009 | Reserved ID | ID dành riêng; không tái sử dụng. | — | Withdrawn |
| OI-010 | Open Question | Pick vật lý sau consume, kiểm kê phát hiện thiếu lượng reserved, xử lý đơn đã trả nhưng chưa nấu; không trừ tồn hai lần. | UC-023, UC-025, UC-028. | TBD — kho/bếp/thu ngân. |
| OI-011 | Open Question | Hoàn toàn phần/một phần, hạn mức/người duyệt/kênh hoàn, món đã chế biến, phục hồi tồn/voucher và trạng thái đơn sau hoàn. | UC-034; không mặc định cộng tồn/trả lượt. | TBD — nghiệp vụ/hợp đồng cổng. |
| OI-012 | Open Question | Loại/miền giá trị ưu đãi, cộng dồn, phạm vi món/chi nhánh/khách, hạn mức theo khách, biên thời gian/timezone, hold khi chiến dịch hết hạn. | UC-035–UC-038. | TBD — marketing/BA. |
| OI-013 | Open Question | Chính sách khóa/ngừng dùng, xóa mềm/xóa vĩnh viễn, lưu giữ/audit/ẩn danh và bảo toàn dữ liệu đang tham chiếu. | Lịch sử, báo cáo và tra soát. | TBD — không xóa phá hủy lịch sử khi chưa được duyệt. |
| OI-014 | Open Question | Xác nhận phạm vi mở rộng mua vật tư, duyệt nhà cung cấp, kế toán/hóa đơn thuế, giao vận và đặt bàn theo lịch. | Ngoài đặc tả chi tiết; cần yêu cầu riêng. | Deferred — không tự tạo UC. |
| OI-015 | Open Question | Duyệt bảng chuyển đổi ID UC-01… sang UC-001… và quy tắc duy trì liên kết giữa các phiên bản tài liệu. | Truy vết lịch sử/liên kết ngoài. | TBD — chủ tài liệu; không tự thay ID. |
| OI-016 | Assumption | Vai trò bếp riêng, người duyệt kiểm kê/refund và phân công IT quản lý món/chi nhánh là mô hình đề xuất. | ACT-05, ACT-06, ACT-15 và ma trận quyền. | TBD — stakeholder phê duyệt. |
| OI-017 | Assumption | Một phiên hoạt động/bàn, lượng dòng/BOM và sức chứa dương, không cho tồn hoặc giảm giá tạo tổng âm là đề xuất. | BR-006, BR-008, BR-012, BR-014; miền giá trị/ngoại lệ. | TBD — phê duyệt chính sách. |
| OI-018 | Assumption | Priority là đề xuất; Frequency chỉ ngữ cảnh. Tải/SLA, thời gian phản hồi, đồng thời, RPO/RTO cần xác định. | Kế hoạch và nghiệm thu phi chức năng. | TBD — product/operations. |
| OI-019 | Constraint | Database per service; cấm đọc/JOIN DB chéo; REST/gRPC/events, HTTP qua Client kế thừa BaseClient; không giao dịch DB xuyên service. | Mọi tích hợp. | Bắt buộc theo ranh giới thiết kế và CONSTRAINTS. |
| OI-020 | Constraint | Chính sách chất lượng và điều kiện hoàn thành theo [CONSTRAINTS](../CONSTRAINTS.md); không sao chép hoặc thay thế các ngưỡng tại đây. | Kế hoạch xác minh và nghiệm thu chất lượng. | Bắt buộc theo chính sách có thẩm quyền. |
| OI-021 | Open Question | Thiết kế UI theo vai trò cho các luồng giỏ/checkout, bàn/bếp, kho, thu/hoàn tiền và ưu đãi; trạng thái chờ/lỗi, khả năng sử dụng cần thống nhất. | Tương tác người dùng và nghiệm thu đầu cuối. | TBD — thiết kế UI/UX. |
| OI-022 | Open Question | Cổng/kênh được phép, xác minh callback, idempotency, đối soát/timeout, hợp đồng sự kiện và xử lý lỗi consume sau thu; kiểm soát refund đề xuất cần duyệt. | UC-028–UC-034, UC-037; giữ pending, chuyển xử lý có trách nhiệm. | TBD — SA/đối tác/vận hành. |
| OI-023 | Open Question | Kênh/người nhận cảnh báo, chống lặp, ngưỡng max, quy đổi đơn vị/lô/FEFO và phạm vi nhiều kho. | UC-019–UC-028; không tự chọn chiến lược kho. | TBD — quản lý kho. |

## 10. Quality Check

Đây là **tiêu chí rà soát tài liệu thiết kế**, không phải bảng kết quả chạy kiểm thử. Việc kiểm tra cấu trúc/liên kết không thay thế phê duyệt nghiệp vụ hoặc nghiệm thu hệ thống.

| Check | Tiêu chí rà soát | Tham chiếu |
| --- | --- | --- |
| Phạm vi | Sáu miền; Cart quản lý giỏ/đơn/quote, Payment quản lý tiền; không tự mở rộng UC. | Phần 2, OI-001, OI-014 |
| Định danh | Bảo toàn 15 ACT, 38 UC, 47 FR, 20 BR, 23 OI; không tái dùng ID đã rút. | Phần 3–4, 7–9 |
| Chỉ mục | Phần 5 dẫn sáu đặc tả service và danh mục; không lặp khối UC chi tiết tại trung tâm. | Phần 5 |
| Convention | Mỗi UC chi tiết có một bảng Field / Description, đủ luồng/nhánh/BR/dữ liệu/AC. | Sáu đặc tả service; CONSTRAINTS mục 13 |
| Truy vết | Mọi UC có FR thiết kế; ba FR Withdrawn chỉ giữ liên kết lịch sử; BR/OI được tham chiếu đúng ID. | Phần 7–9 |
| Quan hệ | Đúng hướng Include/Extend/Generalization; không dùng phụ thuộc sự kiện thay Include. | Phần 6 |
| An toàn nghiệp vụ | Không giải phóng pending chưa rõ tiền, không xác nhận đơn sớm, không trừ tồn hoặc lượt hai lần. | BR-008–BR-012, BR-015 |
| Chính sách đề xuất | Giữ TBD cho khóa quote, trạng thái, tiền, bàn, refund, ưu đãi và UI đến khi được duyệt. | Phần 9 |
| Markdown và liên kết | Bảng đủ cột; liên kết tương đối tính từ tài liệu; đối chiếu tên/ID với đặc tả service. | Phần 4–5; quy chuẩn tài liệu |
| Chất lượng hệ thống | Áp dụng chính sách có thẩm quyền, không suy kết quả đạt từ tài liệu thiết kế. | [CONSTRAINTS](../CONSTRAINTS.md), OI-020 |

Bước tiếp theo: phê duyệt các OI/Assumption, thống nhất hợp đồng trạng thái và trách nhiệm liên service, hoàn thiện thiết kế UI, lập kế hoạch xác minh AC cùng chính sách chất lượng. Tài liệu tiếp tục là Draft cho đến khi có quyết định phê duyệt.
