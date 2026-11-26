# Kế hoạch kiểm thử — SOA_FINAL

## 1. Mục tiêu và phạm vi

Kế hoạch kiểm thử bảo đảm toàn bộ **41 Use Case (`UC-002`–`UC-042`)** và **48 yêu cầu chức năng (`FR-002`–`FR-049`)** có ca kiểm thử tương ứng ở mức API/chức năng và tích hợp. Đây là thiết kế kiểm thử đã đồng bộ với bộ sơ đồ và giao diện Frontend.

Nguyên tắc thiết kế kiểm thử:

- Mỗi service có ca kiểm thử đơn vị và kiểm thử tích hợp cho luồng nghiệp vụ của mình.
- Mỗi service được kiểm tra trong môi trường cô lập; không gộp dữ liệu hoặc trạng thái giữa các service.
- Truy vết FR/UC sang ca kiểm thử phải đầy đủ và nhất quán với tài liệu thiết kế.

## 2. Ma trận truy vết FR/UC → ca kiểm thử

| FR/UC | Ca kiểm thử | Loại | Kỳ vọng chính |
| --- | --- | --- | --- |
| FR-005 / UC-005 | TC-001 tạo nhân sự hợp lệ | API | Quản trị HTTT tạo tài khoản nhân sự gắn chi nhánh, băm mật khẩu, phát `UserCreated` gửi email onboarding. |
| FR-005 / BR-001 | TC-002 trùng định danh | API | Từ chối email/SĐT trùng sau chuẩn hóa (`409 Conflict`). |
| FR-002 / UC-002 | TC-003 đăng nhập đúng | API | Cấp phiên cookie HttpOnly/Secure/SameSite có danh tính, vai trò và chi nhánh. |
| FR-002 / BR-002 | TC-004 đăng nhập sai | API | Không trả hash/token; thông báo lỗi an toàn. |
| FR-003 / UC-003 | TC-005 logout và refresh | API | Thu hồi phiên qua `revoked_at`; refresh rotation vô hiệu token cũ. |
| FR-004 / UC-004 | TC-006 xem hồ sơ cá nhân | API | Trả thông tin chỉ đọc qua `GET /api/v1/users/me`; không cho tự sửa quyền/hồ sơ. |
| FR-005 / UC-005 | TC-007 quản trị và xóa mềm nhân sự | API | Sửa/khóa/xóa mềm có audit; chặn tự xóa và chặn xóa Quản trị HTTT cuối cùng. |
| FR-006 / UC-006 | TC-008 gán vai trò | API | Gán `role_name` & RBAC Bitmask 8-bit hợp lệ; ghi lịch sử; hiệu lực lên phiên. |
| FR-007 / UC-007 | TC-009 xem thực đơn | API | Trả chi nhánh/món công khai không cần đăng nhập. |
| FR-008 / UC-008 | TC-010 quản lý chi nhánh | API | Chỉ Quản trị HTTT tạo/sửa chi nhánh; kiểm tra ảnh hưởng phiên/đơn. |
| FR-009 / UC-009 | TC-011 quản lý món | API | HTTT quản lý món/giá; Quản lý chỉ bật/tắt trạng thái bán. |
| FR-010–FR-012 / UC-010–UC-012 | TC-012 vòng đời bàn | Integration | Nhân viên phục vụ mở/đóng/gộp/chuyển bàn; một phiên hoạt động/bàn. |
| FR-013 / UC-013 | TC-013 thêm/sửa/xóa dòng | API | Tổng tạm tính đúng; xóa không dùng số lượng âm. |
| FR-014 / UC-014 | TC-014 chốt quote | Integration | Snapshot → reserve → quote version; không thu tiền. |
| FR-015 / UC-015 | TC-015 báo giá lại | Integration | Giữ hold mới rồi release hold cũ; ack sau commit. |
| FR-016 / UC-016 | TC-016 hủy đơn | Integration | Vô hiệu quote; release hold chưa consume; không hủy khi tiền chưa rõ. |
| FR-017 / UC-017 | TC-017 theo dõi đơn | API | Trạng thái tiền/tồn nhất quán; không suy diễn `CONFIRMED`. |
| FR-018 / UC-018 / BR-020 | TC-018 xử lý KDS | Integration | Bếp KDS tick xong từng món / tất cả món → `SERVED` → `COMPLETED`; không trừ tồn lần hai. |
| FR-020–FR-023 / UC-019–UC-022 / BR-019 | TC-019 nhập liệu kho | API | Tự gán kho mặc định chi nhánh (`is_default`), `physical > 0` bắt buộc có `primaryExpiryDate`, BOM/lô hợp lệ. |
| FR-024 / UC-023 | TC-020 xuất nguyên liệu | Integration | Có truy vết; không trừ tồn hai lần. |
| FR-025–FR-026 / UC-024–UC-025 / BR-019 | TC-021 kiểm kê và điều chỉnh | Integration | Kiểm kê không tự đổi tồn; điều chỉnh cần duyệt và audit. |
| FR-027 / UC-026 | TC-022 tra cứu tồn kho | API | Phân biệt chính xác physical, reserved và available theo kho chi nhánh. |
| FR-028 / UC-027 / BR-019 | TC-023 giữ nguyên liệu | Integration | Reserve nguyên tử, TTL, chống trùng. |
| FR-029 / UC-028 / BR-019 | TC-024 consume/release | Integration | Consume reserved sau tiền rõ; release chỉ hold chưa consume. |
| FR-029 / BR-008 / BR-019 | TC-025 chốt sổ cuối ngày | Integration | Physical chỉ giảm khi Quản lý đối soát cuối ngày. |
| FR-030 / UC-029 | TC-026 khóa attempt | Integration | Quote khóa, hold được bảo vệ, idempotency key có hiệu lực. |
| FR-031 / FR-044 / BR-021 / UC-030 | TC-027 cổng thanh toán | Integration | sepay.vn là mặc định; lưu bằng chứng `PaymentEvidenceReceived` để `UC-032` xác nhận. |
| FR-032 / UC-031 | TC-028 tiền mặt | API | Nhân viên phục vụ có quyền xác nhận thu tiền mặt tại quầy; chặn xác nhận lặp. |
| FR-033 / UC-032 | TC-029 xác nhận kết quả | Integration | Xác minh nguồn/chữ ký; `paid_at` ổn định; outbox được ghi. |
| FR-042 / BR-009 | TC-030 tiền chưa rõ | Integration | Giữ `PAYMENT_PENDING` / `RECONCILING`; không expire/release hold; phát đối soát. |
| FR-034 / UC-033 | TC-031 tra cứu giao dịch | API | Phân biệt `PENDING_CASH`/`PAYMENT_PENDING`/`FAILED`/`SUCCEEDED`; biên nhận đủ điều kiện. |
| FR-035 / UC-034 | TC-032 quản lý ưu đãi | API | Cấu hình có phiên bản; bảo toàn lịch sử consume. |
| FR-036 / UC-035 | TC-033 áp mã | Integration | Kiểm tra điều kiện; giảm giá không áp dụng hai lần. |
| FR-037 / UC-036 | TC-034 giữ/chốt voucher | Integration | Không vượt hạn mức; cộng dồn theo thứ tự ưu tiên. |
| FR-038 / UC-037 | TC-035 báo cáo ưu đãi | API | Phân biệt `HELD`/`CONSUMED`/`RELEASED`; nêu kỳ và độ trễ. |
| FR-039 / BR-004 | TC-036 phân quyền và scope | API | Từ chối truy cập ngoài phạm vi; không tiết lộ dữ liệu. |
| FR-040 / BR-011 | TC-037 điều kiện confirmed | Integration | Chỉ confirmed khi payment success và `StockConsumed`. |
| FR-041 / BR-018 | TC-038 database per service | Kiến trúc | Không JOIN chéo; HTTP qua BaseClient; sự kiện qua broker. |
| FR-042 / BR-010 | TC-039 idempotency và outbox | Integration | Event lặp không tạo tác động kép; ack sau commit. |
| FR-043 / BR-017 | TC-040 bảo toàn lịch sử | API | Xóa mềm; không ẩn danh; audit đầy đủ. |
| FR-045 / UC-038 | TC-041 bảng giá NVL | API | Quản trị HTTT sửa giá NVL lưu lịch sử `IngredientPriceHistory`; Quản lý chỉ đọc. |
| FR-046 / UC-039 | TC-042 kiểm soát & in tem Date | API | HTTT cấu hình `ShelfLifeRule`; Bếp KDS in `ShelfLifeLabel` tính đúng `expires_at`. |
| FR-047 / UC-040 | TC-043 xuất hủy kho | Integration | Quản lý lập phiếu xuất hủy trừ `quantity_on_hand`, ghi `StockLedger` và chặn vượt `available`. |
| FR-048 / UC-041 | TC-044 báo cáo Doanh thu & Ma trận Cost | API | Tính chính xác doanh thu thuần, chi phí voucher, giá vốn BOM và lợi nhuận gộp theo ngày. |
| FR-049 / UC-042 | TC-045 phản hồi khách hàng | API | Khách gửi đánh giá sao 1–5 thành công; Quản lý / HTTT xem thống kê theo chi nhánh. |

## 2.1. Định nghĩa ca kiểm thử (TC)

Bảng dưới đây định nghĩa 45 ca kiểm thử được tham chiếu trong ma trận truy vết ở trên. Mỗi TC là một trường hợp kiểm thử cụ thể có thể thực thi.

| Mã TC | Tên ca kiểm thử | Loại | Mô tả ngắn |
| --- | --- | --- | --- |
| TC-001 | Tạo nhân sự hợp lệ | API | Quản trị HTTT tạo tài khoản nhân sự gắn chi nhánh, băm mật khẩu, phát `UserCreated` gửi email onboarding. |
| TC-002 | Trùng định danh | API | Từ chối email/SĐT trùng sau chuẩn hóa (`409 Conflict`). |
| TC-003 | Đăng nhập đúng | API | Cấp phiên cookie HttpOnly/Secure/SameSite có danh tính, vai trò và chi nhánh. |
| TC-004 | Đăng nhập sai | API | Không trả hash/token; thông báo lỗi an toàn. |
| TC-005 | Logout và refresh | API | Thu hồi phiên qua `revoked_at`; refresh rotation vô hiệu token cũ. |
| TC-006 | Xem hồ sơ cá nhân | API | Trả thông tin chỉ đọc qua `GET /api/v1/users/me`; không cho tự sửa quyền/hồ sơ. |
| TC-007 | Quản trị và xóa mềm nhân sự | API | Sửa/khóa/xóa mềm có audit; chặn tự xóa và chặn xóa Quản trị HTTT cuối cùng. |
| TC-008 | Gán vai trò | API | Gán `role_name` & RBAC Bitmask 8-bit hợp lệ; ghi lịch sử; hiệu lực lên phiên. |
| TC-009 | Xem thực đơn | API | Trả chi nhánh/món công khai không cần đăng nhập. |
| TC-010 | Quản lý chi nhánh | API | Chỉ Quản trị HTTT tạo/sửa chi nhánh; kiểm tra ảnh hưởng phiên/đơn. |
| TC-011 | Quản lý món | API | HTTT quản lý món/giá; Quản lý chỉ bật/tắt trạng thái bán. |
| TC-012 | Vòng đời bàn | Integration | Nhân viên phục vụ mở/đóng/gộp/chuyển bàn; một phiên hoạt động/bàn. |
| TC-013 | Thêm/sửa/xóa dòng | API | Tổng tạm tính đúng; xóa không dùng số lượng âm. |
| TC-014 | Chốt quote | Integration | Snapshot → reserve → quote version; không thu tiền. |
| TC-015 | Báo giá lại | Integration | Giữ hold mới rồi release hold cũ; ack sau commit. |
| TC-016 | Hủy đơn | Integration | Vô hiệu quote; release hold chưa consume; không hủy khi tiền chưa rõ. |
| TC-017 | Theo dõi đơn | API | Trạng thái tiền/tồn nhất quán; không suy diễn `CONFIRMED`. |
| TC-018 | Xử lý KDS | Integration | Bếp KDS tick xong từng món / tất cả món → `SERVED` → `COMPLETED`; không trừ tồn lần hai. |
| TC-019 | Nhập liệu kho | API | Tự gán kho mặc định chi nhánh (`is_default`), `physical > 0` bắt buộc có `primaryExpiryDate`, BOM/lô hợp lệ. |
| TC-020 | Xuất nguyên liệu | Integration | Có truy vết; không trừ tồn hai lần. |
| TC-021 | Kiểm kê và điều chỉnh | Integration | Kiểm kê không tự đổi tồn; điều chỉnh cần duyệt và audit. |
| TC-022 | Tra cứu tồn kho | API | Phân biệt chính xác physical, reserved và available theo kho chi nhánh. |
| TC-023 | Giữ nguyên liệu | Integration | Reserve nguyên tử, TTL, chống trùng. |
| TC-024 | Consume/release | Integration | Consume reserved sau tiền rõ; release chỉ hold chưa consume. |
| TC-025 | Chốt sổ cuối ngày | Integration | Physical chỉ giảm khi Quản lý đối soát cuối ngày. |
| TC-026 | Khóa attempt | Integration | Quote khóa, hold được bảo vệ, idempotency key có hiệu lực. |
| TC-027 | Cổng thanh toán | Integration | sepay.vn là mặc định; lưu bằng chứng `PaymentEvidenceReceived` để `UC-032` xác nhận. |
| TC-028 | Tiền mặt | API | Nhân viên phục vụ có quyền xác nhận thu tiền mặt tại quầy; chặn xác nhận lặp. |
| TC-029 | Xác nhận kết quả | Integration | Xác minh nguồn/chữ ký; `paid_at` ổn định; outbox được ghi. |
| TC-030 | Tiền chưa rõ | Integration | Giữ `PAYMENT_PENDING` / `RECONCILING`; không expire/release hold; phát đối soát. |
| TC-031 | Tra cứu giao dịch | API | Phân biệt `PENDING_CASH`/`PAYMENT_PENDING`/`FAILED`/`SUCCEEDED`; biên nhận đủ điều kiện. |
| TC-032 | Quản lý ưu đãi | API | Cấu hình có phiên bản; bảo toàn lịch sử consume. |
| TC-033 | Áp mã | Integration | Kiểm tra điều kiện; giảm giá không áp dụng hai lần. |
| TC-034 | Giữ/chốt voucher | Integration | Không vượt hạn mức; cộng dồn theo thứ tự ưu tiên. |
| TC-035 | Báo cáo ưu đãi | API | Phân biệt `HELD`/`CONSUMED`/`RELEASED`; nêu kỳ và độ trễ. |
| TC-036 | Phân quyền và scope | API | Từ chối truy cập ngoài phạm vi; không tiết lộ dữ liệu. |
| TC-037 | Điều kiện confirmed | Integration | Chỉ confirmed khi payment success và `StockConsumed`. |
| TC-038 | Database per service | Kiến trúc | Không JOIN chéo; HTTP qua BaseClient; sự kiện qua broker. |
| TC-039 | Idempotency và outbox | Integration | Event lặp không tạo tác động kép; ack sau commit. |
| TC-040 | Bảo toàn lịch sử | API | Xóa mềm; không ẩn danh; audit đầy đủ. |
| TC-041 | Bảng giá NVL | API | Quản trị HTTT sửa giá NVL lưu lịch sử `IngredientPriceHistory`; Quản lý chỉ đọc. |
| TC-042 | Kiểm soát & in tem Date | API | HTTT cấu hình `ShelfLifeRule`; Bếp KDS in `ShelfLifeLabel` tính đúng `expires_at`. |
| TC-043 | Xuất hủy kho | Integration | Quản lý lập phiếu xuất hủy trừ `quantity_on_hand`, ghi `StockLedger` và chặn vượt `available`. |
| TC-044 | Báo cáo Doanh thu & Ma trận Cost | API | Tính chính xác doanh thu thuần, chi phí voucher, giá vốn BOM và lợi nhuận gộp theo ngày. |
| TC-045 | Phản hồi khách hàng | API | Khách gửi đánh giá sao 1–5 thành công; Quản lý / HTTT xem thống kê theo chi nhánh. |

## 3. Phân lớp kiểm thử

### 3.1. Unit test

- Schema Pydantic: chấp nhận/reject field, chuẩn hóa email/SĐT, kiểm tra `primaryExpiryDate` khi `physical > 0`.
- Domain service: tính tổng, thuế, giảm giá; chuyển trạng thái hợp lệ/không hợp lệ (`SERVED`, `PENDING_CASH`, `RECONCILING`).
- Helper idempotency và bitmask: `(role_bitmask & required_bit) == required_bit`.
- Client wrapper: timeout, lỗi upstream được chuyển thành lỗi service hiện tại.
- Outbox/dedup: ghi trong cùng giao dịch; bản ghi trùng bị bỏ qua.

### 3.2. Integration test

- Mỗi service với database riêng trong môi trường cô lập.
- PostgreSQL cho hành vi ràng buộc, transaction và lock.
- Broker thật/giả kiểm tra phát lại và DLQ (`user.events` → Email Service onboarding `UC-005`).
- Luồng liên service trọng yếu: `UC-014`, `UC-029`–`UC-032`, `UC-024`/`UC-028`.

### 3.3. API/functional test

- Happy path theo 45 ca kiểm thử (`TC-001`–`TC-045`) trong bảng truy vết.
- Edge case: số lượng âm, thiếu `primaryExpiryDate`, tự xóa HTTT cuối cùng, hold hết hạn nhưng tiền chưa rõ, xuất hủy vượt tồn khả dụng.
- Error path: 401/403/404/409/422 theo error envelope.
- Authorization: vai trò, sở hữu và phạm vi chi nhánh theo [INTEGRATION_SECURITY.md](INTEGRATION_SECURITY.md).

### 3.4. Load và SLA

| Kịch bản | Mục tiêu baseline | Metric quan sát |
| --- | --- | --- |
| 50–100 người dùng đồng thời trên Docker Compose local | Theo NFR-001 | `http_request_duration_seconds` p95 < 500ms. |
| Checkout cao điểm | Không vượt tồn | `stock_holds_active`, `dedup_duplicates_total`. |
| Payment retry | Không thu trùng | `payments_succeeded_total`, `outbox_pending_total`. |
| Email backlog | Không mất email | `email_queue_depth`, `email_delivery_failures_total`. |
| Public access | Ổn định qua tunnel | Error rate qua Nginx/tunnel. |

## 4. Tiêu chí dừng và báo cáo

- Không báo đạt nếu còn ca nào trong `TC-001`–`TC-045` chưa được kiểm thử.
- Không báo đạt nếu hành vi quan sát được khác kỳ vọng thiết kế đã chốt.
- Báo cáo phải nêu rõ phạm vi đã kiểm tra, kết quả từng service và blocker nếu có.

## 5. Liên kết

- [Tổng quan Use Case](USE_CASE.md)
- [Kiến trúc](ARCHITECTURE.md)
- [Tích hợp và bảo mật](INTEGRATION_SECURITY.md)
- [Triển khai và giám sát](DEPLOYMENT_MONITORING.md)
- [Runbook demo](DEMO_RUNBOOK.md)
