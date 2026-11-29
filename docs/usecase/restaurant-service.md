# Đặc tả Use Case — Restaurant Service

[Tổng quan](../USE_CASE.md) · [Chỉ mục](README.md)

**Sơ đồ trạng thái:** [Vòng đời món thực đơn](../diagrams/07-architecture/state-machines/menu-item-state.puml)

![Vòng đời món thực đơn](../public/07-architecture/state-machines/menu-item-state.png)

Phạm vi: `UC-007`–`UC-012`, `UC-042`, `UC-044`. Mỗi UC dùng bảng 14 trường (`Trường thông tin | Nội dung chi tiết`). Tài liệu tổng quan định nghĩa ACT, SYS và BR. Order sở hữu đơn/quote; Restaurant sở hữu chi nhánh, thực đơn/SOP, bàn/khu vực bàn, phiên bàn, yêu cầu phục vụ tại bàn và đánh giá khách hàng.

## UC-007: Xem thực đơn

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-007 |
| Use Case Name | Xem thực đơn |
| Version / Status | v3.0 — Đã chốt |
| Priority | Cao |
| Primary Actor | ACT-01 (Khách hàng), ACT-02 (Nhân viên phục vụ) |
| Secondary Actors | SYS-02 (Restaurant Service) |
| Brief Description | Người dùng xem danh sách chi nhánh, danh mục và món công bố (tên, mô tả, ảnh `image_url`, nhãn nổi bật `badge`, phân khu bếp `station`, modifiers, giá và trạng thái bán) mà không cần đăng nhập. |
| Trigger | Người dùng mở thực đơn công khai hoặc quét mã QR tại bàn. |
| Preconditions | Dữ liệu nhà hàng, chi nhánh và thực đơn công bố đang hoạt động. |
| Postconditions (Success) | Hiển thị đúng danh mục, món, giá, modifiers và trạng thái bán theo chi nhánh; thao tác đọc không tạo đơn hay giữ tồn. |
| Basic Flow | 1. Người dùng yêu cầu danh sách chi nhánh và thực đơn theo `branch_id`.<br>2. Hệ thống truy vấn danh mục, món công bố (gồm `price`, `is_available`, `station`, `badge`, `image_url`, `modifiers`) và trả kết quả.<br>3. Người dùng chọn một món để xem chi tiết tùy chọn phần ăn/độ cay.<br>4. Hệ thống trả chi tiết món và danh sách `menu_item_modifiers`. |
| Alternative Flows | 2a — Chi nhánh chưa có món công bố: hệ thống trả danh sách rỗng, không báo lỗi. |
| Exception Flows | 4a — Định danh chi nhánh hoặc món không tồn tại: hệ thống trả `404 Not Found`. |
| Business Rules (BR) | BR-005 |

![UC-007 Hoạt động](../public/05-activities/02-restaurant-service/uc-007-view-menu.png)

![UC-007 Trình tự](../public/06-sequences/02-restaurant-service/uc-007-view-menu.png)

## UC-008: Quản lý chi nhánh *(Mở rộng sau)*

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-008 |
| Use Case Name | Quản lý chi nhánh (Mở rộng đa chi nhánh) |
| Version / Status | v3.0 — Extended (Add-on) |
| Priority | Thấp (Mở rộng tương lai) |
| Primary Actor | ACT-05 (Quản trị Hệ thống) |
| Secondary Actors | SYS-02 (Restaurant Service) |
| Brief Description | Module mở rộng ở mức cơ bản để phục vụ phát triển mô hình chuỗi nhiều chi nhánh về sau (tạo, tra cứu, bật/tắt chi nhánh). Hiện tại hệ thống vận hành tập trung trên **1 nhà hàng đơn lẻ** mặc định. |
| Trigger | Quản trị Hệ thống khai báo hoặc điều chỉnh điểm phục vụ chi nhánh. |
| Preconditions | Quản trị Hệ thống đã đăng nhập và có quyền `MENU_MANAGE`. |
| Postconditions (Success) | Thông tin chi nhánh hợp lệ được lưu kèm dấu vết audit; không tự thay đổi dữ liệu tồn kho hay đơn tại service khác. |
| Basic Flow | 1. Quản trị Hệ thống nhập tên, địa chỉ, số điện thoại liên hệ và trạng thái phục vụ chi nhánh.<br>2. Hệ thống kiểm tra quyền `MENU_MANAGE` và tính hợp lệ dữ liệu.<br>3. Hệ thống lưu chi nhánh và trả mã định danh cùng thông tin cập nhật. |
| Alternative Flows | 1a — Sửa thông tin hoặc bật/tắt trạng thái chi nhánh (`PATCH /api/v1/branches/{branchId}`): hệ thống kiểm tra phiên bàn đang mở trước khi tạm ngưng chi nhánh. |
| Exception Flows | 2a — Thiếu quyền `MENU_MANAGE`, tên rỗng hoặc chi nhánh còn phiên đang mở khi tắt phục vụ: trả `403`/`400`/`409`. |
| Business Rules (BR) | BR-004, BR-005, BR-017, BR-018 |

![UC-008 Hoạt động](../public/05-activities/02-restaurant-service/uc-008-manage-branches.png)

![UC-008 Trình tự](../public/06-sequences/02-restaurant-service/uc-008-manage-branches.png)

## UC-009: Quản lý thực đơn

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-009 |
| Use Case Name | Quản lý thực đơn |
| Version / Status | v3.0 — Đã chốt |
| Priority | Cao |
| Primary Actor | ACT-05 (Quản trị Hệ thống) |
| Secondary Actors | ACT-03 (Quản lý), SYS-02 (Restaurant Service) |
| Brief Description | Quản trị Hệ thống thêm/sửa/xóa mềm món ăn, danh mục, giá, modifiers, ảnh `image_url`, nhãn nổi bật (`HOT`/`NEW`/`BEST_SELLER`), phân khu bếp (`HOT_POT`/`COLD_PREP`/`BAR`) và các bước chế biến SOP (`recipe_steps`); Quản lý chỉ được bật/tắt trạng thái bán (`AVAILABLE` ↔ `UNAVAILABLE`). |
| Trigger | Quản trị Hệ thống cập nhật danh mục/món/SOP hoặc Quản lý bật/tắt trạng thái bán món. |
| Preconditions | Tài khoản có quyền `MENU_MANAGE` (`ACT-05`) hoặc quyền bật/tắt trạng thái bán chi nhánh (`ACT-03`); danh mục hợp lệ khi tạo món. |
| Postconditions (Success) | Món, phiên bản giá, modifiers và SOP được lưu; các báo giá đã khóa không bị sửa ngược. |
| Basic Flow | 1. Quản trị Hệ thống chọn danh mục, nhập tên, mô tả, giá, phân khu bếp (`station`), nhãn nổi bật (`badge`), `image_url`, modifiers và các bước SOP (`recipe_steps`).<br>2. Hệ thống kiểm tra quyền `MENU_MANAGE`, danh mục tồn tại và giá không âm.<br>3. Hệ thống lưu món với phiên bản mới và công bố trên thực đơn.<br>4. Quản trị Hệ thống đối chiếu lại thông tin món sau lưu. |
| Alternative Flows | 1a — Sửa món, giá, SOP hoặc xóa mềm (`PATCH`/`DELETE /api/v1/menu-items/{itemId}`): tăng `version`, bảo toàn snapshot báo giá đã khóa.<br>1b — Bật/tắt trạng thái bán nhanh: Quản lý (`ACT-03`) hoặc Quản trị Hệ thống chuyển đổi `is_available` cho chi nhánh tương ứng. |
| Exception Flows | 2a — Danh mục không tồn tại, giá âm, phân khu không hợp lệ hoặc Quản lý cố sửa giá/SOP: trả `400`/`403`/`404`. |
| Business Rules (BR) | BR-004, BR-005, BR-007, BR-017 |

![UC-009 Hoạt động](../public/05-activities/02-restaurant-service/uc-009-manage-menu.png)

![UC-009 Trình tự](../public/06-sequences/02-restaurant-service/uc-009-manage-menu.png)

## UC-010: Quản lý bàn và khu vực bàn

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-010 |
| Use Case Name | Quản lý bàn và khu vực bàn |
| Version / Status | v3.0 — Đã chốt |
| Priority | Trung bình |
| Primary Actor | ACT-02 (Nhân viên phục vụ) |
| Secondary Actors | ACT-05 (Quản trị Hệ thống), SYS-02 (Restaurant Service) |
| Brief Description | Xem sơ đồ bàn theo khu vực (`area_name`), khai báo/sửa/xóa bàn kèm sức chứa và mã QR, đổi tên đồng loạt khu vực bàn trong chi nhánh và quản lý đặt bàn trước (`RESERVED`). |
| Trigger | Nhân viên phục vụ hoặc Quản trị Hệ thống thao tác trên sơ đồ bàn và khu vực bàn. |
| Preconditions | Tài khoản có quyền `ORDER_CREATE` (Nhân viên phục vụ: xem sơ đồ bàn và cập nhật trạng thái đặt bàn/phục vụ) hoặc `MENU_MANAGE` (Quản trị Hệ thống: tạo/xóa bàn, sửa cấu trúc bàn/QR và đổi tên khu vực bàn) trong phạm vi chi nhánh được chọn. |
| Postconditions (Success) | Cấu hình bàn, khu vực bàn và trạng thái đặt trước được cập nhật nhất quán mà không làm mất liên kết phiên mở. |
| Basic Flow | 1. Nhân viên phục vụ chọn chi nhánh và yêu cầu danh sách bàn (`GET /api/v1/branches/{branchId}/tables`).<br>2. Hệ thống trả thông tin bàn, khu vực (`area_name`), sức chứa, mã QR, trạng thái (`AVAILABLE`/`OCCUPIED`/`RESERVED`/`OUT_OF_SERVICE`) và phiên đang mở.<br>3. Quản trị Hệ thống (quyền `MENU_MANAGE`) tạo, xóa hoặc cập nhật cấu trúc bàn (`POST/PATCH/DELETE /api/v1/tables`); Nhân viên phục vụ (quyền `ORDER_CREATE`) cập nhật trạng thái vận hành/đặt bàn (`PATCH /api/v1/tables/{tableId}`).<br>4. Hệ thống kiểm tra phân quyền RBAC, trùng số bàn trong chi nhánh, hợp lệ sức chứa và lưu cấu hình. |
| Alternative Flows | 2a — Chỉ xem sơ đồ bàn: kết thúc sau bước 2, không thay đổi dữ liệu.<br>3a — Đổi tên khu vực bàn (`PATCH /api/v1/branches/{branchId}/table-areas`): hệ thống cập nhật đồng loạt `area_name` cho các bàn thuộc khu vực cũ trong chi nhánh.<br>3b — Hủy đặt bàn trước: chuyển bàn từ `RESERVED` về `AVAILABLE` khi không có phiên mở. |
| Exception Flows | 4a — Trùng số bàn hoặc xóa/tắt bàn đang có phiên mở: hệ thống từ chối `409 Conflict`, giữ nguyên liên kết phiên/đơn. |
| Business Rules (BR) | BR-004, BR-006 |

![UC-010 Hoạt động](../public/05-activities/02-restaurant-service/uc-010-manage-tables.png)

![UC-010 Trình tự](../public/06-sequences/02-restaurant-service/uc-010-manage-tables.png)

## UC-011: Mở phiên phục vụ bàn

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-011 |
| Use Case Name | Mở phiên phục vụ bàn |
| Version / Status | v3.0 — Đã chốt |
| Priority | Cao |
| Primary Actor | ACT-02 (Nhân viên phục vụ) |
| Secondary Actors | SYS-03 (Order Service) |
| Brief Description | Nhân viên phục vụ mở phiên phục vụ tại bàn, cấp `qr_token` ẩn danh chống IDOR, khởi tạo bộ đếm đợt gọi món (`round_count = 0`) và bảo đảm tối đa một phiên hoạt động cho mỗi bàn. |
| Trigger | Nhận khách vào bàn cần phục vụ. |
| Preconditions | Bàn thuộc chi nhánh đang hoạt động và không ở trạng thái `OUT_OF_SERVICE`; Nhân viên phục vụ có quyền `ORDER_CREATE`. |
| Postconditions (Success) | Bàn chuyển `OCCUPIED`, có 1 phiên mở kèm `qr_token` hợp lệ để gọi món tại Order; chưa tự tạo đơn hay thanh toán. |
| Basic Flow | 1. Nhân viên phục vụ chọn bàn và gửi yêu cầu mở phiên (`POST /api/v1/table-sessions/open`).<br>2. Hệ thống kiểm tra quyền, trạng thái chi nhánh và xung đột phiên mở trên bàn.<br>3. Hệ thống tạo phiên mới, sinh `qr_token` duy nhất, đặt `round_count = 0` và chuyển bàn sang `OCCUPIED`.<br>4. Hệ thống trả mã phiên và mã QR đặt món cho bàn. |
| Alternative Flows | 2a — Bàn đang ở trạng thái `RESERVED`: hệ thống chuyển trực tiếp sang `OCCUPIED` và mở phiên.<br>2b — Bàn đã có phiên mở hợp lệ thuộc quyền: trả thông tin phiên hiện hành, không tạo phiên trùng. |
| Exception Flows | 2c — Chi nhánh đóng, bàn đang `OUT_OF_SERVICE` hoặc xung đột đồng thời: từ chối `409 Conflict`, trả trạng thái hiện tại. |
| Business Rules (BR) | BR-004, BR-006 |

![UC-011 Hoạt động](../public/05-activities/02-restaurant-service/uc-011-open-table-session.png)

![UC-011 Trình tự](../public/06-sequences/02-restaurant-service/uc-011-open-table-session.png)

## UC-012: Đóng phiên phục vụ bàn

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-012 |
| Use Case Name | Đóng phiên phục vụ bàn |
| Version / Status | v3.0 — Đã chốt |
| Priority | Cao |
| Primary Actor | ACT-02 (Nhân viên phục vụ) |
| Secondary Actors | SYS-03 (Order Service), SYS-05 (Payment Service) |
| Brief Description | Nhân viên phục vụ đóng phiên bàn khi toàn bộ đơn của phiên đã tất toán và bếp hoàn tất phục vụ (hoặc được kích hoạt mở rộng từ `UC-045` sau tất toán gộp). |
| Trigger | Nhân viên phục vụ kết thúc lượt khách hoặc hệ thống nhận yêu cầu tất toán kèm đóng phiên từ `UC-045`. |
| Preconditions | Phiên đang mở và tồn tại; người thao tác có quyền `ORDER_CREATE` hoặc `PAYMENT_MAN`. |
| Postconditions (Success) | Phiên chuyển trạng thái đóng, bàn trở về `AVAILABLE`, thu hồi hiệu lực `qr_token`; lịch sử đơn và thanh toán giữ nguyên. |
| Basic Flow | 1. Nhân viên phục vụ gửi yêu cầu đóng phiên (`POST /api/v1/table-sessions/close`).<br>2. Hệ thống truy vấn Order Service và Payment Service để xác minh không còn đơn chưa hoàn tất hoặc công nợ chưa thanh toán.<br>3. Hệ thống cập nhật thời điểm đóng phiên, vô hiệu `qr_token` và chuyển trạng thái bàn về `AVAILABLE`.<br>4. Hệ thống trả kết quả đóng phiên. |
| Alternative Flows | 1a — Phiên chưa có đơn nào được đặt: cho phép đóng phiên ngay và trả bàn về `AVAILABLE`. |
| Exception Flows | 2a — Còn đơn chưa thanh toán, đang `PAYMENT_PENDING` hoặc bếp chưa hoàn tất: từ chối `409 Conflict`, nêu rõ các đơn cần xử lý. |
| Business Rules (BR) | BR-006, BR-018, BR-023 |

![UC-012 Hoạt động](../public/05-activities/02-restaurant-service/uc-012-close-table-session.png)

![UC-012 Trình tự](../public/06-sequences/02-restaurant-service/uc-012-close-table-session.png)

## UC-042: Gửi và xem đánh giá khách hàng

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-042 |
| Use Case Name | Gửi và xem đánh giá khách hàng |
| Version / Status | v3.0 — Đã chốt |
| Priority | Trung bình |
| Primary Actor | ACT-01 (Khách hàng), ACT-03 (Quản lý), ACT-05 (Quản trị Hệ thống) |
| Secondary Actors | SYS-02 (Restaurant Service) |
| Brief Description | Khách hàng gửi đánh giá 1–5 sao theo chủ đề (`Món ăn`, `Phục vụ`, `Không gian`) gắn chi nhánh và số bàn tại `/api/v1/reviews`; Quản lý và Quản trị Hệ thống lọc và xem thống kê đánh giá theo chi nhánh. |
| Trigger | Khách hàng gửi biểu mẫu đánh giá sau khi dùng bữa hoặc Quản lý/Quản trị Hệ thống mở mục Đánh giá khách hàng trong Báo cáo. |
| Preconditions | Luồng gửi: chi nhánh hợp lệ và số sao nguyên từ 1 đến 5; luồng xem: tài khoản có quyền `REPORT_VIEW`. |
| Postconditions (Success) | Đánh giá lưu vào `customer_reviews` gắn `branch_id`, `table_number`, `topic` và `rating`; thống kê điểm trung bình được cập nhật chính xác. |
| Basic Flow | 1. Khách hàng chọn số sao (1–5), chọn chủ đề (`topic`), nhập nhận xét và gửi đánh giá (`POST /api/v1/reviews`).<br>2. Hệ thống kiểm tra chi nhánh tồn tại, `rating` thuộc đoạn `[1, 5]` và lưu bản ghi `customer_reviews`.<br>3. Quản lý hoặc Quản trị Hệ thống yêu cầu xem danh sách đánh giá theo chi nhánh và bộ lọc mức sao (`GET /api/v1/reviews?branch_id={branchId}&rating={star}`).<br>4. Hệ thống kiểm tra quyền `REPORT_VIEW` và trả danh sách đánh giá kèm điểm trung bình. |
| Alternative Flows | 1a — Khách hàng chỉ chấm sao và chọn chủ đề, để trống nhận xét: hệ thống chấp nhận lưu khi `rating` hợp lệ. |
| Exception Flows | 2a — Số sao ngoài khoảng 1–5 hoặc thiếu chi nhánh hợp lệ: trả `400 Bad Request`.<br>4a — Tài khoản thiếu quyền `REPORT_VIEW`: trả `403 Forbidden`. |
| Business Rules (BR) | BR-004, BR-005, BR-017 |

![UC-042 Hoạt động](../public/05-activities/02-restaurant-service/uc-042-customer-feedback.png)

![UC-042 Trình tự](../public/06-sequences/02-restaurant-service/uc-042-customer-feedback.png)

## UC-044: Tạo và xử lý yêu cầu phục vụ tại bàn

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-044 |
| Use Case Name | Tạo và xử lý yêu cầu phục vụ tại bàn |
| Version / Status | v3.0 — Đã chốt |
| Priority | Trung bình |
| Primary Actor | ACT-01 (Khách hàng), ACT-02 (Nhân viên phục vụ) |
| Secondary Actors | SYS-02 (Restaurant Service) |
| Brief Description | Khách hàng đang ngồi bàn gửi yêu cầu hỗ trợ nhanh từ phiên QR (ví dụ châm nước lẩu, thêm chén đũa, gọi thanh toán); Nhân viên phục vụ xem hàng đợi yêu cầu theo chi nhánh và xác nhận đã xử lý. |
| Trigger | Khách hàng bấm gọi phục vụ tại màn hình bàn QR hoặc Nhân viên phục vụ xử lý thông báo gọi bàn. |
| Preconditions | Luồng tạo: phiên bàn QR đang mở và hợp lệ; luồng xử lý: Nhân viên phục vụ có quyền `ORDER_CREATE` thuộc đúng chi nhánh. |
| Postconditions (Success) | Yêu cầu lưu vào `service_calls` gắn `branch_id` và `table_number`; khi xử lý xong, `resolved` chuyển `true` kèm dấu vết thời gian và người xử lý. |
| Basic Flow | 1. Khách hàng chọn loại yêu cầu phục vụ (`request_type`) và gửi yêu cầu theo `qr_token` (`POST /api/v1/service-calls`).<br>2. Hệ thống xác minh phiên bàn QR đang mở, lưu bản ghi `service_calls` (`resolved = false`) và trả xác nhận.<br>3. Nhân viên phục vụ truy vấn danh sách yêu cầu chưa xử lý của chi nhánh (`GET /api/v1/service-calls?branch_id={branchId}&resolved=false`).<br>4. Sau khi phục vụ tại bàn, Nhân viên phục vụ đánh dấu hoàn tất (`PATCH /api/v1/service-calls/{callId}/resolve`).<br>5. Hệ thống kiểm tra quyền `ORDER_CREATE`, cập nhật `resolved = true`, ghi `resolved_by` và `resolved_at`. |
| Alternative Flows | 4a — Yêu cầu đã được đánh dấu `resolved = true` trước đó: trả trạng thái hiện tại (idempotent). |
| Exception Flows | 2a — Phiên bàn QR không tồn tại, đã đóng hoặc loại yêu cầu rỗng: trả `400`/`404`.<br>5a — Nhân viên thiếu quyền `ORDER_CREATE` hoặc khác chi nhánh: trả `403 Forbidden`. |
| Business Rules (BR) | BR-004, BR-005, BR-006 |

![UC-044 Hoạt động](../public/05-activities/02-restaurant-service/uc-044-table-service-call.png)

![UC-044 Trình tự](../public/06-sequences/02-restaurant-service/uc-044-table-service-call.png)
