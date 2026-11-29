# Kế hoạch kiểm thử — SOA_FINAL

## 1. Mục tiêu và phạm vi

Kế hoạch kiểm thử bảo đảm toàn bộ **44 Use Case (`UC-001`–`UC-005`, `UC-007`–`UC-045`, lược bỏ `UC-006`)** và **51 yêu cầu chức năng hiệu lực (`FR-002`–`FR-052`, lược bỏ `FR-001`)** có ca kiểm thử tương ứng ở mức đơn vị, API và tích hợp.

Nguyên tắc thiết kế kiểm thử:

- Mỗi service có ca kiểm thử đơn vị và kiểm thử tích hợp cho luồng nghiệp vụ của mình.
- Mỗi service được kiểm tra trong môi trường cô lập; không gộp dữ liệu hoặc trạng thái giữa các service.
- Truy vết FR/UC sang ca kiểm thử đầy đủ và nhất quán với tài liệu thiết kế.

## 2. Ma trận truy vết FR/UC → ca kiểm thử

| FR/UC | Ca kiểm thử | Loại | Kỳ vọng chính |
| --- | --- | --- | --- |
| FR-001 *(Lược bỏ)* | TC-001 endpoint dự phòng `/auth/register` | API | Endpoint backend dự phòng (nếu bật) tạo tài khoản `CUSTOMER`; luồng giao diện `UC-006` đã lược bỏ vì khách dùng QR bàn ẩn danh. |
| FR-001 / FR-005 / BR-001 | TC-002 trùng định danh | API | Từ chối email/SĐT trùng sau chuẩn hóa (`409 Conflict`). |
| FR-002 / UC-001 | TC-003 đăng nhập đúng | API | Cấp phiên cookie HttpOnly/Secure/SameSite kèm vai trò, bitmask 16-bit và chi nhánh (với nhân sự). |
| FR-002 / BR-002 | TC-004 đăng nhập sai | API | Không trả hash/token; trả thông báo lỗi chung an toàn. |
| FR-003 / UC-002 | TC-005 logout và refresh | API | Thu hồi phiên qua `revoked_at`; refresh rotation vô hiệu phiên cũ. |
| FR-004 / UC-003 | TC-006 quản lý hồ sơ cá nhân | API | `GET /api/v1/users/me` trả hồ sơ; `PUT /api/v1/users/me` cho phép `CUSTOMER` cập nhật và trả `403` với nhân sự. |
| FR-005 / UC-004 | TC-007 quản trị và xóa mềm nhân sự | API | Quản trị Hệ thống tạo/sửa/khóa/xóa mềm có audit; chặn tự xóa và chặn xóa Quản trị Hệ thống cuối cùng. |
| FR-006 / UC-005 | TC-008 phân quyền RBAC 16-bit | API | Gán `role_name` & `role_bitmask` 16-bit hợp lệ; ghi lịch sử; có hiệu lực ngay trên phiên. |
| FR-007 / UC-007 | TC-009 xem thực đơn công khai | API | Trả chi nhánh và món công khai (ảnh, nhãn nổi bật, phân khu, modifiers) không cần đăng nhập. |
| FR-008 / UC-008 | TC-010 quản lý chi nhánh | API | Chỉ Quản trị Hệ thống tạo/sửa/bật-tắt chi nhánh; kiểm tra ảnh hưởng phiên/đơn. |
| FR-009 / UC-009 | TC-011 quản lý món và SOP | API | Quản trị Hệ thống quản lý món/giá/nhãn nổi bật/phân khu/SOP; Quản lý chỉ bật/tắt trạng thái bán. |
| FR-010–FR-012 / UC-010–UC-012 | TC-012 vòng đời bàn, khu vực và phiên | Integration | Quản lý bàn, đổi tên khu vực, hủy đặt bàn `RESERVED`, mở/đóng/gộp/chuyển bàn, sinh `qr_token`; một phiên hoạt động/bàn. |
| FR-013 / UC-013 | TC-013 thêm/sửa/xóa dòng món | API | Ghi đúng `round_number`, modifier, ghi chú và tổng tạm; từ chối số lượng `< 1`. |
| FR-014 / UC-014 | TC-014 chốt quote | Integration | Snapshot → reserve → quote version; chưa thu tiền và chưa trừ physical. |
| FR-015 / UC-015 | TC-015 báo giá lại | Integration | Giữ hold mới trước khi release hold cũ; ack sau commit. |
| FR-016 / UC-016 | TC-016 hủy đơn | Integration | Vô hiệu quote; release hold chưa consume; không hủy khi tiền chưa rõ. |
| FR-017 / UC-017 | TC-017 theo dõi đơn | API | Trạng thái tiền/tồn nhất quán; không suy diễn `CONFIRMED` khi thiếu một nhánh. |
| FR-018 / UC-018 / BR-020 | TC-018 xử lý KDS theo phân khu | Integration | Lọc đơn theo `HOT_POT`/`COLD_PREP`/`BAR`, tick dòng `is_ready`, chuyển `SERVED` → `COMPLETED`; không trừ tồn lần hai. |
| FR-020–FR-023 / UC-019–UC-022 / BR-019 | TC-019 nhập liệu kho và kho mặc định | API | Tự gán kho mặc định (`is_default`), bắt buộc `primary_expiry_date` khi `physical > 0`, lưu `min_threshold`, BOM và phiếu nhập hợp lệ. |
| FR-024 / UC-023 | TC-020 xuất và lấy nguyên liệu | Integration | Có truy vết ledger; không trừ tồn hai lần sau consume. |
| FR-025–FR-026 / UC-024–UC-025 / BR-019 | TC-021 kiểm kê, lịch sử và điều chỉnh | Integration | Kiểm kê lưu lịch sử biên bản; không tự đổi tồn trước duyệt; điều chỉnh có audit. |
| FR-027 / UC-026 / BR-013 | TC-022 tra cứu tồn và cảnh báo tồn thấp | API | Phân biệt physical, reserved, available và lọc chính xác mặt hàng có `available <= min_threshold`. |
| FR-028 / UC-027 / BR-019 | TC-023 giữ nguyên liệu nguyên tử | Integration | Reserve nguyên tử có khóa cạnh tranh, TTL và chống trùng. |
| FR-029 / UC-028 / BR-019 | TC-024 consume và release hold | Integration | Consume reserved sau tiền rõ; release chỉ áp dụng với hold chưa consume. |
| FR-029 / BR-008 / BR-019 | TC-025 chốt sổ cuối ngày | Integration | Physical stock chỉ giảm khi Quản lý đối soát chốt sổ cuối ngày. |
| FR-030 / UC-029 | TC-026 khóa attempt thanh toán | Integration | Quote khóa, hold bảo vệ sang `PAYMENT_PENDING`, idempotency key chống thu trùng. |
| FR-031 / FR-044 / BR-021 / UC-030 | TC-027 cổng thanh toán `sepay.vn` | Integration | Sinh VietQR, xác thực webhook `Apikey` fail-closed (từ chối khi chưa cấu hình khóa hoặc sai tài khoản) và ghi bằng chứng. |
| FR-032 / UC-031 | TC-028 thu tiền mặt tại quầy | API | Nhân viên phục vụ có quyền `PAYMENT_MAN` xác nhận tiền mặt thực nhận; chặn xác nhận lặp. |
| FR-033 / UC-032 | TC-029 xác nhận kết quả thanh toán | Integration | Xác minh nguồn/chữ ký/số tiền; giữ `paid_at` ổn định; ghi outbox trong cùng giao dịch. |
| FR-042 / BR-009 | TC-030 tiền chưa rõ kết quả | Integration | Giữ `PAYMENT_PENDING` / `RECONCILING`; không expire/release hold; phát sự kiện đối soát. |
| FR-034 / UC-033 | TC-031 tra cứu giao dịch và biên nhận | API | Phân biệt `PENDING_CASH`/`PAYMENT_PENDING`/`FAILED`/`SUCCEEDED`; chỉ cấp biên nhận khi `SUCCEEDED`. |
| FR-035 / UC-034 | TC-032 quản lý chiến dịch và voucher | API | Lưu cấu hình có phiên bản (`is_public`, `branch_id`, trần giảm giá); bảo toàn lịch sử consume. |
| FR-036 / UC-035 | TC-033 áp mã ưu đãi | Integration | Kiểm tra điều kiện, tính mức giảm đúng; ngăn áp giảm giá hai lần. |
| FR-037 / UC-036 | TC-034 giữ và chốt lượt voucher | Integration | Không vượt `usage_limit` dưới tải đồng thời; cộng dồn theo ưu tiên. |
| FR-038 / UC-037 | TC-035 báo cáo sử dụng ưu đãi | API | Phân biệt `HELD`/`CONSUMED`/`RELEASED` và tổng giảm giá theo kỳ. |
| FR-039 / BR-004 | TC-036 phân quyền RBAC 16-bit và phạm vi | API | Từ chối truy cập thiếu bit quyền hoặc sai chi nhánh (`403`/`404`), không lộ dữ liệu. |
| FR-040 / BR-011 | TC-037 điều kiện `CONFIRMED` | Integration | Đơn chỉ chuyển `CONFIRMED` khi có đủ `PaymentSucceeded` và `StockConsumed`. |
| FR-041 / BR-018 | TC-038 cô lập Database per Service | Kiến trúc | Không JOIN chéo; HTTP liên service đi qua `BaseClient`; sự kiện qua RabbitMQ. |
| FR-042 / BR-010 | TC-039 idempotency và outbox | Integration | Event lặp không tạo tác động kép; ghi dedup và outbox cùng giao dịch; ack sau commit. |
| FR-043 / BR-017 | TC-040 bảo toàn lịch sử và xóa mềm | API | Xóa mềm `is_deleted = true`; không xóa vật lý dữ liệu lịch sử; ghi audit đầy đủ. |
| FR-045 / UC-038 | TC-041 bảng giá NVL | API | Quản trị Hệ thống (`INVENTORY_PRICE_WRITE`) sửa giá lưu `IngredientPriceHistory`; Quản lý chỉ đọc (`403` khi sửa). |
| FR-046 / UC-039 | TC-042 quy chuẩn Date, BTP và in tem nhiệt | API | Quản trị Hệ thống (`SHELF_LIFE_CONFIG`) cấu hình `ShelfLifeRule`/`PrepTemplate`/`LabelTemplateConfig`; Bếp in tem tính đúng `min(primary, secondary)`. |
| FR-047 / UC-040 | TC-043 xuất hủy kho | Integration | Quản lý lập phiếu xuất hủy theo nhóm lý do, trừ `quantity_on_hand`, ghi `StockLedger` và chặn vượt `available`. |
| FR-048 / UC-041 | TC-044 báo cáo Doanh thu, Cost và Quỹ Tip | API | Tầng báo cáo (`REPORT_VIEW`) tính chính xác doanh thu thuần, voucher, giá vốn BOM, lợi nhuận gộp và quỹ Tip Pool tách biệt. |
| FR-049 / UC-042 | TC-045 đánh giá khách hàng | API | Khách gửi đánh giá 1–5 sao theo chủ đề qua `POST /api/v1/reviews`; Quản lý/Quản trị Hệ thống lọc thống kê qua `GET /api/v1/reviews`. |
| FR-050 / UC-043 / BR-022 | TC-046 nhà cung cấp và vòng đời PO | Integration | Quản lý/Quản trị Hệ thống (`SUPPLIER_MANAGE`) tạo NCC, lập PO (`PENDING`), kiểm đếm nhận hàng (`RECEIVED`) tăng tồn + ledger chống trùng, hoặc hủy PO (`CANCELLED`). |
| FR-051 / UC-044 | TC-047 yêu cầu phục vụ tại bàn | API | Khách hàng gửi yêu cầu từ phiên QR hợp lệ (`POST /api/v1/service-calls`); Nhân viên phục vụ tiếp nhận và đóng yêu cầu. |
| FR-052 / UC-045 / BR-023 | TC-048 thanh toán gộp phiên bàn và Tip Pool | Integration | Gộp nhiều đợt đơn chưa thanh toán của phiên bàn bằng một `idempotency_key`, hạch toán `tip_amount` tách khỏi doanh thu và tùy chọn đóng phiên bàn. |
| FR-046 / UC-039 / BR-008 | TC-049 báo hủy và duyệt hủy lô hết hạn Date | Integration | Bếp báo hủy tem (`ACTIVE` → `PENDING_DISPOSAL`), Quản lý duyệt hủy (`DISPOSED`) trừ physical + ghi ledger; Quản trị Hệ thống hủy tem in lỗi có audit. |

## 2.1. Định nghĩa ca kiểm thử (TC)

Bảng dưới đây định nghĩa **49 ca kiểm thử (`TC-001`–`TC-049`)** được truy vết trong ma trận ở mục 2. Mỗi TC là một kịch bản kiểm thử cụ thể thực thi được độc lập.

| Mã TC | Tên ca kiểm thử | Loại | Mô tả ngắn |
| --- | --- | --- | --- |
| TC-001 | Endpoint dự phòng `/auth/register` *(UC-006 đã lược bỏ)* | API | Kiểm tra endpoint backend dự phòng tạo `CUSTOMER`; trên UI khách dùng QR bàn ẩn danh. |
| TC-002 | Trùng định danh | API | Từ chối email/SĐT trùng sau chuẩn hóa (`409 Conflict`). |
| TC-003 | Đăng nhập đúng | API | Cấp phiên cookie HttpOnly/Secure/SameSite có vai trò, bitmask 16-bit và chi nhánh. |
| TC-004 | Đăng nhập sai | API | Không trả hash/token; thông báo lỗi chung an toàn. |
| TC-005 | Logout và refresh | API | Thu hồi phiên qua `revoked_at`; refresh rotation vô hiệu phiên cũ. |
| TC-006 | Quản lý hồ sơ cá nhân | API | Khách hàng xem/sửa qua `GET/PUT /api/v1/users/me`; nhân sự chỉ đọc (`403` khi sửa). |
| TC-007 | Quản trị và xóa mềm nhân sự | API | Tạo/sửa/khóa/xóa mềm có audit; chặn tự xóa và chặn xóa Quản trị Hệ thống cuối cùng. |
| TC-008 | Phân quyền RBAC 16-bit | API | Gán `role_name` & `role_bitmask` 16-bit; ghi lịch sử; có hiệu lực ngay lên phiên. |
| TC-009 | Xem thực đơn công khai | API | Trả chi nhánh/món công khai không cần đăng nhập. |
| TC-010 | Quản lý chi nhánh | API | Chỉ Quản trị Hệ thống tạo/sửa/bật-tắt chi nhánh; kiểm tra ảnh hưởng phiên/đơn. |
| TC-011 | Quản lý món và SOP | API | Quản trị Hệ thống quản lý món/giá/nhãn nổi bật/phân khu/SOP; Quản lý chỉ bật/tắt trạng thái bán. |
| TC-012 | Vòng đời bàn, khu vực và phiên | Integration | Quản lý bàn, đổi tên khu vực, hủy đặt bàn `RESERVED`, mở/đóng/gộp/chuyển bàn; một phiên hoạt động/bàn. |
| TC-013 | Thêm/sửa/xóa dòng món | API | Tổng tạm tính và `round_number` đúng; từ chối số lượng `< 1`. |
| TC-014 | Chốt quote | Integration | Snapshot → reserve → quote version; không thu tiền. |
| TC-015 | Báo giá lại | Integration | Giữ hold mới rồi release hold cũ; ack sau commit. |
| TC-016 | Hủy đơn | Integration | Vô hiệu quote; release hold chưa consume; không hủy khi tiền chưa rõ. |
| TC-017 | Theo dõi đơn | API | Trạng thái tiền/tồn nhất quán; không suy diễn `CONFIRMED`. |
| TC-018 | Xử lý KDS theo phân khu | Integration | Lọc theo `HOT_POT`/`COLD_PREP`/`BAR`, tick dòng `is_ready`, `SERVED` → `COMPLETED`; không trừ tồn lần hai. |
| TC-019 | Nhập liệu kho và kho mặc định | API | Tự gán kho mặc định (`is_default`), bắt buộc `primary_expiry_date` khi `physical > 0`, lưu `min_threshold`, BOM và lô hợp lệ. |
| TC-020 | Xuất và lấy nguyên liệu | Integration | Có truy vết ledger; không trừ tồn hai lần. |
| TC-021 | Kiểm kê, lịch sử và điều chỉnh | Integration | Kiểm kê lưu lịch sử biên bản; điều chỉnh cần duyệt và audit. |
| TC-022 | Tra cứu tồn và cảnh báo tồn thấp | API | Phân biệt physical, reserved, available và cảnh báo đúng khi `available <= min_threshold`. |
| TC-023 | Giữ nguyên liệu nguyên tử | Integration | Reserve nguyên tử có khóa hàng, TTL và chống trùng. |
| TC-024 | Consume và release hold | Integration | Consume reserved sau tiền rõ; release chỉ hold chưa consume. |
| TC-025 | Chốt sổ cuối ngày | Integration | Physical chỉ giảm khi Quản lý đối soát chốt sổ cuối ngày. |
| TC-026 | Khóa attempt thanh toán | Integration | Quote khóa, hold được bảo vệ, idempotency key có hiệu lực. |
| TC-027 | Cổng thanh toán `sepay.vn` | Integration | Sinh VietQR, xác thực webhook `Apikey` fail-closed và đối chiếu `accountNumber`. |
| TC-028 | Thu tiền mặt tại quầy | API | Nhân viên phục vụ có quyền `PAYMENT_MAN` xác nhận tiền mặt; chặn xác nhận lặp. |
| TC-029 | Xác nhận kết quả thanh toán | Integration | Xác minh nguồn/chữ ký/số tiền; `paid_at` ổn định; ghi outbox. |
| TC-030 | Tiền chưa rõ kết quả | Integration | Giữ `PAYMENT_PENDING` / `RECONCILING`; không expire/release hold; phát đối soát. |
| TC-031 | Tra cứu giao dịch và biên nhận | API | Phân biệt trạng thái giao dịch; cấp biên nhận đúng điều kiện `SUCCEEDED`. |
| TC-032 | Quản lý chiến dịch và voucher | API | Cấu hình có phiên bản (`is_public`, `branch_id`); bảo toàn lịch sử consume. |
| TC-033 | Áp mã ưu đãi | Integration | Kiểm tra điều kiện; không áp giảm giá hai lần. |
| TC-034 | Giữ và chốt lượt voucher | Integration | Không vượt hạn mức; cộng dồn theo ưu tiên. |
| TC-035 | Báo cáo sử dụng ưu đãi | API | Phân biệt `HELD`/`CONSUMED`/`RELEASED` theo kỳ. |
| TC-036 | Phân quyền RBAC 16-bit và phạm vi | API | Từ chối truy cập ngoài phạm vi; không tiết lộ dữ liệu. |
| TC-037 | Điều kiện `CONFIRMED` | Integration | Chỉ confirmed khi `PaymentSucceeded` và `StockConsumed`. |
| TC-038 | Cô lập Database per Service | Kiến trúc | Không JOIN chéo; HTTP qua `BaseClient`; sự kiện qua RabbitMQ. |
| TC-039 | Idempotency và outbox | Integration | Event lặp không tạo tác động kép; ack sau commit. |
| TC-040 | Bảo toàn lịch sử và xóa mềm | API | Xóa mềm; không xóa phá hủy; audit đầy đủ. |
| TC-041 | Bảng giá NVL | API | Quản trị Hệ thống sửa giá lưu `IngredientPriceHistory`; Quản lý chỉ đọc. |
| TC-042 | Quy chuẩn Date, BTP và in tem nhiệt | API | Quản trị Hệ thống cấu hình quy chuẩn/BTP/mẫu tem; Bếp in tem tính đúng `effective_expiry_at`. |
| TC-043 | Xuất hủy kho | Integration | Quản lý lập phiếu xuất hủy trừ `quantity_on_hand`, ghi `StockLedger` và chặn vượt `available`. |
| TC-044 | Báo cáo Doanh thu, Cost và Quỹ Tip | API | Tính chính xác doanh thu thuần, voucher, giá vốn BOM, lợi nhuận gộp và Quỹ Tip Pool. |
| TC-045 | Đánh giá khách hàng | API | Khách gửi đánh giá 1–5 sao qua `POST /api/v1/reviews`; Quản lý/Quản trị Hệ thống xem thống kê qua `GET /api/v1/reviews`. |
| TC-046 | Nhà cung cấp và vòng đời PO | Integration | Tạo NCC, lập PO, nhận hàng kiểm đếm tăng tồn chống trùng hoặc hủy PO. |
| TC-047 | Yêu cầu phục vụ tại bàn | API | Khách gửi yêu cầu theo phiên QR; Nhân viên phục vụ tiếp nhận và đóng yêu cầu. |
| TC-048 | Thanh toán gộp phiên bàn và Tip Pool | Integration | Gộp nhiều đơn chưa thanh toán của phiên bàn, tách `tip_amount` vào Tip Pool và đóng phiên bàn tùy chọn. |
| TC-049 | Báo hủy và duyệt hủy lô hết hạn Date | Integration | Bếp báo hủy (`PENDING_DISPOSAL`), Quản lý duyệt hủy (`DISPOSED`) trừ physical; Quản trị Hệ thống hủy tem lỗi. |

## 3. Phân lớp kiểm thử

### 3.1. Unit test

- Kiểm tra dữ liệu đầu vào: chuẩn hóa email/SĐT, mật khẩu tối thiểu 8 ký tự, bắt buộc `primary_expiry_date` khi `physical > 0`, từ chối `tip_amount < 0` hoặc `min_threshold < 0`.
- Domain service: tính tổng, giảm giá, `effective_expiry_at = min(primary, secondary)`, chuyển trạng thái hợp lệ/không hợp lệ (`SERVED`, `PENDING_CASH`, `RECONCILING`, `PENDING_DISPOSAL`, `RECEIVED`).
- Helper idempotency và RBAC Bitmask 16-bit: `(role_bitmask & required_bit) == required_bit`.
- Client wrapper: timeout, lan truyền cookie/`X-Request-ID`, chuyển đổi lỗi upstream sang lỗi service hiện tại.
- Outbox/dedup: ghi trong cùng giao dịch; bản ghi trùng bị bỏ qua.

### 3.2. Integration test

- Mỗi service với database riêng trong môi trường cô lập.
- PostgreSQL cho hành vi ràng buộc, khóa cạnh tranh (`SELECT ... FOR UPDATE`) và transaction.
- RabbitMQ thật hoặc mô phỏng có kiểm soát để kiểm tra phát lại và DLQ.
- Luồng liên service trọng yếu: `UC-014`, `UC-029`–`UC-032`, `UC-024`/`UC-028`, `UC-043`, `UC-045`.

### 3.3. API / functional test

- Happy path theo **49 ca kiểm thử (`TC-001`–`TC-049`)** trong bảng truy vết.
- Edge case: số lượng âm, thiếu `primary_expiry_date`, mật khẩu < 8 ký tự, tự xóa Quản trị Hệ thống cuối cùng, hold hết hạn nhưng tiền chưa rõ, xuất hủy vượt tồn khả dụng, nhận hàng PO trùng lặp, webhook `sepay.vn` thiếu `Apikey` hoặc sai `accountNumber`.
- Error path: `401`/`403`/`404`/`409`/`422` theo error envelope chuẩn hóa.
- Authorization: vai trò, bitmask 16-bit, sở hữu và phạm vi chi nhánh theo [INTEGRATION_SECURITY.md](INTEGRATION_SECURITY.md).

### 3.4. Load và SLA

| Kịch bản | Mục tiêu baseline | Metric quan sát |
| --- | --- | --- |
| 50–100 người dùng đồng thời trên Docker Compose local | Theo `NFR-001` | `http_request_duration_seconds` `p95 < 500ms`. |
| Checkout cao điểm | Không vượt tồn | `stock_holds_active`, `dedup_duplicates_total`. |
| Payment retry & webhook lặp | Không thu trùng | `payments_succeeded_total`, `outbox_pending_total`. |
| Public access | Ổn định qua tunnel | Error rate qua Nginx/`ngrok`. |

## 4. Tiêu chí dừng và báo cáo

- Không báo đạt khi còn ca kiểm thử nào trong `TC-001`–`TC-049` chưa được kiểm chứng.
- Không báo đạt khi hành vi quan sát được khác kỳ vọng thiết kế đã chốt.
- Báo cáo nêu rõ phạm vi đã kiểm tra, kết quả từng service và giới hạn môi trường (khi có).

## 5. Liên kết

- [Tổng quan Use Case](USE_CASE.md)
- [Kiến trúc](ARCHITECTURE.md)
- [Tích hợp và bảo mật](INTEGRATION_SECURITY.md)
- [Triển khai và giám sát](DEPLOYMENT_MONITORING.md)
- [Runbook demo](DEMO_RUNBOOK.md)
