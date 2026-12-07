# Kế hoạch kiểm thử — SOA_FINAL

## 1. Mục tiêu và phạm vi

Kế hoạch kiểm thử bảo đảm toàn bộ **44 Use Case (`UC-001`–`UC-044`)** và **51 yêu cầu chức năng (`FR-002`–`FR-052`)** có ca kiểm thử tương ứng ở mức đơn vị, API và tích hợp.

Nguyên tắc thiết kế kiểm thử:

- Mỗi service có ca kiểm thử đơn vị và kiểm thử tích hợp cho luồng nghiệp vụ của mình.
- Mỗi service được kiểm tra trong môi trường cô lập; không gộp dữ liệu hoặc trạng thái giữa các service.
- Truy vết FR/UC sang ca kiểm thử đầy đủ và nhất quán với tài liệu thiết kế.

## 2. Ma trận truy vết FR/UC → ca kiểm thử

| FR/UC | Ca kiểm thử | Loại | Kỳ vọng chính |
| --- | --- | --- | --- |
| FR-002 / UC-001 | TC-003 đăng nhập đúng | API | Cấp phiên cookie HttpOnly/Secure/SameSite kèm vai trò, bitmask 16-bit và chi nhánh (với nhân sự). |
| FR-002 / BR-002 | TC-004 đăng nhập sai | API | Không trả hash/token; trả thông báo lỗi chung an toàn. |
| FR-003 / UC-002 | TC-005 đăng xuất và refresh | API | Thu hồi phiên qua `revoked_at`; xoay vòng refresh vô hiệu phiên cũ. |
| FR-004 / UC-003 | TC-006 quản lý hồ sơ cá nhân | API | `GET /api/v1/users/me` trả hồ sơ; `PUT /api/v1/users/me` cho phép `CUSTOMER` cập nhật và trả `403` với nhân sự. |
| FR-005 / UC-004 | TC-007 quản trị và xóa mềm nhân sự | API | Quản trị HTTT tạo/sửa/khóa/xóa mềm có kiểm toán; chặn tự xóa và chặn xóa Quản trị HTTT cuối cùng. |
| FR-006 / UC-005 | TC-008 phân quyền RBAC 16-bit | API | Gán `role_name` & `role_bitmask` 16-bit hợp lệ; ghi lịch sử; có hiệu lực ngay trên phiên. |
| FR-007 / UC-006 | TC-009 xem thực đơn công khai | API | Trả chi nhánh và món công khai không cần đăng nhập; `image_key` được chuyển thành `image_url` phân phối qua Imgproxy cùng nhãn nổi bật, phân khu và tùy chọn món. |
| FR-008 / UC-007 | TC-010 quản lý chi nhánh | API | Chỉ Quản trị HTTT tạo/sửa/bật-tắt chi nhánh; kiểm tra ảnh hưởng phiên/đơn. |
| FR-009 / UC-008 | TC-011 quản lý món và SOP | API | HTTT quản lý món/giá/nhãn nổi bật/phân khu/SOP; upload/delete ảnh qua Media Service với `MENU_MANAGE`, lưu `image_key` và trả `image_url`; Quản lý chỉ bật/tắt trạng thái bán. |
| FR-010–FR-012 / UC-009–UC-011 | TC-012 vòng đời bàn, khu vực và phiên | Integration | Quản lý bàn, đổi tên khu vực, hủy đặt bàn `RESERVED`, mở/đóng/gộp/chuyển bàn, sinh `qr_token`; một phiên hoạt động/bàn. |
| FR-013 / UC-012 | TC-013 thêm/sửa/xóa dòng món | API | Ghi đúng `round_number`, tùy chọn món, ghi chú và tổng tạm; từ chối số lượng `< 1`. |
| FR-014 / UC-013 | TC-014 chốt báo giá | Integration | Bản chụp → giữ chỗ → phiên bản báo giá; chưa thu tiền và chưa trừ physical. |
| FR-015 / UC-014 | TC-015 báo giá lại | Integration | Tạo giữ chỗ mới trước khi giải phóng giữ chỗ cũ; xác nhận sau cam kết. |
| FR-016 / UC-015 | TC-016 hủy đơn | Integration | Vô hiệu báo giá; giải phóng giữ chỗ chưa tiêu thụ; không hủy khi tiền chưa rõ. |
| FR-017 / UC-016 | TC-017 theo dõi đơn | API | Trạng thái tiền/tồn nhất quán; không suy diễn `CONFIRMED` khi thiếu một nhánh. |
| FR-018 / UC-017 / BR-020 | TC-018 xử lý KDS theo phân khu | Integration | Lọc đơn theo `HOT_POT`/`COLD_PREP`/`BAR`, tick dòng `is_ready`, chuyển `SERVED` → `COMPLETED`; không trừ tồn lần hai. |
| FR-020–FR-023 / UC-018–UC-021 / BR-019 | TC-019 nhập liệu kho và kho mặc định | API | Tự gán kho mặc định (`is_default`), bắt buộc `primary_expiry_date` khi `physical > 0`, lưu `min_threshold`, BOM và phiếu nhập hợp lệ. |
| FR-024 / UC-022 | TC-020 xuất và lấy nguyên liệu | Integration | Có truy vết sổ cái; không trừ tồn hai lần sau khi tiêu thụ. |
| FR-025–FR-026 / UC-023–UC-024 / BR-019 | TC-021 kiểm kê, lịch sử và điều chỉnh | Integration | Kiểm kê lưu lịch sử biên bản; không tự đổi tồn trước duyệt; điều chỉnh có kiểm toán. |
| FR-027 / UC-025 / BR-013 | TC-022 tra cứu tồn và cảnh báo tồn thấp | API | Phân biệt physical, reserved, available và lọc chính xác mặt hàng có `available <= min_threshold`. |
| FR-028 / UC-026 / BR-019 | TC-023 giữ nguyên liệu nguyên tử | Integration | Giữ chỗ nguyên tử có khóa cạnh tranh, TTL và chống trùng. |
| FR-029 / UC-027 / BR-019 | TC-024 tiêu thụ và giải phóng giữ chỗ | Integration | Tiêu thụ giữ chỗ sau tiền rõ; giải phóng chỉ áp dụng với giữ chỗ chưa tiêu thụ. |
| FR-029 / BR-008 / BR-019 | TC-025 chốt sổ cuối ngày | Integration | Physical stock chỉ giảm khi Quản lý đối soát chốt sổ cuối ngày. |
| FR-030 / UC-028 | TC-026 khóa attempt thanh toán | Integration | Báo giá khóa, giữ chỗ bảo vệ sang `PAYMENT_PENDING`, idempotency key chống thu trùng. |
| FR-031 / FR-044 / BR-021 / UC-029 | TC-027 cổng thanh toán `sepay.vn` | Integration | Sinh VietQR, xác thực webhook `Apikey` từ chối mặc định (từ chối khi chưa cấu hình khóa hoặc sai tài khoản) và ghi bằng chứng. |
| FR-032 / UC-030 | TC-028 thu tiền mặt tại quầy | API | Nhân viên phục vụ có quyền `PAYMENT_MAN` xác nhận tiền mặt thực nhận; chặn xác nhận lặp. |
| FR-033 / UC-031 | TC-029 xác nhận kết quả thanh toán | Integration | Xác minh nguồn/chữ ký/số tiền; giữ `paid_at` ổn định; ghi outbox trong cùng giao dịch. |
| FR-042 / BR-009 | TC-030 tiền chưa rõ kết quả | Integration | Giữ `PAYMENT_PENDING` / `RECONCILING`; không hết hạn/giải phóng giữ chỗ; phát sự kiện đối soát. |
| FR-034 / UC-032 | TC-031 tra cứu giao dịch và biên nhận | API | Phân biệt `PENDING_CASH`/`PAYMENT_PENDING`/`FAILED`/`SUCCEEDED`; chỉ cấp biên nhận khi `SUCCEEDED`. |
| FR-035 / UC-033 | TC-032 quản lý chiến dịch và mã ưu đãi | API | Lưu cấu hình có phiên bản (`is_public`, `branch_id`, trần giảm giá); bảo toàn lịch sử tiêu thụ. |
| FR-036 / UC-034 | TC-033 áp mã ưu đãi | Integration | Kiểm tra điều kiện, tính mức giảm đúng; ngăn áp giảm giá hai lần. |
| FR-037 / UC-035 | TC-034 giữ và chốt lượt mã ưu đãi | Integration | Không vượt `usage_limit` dưới tải đồng thời; cộng dồn theo ưu tiên. |
| FR-038 / UC-036 | TC-035 báo cáo sử dụng ưu đãi | API | Phân biệt `HELD`/`CONSUMED`/`RELEASED` và tổng giảm giá theo kỳ. |
| FR-039 / BR-004 | TC-036 phân quyền RBAC 16-bit và phạm vi | API | Từ chối truy cập thiếu bit quyền hoặc sai chi nhánh (`403`/`404`), không lộ dữ liệu. |
| FR-040 / BR-011 | TC-037 điều kiện `CONFIRMED` | Integration | Đơn chỉ chuyển `CONFIRMED` khi có đủ `PaymentSucceeded` và `StockConsumed`. |
| FR-041 / BR-018 | TC-038 cô lập cơ sở dữ liệu riêng cho từng service | Kiến trúc | Không JOIN chéo; HTTP liên service đi qua `BaseClient`; sự kiện qua RabbitMQ. |
| FR-042 / BR-010 | TC-039 tính idempotent và outbox | Integration | Sự kiện lặp không tạo tác động kép; ghi loại bỏ trùng lặp và outbox cùng giao dịch; xác nhận sau khi cam kết. |
| FR-043 / BR-017 | TC-040 bảo toàn lịch sử và xóa mềm | API | Xóa mềm `is_deleted = true`; không xóa vật lý dữ liệu lịch sử; ghi kiểm toán đầy đủ. |
| FR-045 / UC-037 | TC-041 bảng giá NVL | API | HTTT (`INVENTORY_PRICE_WRITE`) sửa giá lưu `IngredientPriceHistory`; Quản lý chỉ đọc (`403` khi sửa). |
| FR-046 / UC-038 | TC-042 quy chuẩn hạn sử dụng, BTP và in tem nhiệt | API | HTTT (`SHELF_LIFE_CONFIG`) cấu hình `ShelfLifeRule`/`PrepTemplate`/`LabelTemplateConfig`; Bếp in tem tính đúng `min(primary, secondary)`. |
| FR-047 / UC-039 | TC-043 xuất hủy kho | Integration | Quản lý lập phiếu xuất hủy theo nhóm lý do, trừ `quantity_on_hand`, ghi `StockLedger` và chặn vượt `available`. |
| FR-048 / UC-040 | TC-044 báo cáo Doanh thu, Giá vốn và quỹ tiền tip | API | Tầng báo cáo (`REPORT_VIEW`) tính chính xác doanh thu thuần, mã ưu đãi, giá vốn BOM, lợi nhuận gộp và quỹ tiền tip tách biệt. |
| FR-049 / UC-041 | TC-045 đánh giá khách hàng | API | Khách gửi đánh giá 1–5 sao theo chủ đề qua `POST /api/v1/reviews`; Quản lý/HTTT lọc thống kê qua `GET /api/v1/reviews?branch_id={branchId}&rating={star}`. |
| FR-050 / UC-042 / BR-022 | TC-046 nhà cung cấp và vòng đời PO | Integration | Quản lý/HTTT (`SUPPLIER_MANAGE`) tạo NCC, lập PO (`PENDING`), kiểm đếm nhận hàng (`RECEIVED`) tăng tồn + sổ cái chống trùng, hoặc hủy PO (`CANCELLED`). |
| FR-051 / UC-043 | TC-047 yêu cầu phục vụ tại bàn | API | Khách hàng gửi yêu cầu từ phiên QR hợp lệ (`POST /api/v1/service-calls`); Nhân viên phục vụ tiếp nhận và đóng yêu cầu. |
| FR-052 / UC-044 / BR-023 | TC-048 thanh toán gộp phiên bàn và quỹ tiền tip | Integration | Gộp nhiều đợt đơn chưa thanh toán của phiên bàn bằng một `idempotency_key`, hạch toán `tip_amount` tách khỏi doanh thu và tùy chọn đóng phiên bàn. |
| FR-046 / UC-038 / BR-008 | TC-049 báo hủy và duyệt hủy lô hết hạn | Integration | Bếp báo hủy tem (`ACTIVE` → `PENDING_DISPOSAL`), Quản lý duyệt hủy (`DISPOSED`) trừ physical + ghi sổ cái; HTTT hủy tem in lỗi có kiểm toán. || FR-053 / UC-045 / BR-024 | TC-050 quản lý phân cấp kho MAIN/KITCHEN | API | Tạo 1 MAIN (is_default) + nhiều KITCHEN (parent=MAIN) mỗi chi nhánh; KITCHEN bắt buộc có parent MAIN cùng branch; MAIN không được có parent; chỉ MAIN được is_default; xóa mềm chặn khi MAIN có KITCHEN con hoặc kho đang dùng. |
| FR-054 / UC-046 / BR-025 | TC-051 chuyển kho MAIN→KITCHEN | Integration | Manager (INVENTORY_MAN) tạo phiếu chuyển DRAFT (source=MAIN, dest=KITCHEN, cùng branch, document_no duy nhất); duyệt/complete trừ source stock, cộng dest stock, ghi 2 StockLedger (TRANSFER_OUT/IN), kế thừa lot_no/supplier_ref/expiry_date từ source; chặn khi source stock không đủ. |
| FR-055 / UC-047 / BR-026 | TC-052 truy vết ngược Order → Lô → NCC | API | GET /api/v1/traceability/order/{order_id} trả chuỗi đầy đủ: Order → StockHold/Issue → StockLedger(HOLD_CONSUME/ISSUE) → StockTransferLine → StockReceiptLine (lot_no, supplier_ref, expiry_date) → StockReceipt (supplier_ref/PO) → Supplier. |
| FR-056 / UC-048 / BR-027 | TC-053 KDS chỉ lấy từ KITCHEN | Integration | StockIssue validate warehouse_id phải type KITCHEN; KDS (ORDER_PROCESS) không thể tạo StockIssue từ MAIN; StockReceipt validate warehouse_id phải type MAIN. |
## 2.1. Định nghĩa ca kiểm thử (TC)

Bảng dưới đây định nghĩa **48 ca kiểm thử (`TC-002`–`TC-049`)** được truy vết trong ma trận ở mục 2. Mỗi TC là một kịch bản kiểm thử cụ thể thực thi được độc lập.

| Mã TC | Tên ca kiểm thử | Loại | Mô tả ngắn |
| --- | --- | --- | --- |
| TC-002 | Trùng định danh | API | Từ chối email/SĐT trùng sau chuẩn hóa (`409 Conflict`). |
| TC-003 | Đăng nhập đúng | API | Cấp phiên cookie HttpOnly/Secure/SameSite có vai trò, bitmask 16-bit và chi nhánh. |
| TC-004 | Đăng nhập sai | API | Không trả hash/token; thông báo lỗi chung an toàn. |
| TC-005 | Đăng xuất và refresh | API | Thu hồi phiên qua `revoked_at`; xoay vòng refresh vô hiệu phiên cũ. |
| TC-006 | Quản lý hồ sơ cá nhân | API | Khách hàng xem/sửa qua `GET/PUT /api/v1/users/me`; nhân sự chỉ đọc (`403` khi sửa). |
| TC-007 | Quản trị và xóa mềm nhân sự | API | Tạo/sửa/khóa/xóa mềm có kiểm toán; chặn tự xóa và chặn xóa Quản trị HTTT cuối cùng. |
| TC-008 | Phân quyền RBAC 16-bit | API | Gán `role_name` & `role_bitmask` 16-bit; ghi lịch sử; có hiệu lực ngay lên phiên. |
| TC-009 | Xem thực đơn công khai | API | Trả chi nhánh/món công khai không cần đăng nhập; ảnh hiển thị qua `image_url` tạo từ `image_key`. |
| TC-010 | Quản lý chi nhánh | API | Chỉ Quản trị HTTT tạo/sửa/bật-tắt chi nhánh; kiểm tra ảnh hưởng phiên/đơn. |
| TC-011 | Quản lý món và SOP | API | HTTT quản lý món/giá/nhãn nổi bật/phân khu/SOP; upload/delete ảnh có kiểm tra định dạng, dung lượng và quyền `MENU_MANAGE`; Quản lý chỉ bật/tắt trạng thái bán. |
| TC-012 | Vòng đời bàn, khu vực và phiên | Integration | Quản lý bàn, đổi tên khu vực, hủy đặt bàn `RESERVED`, mở/đóng/gộp/chuyển bàn; một phiên hoạt động/bàn. |
| TC-013 | Thêm/sửa/xóa dòng món | API | Tổng tạm tính và `round_number` đúng; từ chối số lượng `< 1`. |
| TC-014 | Chốt báo giá | Integration | Bản chụp → giữ chỗ → phiên bản báo giá; không thu tiền. |
| TC-015 | Báo giá lại | Integration | Tạo giữ chỗ mới rồi giải phóng giữ chỗ cũ; xác nhận sau cam kết. |
| TC-016 | Hủy đơn | Integration | Vô hiệu báo giá; giải phóng giữ chỗ chưa tiêu thụ; không hủy khi tiền chưa rõ. |
| TC-017 | Theo dõi đơn | API | Trạng thái tiền/tồn nhất quán; không suy diễn `CONFIRMED`. |
| TC-018 | Xử lý KDS theo phân khu | Integration | Lọc theo `HOT_POT`/`COLD_PREP`/`BAR`, tick dòng `is_ready`, `SERVED` → `COMPLETED`; không trừ tồn lần hai. |
| TC-019 | Nhập liệu kho và kho mặc định | API | Tự gán kho mặc định (`is_default`), bắt buộc `primary_expiry_date` khi `physical > 0`, lưu `min_threshold`, BOM và lô hợp lệ. |
| TC-020 | Xuất và lấy nguyên liệu | Integration | Có truy vết sổ cái; không trừ tồn hai lần. |
| TC-021 | Kiểm kê, lịch sử và điều chỉnh | Integration | Kiểm kê lưu lịch sử biên bản; điều chỉnh cần duyệt và kiểm toán. |
| TC-022 | Tra cứu tồn và cảnh báo tồn thấp | API | Phân biệt physical, reserved, available và cảnh báo đúng khi `available <= min_threshold`. |
| TC-023 | Giữ nguyên liệu nguyên tử | Integration | Giữ chỗ nguyên tử có khóa hàng, TTL và chống trùng. |
| TC-024 | Tiêu thụ và giải phóng giữ chỗ | Integration | Tiêu thụ giữ chỗ sau tiền rõ; giải phóng chỉ giữ chỗ chưa tiêu thụ. |
| TC-025 | Chốt sổ cuối ngày | Integration | Physical chỉ giảm khi Quản lý đối soát chốt sổ cuối ngày. |
| TC-026 | Khóa attempt thanh toán | Integration | Báo giá khóa, giữ chỗ được bảo vệ, idempotency key có hiệu lực. |
| TC-027 | Cổng thanh toán `sepay.vn` | Integration | Sinh VietQR, xác thực webhook `Apikey` từ chối mặc định và đối chiếu `accountNumber`. |
| TC-028 | Thu tiền mặt tại quầy | API | Nhân viên phục vụ có quyền `PAYMENT_MAN` xác nhận tiền mặt; chặn xác nhận lặp. |
| TC-029 | Xác nhận kết quả thanh toán | Integration | Xác minh nguồn/chữ ký/số tiền; `paid_at` ổn định; ghi outbox. |
| TC-030 | Tiền chưa rõ kết quả | Integration | Giữ `PAYMENT_PENDING` / `RECONCILING`; không hết hạn/giải phóng giữ chỗ; phát đối soát. |
| TC-031 | Tra cứu giao dịch và biên nhận | API | Phân biệt trạng thái giao dịch; cấp biên nhận đúng điều kiện `SUCCEEDED`. |
| TC-032 | Quản lý chiến dịch và mã ưu đãi | API | Cấu hình có phiên bản (`is_public`, `branch_id`); bảo toàn lịch sử tiêu thụ. |
| TC-033 | Áp mã ưu đãi | Integration | Kiểm tra điều kiện; không áp giảm giá hai lần. |
| TC-034 | Giữ và chốt lượt mã ưu đãi | Integration | Không vượt hạn mức; cộng dồn theo ưu tiên. |
| TC-035 | Báo cáo sử dụng ưu đãi | API | Phân biệt `HELD`/`CONSUMED`/`RELEASED` theo kỳ. |
| TC-036 | Phân quyền RBAC 16-bit và phạm vi | API | Từ chối truy cập ngoài phạm vi; không tiết lộ dữ liệu. |
| TC-037 | Điều kiện `CONFIRMED` | Integration | Chỉ confirmed khi `PaymentSucceeded` và `StockConsumed`. |
| TC-038 | Cô lập cơ sở dữ liệu riêng cho từng service | Kiến trúc | Không JOIN chéo; HTTP qua `BaseClient`; sự kiện qua RabbitMQ. |
| TC-039 | Tính idempotent và outbox | Integration | Sự kiện lặp không tạo tác động kép; xác nhận sau khi cam kết. |
| TC-040 | Bảo toàn lịch sử và xóa mềm | API | Xóa mềm; không xóa phá hủy; kiểm toán đầy đủ. |
| TC-041 | Bảng giá NVL | API | HTTT sửa giá lưu `IngredientPriceHistory`; Quản lý chỉ đọc. |
| TC-042 | Quy chuẩn hạn sử dụng, BTP và in tem nhiệt | API | HTTT cấu hình quy chuẩn/BTP/mẫu tem; Bếp in tem tính đúng `effective_expiry_at`. |
| TC-043 | Xuất hủy kho | Integration | Quản lý lập phiếu xuất hủy trừ `quantity_on_hand`, ghi `StockLedger` và chặn vượt `available`. |
| TC-044 | Báo cáo Doanh thu, Giá vốn và quỹ tiền tip | API | Tính chính xác doanh thu thuần, mã ưu đãi, giá vốn BOM, lợi nhuận gộp và quỹ tiền tip. |
| TC-045 | Đánh giá khách hàng | API | Khách gửi đánh giá 1–5 sao qua `POST /api/v1/reviews`; Quản lý/HTTT xem thống kê qua `GET /api/v1/reviews?branch_id={branchId}&rating={star}`. |
| TC-046 | Nhà cung cấp và vòng đời PO | Integration | Tạo NCC, lập PO, nhận hàng kiểm đếm tăng tồn chống trùng hoặc hủy PO. |
| TC-047 | Yêu cầu phục vụ tại bàn | API | Khách gửi yêu cầu theo phiên QR; Nhân viên phục vụ tiếp nhận và đóng yêu cầu. |
| TC-048 | Thanh toán gộp phiên bàn và quỹ tiền tip | Integration | Gộp nhiều đơn chưa thanh toán của phiên bàn, tách `tip_amount` vào quỹ tiền tip và đóng phiên bàn tùy chọn. |
| TC-049 | Báo hủy và duyệt hủy lô hết hạn | Integration | Bếp báo hủy (`PENDING_DISPOSAL`), Quản lý duyệt hủy (`DISPOSED`) trừ physical; HTTT hủy tem lỗi. |
| TC-050 | Quản lý phân cấp kho MAIN/KITCHEN | API | Tạo 1 MAIN (is_default) + nhiều KITCHEN (parent=MAIN) mỗi chi nhánh; KITCHEN bắt buộc có parent MAIN cùng branch; MAIN không được có parent; chỉ MAIN được is_default; xóa mềm chặn khi MAIN có KITCHEN con hoặc kho đang dùng. |
| TC-051 | Chuyển kho MAIN→KITCHEN | Integration | Manager tạo phiếu DRAFT (source=MAIN, dest=KITCHEN, cùng branch, document_no duy nhất); duyệt/complete trừ source, cộng dest, ghi 2 StockLedger (TRANSFER_OUT/IN), kế thừa lot_no/supplier_ref/expiry_date; chặn khi source stock không đủ. |
| TC-052 | Truy vết ngược Order → Lô → NCC | API | GET /api/v1/traceability/order/{order_id} trả chuỗi đầy đủ: Order → StockHold/Issue → StockLedger(HOLD_CONSUME/ISSUE) → StockTransferLine → StockReceiptLine (lot_no, supplier_ref, expiry_date) → StockReceipt (supplier_ref/PO) → Supplier. |
| TC-053 | KDS chỉ lấy từ KITCHEN | Integration | StockIssue validate warehouse_id phải type KITCHEN; KDS (ORDER_PROCESS) không thể tạo StockIssue từ MAIN; StockReceipt validate warehouse_id phải type MAIN. |

## 3. Phân lớp kiểm thử

### 3.1. Kiểm thử đơn vị

- Kiểm tra dữ liệu đầu vào: chuẩn hóa email/SĐT, mật khẩu tối thiểu 8 ký tự, bắt buộc `primary_expiry_date` khi `physical > 0`, từ chối `tip_amount < 0` hoặc `min_threshold < 0`.
- Dịch vụ miền: tính tổng, giảm giá, `effective_expiry_at = min(primary, secondary)`, chuyển trạng thái hợp lệ/không hợp lệ (`SERVED`, `PENDING_CASH`, `RECONCILING`, `PENDING_DISPOSAL`, `RECEIVED`).
- Trợ giúp idempotency và RBAC Bitmask 16-bit: `(role_bitmask & required_bit) == required_bit`.
- Bọc client: timeout, lan truyền cookie/`X-Request-ID`, chuyển đổi lỗi thượng nguồn sang lỗi service hiện tại.
- Outbox/loại bỏ trùng lặp: ghi trong cùng giao dịch; bản ghi trùng bị bỏ qua.
- **Phát hành số liệu**: các phương thức kiểu của `MetricsBundle` phát đúng tên số liệu, nhãn và giá trị (kiểm thử đơn vị cho `record_order_confirmed`, `record_payment_succeeded`, `record_stock_consumed`, `record_voucher_consumed`, `set_payments_pending`, `set_stock_holds_active`, `observe_stock_hold_age`, `record_stock_reconciled`, `set_voucher_holds_active`, `record_outbox_retry`, `record_dlq_message`, `record_dedup_duplicate`, `record_stock_transfer_completed`, `record_stock_transfer_failed`, `observe_stock_transfer_duration`).
- **Thước đo tiến trình nền**: `EventWorker.gauge_loop` cập nhật `outbox_pending_total` bằng `COUNT(*)` từ DB mỗi khoảng.

### 3.2. Kiểm thử tích hợp

- Mỗi service với cơ sở dữ liệu riêng trong môi trường cô lập.
- PostgreSQL cho hành vi ràng buộc, khóa cạnh tranh (`SELECT ... FOR UPDATE`) và giao dịch.
- RabbitMQ thật hoặc mô phỏng có kiểm soát để kiểm tra phát lại và DLQ.
- Luồng liên service trọng yếu: `UC-013`, `UC-028`–`UC-031`, `UC-023`/`UC-027`, `UC-042`, `UC-044`, `UC-045`–`UC-048`.

### 3.3. Kiểm thử API / chức năng

- Luồng thành công theo **53 ca kiểm thử (`TC-002`–`TC-053`)** trong bảng truy vết.
- Trường hợp biên: số lượng âm, thiếu `primary_expiry_date`, mật khẩu < 8 ký tự, tự xóa HTTT cuối cùng, giữ chỗ hết hạn nhưng tiền chưa rõ, xuất hủy vượt tồn khả dụng, nhận hàng PO trùng lặp, webhook `sepay.vn` thiếu `Apikey` hoặc sai `accountNumber`, ảnh sai định dạng hoặc vượt 5MB, xóa ảnh thiếu `MENU_MANAGE`, tạo kho MAIN thứ 2 trên cùng chi nhánh (`409`), tạo KITCHEN không có parent MAIN (`400`), chuyển kho source không phải MAIN hoặc dest không phải KITCHEN (`400`), chuyển kho vượt source stock (`409`), truy vết order không tồn tại (`404`), StockIssue từ MAIN (`400`), StockReceipt vào KITCHEN (`400`).
- Luồng lỗi: `401`/`403`/`404`/`409`/`422` theo bao lỗi chuẩn hóa.
- Ủy quyền: vai trò, bitmask 16-bit, sở hữu và phạm vi chi nhánh theo [INTEGRATION_SECURITY.md](INTEGRATION_SECURITY.md).

### 3.4. Kiểm thử giám sát / quan sát

- Prometheus công bố `/metrics` cho 7 API service (6 nghiệp vụ + Media), 4 tiến trình nền, RabbitMQ → tổng 12 mục tiêu UP.
- Sau luồng demo: `orders_confirmed_total > 0`, `payments_succeeded_total > 0`, `stock_consumed_total > 0`, `voucher_consumed_total > 0`, `outbox_pending_total` phản ánh backlog thực tế, `stock_transfer_completed_total > 0`.
- Luồng lỗi: `payment_reconciliation_required_total`, `dlq_messages_total`, `dedup_duplicates_total`, `stock_transfer_failed_total` tăng đúng kỳ vọng.
- Nguồn dữ liệu Grafana UID `Prometheus` và bảng điều khiển UID `soa-final-overview` đã được thiết lập; các bảng điều khiển trong mục 4.3 của [DEPLOYMENT_MONITORING.md](DEPLOYMENT_MONITORING.md) có dữ liệu.
- Script `scripts/verify_e2e.py` xác minh 12 mục tiêu + mẫu số liệu + thiết lập Grafana.

### 3.5. Tải và thỏa thuận mức dịch vụ

| Kịch bản | Mục tiêu cơ sở | Số liệu quan sát |
| --- | --- | --- |
| 50–100 người dùng đồng thời trên Docker Compose local | Theo `NFR-001` | `http_request_duration_seconds` `p95 < 500ms`. |
| Khâu thanh toán cao điểm | Không vượt tồn | `stock_holds_active`, `dedup_duplicates_total`. |
| Thử lại thanh toán & webhook lặp | Không thu trùng | `payments_succeeded_total`, `outbox_pending_total`. |
| Truy cập công khai | Ổn định qua tunnel | Tỷ lệ lỗi qua Nginx/`ngrok`. |

## 4. Tiêu chí dừng và báo cáo

- Không báo đạt khi còn ca kiểm thử nào trong `TC-002`–`TC-049` chưa được kiểm chứng.
- Không báo đạt khi hành vi quan sát được khác kỳ vọng thiết kế đã chốt.
- Báo cáo nêu rõ phạm vi đã kiểm tra, kết quả từng service và giới hạn môi trường (khi có).

## 5. Liên kết

- [Tổng quan Use Case](USE_CASE.md)
- [Kiến trúc](ARCHITECTURE.md)
- [Tích hợp và bảo mật](INTEGRATION_SECURITY.md)
- [Triển khai và giám sát](DEPLOYMENT_MONITORING.md)
- [Runbook demo](DEMO_RUNBOOK.md)
