# Kế hoạch kiểm thử — SOA_FINAL

## 1. Mục tiêu và phạm vi

Kế hoạch kiểm thử bảo đảm các Use Case UC-001–UC-037 và yêu cầu FR-001–FR-044 có ca kiểm thử tương ứng ở mức API/chức năng. Đây là thiết kế kiểm thử, không phải báo cáo kết quả. Việc chạy và báo cáo kết quả thực tế phải thực hiện riêng trong từng môi trường dịch vụ.

Nguyên tắc thiết kế kiểm thử:

- Mỗi service có ca kiểm thử đơn vị và kiểm thử tích hợp cho luồng nghiệp vụ của mình.
- Kết quả kiểm thử phải phản ánh đúng hành vi thiết kế; không dùng ca kiểm thử hình thức.
- Mỗi service được kiểm tra trong môi trường cô lập; không gộp dữ liệu hoặc trạng thái giữa các service.
- Truy vết FR/UC sang ca kiểm thử phải đầy đủ và nhất quán với tài liệu thiết kế.

## 2. Ma trận truy vết FR/UC → ca kiểm thử

| FR/UC | Ca kiểm thử | Loại | Kỳ vọng chính |
| --- | --- | --- | --- |
| FR-001 / UC-001 | TC-001 đăng ký hợp lệ | API | Tạo tài khoản, mật khẩu được băm, không tự cấp quyền nghiệp vụ. |
| FR-001 / BR-001 | TC-002 trùng định danh | API | Từ chối email/SĐT trùng sau chuẩn hóa. |
| FR-002 / UC-002 | TC-003 đăng nhập đúng | API | Cấp phiên có danh tính, quyền và thời hạn. |
| FR-002 / BR-002 | TC-004 đăng nhập sai | API | Không trả hash/token; thông báo lỗi an toàn. |
| FR-003 / UC-003 | TC-005 logout và refresh | API | Thu hồi phiên; refresh rotation vô hiệu token cũ. |
| FR-004 / UC-004 | TC-006 sửa hồ sơ | API | Chỉ sửa được hồ sơ của chủ thể; không sửa quyền. |
| FR-005 / UC-005 | TC-007 quản trị tài khoản | API | Tạo/sửa/khóa có audit; không tự nâng quyền. |
| FR-006 / UC-006 | TC-008 gán vai trò | API | Gán `role_name` hợp lệ; ghi lịch sử; hiệu lực lên phiên. |
| FR-007 / UC-007 | TC-009 xem thực đơn | API | Trả chi nhánh/món được công bố. |
| FR-008 / UC-008 | TC-010 quản lý chi nhánh | API | Cập nhật có kiểm tra ảnh hưởng phiên/đơn. |
| FR-009 / UC-009 | TC-011 quản lý món | API | Giá và trạng thái bán được Restaurant xác nhận. |
| FR-010–FR-012 / UC-010–UC-012 | TC-012 vòng đời bàn | Integration | Một phiên hoạt động/bàn; gộp/chuyển bàn; đóng khi đủ điều kiện. |
| FR-013 / UC-013 | TC-013 thêm/sửa/xóa dòng | API | Tổng tạm tính đúng; xóa không dùng số lượng âm. |
| FR-014 / UC-014 | TC-014 chốt quote | Integration | Snapshot → reserve → quote version; không thu tiền. |
| FR-015 / UC-015 | TC-015 báo giá lại | Integration | Giữ hold mới rồi release hold cũ; ack sau commit. |
| FR-016 / UC-016 | TC-016 hủy đơn | Integration | Vô hiệu quote; release hold chưa consume; không hủy khi tiền chưa rõ. |
| FR-017 / UC-017 | TC-017 theo dõi đơn | API | Trạng thái tiền/tồn nhất quán; không suy diễn `CONFIRMED`. |
| FR-018 / UC-018 / BR-020 | TC-018 bếp | Integration | Chuyển trạng thái hợp lệ; không trừ tồn lần hai. |
| FR-020–FR-023 / UC-019–UC-022 / BR-019 | TC-019 nhập liệu kho | API | Nguyên liệu, kho, BOM, lô/nguồn hợp lệ. |
| FR-024 / UC-023 | TC-020 xuất nguyên liệu | Integration | Có truy vết; không trừ tồn hai lần. |
| FR-025–FR-026 / UC-024–UC-025 / BR-019 | TC-021 kiểm kê và điều chỉnh | Integration | Kiểm kê không tự đổi tồn; điều chỉnh cần duyệt và audit. |
| FR-027 / UC-026 | TC-022 tra cứu tồn | API | Phân biệt physical, reserved, available; cảnh báo đúng ngưỡng. |
| FR-028 / UC-027 / BR-019 | TC-023 giữ nguyên liệu | Integration | Reserve nguyên tử, TTL, chống trùng. |
| FR-029 / UC-028 / BR-019 | TC-024 consume/release | Integration | Consume reserved sau tiền rõ; release chỉ hold chưa consume. |
| FR-029 / BR-008 / BR-019 | TC-025 chốt sổ cuối ngày | Integration | Physical chỉ giảm khi Quản lý đối soát. |
| FR-030 / UC-029 | TC-026 khóa attempt | Integration | Quote khóa, hold được bảo vệ, idempotency key có hiệu lực. |
| FR-031 / FR-044 / BR-021 / UC-030 | TC-027 cổng thanh toán | Integration | sepay.vn là mặc định; định tuyến theo method/provider/priority; chứng cứ riêng từng provider; không có luồng hoàn tiền. |
| FR-032 / UC-031 | TC-028 tiền mặt | API | Thu ngân có quyền xác nhận; chặn xác nhận lặp. |
| FR-033 / UC-032 | TC-029 xác nhận kết quả | Integration | Xác minh nguồn/chữ ký; `paid_at` ổn định; outbox được ghi. |
| FR-042 / BR-009 | TC-030 tiền chưa rõ | Integration | Giữ `PAYMENT_PENDING`; không expire/release hold; phát đối soát. |
| FR-034 / UC-033 | TC-031 tra cứu giao dịch | API | Phân biệt pending/failed/success; biên nhận đủ điều kiện. |
| FR-035 / UC-034 | TC-032 quản lý ưu đãi | API | Cấu hình có phiên bản; bảo toàn lịch sử consume. |
| FR-036 / UC-035 | TC-033 áp mã | Integration | Kiểm tra điều kiện; giảm giá không áp dụng hai lần. |
| FR-037 / UC-036 | TC-034 giữ/chốt voucher | Integration | Không vượt hạn mức; cộng dồn theo thứ tự ưu tiên. |
| FR-038 / UC-037 | TC-035 báo cáo ưu đãi | API | Phân biệt reserved/consumed/released; nêu độ trễ. |
| FR-039 / BR-004 | TC-036 phân quyền và scope | API | Từ chối truy cập ngoài phạm vi; không tiết lộ dữ liệu. |
| FR-040 / BR-011 | TC-037 điều kiện confirmed | Integration | Chỉ confirmed khi payment success và `StockConsumed`. |
| FR-041 / BR-018 | TC-038 database per service | Kiến trúc | Không JOIN chéo; HTTP qua BaseClient; sự kiện qua broker. |
| FR-042 / BR-010 | TC-039 idempotency và outbox | Integration | Event lặp không tạo tác động kép; ack sau commit. |
| FR-043 / BR-017 | TC-040 bảo toàn lịch sử | API | Xóa mềm; không ẩn danh; audit đầy đủ. |

## 3. Phân lớp kiểm thử

### 3.1. Unit test

- Schema Pydantic: chấp nhận/reject field, chuẩn hóa email/SĐT, kiểu tiền tệ.
- Domain service: tính tổng, thuế, giảm giá; chuyển trạng thái hợp lệ/không hợp lệ.
- Helper idempotency và bitmask: `(role_bitmask & required_bit) == required_bit`.
- Client wrapper: timeout, lỗi upstream được chuyển thành lỗi service hiện tại.
- Outbox/dedup: ghi trong cùng giao dịch; bản ghi trùng bị bỏ qua.

### 3.2. Integration test

- Mỗi service với database riêng trong môi trường cô lập.
- PostgreSQL cho hành vi ràng buộc, transaction và lock; SQLite chỉ cho kiểm tra nhanh không thay thế PostgreSQL.
- Broker giả hoặc broker thật theo môi trường kiểm thử; kiểm tra phát lại và DLQ.
- Hợp đồng sự kiện: envelope có `event_id`, `version`, `timestamp`, `correlation_id`.
- Luồng liên service trọng yếu: UC-014, UC-029, UC-032, UC-024/UC-028.

### 3.3. API/functional test

- Happy path theo từng UC trong bảng truy vết.
- Edge case: số lượng âm, quote hết hạn, hold hết hạn nhưng tiền chưa rõ, voucher không hợp lệ.
- Error path: 401/403/404/409/422 theo error envelope; không lộ stack trace hay dữ liệu nhạy cảm.
- Authorization: vai trò, sở hữu và phạm vi chi nhánh theo `INTEGRATION_SECURITY.md`.

### 3.4. Load và SLA

| Kịch bản | Mục tiêu baseline | Metric quan sát |
| --- | --- | --- |
| 50–100 người dùng đồng thời trên Docker Compose local | Theo NFR-001 | `http_request_duration_seconds` p95 < 500ms. |
| Checkout cao điểm | Không vượt tồn | `stock_holds_active`, `dedup_duplicates_total`. |
| Payment retry | Không thu trùng | `payments_succeeded_total`, `outbox_pending_total`. |
| Email backlog | Không mất email | `email_queue_depth`, `email_delivery_failures_total`. |
| Public access | Ổn định qua tunnel | Error rate qua Nginx/tunnel. |

Ngưỡng SLA trên là baseline thiết kế cho phạm vi đồ án; dùng làm tiêu chí quan sát trong demo và kiểm thử.

## 4. Tiêu chí dừng và báo cáo

- Không báo đạt nếu còn ca nào trong bảng truy vết chưa có ca kiểm thử tương ứng.
- Không báo đạt nếu hành vi quan sát được khác kỳ vọng thiết kế đã chốt.
- Báo cáo phải nêu rõ phạm vi đã kiểm tra, kết quả từng service và blocker nếu có.
- Không dùng kết quả của service này để bù cho service khác.

## 5. Liên kết

- [Tổng quan Use Case](USE_CASE.md)
- [Kiến trúc](ARCHITECTURE.md)
- [Tích hợp và bảo mật](INTEGRATION_SECURITY.md)
- [Triển khai và giám sát](DEPLOYMENT_MONITORING.md)
- [Runbook demo](DEMO_RUNBOOK.md)
