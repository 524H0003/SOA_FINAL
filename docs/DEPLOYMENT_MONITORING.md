# Triển khai và giám sát — SOA_FINAL

## 1. Phạm vi

Tài liệu mô tả cấu trúc triển khai cơ sở, cách công khai hệ thống qua Internet và thiết kế giám sát bằng Prometheus/Grafana, nhất quán với [Sơ đồ triển khai](diagrams/07-architecture/deployment-diagram.puml) và [Sơ đồ thành phần](diagrams/07-architecture/component-diagram.puml).

## 2. Cấu trúc triển khai cơ sở thiết kế

| Tầng | Thành phần | Vai trò |
| --- | --- | --- |
| Client | Ứng dụng web thống nhất (SPA — React/Vite) | Giao diện hợp nhất gồm Cổng Khách hàng QR và Cổng Điều hành Nhân sự (Phục vụ POS, Bếp KDS, kho & PO, Quản lý, Marketing, Quản trị HTTT). |
| Truy cập công khai | `ngrok` | Công khai HTTPS mà không mở cổng inbound trực tiếp tới máy chủ. |
| Lớp biên | Nginx reverse proxy | Kết thúc TLS, phục vụ SPA tĩnh, định tuyến REST API `/api/v1/*` tới từng service, định tuyến `/media/*` tới Imgproxy, giới hạn yêu cầu và thiết lập header bảo mật. |
| Service lõi | User Auth, Restaurant, Order, Inventory, Payment, Promotion | Xử lý toàn bộ **44 Use Case (`UC-001`–`UC-044`)**. |
| Service hạ tầng | Media Service | Quản lý upload/xóa đối tượng ảnh và cấp `object_key` cho Restaurant. |
| Dữ liệu | Mỗi service một cơ sở dữ liệu PostgreSQL | Cơ sở dữ liệu riêng cho từng service theo `BR-018` (**6 cơ sở dữ liệu riêng biệt**). |
| Hạ tầng | RabbitMQ, Prometheus, Grafana, MinIO, Imgproxy | Chuyển sự kiện, thu thập/hiển thị số liệu, lưu trữ đối tượng ảnh và phân phối/tối ưu ảnh. |
| Service bên ngoài | `sepay.vn` (mặc định), các cổng thanh toán mở rộng | Cổng thanh toán trực tuyến VietQR và webhook xác nhận chuyển khoản. |

Luồng công khai: `Internet → Đường hầm công khai (ngrok) → Nginx → Ứng dụng web thống nhất / Services`. Service và cơ sở dữ liệu chỉ liên lạc qua tên service nội bộ trong mạng Compose. Không công khai trực tiếp cổng cơ sở dữ liệu.

## 3. Docker Compose — cấu hình cơ sở thiết kế

### 3.1. Service và cơ sở dữ liệu

- **Sáu service nghiệp vụ**, mỗi service có một cơ sở dữ liệu PostgreSQL riêng.
- Media Service là service API hạ tầng, không có cơ sở dữ liệu PostgreSQL; dùng MinIO làm kho đối tượng.
- Mỗi cơ sở dữ liệu có `healthcheck` riêng.
- Mỗi service nghiệp vụ khai báo `depends_on` với điều kiện `service_healthy` cho cơ sở dữ liệu tương ứng.
- Mỗi service API, gồm Media Service, có endpoint `/health` và được đưa vào `healthcheck` của Compose.
- MinIO có `healthcheck`; `minio-init` tạo bucket và chính sách tải xuống công khai trước khi Media Service và Imgproxy phục vụ ảnh.
- RabbitMQ có healthcheck và là điều kiện phụ thuộc của các service phát/nhận sự kiện.
- Prometheus và Grafana là thành phần hạ tầng quan sát, không phải dependency nghiệp vụ của service.

### 3.2. Biến môi trường

Nhóm biến môi trường cơ sở thiết kế, quản lý qua cấu hình có kiểu dữ liệu rõ ràng:

| Nhóm | Ví dụ tên biến | Mục đích |
| --- | --- | --- |
| Cơ sở dữ liệu | `DATABASE_URL` | Kết nối cơ sở dữ liệu riêng của service. |
| Bộ trung chuyển | — | `RABBITMQ_URL`, `EXCHANGE_NAME`, `DLQ_NAME` và cấu hình tiến trình nền là giá trị cố định trong `BaseSettings`; không lặp lại trong Compose. |
| Xác thực | `SECRET_KEY`, `SESSION_INACTIVITY_MINUTES`, `REFRESH_TOKEN_EXPIRE_DAYS`, `COOKIE_SECURE`, `CORS_ORIGINS` | Bảo vệ phiên cookie và danh sách nguồn gốc được phê duyệt. |
| Service URLs | — | Địa chỉ nội bộ (`http://<service-name>`) là giá trị cố định, khai báo mặc định trong `BaseSettings` của từng service; không lặp lại trong Compose. |
| Thanh toán | `PAYMENT_GATEWAY_CONFIG`, `SEPAY_BANK_CODE`, `SEPAY_ACCOUNT_NUMBER`, `SEPAY_ACCOUNT_NAME`, `SEPAY_WEBHOOK_API_KEY` | Cấu hình cổng thanh toán đang hoạt động và khóa xác thực webhook `sepay.vn` (từ chối mặc định). |
| Khả năng quan sát | — | `/metrics` luôn bật và `LOG_LEVEL = INFO` theo mặc định trong `BaseSettings`; không khai báo trong Compose. |
| Truy cập công khai | `PUBLIC_BASE_URL`, `NGROK_AUTHTOKEN` | URL công khai và token tunnel. |
| Media | `MINIO_ROOT_USER`, `MINIO_ROOT_PASSWORD`, `MINIO_BUCKET`, `MINIO_REGION`, `IMGPROXY_MAX_SRC_RESOLUTION`, `MEDIA_BASE_URL` | Thông tin đăng nhập MinIO, bucket/region, giới hạn ảnh nguồn và base URL phân phối ảnh. |

Giá trị thật không được lưu trong repository. Mọi giá trị cấu hình runtime do người dùng cung cấp phải được khai báo trong khối `environment:` của `services/docker-compose.yml` (kể cả khi dùng secret store, giá trị vẫn được inject vào Compose). Không tạo/copy file `.env*` cho service, không dùng `env_file:`, không cấu hình biến môi trường trong code, Dockerfile, script hay file cấu hình công cụ. Giá trị mặc định trong `BaseSettings` được phép để dev/test; `ENV` toolchain của Dockerfile và `env:` của CI không phải cấu hình runtime ứng dụng. Interpolation `${VAR:-default}` trong Compose được phép vì nơi khai báo vẫn là Compose.

### 3.3. Volume và dữ liệu

| Tập dữ liệu | Nội dung | Ghi chú |
| --- | --- | --- |
| `user_auth_db_data` … `promotion_db_data` | Dữ liệu **sáu cơ sở dữ liệu** | Tách riêng hoàn toàn theo service. |
| `prometheus_data` | Số liệu chuỗi thời gian | Cấu hình retention theo dung lượng được duyệt. |
| `grafana_data` | Bảng điều khiển, nguồn dữ liệu và quy tắc cảnh báo | Sao lưu cùng cấu hình quan sát. |
| `broker_data` | Hàng đợi và trạng thái RabbitMQ | Cần cho phát lại sự kiện có kiểm soát. |
| `minio_data` | Đối tượng ảnh thực đơn | Tách khỏi cơ sở dữ liệu nghiệp vụ; sao lưu cùng cấu hình bucket. |

Không mount source code vào container production. Không dùng volume dùng chung giữa hai service cơ sở dữ liệu.

### 3.4. Nginx và đường hầm công khai

- Nginx nhận HTTPS từ tunnel, phục vụ bản build Frontend SPA và chuyển tiếp nội bộ `/api/v1/...` tới từng service (bảo đảm khớp đường dẫn chính xác, không rơi về `index.html`).
- Nginx chuyển `/api/v1/media` tới Media Service, `/api/docs/media/openapi.json` tới tài liệu API của Media Service và `/media/insecure/plain/s3://...` tới Imgproxy; giữ dấu gạch chéo trong đường dẫn nguồn S3.
- Cấu hình `proxy_set_header` cho `X-Request-ID`, `X-Forwarded-For` và `X-Forwarded-Proto` để đối chiếu log và số liệu.
- Bật CORS theo danh sách nguồn gốc được phê duyệt; không dùng wildcard cho yêu cầu kèm thông tin xác thực.
- Giới hạn request theo IP và theo tài khoản cho thao tác đăng ký, đăng nhập và thanh toán.
- `ngrok` tạo URL HTTPS công khai trỏ tới Nginx để trình duyệt khách hàng và webhook `sepay.vn` truy cập an toàn. Không mở cổng service hoặc cơ sở dữ liệu trực tiếp ra Internet.

## 4. Chiến lược quan sát

### 4.1. Prometheus

Mỗi service API, tiến trình nền, và RabbitMQ công bố `/metrics` ở dạng văn bản Prometheus. Nhãn `path` dùng mẫu tuyến (ví dụ `/api/v1/orders/{order_id}`) để tránh bùng nổ cardinality theo UUID. Prometheus thu thập theo tên service nội bộ:

| Công việc | Mục tiêu | Khoảng cách | Thời gian chờ | Mô tả |
| --- | --- | --- | --- | --- |
| `user-auth-service` | service nội bộ | 15s | 5s | API service |
| `restaurant-service` | service nội bộ | 15s | 5s | API service |
| `order-service` | service nội bộ | 15s | 5s | API service |
| `inventory-service` | service nội bộ | 15s | 5s | API service |
| `payment-service` | service nội bộ | 15s | 5s | API service |
| `promotion-service` | service nội bộ | 15s | 5s | API service |
| `media-service` | service nội bộ | 15s | 5s | API service hạ tầng |
| `order-worker` | tiến trình nền nội bộ | 15s | 5s | Tiến trình nền xử lý sự kiện |
| `payment-worker` | tiến trình nền nội bộ | 15s | 5s | Tiến trình nền xử lý sự kiện |
| `inventory-worker` | tiến trình nền nội bộ | 15s | 5s | Tiến trình nền xử lý sự kiện |
| `promotion-worker` | tiến trình nền nội bộ | 15s | 5s | Tiến trình nền xử lý sự kiện |
| `rabbitmq` | bộ trung chuyển nội bộ | 15s | 5s | Bộ trung chuyển thông điệp |

Tổng cộng **12 mục tiêu** (7 API service gồm 6 nghiệp vụ và Media + 4 tiến trình nền + 1 RabbitMQ).

### 4.2. Danh mục số liệu

| Nhóm | Số liệu | Ý nghĩa |
| --- | --- | --- |
| RED | `http_requests_total` | Số yêu cầu theo service, mẫu tuyến, trạng thái. |
| RED | `http_request_errors_total` | Số yêu cầu lỗi 4xx/5xx theo lý do. |
| RED | `http_request_duration_seconds` | Phân vị độ trễ theo mẫu tuyến. |
| Độ tin cậy | `outbox_pending_total` | Số bản ghi chờ xuất bản. |
| Độ tin cậy | `dlq_messages_total` | Số sự kiện vào DLQ. |
| Độ tin cậy | `dedup_duplicates_total` | Số yêu cầu/sự kiện trùng bị bỏ qua. |
| Order | `orders_confirmed_total` | Số đơn chuyển `CONFIRMED`. |
| Order | `orders_cancelled_total` | Số đơn hủy theo lý do. |
| Payment | `payments_succeeded_total` | Số attempt có kết quả thành công (đơn lẻ và gộp phiên bàn). |
| Payment | `payments_pending_total` | Số attempt ở `PENDING_CASH` / `PAYMENT_PENDING`. |
| Payment | `payment_reconciliation_required_total` | Số ca cần đối soát. |
| Inventory | `stock_holds_active` | Số giữ chỗ đang hoạt động. |
| Inventory | `stock_holds_aged_seconds` | Tuổi giữ chỗ theo trạng thái bảo vệ. |
| Inventory | `stock_consumed_total` | Số giữ chỗ đã tiêu thụ. |
| Inventory | `stock_reconciled_total` | Số lần chốt sổ vật lý và nhận hàng PO. |
| Promotion | `voucher_holds_active` | Số lượt mã ưu đãi đang giữ. |
| Promotion | `voucher_consumed_total` | Số lượt mã ưu đãi đã chốt. |

### 4.3. Bảng điều khiển Grafana

| Bảng điều khiển | Câu hỏi trả lời |
| --- | --- |
| Tình trạng service | Bảy service API (6 nghiệp vụ + Media) và bộ trung chuyển đang up/down, healthcheck có ổn định không. |
| Tỷ lệ yêu cầu | Lưu lượng theo service và thao tác. |
| Tỷ lệ lỗi | Tỷ lệ lỗi theo service, trạng thái và lý do. |
| Độ trễ p95/p99 | Service nào vượt ngưỡng 500ms của `NFR-001`. |
| Phễu đơn hàng | bản chụp → giữ chỗ → thanh toán → tiêu thụ → xác nhận; điểm rớt ở đâu. |
| Trạng thái thanh toán | Phân bố `CREATED`, `PENDING`, `PENDING_CASH`, `PAYMENT_PENDING`, `SUCCEEDED`, `FAILED`, `RECONCILING`. |
| Độ cũ của giữ chỗ | Giữ chỗ nào bị bảo vệ quá lâu do tiền chưa rõ. |
| Outbox/DLQ | Sự kiện nào chưa xuất bản hoặc cần đối soát. |
| Đối soát tồn kho | Số lần chốt sổ, xuất hủy và biến động nhận hàng PO theo kỳ. |
| Truy cập công khai | Tỷ lệ lỗi đi qua tunnel/Nginx và độ trễ lớp biên. |

### 4.4. Ngưỡng cảnh báo cơ sở thiết kế

| Cảnh báo | Điều kiện cơ sở | Hành vi |
| --- | --- | --- |
| Tỷ lệ lỗi cao | Tỷ lệ lỗi > 5% trong 5 phút | Kiểm tra log đối chiếu bằng `X-Request-ID`. |
| Độ trễ cao | `p95 > 500ms` trong 10 phút | Đối chiếu `NFR-001` và truy vết thao tác chậm. |
| Thanh toán chờ tăng | `payments_pending_total` tăng liên tục 10 phút | Kiểm tra `sepay.vn` và nhánh đối soát. |
| Đột biến đối soát | `payment_reconciliation_required_total` tăng bất thường | Mở ca đối soát; không tự giải phóng giữ chỗ. |
| Tồn đọng outbox | `outbox_pending_total` không giảm trong 5 phút | Kiểm tra RabbitMQ và chính sách thử lại. |
| Thông điệp DLQ | `dlq_messages_total` tăng | Đối soát sự kiện theo `event_id`. |
| Endpoint công khai ngừng hoạt động | `/health` qua tunnel thất bại 2 lần liên tiếp | Kiểm tra tunnel và Nginx. |

## 5. Kiểm tra triển khai

1. `docker compose config` hợp lệ với đầy đủ bảy service API (6 nghiệp vụ + Media), sáu cơ sở dữ liệu, bốn tiến trình nền, RabbitMQ, MinIO, `minio-init`, Imgproxy, Prometheus, Grafana và `ngrok`.
2. Mỗi cơ sở dữ liệu đạt `healthy` trước khi service tương ứng khởi động.
3. `/health` của bảy service API và bốn tiến trình nền phản hồi qua mạng nội bộ.
4. Prometheus thấy đầy đủ 12 mục tiêu `UP` (7 service API + 4 tiến trình nền + RabbitMQ).
5. Grafana hiển thị đủ bảng điều khiển trong mục 4.3 và truy vết được một yêu cầu bằng `X-Request-ID`.
6. Một luồng demo tạo được `orders_confirmed_total`, `stock_consumed_total` và `payments_succeeded_total`.
7. Một luồng lỗi tạo được `payment_reconciliation_required_total` mà không giải phóng giữ chỗ.
8. URL công khai dùng HTTPS và không lộ cổng cơ sở dữ liệu hay cổng nội bộ service; ảnh công khai chỉ đi qua `/media/` của Nginx/Imgproxy.
9. Số liệu nghiệp vụ (`orders_confirmed_total`, `payments_succeeded_total`, `stock_consumed_total`, `voucher_consumed_total`, `outbox_pending_total`, `dedup_duplicates_total`) có mẫu > 0 sau luồng demo.
10. Nguồn dữ liệu Grafana UID `Prometheus` và bảng điều khiển UID `soa-final-overview` đã được thiết lập đúng.

## 6. Liên kết

- [Kiến trúc](ARCHITECTURE.md)
- [Tích hợp và bảo mật](INTEGRATION_SECURITY.md)
- [Kế hoạch kiểm thử](TEST_PLAN.md)
- [Sổ tay demo](DEMO_RUNBOOK.md)
- [Tiêu chí đánh giá](assignment_resources/rubric.md)
