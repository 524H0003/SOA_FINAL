# Cart Service — Đặc tả Use Case

[Tổng quan](../USE_CASE.md) · [Danh mục](README.md)

**Sơ đồ trạng thái:** [Cart Session Lifecycle](../diagrams/07-architecture/state-machines/cart-state.puml) · [Order State Machine](../diagrams/07-architecture/state-machines/order-state.puml)

![Cart Session State Machine](../public/07-architecture/state-machines/cart-state.png)

![Order State Machine](../public/07-architecture/state-machines/order-state.png)

Phạm vi: UC-013–UC-018, quản lý giỏ, đơn, báo giá và tiến độ bếp. Mỗi UC được trình bày theo quy ước trong một bảng duy nhất; đây là quy ước tài liệu, không phải định dạng do ISO quy định. ACT, BR và OI giữ nguyên định danh tham chiếu trong tài liệu tổng quan. Priority là đề xuất; Frequency mô tả ngữ cảnh, tải định lượng đã chốt. Các giả định nghiệp vụ và quyết định đã được phê duyệt.

Cart sở hữu giỏ, đơn và quote; Restaurant sở hữu món, giá và phiên bàn; Inventory sở hữu tồn và hold; Payment sở hữu giao dịch tiền; Promotion sở hữu điều kiện và lượt ưu đãi. Mỗi service chỉ truy cập cơ sở dữ liệu của mình, trao đổi qua REST/gRPC hoặc sự kiện qua broker; HTTP liên service qua Client kế thừa BaseClient. Hợp đồng trạng thái, phiên bản sự kiện, retry và xử lý kết quả trễ đã chốt (OI-006: khóa trước khi gửi cổng); không giả định giao dịch cơ sở dữ liệu xuyên service. **Cart theo hướng Event-driven: chỉ quản lý trạng thái giỏ/đơn/quote, các service khác tự xử lý logic nghiệp vụ qua sự kiện.**

## UC-013: Chuẩn bị giỏ hàng

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-013 |
| Use Case Name | Chuẩn bị giỏ hàng |
| Version / Status | v1.0 — Draft |
| Priority | High — đề xuất |
| Primary Actor | ACT-01, ACT-02 |
| Secondary Actors | ACT-08 |
| Brief Description | Người dùng thêm, thay số lượng hoặc bỏ món trong giỏ thuộc quyền thao tác; Cart lưu các dòng món và tổng tạm tính từ dữ liệu giá hợp lệ, tách biệt với báo giá thanh toán được xác nhận tại checkout. |
| Trigger | Người dùng chọn món để đặt. |
| Preconditions | Có món; người dùng được phép sửa giỏ của mình/phiên bàn; giỏ khách chưa đăng nhập (OI-003 đã chốt: không lưu địa chỉ, bỏ giao hàng). |
| Postconditions (Success) | Giỏ lưu đúng món/số lượng mong muốn, chưa khóa và chưa thu tiền; lỗi không thay giỏ trái phép. |
| Basic Flow | Người dùng: Chọn món và số lượng cho giỏ cá nhân hoặc phiên bàn. Hệ thống: Kiểm tra sở hữu/phạm vi phiên và tính hợp lệ của món, số lượng. Hệ thống: Lưu dòng giỏ và tính tổng tạm tính theo dữ liệu giá hợp lệ. Hệ thống: Trả giỏ hiện tại và nhắc giá/tồn được xác nhận tại checkout. |
| Alternative Flows | AF-013-01: Bước 1 — Thay số lượng hoặc bỏ món: Kiểm tra giỏ chưa khóa, lưu thay đổi và tính lại tổng tạm. Xóa món không dùng quantity âm. <br> AF-013-02: Bước 1 — Thêm dòng vào đơn đã có nhưng chưa khóa: Xác minh quyền đối với order_id, kiểm tra món/số lượng và dùng giá từ Restaurant để tính tổng tạm; việc thêm dòng không thay thế xác nhận giá/tồn tại checkout. |
| Exception Flows | EF-013-01: Bước 2 — Số lượng < 1, món không hợp lệ hoặc giỏ đã khóa: Không thêm/sửa; yêu cầu chọn lại hoặc tạo checkout mới. <br> EF-013-02: Bước 2 — Không có quyền với giỏ/phiên: Không tiết lộ hay thay dữ liệu của người khác. |
| Business Rules (BR) | BR-004, BR-005, BR-007 |
| Non-Functional Req (NFR) |  |

![UC-013 Activity](../public/05-activities/03-cart-service/uc-013-prepare-cart.png)

![UC-013 Sequence](../public/06-sequences/03-cart-service/uc-013-prepare-cart.png)

## UC-014: Chốt đơn và báo giá

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-014 |
| Use Case Name | Chốt đơn và báo giá |
| Version / Status | v1.0 — Draft |
| Priority | High — đề xuất |
| Primary Actor | ACT-01, ACT-02 |
| Secondary Actors | ACT-08, ACT-10, ACT-12 |
| Brief Description | Cart xác thực món, giá và phiên phục vụ với Restaurant, giữ nguyên liệu qua Inventory, áp dụng voucher tùy chọn qua Promotion và lập quote có phiên bản để người dùng xác nhận trước thanh toán. |
| Trigger | Người dùng chọn checkout. |
| Preconditions | Giỏ có ít nhất một dòng hợp lệ, thuộc quyền thao tác; định mức có sẵn cho món cần nguyên liệu. |
| Postconditions (Success) | Thành công: đơn/quote có phiên bản, có hold nguyên liệu và hold voucher nếu dùng; chưa thu tiền/trừ tồn vật lý. Thất bại: không có đơn trả tiền hợp lệ và các hold đã tạo được giải phóng hoặc có tác vụ bù trừ theo dõi. |
| Basic Flow | Người dùng: Xác nhận giỏ, chi nhánh và thông tin phục vụ/giao nhận. Hệ thống: Yêu cầu Restaurant xác nhận chi nhánh, phiên bàn nếu có, món đang bán và giá hiện tại. Hệ thống: Thực hiện UC-027 để giữ đủ nguyên liệu cho các dòng món (Bước 2: Inventory giữ chỗ). Hệ thống: Lập quote phiên bản mới; điểm mở rộng áp dụng mã ở UC-036 trước khi chốt tổng. Người dùng: Xác nhận quote và tổng phải trả được hiển thị. Hệ thống: Lưu đơn và quote sẵn sàng thanh toán cùng các tham chiếu hold/thời hạn. **Trình tự khóa đã phê duyệt: (1) Cart chốt snapshot → (2) Inventory giữ chỗ → (3) Payment khóa attempt.** |
| Alternative Flows | AF-014-01: Bước 4 — Người dùng nhập mã: Thực hiện UC-036, giữ lượt hợp lệ và tính lại quote; không áp dụng mã vẫn hoàn thành checkout. <br> AF-014-02: Bước 5 — Người dùng không chấp nhận giá hoặc quay lại giỏ: Không chốt quote trả tiền; yêu cầu giải phóng hold đã tạo. |
| Exception Flows | EF-014-01: Bước 2 — Món ngừng bán, phiên sai chi nhánh hoặc dữ liệu giá không xác thực: Chỉ rõ phần cần sửa, không tạo đơn có thể thanh toán. <br> EF-014-02: Bước 3 — Thiếu nguyên liệu: Không giữ một phần ngoài chính sách; trả món thiếu để sửa giỏ. <br> EF-014-03: Bước 4–6 — Lỗi sau khi tạo hold: Ghi nhận bù trừ giải phóng hold; retry có định danh, không báo hoàn tất giả. |
| Business Rules (BR) | BR-005, BR-007, BR-008, BR-014, BR-020 |
| Non-Functional Req (NFR) |  |

![UC-014 Activity](../public/05-activities/03-cart-service/uc-014-finalize-quote.png)

![UC-014 Sequence](../public/06-sequences/03-cart-service/uc-014-finalize-quote.png)

## UC-015: Chỉnh sửa đơn chưa khóa

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-015 |
| Use Case Name | Chỉnh sửa đơn chưa khóa |
| Version / Status | v1.0 — Draft |
| Priority | Medium — đề xuất |
| Primary Actor | ACT-01, ACT-02 |
| Secondary Actors | ACT-08, ACT-10, ACT-12 |
| Brief Description | Người dùng sửa món/số lượng sau khi chốt đơn nhưng trước khi khóa thanh toán; Cart báo giá lại và phối hợp thay thế hold để quote cũ không còn được dùng trả tiền. Sửa giỏ trước checkout thuộc UC-013. |
| Trigger | Người dùng muốn thay món/số lượng sau khi đã chốt nhưng chưa thanh toán. |
| Preconditions | Có quyền với đơn; đơn chưa khóa, chưa có thanh toán chưa rõ kết quả; hợp đồng trạng thái/sự kiện liên service đã chốt (OI-006: khóa trước khi gửi cổng). |
| Postconditions (Success) | Có phiên bản quote/hold mới được xác nhận; quote cũ không thể dùng để trả tiền. Lỗi: không mất trạng thái nhất quán của đơn cũ hoặc có bù trừ rõ ràng. |
| Basic Flow | Người dùng: Chọn đơn và gửi thay đổi món/số lượng. Hệ thống: Kiểm tra quyền, trạng thái thanh toán và phiên bản hiện tại. Hệ thống: Vô hiệu hóa khả năng thanh toán quote cũ và **giữ hold mới rồi release hold cũ, ack sau commit** (OI-008 đã chốt). Hệ thống: Thực hiện UC-014 với nội dung mới; người dùng xác nhận quote mới. Hệ thống: Trả đơn cập nhật và trạng thái các hold. |
| Alternative Flows | AF-015-01: Bước 4 — Mã cũ không còn đủ điều kiện: Cho bỏ mã hoặc hủy thay đổi; không tự giữ giá giảm cũ. |
| Exception Flows | EF-015-01: Bước 2 — Quote đã khóa hoặc phiên bản đã thay đổi: Từ chối và yêu cầu tải lại; không sửa amount của payment. <br> EF-015-02: Bước 4 — Checkout lại thiếu tồn: Không tạo quote trả tiền sai; chính sách bù trừ đã chốt (OI-008: giữ hold mới rồi release hold cũ, ack sau commit). |
| Business Rules (BR) | BR-007, BR-009, BR-014 |
| Non-Functional Req (NFR) |  |

![UC-015 Activity](../public/05-activities/03-cart-service/uc-015-edit-unlocked-order.png)

![UC-015 Sequence](../public/06-sequences/03-cart-service/uc-015-edit-unlocked-order.png)

## UC-016: Hủy đơn chưa thanh toán

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-016 |
| Use Case Name | Hủy đơn chưa thanh toán |
| Version / Status | v1.0 — Draft |
| Priority | High — đề xuất |
| Primary Actor | ACT-01, ACT-02 |
| Secondary Actors | ACT-10, ACT-12, ACT-11 |
| Brief Description | Hủy đơn chưa trả tiền sau khi kiểm tra quyền và kết quả thanh toán đáng tin cậy, vô hiệu quote và giải phóng các hold chưa tiêu thụ bằng yêu cầu có định danh; theo dõi bù trừ nếu chưa giải phóng xong. |
| Trigger | Người dùng yêu cầu bỏ đơn. |
| Preconditions | Đơn thuộc quyền thao tác, chưa thanh toán thành công; không có kết quả thanh toán chưa được giải quyết. |
| Postconditions (Success) | Đơn hủy và không còn quote thanh toán hợp lệ; giải phóng các hold chưa tiêu thụ hoặc ghi bù trừ đang chờ. Không tự hoàn tiền/trả kho sau đã tiêu thụ. |
| Basic Flow | Người dùng: Gửi yêu cầu hủy đơn. Hệ thống: Kiểm tra quyền và trạng thái payment đáng tin cậy. Hệ thống: Đánh dấu hủy, vô hiệu quote và yêu cầu release các hold chưa tiêu thụ. Hệ thống: Trả kết quả hủy và tình trạng bù trừ nếu chưa hoàn tất. |
| Alternative Flows | AF-016-01: Bước 2 — Đơn đã hủy: Trả trạng thái hiện tại; không release lặp gây cộng tồn. |
| Exception Flows | EF-016-01: Bước 2 — Payment thành công hoặc đang không rõ kết quả: Không hủy theo luồng này; hướng tra cứu/đối soát hoặc hoàn tiền theo quyền. <br> EF-016-02: Bước 3 — Service giữ chỗ tạm lỗi: Lưu tác vụ bù trừ để retry; không báo mọi tài nguyên đã release. |
| Business Rules (BR) | BR-009, BR-010, BR-016 |
| Non-Functional Req (NFR) |  |

![UC-016 Activity](../public/05-activities/03-cart-service/uc-016-cancel-unpaid-order.png)

![UC-016 Sequence](../public/06-sequences/03-cart-service/uc-016-cancel-unpaid-order.png)

## UC-017: Theo dõi đơn hàng

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-017 |
| Use Case Name | Theo dõi đơn hàng |
| Version / Status | v1.0 — Draft |
| Priority | High — đề xuất |
| Primary Actor | ACT-01, ACT-02 |
| Secondary Actors | ACT-11, ACT-10, ACT-14 |
| Brief Description | Người dùng xem danh sách, chi tiết và dòng món của đơn trong phạm vi quyền. Cart đồng bộ kết quả payment/stock bằng sự kiện có định danh, thể hiện riêng tiến độ phục vụ và chỉ xác nhận đơn khi đủ điều kiện thanh toán, tiêu thụ tồn. |
| Trigger | Người dùng mở lịch sử/chi tiết đơn. |
| Preconditions | Có phiên/quyền xem đơn; đơn tồn tại khi xem chi tiết. |
| Postconditions (Success) | Trả đơn trong phạm vi quyền và trạng thái cập nhật đã xác thực; thao tác đọc không đổi đơn. |
| Basic Flow | Người dùng: Yêu cầu danh sách đơn hoặc một đơn cụ thể. Hệ thống: Kiểm tra quyền xem và lọc phạm vi dữ liệu. Hệ thống: Trả món, tổng và trạng thái xử lý/thanh toán đã biết. Người dùng: Theo dõi hoặc làm mới để xem tiến độ. |
| Alternative Flows | AF-017-01: Bước 3 — Sự kiện payment/stock vừa tới: Consumer ghi từng kết quả có dedup; chỉ hiện confirmed khi đủ payment success và stock consumed. Đây là xử lý nền hỗ trợ, không là Include của thao tác xem. <br> AF-017-02: Bước 3 — Chưa có đơn: Trả danh sách rỗng. |
| Exception Flows | EF-017-01: Bước 2 — Không tồn tại hoặc ngoài phạm vi quyền: Trả kết quả không tìm thấy/không được phép theo chính sách không tiết lộ dữ liệu. <br> EF-017-02: Bước 3 — Mới nhận một phần kết quả: Hiện trạng thái đang xử lý, không suy diễn đã confirmed. |
| Business Rules (BR) | BR-004, BR-010, BR-011 |
| Non-Functional Req (NFR) |  |

![UC-017 Activity](../public/05-activities/03-cart-service/uc-017-track-order.png)

![UC-017 Sequence](../public/06-sequences/03-cart-service/uc-017-track-order.png)

## UC-018: Xử lý công việc bếp

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-018 |
| Use Case Name | Xử lý công việc bếp |
| Version / Status | v1.0 — Draft |
| Priority | High — đề xuất |
| Primary Actor | ACT-06 |
| Secondary Actors | ACT-02, ACT-10 |
| Brief Description | Nhân viên bếp nhận đơn đủ điều kiện, cập nhật tiến độ chế biến và món sẵn sàng qua các chuyển trạng thái được duyệt. Việc lấy nguyên liệu phải đối chiếu lượng đã tiêu thụ để không trừ kho lần hai; phân vai bếp cần phê duyệt. |
| Trigger | Có đơn cần chuẩn bị hoặc nhân viên cập nhật tiến độ. |
| Preconditions | Nhân viên có quyền ORDER_PROCESS phù hợp; đơn đủ điều kiện xử lý theo chính sách đã duyệt. |
| Postconditions (Success) | Trạng thái chế biến thay đổi hợp lệ và truy vết được; không thay payment hoặc trừ kho thêm ngoài nghiệp vụ được duyệt. |
| Basic Flow | Nhân viên bếp: Xem và chọn đơn cần chuẩn bị. Hệ thống: Kiểm tra quyền, phiên bản và trạng thái đủ điều kiện. Nhân viên bếp: Nhận chế biến và cập nhật khi món sẵn sàng. Hệ thống: Lưu chuyển trạng thái hợp lệ, thông báo tiến độ cho người phục vụ. |
| Alternative Flows | AF-018-01: Bước 3 — Cần ghi nhận lấy nguyên liệu: Thực hiện UC-023 theo phân quyền; không mặc định trừ tồn lần hai sau stock consumed. <br> AF-018-02: Bước 3 — Nhân viên giao món xác nhận hoàn tất: Cập nhật delivered nếu điều kiện được duyệt; xác nhận giao món không đồng nghĩa với quy trình tích hợp giao vận bên thứ ba. |
| Exception Flows | EF-018-01: Bước 2 — Chuyển trạng thái trái phép hoặc đơn đã hủy: Từ chối cập nhật, giữ nguyên tiến độ và không phát sinh xuất kho. |
| Business Rules (BR) | BR-004, BR-011, BR-012 |
| Non-Functional Req (NFR) |  |

![UC-018 Activity](../public/05-activities/03-cart-service/uc-018-kitchen-workflow.png)

![UC-018 Sequence](../public/06-sequences/03-cart-service/uc-018-kitchen-workflow.png)
