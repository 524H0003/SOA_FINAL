# Cart Service — Đặc tả Use Case

[Tổng quan](../USE_CASE.md) · [Danh mục](README.md)

Phạm vi: UC-013–UC-018, quản lý giỏ, đơn, báo giá và tiến độ bếp. Mỗi UC được trình bày theo quy ước fully dressed use case trong một bảng duy nhất; đây là quy ước tài liệu, không phải định dạng do ISO quy định. ACT, BR và OI giữ nguyên định danh tham chiếu trong tài liệu tổng quan. Priority là đề xuất; Frequency mô tả ngữ cảnh, tải định lượng TBD. Các giả định nghiệp vụ và mục TBD cần được phê duyệt trước nghiệm thu.

Cart sở hữu giỏ, đơn và quote; Restaurant sở hữu món, giá và phiên bàn; Inventory sở hữu tồn và hold; Payment sở hữu giao dịch tiền; Promotion sở hữu điều kiện và lượt ưu đãi. Mỗi service chỉ truy cập cơ sở dữ liệu của mình, trao đổi qua REST/gRPC hoặc sự kiện qua broker; HTTP liên service qua Client kế thừa BaseClient. Hợp đồng trạng thái, phiên bản sự kiện, retry và xử lý kết quả trễ cần thống nhất tại OI-006; không giả định giao dịch cơ sở dữ liệu xuyên service.

## UC-013: Chuẩn bị giỏ hàng

| Field | Description |
| --- | --- |
| Use Case ID | UC-013 |
| Use Case Name | Chuẩn bị giỏ hàng |
| Module | Cart |
| Primary Actor | ACT-01, ACT-02 |
| Secondary Actor | ACT-08 |
| Description | Người dùng thêm, thay số lượng hoặc bỏ món trong giỏ thuộc quyền thao tác; Cart lưu các dòng món và tổng tạm tính từ dữ liệu giá hợp lệ, tách biệt với báo giá thanh toán được xác nhận tại checkout. |
| Trigger | Người dùng chọn món để đặt. |
| Priority | High — đề xuất |
| Frequency | Mỗi lần chuẩn bị đơn; lưu lượng TBD. |
| Preconditions | Có món; người dùng được phép sửa giỏ của mình/phiên bàn; chính sách giỏ khách chưa đăng nhập TBD. |
| Postconditions | Giỏ lưu đúng món/số lượng mong muốn, chưa khóa và chưa thu tiền; lỗi không thay giỏ trái phép. |
| Related Use Cases | UC-007, UC-011, UC-014, UC-015 |
| Business Rules | BR-004, BR-005, BR-007 |
| Main flow — 1 | Người dùng: Chọn món và số lượng cho giỏ cá nhân hoặc phiên bàn. |
| Main flow — 2 | Hệ thống: Kiểm tra sở hữu/phạm vi phiên và tính hợp lệ của món, số lượng. |
| Main flow — 3 | Hệ thống: Lưu dòng giỏ và tính tổng tạm tính theo dữ liệu giá hợp lệ. |
| Main flow — 4 | Hệ thống: Trả giỏ hiện tại và nhắc giá/tồn được xác nhận tại checkout. |
| AF-013-01 | Bước 1 — Thay số lượng hoặc bỏ món: Kiểm tra giỏ chưa khóa, lưu thay đổi và tính lại tổng tạm. Xóa món không dùng quantity âm. |
| AF-013-02 | Bước 1 — Thêm dòng vào đơn đã có nhưng chưa khóa: Xác minh quyền đối với order_id, kiểm tra món/số lượng và dùng giá từ Restaurant để tính tổng tạm; việc thêm dòng không thay thế xác nhận giá/tồn tại checkout. |
| EF-013-01 | Bước 2 — Số lượng < 1, món không hợp lệ hoặc giỏ đã khóa: Không thêm/sửa; yêu cầu chọn lại hoặc tạo checkout mới. |
| EF-013-02 | Bước 2 — Không có quyền với giỏ/phiên: Không tiết lộ hay thay dữ liệu của người khác. |
| BR-004 | Sở hữu giỏ: Không tin user_id/order_id do client gửi để cấp quyền. |
| BR-005 | Giá đáng tin cậy: Giá do client gửi không là giá thanh toán có thẩm quyền. |
| BR-007 | Khóa thay đổi số tiền: Không đổi giỏ đang thanh toán. |
| Data — menu_item_id, quantity | Kiểu: ID, Integer; Bắt buộc: Có; Kiểm tra: quantity >= 1, món còn hợp lệ; Ý nghĩa: Dòng món. |
| Data — cart_id hoặc order_id | Kiểu: String ID; Bắt buộc: Theo giai đoạn; Kiểm tra: Đúng chủ thể, chưa khóa; Ý nghĩa: Định danh giỏ hoặc đơn chứa dòng món, phân biệt theo giai đoạn chuẩn bị và chốt đơn. |
| Data — unit_price, total_price | Kiểu: Decimal; Bắt buộc: Đầu ra; Kiểm tra: Giá lấy từ dữ liệu Restaurant hợp lệ, tổng dòng bằng đơn giá × số lượng, tổng tạm phản ánh các dòng; Ý nghĩa: Giá và tổng tạm, chưa thay thế quote thanh toán đã xác nhận. |
| Data — session_id | Kiểu: String ID; Bắt buộc: Khi tại bàn; Kiểm tra: Thuộc chi nhánh/phiên mở; Ý nghĩa: Liên kết giỏ với phiên phục vụ bàn. |
| AC-013-01 | Given: Giỏ chưa khóa, món hợp lệ; When: Thêm 2 phần; Then: Giỏ có đúng số lượng và tổng tạm phù hợp. |
| AC-013-02 | Given: Giỏ đang khóa thanh toán; When: Sửa số lượng; Then: Bị từ chối, quote/payment không thay đổi. |

## UC-014: Chốt đơn và báo giá

| Field | Description |
| --- | --- |
| Use Case ID | UC-014 |
| Use Case Name | Chốt đơn và báo giá |
| Module | Cart |
| Primary Actor | ACT-01, ACT-02 |
| Secondary Actor | ACT-08, ACT-10, ACT-12 |
| Description | Cart xác thực món, giá và phiên phục vụ với Restaurant, giữ nguyên liệu qua Inventory, áp dụng voucher tùy chọn qua Promotion và lập quote có phiên bản để người dùng xác nhận trước thanh toán. |
| Trigger | Người dùng chọn checkout. |
| Priority | High — đề xuất |
| Frequency | Mỗi lần chốt đơn hoặc làm lại checkout; lưu lượng TBD. |
| Preconditions | Giỏ có ít nhất một dòng hợp lệ, thuộc quyền thao tác; định mức có sẵn cho món cần nguyên liệu. |
| Postconditions | Thành công: đơn/quote có phiên bản, có hold nguyên liệu và hold voucher nếu dùng; chưa thu tiền/trừ tồn vật lý. Thất bại: không có đơn trả tiền hợp lệ và các hold đã tạo được giải phóng hoặc có tác vụ bù trừ theo dõi. |
| Related Use Cases | UC-013, UC-015, UC-027 (Include), UC-036 (Extend vào UC này), UC-029 |
| Business Rules | BR-005, BR-007, BR-008, BR-014, BR-020 |
| Main flow — 1 | Người dùng: Xác nhận giỏ, chi nhánh và thông tin phục vụ/giao nhận. |
| Main flow — 2 | Hệ thống: Yêu cầu Restaurant xác nhận chi nhánh, phiên bàn nếu có, món đang bán và giá hiện tại. |
| Main flow — 3 | Hệ thống: Thực hiện UC-027 để giữ đủ nguyên liệu cho các dòng món. |
| Main flow — 4 | Hệ thống: Lập quote phiên bản mới; điểm mở rộng áp dụng mã ở UC-036 trước khi chốt tổng. |
| Main flow — 5 | Người dùng: Xác nhận quote và tổng phải trả được hiển thị. |
| Main flow — 6 | Hệ thống: Lưu đơn và quote sẵn sàng thanh toán cùng các tham chiếu hold/thời hạn. |
| AF-014-01 | Bước 4 — Người dùng nhập mã: Thực hiện UC-036, giữ lượt hợp lệ và tính lại quote; không áp dụng mã vẫn hoàn thành checkout. |
| AF-014-02 | Bước 5 — Người dùng không chấp nhận giá hoặc quay lại giỏ: Không chốt quote trả tiền; yêu cầu giải phóng hold đã tạo. |
| EF-014-01 | Bước 2 — Món ngừng bán, phiên sai chi nhánh hoặc dữ liệu giá không xác thực: Chỉ rõ phần cần sửa, không tạo đơn có thể thanh toán. |
| EF-014-02 | Bước 3 — Thiếu nguyên liệu: Không giữ một phần ngoài chính sách; trả món thiếu để sửa giỏ. |
| EF-014-03 | Bước 4–6 — Lỗi sau khi tạo hold: Ghi nhận bù trừ giải phóng hold; retry có định danh, không báo hoàn tất giả. |
| BR-005 | Xác minh dữ liệu phục vụ: Dữ liệu Restaurant là nguồn có thẩm quyền. |
| BR-007 | Quote phiên bản: UC này chốt snapshot được người dùng xác nhận; khóa chống sửa phục vụ thu tiền được bảo đảm ở UC-029. Thuế/tiền tệ/làm tròn TBD (OI-005); thời điểm khóa chính xác còn OI-007. |
| BR-008 | Giữ tồn trước trả tiền: Không trừ tồn vật lý trong checkout. |
| BR-014 | Mã là tùy chọn: Mã không hợp lệ được bỏ hoặc hủy checkout theo lựa chọn người dùng. |
| BR-020 | Giao tiếp service: Không đọc cơ sở dữ liệu Restaurant/Inventory trực tiếp; xác thực và giữ chỗ qua giao diện service. |
| Data — user_id, restaurant_id, lines | Kiểu: ID, List; Bắt buộc: Có; Kiểm tra: Xác minh danh tính/nhà hàng, ít nhất một dòng; Ý nghĩa: Chủ đơn, nơi phục vụ và các dòng dùng để báo giá, tính nhu cầu nguyên liệu. |
| Data — delivery_address, notes | Kiểu: String; Bắt buộc: Không, loại đơn phải có địa chỉ còn TBD; Kiểm tra: Theo loại phục vụ/giao nhận được duyệt; Ý nghĩa: Thông tin phục vụ. |
| Data — quote_id, version, currency, totals | Kiểu: ID, Integer, Code, Decimal; Bắt buộc: Đầu ra; Kiểm tra: Nhất quán phiên bản, công thức thuế/làm tròn TBD; Ý nghĩa: Snapshot phải trả. |
| Data — stock_hold_id, expires_at | Kiểu: ID, Timestamp; Bắt buộc: Đầu ra; Kiểm tra: Hold hợp lệ; Ý nghĩa: Tham chiếu giữ tồn và thời hạn. |
| Data — total_amount | Kiểu: Decimal; Bắt buộc: Có; Kiểm tra: Tổng do Cart tính từ giá xác thực và quote hiện hành, quy tắc không âm cần phê duyệt tại OI-017; Ý nghĩa: Tổng phải trả, không lấy số tiền client gửi làm giá trị có thẩm quyền. |
| AC-014-01 | Given: Giỏ hợp lệ và đủ tồn; When: Checkout không mã; Then: Có quote phiên bản và hold đúng lượng; tồn vật lý chưa giảm. |
| AC-014-02 | Given: Client gửi tổng thấp hơn giá thật; When: Checkout; Then: Không chấp nhận số tiền client làm tổng chuẩn. |
| AC-014-03 | Given: Đã giữ tồn nhưng lưu quote thất bại; When: Xử lý lỗi; Then: Có giải phóng hoặc tác vụ bù trừ truy vết được, không để hold vô chủ không theo dõi. |

## UC-015: Chỉnh sửa đơn chưa khóa

| Field | Description |
| --- | --- |
| Use Case ID | UC-015 |
| Use Case Name | Chỉnh sửa đơn chưa khóa |
| Module | Cart |
| Primary Actor | ACT-01, ACT-02 |
| Secondary Actor | ACT-08, ACT-10, ACT-12 |
| Description | Người dùng sửa món/số lượng sau khi chốt đơn nhưng trước khi khóa thanh toán; Cart báo giá lại và phối hợp thay thế hold để quote cũ không còn được dùng trả tiền. Sửa giỏ trước checkout thuộc UC-013. |
| Trigger | Người dùng muốn thay món/số lượng sau khi đã chốt nhưng chưa thanh toán. |
| Priority | Medium — đề xuất |
| Frequency | Khi có thay đổi trước trả tiền; lưu lượng TBD. |
| Preconditions | Có quyền với đơn; đơn chưa khóa, chưa có thanh toán chưa rõ kết quả; điều kiện trạng thái cụ thể TBD tại OI-006. |
| Postconditions | Có phiên bản quote/hold mới được xác nhận; quote cũ không thể dùng để trả tiền. Lỗi: không mất trạng thái nhất quán của đơn cũ hoặc có bù trừ rõ ràng. |
| Related Use Cases | UC-013, UC-014 (Include), UC-016 |
| Business Rules | BR-007, BR-009, BR-014 |
| Main flow — 1 | Người dùng: Chọn đơn và gửi thay đổi món/số lượng. |
| Main flow — 2 | Hệ thống: Kiểm tra quyền, trạng thái thanh toán và phiên bản hiện tại. |
| Main flow — 3 | Hệ thống: Vô hiệu hóa khả năng thanh toán quote cũ và xử lý hold cũ theo quy trình bù trừ được xác định. |
| Main flow — 4 | Hệ thống: Thực hiện UC-014 với nội dung mới; người dùng xác nhận quote mới. |
| Main flow — 5 | Hệ thống: Trả đơn cập nhật và trạng thái các hold. |
| AF-015-01 | Bước 4 — Mã cũ không còn đủ điều kiện: Cho bỏ mã hoặc hủy thay đổi; không tự giữ giá giảm cũ. |
| EF-015-01 | Bước 2 — Quote đã khóa hoặc phiên bản đã thay đổi: Từ chối và yêu cầu tải lại; không sửa amount của payment. |
| EF-015-02 | Bước 4 — Checkout lại thiếu tồn: Không tạo quote trả tiền sai; chính sách khôi phục đơn/hold cũ cần OI-008. |
| BR-007 | Sửa phải báo giá lại: Không cho tồn tại hai quote cùng hiệu lực thanh toán trái chính sách. |
| BR-009 | Payment chưa rõ kết quả: Không giải phóng hold khi payment chưa được kết luận. |
| BR-014 | Tái kiểm tra ưu đãi: Điều kiện voucher xét theo nội dung mới. |
| Data — order_id, expected_version | Kiểu: ID, Integer; Bắt buộc: Có; Kiểm tra: Đúng phiên bản chưa khóa; Ý nghĩa: Kiểm soát sửa đồng thời. |
| Data — changed_lines | Kiểu: List; Bắt buộc: Có; Kiểm tra: quantity >= 1, món hợp lệ; Ý nghĩa: Nội dung mới, quy tắc xóa toàn bộ TBD. |
| AC-015-01 | Given: Đơn chưa khóa và phiên bản đúng; When: Sửa số lượng; Then: Phải xác nhận quote mới, quote cũ không trả tiền được. |
| AC-015-02 | Given: Payment đang pending chưa rõ kết quả; When: Sửa đơn; Then: Bị từ chối, không giải phóng giữ chỗ. |

## UC-016: Hủy đơn chưa thanh toán

| Field | Description |
| --- | --- |
| Use Case ID | UC-016 |
| Use Case Name | Hủy đơn chưa thanh toán |
| Module | Cart |
| Primary Actor | ACT-01, ACT-02 |
| Secondary Actor | ACT-10, ACT-12, ACT-11 |
| Description | Hủy đơn chưa trả tiền sau khi kiểm tra quyền và kết quả thanh toán đáng tin cậy, vô hiệu quote và giải phóng các hold chưa tiêu thụ bằng yêu cầu có định danh; theo dõi bù trừ nếu chưa giải phóng xong. |
| Trigger | Người dùng yêu cầu bỏ đơn. |
| Priority | High — đề xuất |
| Frequency | Theo nhu cầu; lưu lượng TBD. |
| Preconditions | Đơn thuộc quyền thao tác, chưa thanh toán thành công; không có kết quả thanh toán chưa được giải quyết. |
| Postconditions | Đơn hủy và không còn quote thanh toán hợp lệ; giải phóng các hold chưa tiêu thụ hoặc ghi bù trừ đang chờ. Không tự hoàn tiền/trả kho sau đã tiêu thụ. |
| Related Use Cases | UC-028, UC-037, UC-034 |
| Business Rules | BR-009, BR-010, BR-016 |
| Main flow — 1 | Người dùng: Gửi yêu cầu hủy đơn. |
| Main flow — 2 | Hệ thống: Kiểm tra quyền và trạng thái payment đáng tin cậy. |
| Main flow — 3 | Hệ thống: Đánh dấu hủy, vô hiệu quote và yêu cầu release các hold chưa tiêu thụ. |
| Main flow — 4 | Hệ thống: Trả kết quả hủy và tình trạng bù trừ nếu chưa hoàn tất. |
| AF-016-01 | Bước 2 — Đơn đã hủy: Trả trạng thái hiện tại; không release lặp gây cộng tồn. |
| EF-016-01 | Bước 2 — Payment thành công hoặc đang không rõ kết quả: Không hủy theo luồng này; hướng tra cứu/đối soát hoặc hoàn tiền theo quyền. |
| EF-016-02 | Bước 3 — Service giữ chỗ tạm lỗi: Lưu tác vụ bù trừ để retry; không báo mọi tài nguyên đã release. |
| BR-009 | Bảo vệ thanh toán đang chờ: Timeout không chứng minh thanh toán thất bại. |
| BR-010 | Idempotency: Hủy/release lặp không làm tăng tồn hoặc lượt voucher. |
| BR-016 | Hủy khác hoàn tiền: Đơn đã trả tiền không dùng trạng thái cancelled thay cho refund. |
| Data — order_id, request_id | Kiểu: ID; Bắt buộc: Có; Kiểm tra: Đúng chủ thể, request ổn định khi retry; Ý nghĩa: Đơn và định danh hủy. |
| Data — reason | Kiểu: String; Bắt buộc: TBD; Kiểm tra: Quy tắc bắt buộc lý do chưa xác nhận; Ý nghĩa: Dấu vết hủy. |
| AC-016-01 | Given: Đơn chưa thu tiền có hold; When: Hủy hợp lệ; Then: Không thể thanh toán quote đó; hold được release đúng một lần. |
| AC-016-02 | Given: Payment chưa rõ kết quả; When: Yêu cầu hủy; Then: Không tự release hold hay tuyên bố thất bại. |

## UC-017: Theo dõi đơn hàng

| Field | Description |
| --- | --- |
| Use Case ID | UC-017 |
| Use Case Name | Theo dõi đơn hàng |
| Module | Cart |
| Primary Actor | ACT-01, ACT-02 |
| Secondary Actor | ACT-11, ACT-10, ACT-14 |
| Description | Người dùng xem danh sách, chi tiết và dòng món của đơn trong phạm vi quyền. Cart đồng bộ kết quả payment/stock bằng sự kiện có định danh, thể hiện riêng tiến độ phục vụ và chỉ xác nhận đơn khi đủ điều kiện thanh toán, tiêu thụ tồn. |
| Trigger | Người dùng mở lịch sử/chi tiết đơn. |
| Priority | High — đề xuất |
| Frequency | Trong và sau xử lý đơn; lưu lượng TBD. |
| Preconditions | Có phiên/quyền xem đơn; đơn tồn tại khi xem chi tiết. |
| Postconditions | Trả đơn trong phạm vi quyền và trạng thái cập nhật đã xác thực; thao tác đọc không đổi đơn. |
| Related Use Cases | UC-014, UC-018, UC-028, UC-032 |
| Business Rules | BR-004, BR-010, BR-011 |
| Main flow — 1 | Người dùng: Yêu cầu danh sách đơn hoặc một đơn cụ thể. |
| Main flow — 2 | Hệ thống: Kiểm tra quyền xem và lọc phạm vi dữ liệu. |
| Main flow — 3 | Hệ thống: Trả món, tổng và trạng thái xử lý/thanh toán đã biết. |
| Main flow — 4 | Người dùng: Theo dõi hoặc làm mới để xem tiến độ. |
| AF-017-01 | Bước 3 — Sự kiện payment/stock vừa tới: Consumer ghi từng kết quả có dedup; chỉ hiện confirmed khi đủ payment success và stock consumed. Đây là xử lý nền hỗ trợ, không là Include của thao tác xem. |
| AF-017-02 | Bước 3 — Chưa có đơn: Trả danh sách rỗng. |
| EF-017-01 | Bước 2 — Không tồn tại hoặc ngoài phạm vi quyền: Trả kết quả không tìm thấy/không được phép theo chính sách không tiết lộ dữ liệu. |
| EF-017-02 | Bước 3 — Mới nhận một phần kết quả: Hiện trạng thái đang xử lý, không suy diễn đã confirmed. |
| BR-004 | Không lộ đơn người khác: Danh sách toàn bộ không mặc định dành cho mọi tài khoản. |
| BR-010 | Event lặp/đảo thứ tự: Không lùi trạng thái hoặc ghi tác động nhiều lần. |
| BR-011 | Xác nhận đơn có hai điều kiện: Phân biệt trạng thái fulfillment với payment/stock. |
| Data — order_id, user_id | Kiểu: String ID; Bắt buộc: Theo truy vấn; Kiểm tra: user_id lấy từ quyền/phiên; Ý nghĩa: Khóa tra cứu. |
| Data — status | Kiểu: Mã trạng thái; Bắt buộc: Đầu ra; Kiểm tra: Chuyển trạng thái theo hợp đồng được duyệt tại OI-006; Ý nghĩa: Tiến độ đơn gồm pending, confirmed, preparing, ready, delivered, cancelled; phân biệt kết quả thanh toán thất bại và hết hạn theo hợp đồng, không suy từ tiến độ phục vụ. |
| Data — payment_state, stock_state | Kiểu: Mã trạng thái; Bắt buộc: Đầu ra; Kiểm tra: Chỉ từ kết quả đáng tin cậy, hợp đồng trạng thái tại OI-006; Ý nghĩa: Kết quả thanh toán và tồn riêng biệt để xác định điều kiện xác nhận đơn. |
| AC-017-01 | Given: Khách A có đơn riêng; When: Xem lịch sử; Then: Không nhận đơn khách B. |
| AC-017-02 | Given: Payment thành công nhưng stock chưa xác nhận; When: Xem đơn; Then: Không hiển thị confirmed sớm. |
| AC-017-03 | Given: Hai sự kiện đến ngược thứ tự và lặp; When: Consumer cập nhật rồi người dùng xem; Then: Chỉ một kết quả xác nhận nhất quán, không tác động lặp. |

## UC-018: Xử lý công việc bếp

| Field | Description |
| --- | --- |
| Use Case ID | UC-018 |
| Use Case Name | Xử lý công việc bếp |
| Module | Cart |
| Primary Actor | ACT-06 |
| Secondary Actor | ACT-02, ACT-10 |
| Description | Nhân viên bếp nhận đơn đủ điều kiện, cập nhật tiến độ chế biến và món sẵn sàng qua các chuyển trạng thái được duyệt. Việc lấy nguyên liệu phải đối chiếu lượng đã tiêu thụ để không trừ kho lần hai; phân vai bếp cần phê duyệt tại OI-016. |
| Trigger | Có đơn cần chuẩn bị hoặc nhân viên cập nhật tiến độ. |
| Priority | High — đề xuất |
| Frequency | Mỗi đơn phục vụ; lưu lượng TBD. |
| Preconditions | Nhân viên có quyền ORDER_PROCESS phù hợp; đơn đủ điều kiện xử lý theo chính sách đã duyệt. |
| Postconditions | Trạng thái chế biến thay đổi hợp lệ và truy vết được; không thay payment hoặc trừ kho thêm ngoài nghiệp vụ được duyệt. |
| Related Use Cases | UC-017, UC-023 |
| Business Rules | BR-004, BR-011, BR-012 |
| Main flow — 1 | Nhân viên bếp: Xem và chọn đơn cần chuẩn bị. |
| Main flow — 2 | Hệ thống: Kiểm tra quyền, phiên bản và trạng thái đủ điều kiện. |
| Main flow — 3 | Nhân viên bếp: Nhận chế biến và cập nhật khi món sẵn sàng. |
| Main flow — 4 | Hệ thống: Lưu chuyển trạng thái hợp lệ, thông báo tiến độ cho người phục vụ. |
| AF-018-01 | Bước 3 — Cần ghi nhận lấy nguyên liệu: Thực hiện UC-023 theo phân quyền; không mặc định trừ tồn lần hai sau stock consumed. |
| AF-018-02 | Bước 3 — Nhân viên giao món xác nhận hoàn tất: Cập nhật delivered nếu điều kiện được duyệt; xác nhận giao món không đồng nghĩa với quy trình tích hợp giao vận bên thứ ba. |
| EF-018-01 | Bước 2 — Chuyển trạng thái trái phép hoặc đơn đã hủy: Từ chối cập nhật, giữ nguyên tiến độ và không phát sinh xuất kho. |
| BR-004 | Quyền xử lý đơn: ORDER_PROCESS không thay PAYMENT_MAN. |
| BR-011 | State machine cần duyệt: Đề xuất confirmed → preparing → ready → delivered; điều kiện và chuyển trạng thái hợp lệ phải được duyệt tại OI-006. |
| BR-012 | Không trừ kho hai lần: Lấy nguyên liệu vật lý phải đối chiếu ledger/consumption. |
| Data — order_id, status | Kiểu: ID, Mã trạng thái; Bắt buộc: Có; Kiểm tra: Trạng thái và chuyển trạng thái hợp lệ theo hợp đồng; Ý nghĩa: Đơn và tiến độ chế biến/phục vụ được yêu cầu cập nhật. |
| Data — actor_id, expected_version | Kiểu: ID, Integer; Bắt buộc: Có; Kiểm tra: Từ phiên và phiên bản hiện tại; Ý nghĩa: Audit và chống cập nhật mất dữ liệu. |
| AC-018-01 | Given: Đơn được phép chế biến và nhân viên có quyền; When: Đánh dấu preparing rồi ready; Then: Tiến độ được lưu và truy vết. |
| AC-018-02 | Given: Đơn cancelled; When: Yêu cầu chuyển preparing; Then: Bị từ chối, không phát sinh xuất kho. |
