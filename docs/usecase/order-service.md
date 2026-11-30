# Đặc tả Use Case — Order Service

[Tổng quan](../USE_CASE.md) · [Chỉ mục](README.md)

**Sơ đồ trạng thái:** [Vòng đời phiên đơn hàng](../diagrams/07-architecture/state-machines/order-state.puml)

![Vòng đời phiên đơn hàng](../public/07-architecture/state-machines/order-state.png)

Phạm vi: `UC-012`–`UC-017` (đơn theo đợt, báo giá, tiến độ KDS theo phân khu). Mỗi UC dùng bảng 14 trường (`Trường thông tin | Nội dung chi tiết`). Tài liệu tổng quan định nghĩa ACT, SYS và BR.

Order sở hữu đơn và quote; Restaurant sở hữu món/giá/phiên bàn; Inventory sở hữu tồn/hold; Payment sở hữu giao dịch tiền; Promotion sở hữu điều kiện/lượt ưu đãi. Mỗi service chỉ truy cập DB riêng, trao đổi qua REST Client kế thừa `BaseClient` hoặc RabbitMQ.

## UC-012: Chuẩn bị đơn

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-012 |
| Use Case Name | Chuẩn bị đơn |
| Version / Status | v3.0 — Đã chốt |
| Priority | Cao |
| Primary Actor | ACT-01 (Khách hàng), ACT-02 (Nhân viên phục vụ) |
| Secondary Actors | SYS-02 (Restaurant Service), SYS-03 (Order Service) |
| Brief Description | Người dùng thêm, sửa số lượng, chọn tùy chọn món/ghi chú bếp hoặc bỏ món trong một đợt gọi món (`round_number`) thuộc phiên bàn; Order tính tổng tạm từ giá hợp lệ của Restaurant và tách biệt với báo giá khâu thanh toán. |
| Trigger | Người dùng chọn món để đặt tại bàn hoặc quầy POS. |
| Preconditions | Phiên bàn đang mở hoặc người dùng có quyền thao tác đơn; món đang mở bán. |
| Postconditions (Success) | Dòng đơn lưu kèm `round_number`, `station`, `modifier_name`, `quantity_factor` và ghi chú bếp; chưa khóa thanh toán và chưa giữ tồn. |
| Basic Flow | 1. Người dùng chọn món, tùy chọn món, số lượng và ghi chú cho phiên bàn.<br>2. Hệ thống kiểm tra quyền/phiên bàn, xác minh món và giá hiện hành qua Restaurant Service.<br>3. Hệ thống lưu dòng đơn theo đợt gọi món (`round_number`), tính tổng tạm.<br>4. Hệ thống trả chi tiết đơn hiện tại, thông báo giá và tồn sẽ được khóa tại bước thanh toán. |
| Alternative Flows | 1a — Sửa số lượng hoặc bỏ món (`PATCH /api/v1/orders/items/{itemId}` / `DELETE /api/v1/orders/items/{itemId}`) — kiểm tra đơn chưa khóa, cập nhật dòng và tính lại tổng tạm.<br>1b — Khách gọi thêm đợt mới trong cùng phiên bàn: hệ thống tăng `round_number` cho đợt gọi món mới. |
| Exception Flows | 2a — Số lượng `< 1`, món ngừng bán hoặc đơn đã khóa: từ chối `400`/`409`.<br>2b — Ngoài phạm vi phiên bàn hoặc thiếu quyền: trả `403`/`404`, không lộ dữ liệu người khác. |
| Business Rules (BR) | BR-004, BR-005, BR-007 |

![UC-012 Hoạt động](../public/05-activities/03-order-service/uc-012-prepare-order.png)

![UC-012 Trình tự](../public/06-sequences/03-order-service/uc-012-prepare-order.png)

## UC-013: Chốt báo giá

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-013 |
| Use Case Name | Chốt báo giá |
| Version / Status | v3.0 — Đã chốt |
| Priority | Cao |
| Primary Actor | ACT-01 (Khách hàng), ACT-02 (Nhân viên phục vụ) |
| Secondary Actors | SYS-02 (Restaurant Service), SYS-03 (Order Service), SYS-04 (Inventory Service), SYS-06 (Promotion Service) |
| Brief Description | Order xác thực món, giá và phiên bàn với Restaurant, giữ nguyên liệu theo BOM qua Inventory (`UC-026`), áp dụng voucher qua Promotion (`UC-034`) và lập bản chụp báo giá có phiên bản trước khi thanh toán. |
| Trigger | Người dùng chọn xác nhận đặt món / thanh toán. |
| Preconditions | Đơn có ít nhất 1 dòng hợp lệ thuộc quyền thao tác; định mức BOM sẵn có cho món định lượng. |
| Postconditions (Success) | Đơn và quote có phiên bản mới kèm tham chiếu hold nguyên liệu/voucher và TTL; chưa thu tiền và chưa trừ tồn vật lý. |
| Basic Flow | 1. Người dùng xác nhận đơn, chi nhánh và phiên bàn.<br>2. Order yêu cầu Restaurant xác nhận chi nhánh, phiên bàn mở, món đang bán và giá hiện tại.<br>3. Order gọi `UC-026` giữ nguyên liệu nguyên tử cho toàn bộ dòng món (có nhân hệ số `quantity_factor` của tùy chọn món).<br>4. Order lập quote phiên bản mới; hỗ trợ điểm mở rộng áp mã ưu đãi `UC-034` trước khi chốt tổng.<br>5. Người dùng xác nhận báo giá và số tiền phải trả.<br>6. Order lưu đơn/quote sẵn sàng thanh toán theo trình tự khóa: (1) Order chốt bản chụp → (2) Inventory giữ chỗ → (3) Payment khóa lần thử thu tiền. |
| Alternative Flows | 4a — Áp mã ưu đãi: thực hiện `UC-034`, giữ lượt voucher hợp lệ và tính lại tổng quote.<br>5a — Người dùng không chấp nhận giá mới và quay lại: không chốt quote thu tiền, yêu cầu giải phóng hold vừa tạo. |
| Exception Flows | 2a — Món ngừng bán, sai phiên bàn hoặc giá không xác thực: trả `409 Conflict` chỉ rõ dòng cần sửa.<br>3a — Thiếu nguyên liệu khả dụng: không giữ một phần; rollback và trả danh sách món thiếu. |
| Business Rules (BR) | BR-005, BR-007, BR-008, BR-014, BR-018 |

![UC-013 Hoạt động](../public/05-activities/03-order-service/uc-013-finalize-quote.png)

![UC-013 Trình tự](../public/06-sequences/03-order-service/uc-013-finalize-quote.png)

## UC-014: Sửa đơn chưa khóa

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-014 |
| Use Case Name | Sửa đơn chưa khóa |
| Version / Status | v3.0 — Đã chốt |
| Priority | Trung bình |
| Primary Actor | ACT-01 (Khách hàng), ACT-02 (Nhân viên phục vụ) |
| Secondary Actors | SYS-02 (Restaurant Service), SYS-03 (Order Service), SYS-04 (Inventory Service), SYS-06 (Promotion Service) |
| Brief Description | Người dùng chỉnh sửa món hoặc số lượng sau khi chốt báo giá nhưng trước khi khóa thanh toán; Order báo giá lại và thay thế hold theo trình tự giữ mới trước, giải phóng cũ sau. |
| Trigger | Người dùng yêu cầu chỉnh sửa đơn đã chốt báo giá nhưng chưa thu tiền. |
| Preconditions | Đơn thuộc quyền thao tác, chưa khóa thanh toán và không có giao dịch thanh toán chưa rõ kết quả. |
| Postconditions (Success) | Quote và hold phiên bản mới được xác nhận; quote cũ bị vô hiệu hóa để không dùng thu tiền. |
| Basic Flow | 1. Người dùng gửi nội dung thay đổi món/số lượng (`POST /api/v1/orders/{orderId}/requote`).<br>2. Order kiểm tra quyền, trạng thái thanh toán và phiên bản quote hiện tại.<br>3. Order vô hiệu hóa quote cũ, thực hiện `UC-013` để tạo quote và hold mới, sau đó giải phóng hold cũ và xác nhận sau khi cam kết.<br>4. Người dùng xác nhận báo giá mới.<br>5. Order trả đơn cập nhật kèm trạng thái hold mới. |
| Alternative Flows | 4a — Mã voucher cũ không còn đủ điều kiện sau khi đổi món: cho phép bỏ mã hoặc hủy sửa đổi, không giữ mức giảm cũ. |
| Exception Flows | 2a — Quote đã khóa thanh toán hoặc phiên bản xung đột: trả `409 Conflict`, yêu cầu tải lại.<br>3a — Thiếu tồn kho cho nội dung mới: giữ nguyên đơn hợp lệ cũ, không tạo quote sai. |
| Business Rules (BR) | BR-007, BR-009, BR-014 |

![UC-014 Hoạt động](../public/05-activities/03-order-service/uc-014-edit-unlocked-order.png)

![UC-014 Trình tự](../public/06-sequences/03-order-service/uc-014-edit-unlocked-order.png)

## UC-015: Hủy đơn

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-015 |
| Use Case Name | Hủy đơn |
| Version / Status | v3.0 — Đã chốt |
| Priority | Cao |
| Primary Actor | ACT-01 (Khách hàng), ACT-02 (Nhân viên phục vụ) |
| Secondary Actors | SYS-03 (Order Service), SYS-04 (Inventory Service), SYS-05 (Payment Service), SYS-06 (Promotion Service) |
| Brief Description | Hủy đơn chưa thanh toán sau khi xác minh quyền và trạng thái thanh toán đáng tin cậy, vô hiệu hóa quote và giải phóng hold chưa tiêu thụ bằng yêu cầu có định danh. |
| Trigger | Người dùng gửi yêu cầu hủy đơn (`POST /api/v1/orders/{orderId}/cancel`). |
| Preconditions | Đơn thuộc quyền thao tác, chưa thanh toán thành công và không có kết quả thanh toán `PAYMENT_PENDING`/`RECONCILING`. |
| Postconditions (Success) | Đơn chuyển `CANCELLED`, quote bị vô hiệu, hold chưa tiêu thụ được giải phóng hoặc ghi tác vụ bù trừ; không hỗ trợ hoàn tiền. |
| Basic Flow | 1. Người dùng gửi yêu cầu hủy đơn.<br>2. Order kiểm tra quyền và xác minh trạng thái thanh toán từ Payment Service.<br>3. Order đánh dấu `CANCELLED`, vô hiệu quote, phát sự kiện `OrderCancelled` / gửi yêu cầu giải phóng hold nguyên liệu và voucher chưa tiêu thụ.<br>4. Order trả kết quả hủy và trạng thái bù trừ. |
| Alternative Flows | 2a — Đơn đã ở trạng thái `CANCELLED`: trả trạng thái hiện tại, không gửi giải phóng lặp gây cộng tồn sai. |
| Exception Flows | 2b — Payment đã `SUCCEEDED` hoặc đang `PAYMENT_PENDING`/`RECONCILING`: từ chối `409 Conflict`, không hủy theo luồng này.<br>3a — Service giữ chỗ tạm gián đoạn: lưu outbox bù trừ để thử lại có kiểm soát. |
| Business Rules (BR) | BR-009, BR-010 |

![UC-015 Hoạt động](../public/05-activities/03-order-service/uc-015-cancel-unpaid-order.png)

![UC-015 Trình tự](../public/06-sequences/03-order-service/uc-015-cancel-unpaid-order.png)

## UC-016: Theo dõi đơn

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-016 |
| Use Case Name | Theo dõi đơn |
| Version / Status | v3.0 — Đã chốt |
| Priority | Cao |
| Primary Actor | ACT-01 (Khách hàng), ACT-02 (Nhân viên phục vụ) |
| Secondary Actors | SYS-03 (Order Service), SYS-04 (Inventory Service), SYS-05 (Payment Service), SYS-08 (Bộ trung chuyển thông điệp) |
| Brief Description | Người dùng xem danh sách, chi tiết đợt gọi món và tiến độ chế biến/thanh toán của đơn trong phạm vi quyền; Order đồng bộ sự kiện từ Payment và Inventory qua RabbitMQ và chỉ xác nhận `CONFIRMED` khi đủ cả hai nhánh. |
| Trigger | Người dùng mở màn hình đơn hàng hoặc làm mới tiến độ đơn. |
| Preconditions | Có phiên bàn QR hoặc tài khoản có quyền xem đơn; đơn tồn tại khi tra cứu chi tiết. |
| Postconditions (Success) | Trả danh sách hoặc chi tiết đơn chính xác trong phạm vi quyền; thao tác đọc không làm thay đổi trạng thái đơn. |
| Basic Flow | 1. Người dùng yêu cầu danh sách đơn theo bộ lọc (`user_id`, `session_id`, `status`) hoặc xem chi tiết một đơn.<br>2. Order kiểm tra quyền và lọc phạm vi dữ liệu hợp lệ.<br>3. Order trả danh sách món, `round_number`, tiến độ từng dòng `is_ready`, tổng tiền và trạng thái thanh toán/tồn kho.<br>4. Người dùng theo dõi tiến độ đến khi hoàn tất. |
| Alternative Flows | 3a — Nhận sự kiện `PaymentSucceeded` và `StockConsumed` qua RabbitMQ: bộ tiêu thụ ghi `processed_events` chống trùng và chỉ chuyển `CONFIRMED` khi đủ cả hai.<br>3b — Không có đơn khớp bộ lọc: trả danh sách rỗng. |
| Exception Flows | 2a — Đơn không tồn tại hoặc ngoài phạm vi quyền: trả `404`/`403`.<br>3c — Mới nhận một trong hai sự kiện: giữ trạng thái đang xử lý, không suy diễn `CONFIRMED`. |
| Business Rules (BR) | BR-004, BR-010, BR-011 |

![UC-016 Hoạt động](../public/05-activities/03-order-service/uc-016-track-order.png)

![UC-016 Trình tự](../public/06-sequences/03-order-service/uc-016-track-order.png)

## UC-017: Xử lý bếp (KDS)

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-017 |
| Use Case Name | Xử lý bếp (KDS) |
| Version / Status | v3.0 — Đã chốt |
| Priority | Cao |
| Primary Actor | ACT-06 (Bếp / KDS) |
| Secondary Actors | ACT-02 (Nhân viên phục vụ), SYS-03 (Order Service), SYS-04 (Inventory Service) |
| Brief Description | Bếp (KDS) xem đơn đã xác nhận (`CONFIRMED`) theo chi nhánh và phân khu (`HOT_POT`, `COLD_PREP`, `BAR`), đánh dấu hoàn thành từng dòng món (`is_ready`) hoặc hoàn tất toàn đơn sang `SERVED` (phát `OrderReady` cho Nhân viên phục vụ) và `COMPLETED`. |
| Trigger | Có đơn mới ở trạng thái `CONFIRMED` trên màn hình KDS hoặc Bếp cập nhật tiến độ món. |
| Preconditions | Tài khoản Bếp (KDS) có quyền `ORDER_PROCESS` trong chi nhánh tương ứng; đơn đã đạt `CONFIRMED`. |
| Postconditions (Success) | Trạng thái từng dòng món (`is_ready`) và trạng thái đơn (`CONFIRMED` → `SERVED` → `COMPLETED`) cập nhật chính xác mà không trừ kho lần hai. |
| Basic Flow | 1. Bếp (KDS) tải danh sách đơn đã xác nhận theo chi nhánh và bộ lọc phân khu `HOT_POT`/`COLD_PREP`/`BAR` (`GET /api/v1/orders/kitchen?branch_id={branchId}&station={station}`).<br>2. Bếp chế biến và đánh dấu hoàn thành từng dòng món (`PATCH /api/v1/orders/{orderId}/lines/{lineIndex}/ready`).<br>3. Khi toàn bộ dòng món đã xong hoặc Bếp chọn hoàn tất toàn đơn, hệ thống chuyển đơn sang `SERVED` (`POST /api/v1/orders/{orderId}/serve`) và phát sự kiện `OrderReady` tới Nhân viên phục vụ.<br>4. Nhân viên phục vụ bưng món lên bàn và xác nhận hoàn tất đơn (`POST /api/v1/orders/{orderId}/complete` → `COMPLETED`). |
| Alternative Flows | 2a — Bếp cần ghi nhận lấy nguyên liệu bổ sung: thực hiện `UC-022` theo phân quyền, không trừ tồn lần hai sau `StockConsumed`. |
| Exception Flows | 2b — Đơn chưa `CONFIRMED`, đã hủy hoặc chuyển trạng thái trái phép: từ chối `409 Conflict`, giữ nguyên tiến độ và không phát sinh xuất kho. |
| Business Rules (BR) | BR-004, BR-011, BR-012, BR-020 |

![UC-017 Hoạt động](../public/05-activities/03-order-service/uc-017-kitchen-workflow.png)

![UC-017 Trình tự](../public/06-sequences/03-order-service/uc-017-kitchen-workflow.png)
