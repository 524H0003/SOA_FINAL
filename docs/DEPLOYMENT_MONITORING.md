# Triển khai và giám sát — SOA_FINAL

## 1. Phạm vi

Tài liệu mô tả topology triển khai baseline, cách công khai hệ thống qua Internet và thiết kế giám sát bằng Prometheus/Grafana. Đây là cấu hình thiết kế, không phải báo cáo hiện trạng. Các giá trị cụ thể là baseline cho phạm vi đồ án.

Sơ đồ minh họa: [Deployment Topology](diagrams/07-architecture/deployment-diagram.puml) / [PNG](public/07-architecture/deployment-diagram.png).

## 2. Topology baseline

| Tầng | Thành phần | Vai trò |
| --- | --- | --- |
| Client | Web App, Admin Portal | Giao diện người dùng và quản trị. |
| Public access | ngrok | Công khai HTTPS mà không mở cổng inbound trực tiếp tới máy chủ. |
| Edge | Nginx reverse proxy | TLS termination, route theo service, giới hạn request, header bảo mật. |
| Core services | User Auth, Restaurant, Order, Inventory, Payment, Promotion | Xử lý nghiệp vụ. |
| Support service | Email | Gửi email giao dịch. |
| Data | Mỗi service một database | Database per Service theo BR-018. |
| Infrastructure | RabbitMQ, Prometheus, Grafana | Chuyển sự kiện, thu thập và hiển thị metrics. |

Luồng công khai: `Internet → Public Tunnel → Nginx → service`. Service và database chỉ liên lạc qua tên service nội bộ trong mạng Compose. Không công khai trực tiếp cổng database.

## 3. Docker Compose — cấu hình baseline

### 3.1. Service và database

- Bảy service ứng dụng, mỗi service có một database riêng.
- Mỗi database có `healthcheck` riêng.
- Mỗi service khai báo `depends_on` với điều kiện `service_healthy` cho database tương ứng.
- Service API có endpoint `/health` và được đưa vào `healthcheck` của Compose.
- Broker có healthcheck và là điều kiện phụ thuộc của service phát/consumer sự kiện khi cần.
- Prometheus và Grafana là thành phần hạ tầng, không phải dependency nghiệp vụ của service.

### 3.2. Biến môi trường

Nhóm biến môi trường baseline, quản lý qua `pydantic_settings.BaseSettings`:

| Nhóm | Ví dụ tên biến | Mục đích |
| --- | --- | --- |
| Database | `DATABASE_URL` | Kết nối database riêng của service. |
| Broker | `RABBITMQ_URL`, `EXCHANGE_NAME`, `DLQ_NAME` | Kết nối và hợp đồng sự kiện. |
| Auth | `SESSION_SECRET`, `SESSION_TTL`, `REFRESH_TTL` | Bảo vệ và quản lý vòng đời phiên cookie. |
| Payment | `PAYMENT_GATEWAY_CONFIG`, `SEPAY_CONFIG` | Danh sách cấu hình provider active; `SEPAY_CONFIG` là cổng demo mặc định. |
| Email | `GMAIL_SMTP_HOST`, `GMAIL_SMTP_PORT`, `GMAIL_SMTP_USER` | Cấu hình Gmail SMTP cho email giao dịch. |
| Observability | `METRICS_ENABLED`, `LOG_LEVEL` | Bật `/metrics` và mức log. |
| Public access | `PUBLIC_BASE_URL`, `TUNNEL_TOKEN` | URL công khai và token tunnel. |

Giá trị production không được lưu trong repository. Dùng secret store hoặc biến môi trường của môi trường triển khai.

### 3.3. Volume và dữ liệu

| Volume | Nội dung | Ghi chú |
| --- | --- | --- |
| `user_auth_db_data` … `email_db_data` | Dữ liệu bảy database | Tách riêng theo service. |
| `prometheus_data` | Time-series metrics | Cấu hình retention theo dung lượng được duyệt. |
| `grafana_data` | Dashboard, datasource và alert rule | Sao lưu cùng cấu hình quan sát. |
| `broker_data` | Queue và trạng thái broker | Cần cho phát lại có kiểm soát. |

Không mount source code vào container production. Không dùng volume dùng chung giữa hai database service.

### 3.4. Nginx và public tunnel

- Nginx nhận HTTPS từ tunnel và chuyển tiếp nội bộ theo prefix logic của từng service.
- Cấu hình `proxy_set_header` cho `X-Request-ID`, `X-Forwarded-For` và `X-Forwarded-Proto` để correlate log và metric.
- Bật CORS theo danh sách origin được phê duyệt; không dùng wildcard cho credential request.
- Giới hạn request theo IP và theo tài khoản cho thao tác nhạy cảm như đăng nhập và thanh toán.
- ngrok tạo URL HTTPS công khai trỏ tới Nginx. Không mở cổng service trực tiếp ra Internet.
- URL công khai được kiểm tra bằng request `/health` và một luồng demo tối thiểu trước khi bàn giao.

## 4. Chiến lược quan sát

### 4.1. Prometheus

Mỗi service và broker expose `/metrics` ở dạng Prometheus text. Prometheus scrape theo tên service nội bộ. Cấu hình baseline:

| Job | Target | Interval | Timeout |
| --- | --- | --- | --- |
| `user-auth-service` | service nội bộ | 15s | 5s |
| `restaurant-service` | service nội bộ | 15s | 5s |
| `order-service` | service nội bộ | 15s | 5s |
| `inventory-service` | service nội bộ | 15s | 5s |
| `payment-service` | service nội bộ | 15s | 5s |
| `promotion-service` | service nội bộ | 15s | 5s |
| `email-service` | service nội bộ | 15s | 5s |
| `rabbitmq` | broker nội bộ | 15s | 5s |

Mọi metric có nhãn `service`, `operation` và `env`. Metric nghiệp vụ có thêm nhãn `status`, `reason` hoặc `state` khi cần phân tích. Không đưa dữ liệu nhạy cảm như email, số điện thoại, token hay số tiền vào nhãn.

### 4.2. Metric catalog

| Nhóm | Metric | Ý nghĩa |
| --- | --- | --- |
| RED | `http_requests_total` | Số request theo service, operation, status. |
| RED | `http_request_errors_total` | Số request lỗi 4xx/5xx theo lý do. |
| RED | `http_request_duration_seconds` | Phân vị latency theo operation. |
| Reliability | `outbox_pending_total` | Số bản ghi chờ publish. |
| Reliability | `dlq_messages_total` | Số sự kiện vào DLQ. |
| Reliability | `dedup_duplicates_total` | Số yêu cầu/sự kiện trùng bị bỏ qua. |
| Order | `orders_confirmed_total` | Số đơn chuyển `CONFIRMED`. |
| Order | `orders_cancelled_total` | Số đơn hủy theo lý do. |
| Payment | `payments_succeeded_total` | Số attempt có kết quả thành công. |
| Payment | `payments_pending_total` | Số attempt ở `PAYMENT_PENDING`. |
| Payment | `payment_reconciliation_required_total` | Số ca cần đối soát. |
| Inventory | `stock_holds_active` | Số hold đang hoạt động. |
| Inventory | `stock_holds_aged_seconds` | Tuổi hold theo trạng thái bảo vệ. |
| Inventory | `stock_consumed_total` | Số reserved hold đã consume. |
| Inventory | `stock_reconciled_total` | Số lần chốt sổ vật lý. |
| Promotion | `voucher_holds_active` | Số lượt voucher đang giữ. |
| Promotion | `voucher_consumed_total` | Số lượt voucher đã chốt. |
| Email | `email_queue_depth` | Số email chờ gửi. |
| Email | `email_delivery_failures_total` | Số lần gửi thất bại. |

### 4.3. Dashboard Grafana

| Panel | Câu hỏi trả lời |
| --- | --- |
| Service health | Service nào đang up/down, healthcheck có ổn định không. |
| Request rate | Lưu lượng theo service và operation. |
| Error rate | Tỷ lệ lỗi theo service, status và reason. |
| Latency p95/p99 | Service nào vượt ngưỡng 500ms của NFR-001. |
| Order funnel | snapshot → hold → payment → consume → confirmed; điểm rớt ở đâu. |
| Payment state | Phân bố `PENDING`, `PAYMENT_PENDING`, `SUCCEEDED`, `FAILED`, `RECONCILING`. |
| Hold aging | Hold nào bị bảo vệ quá lâu do tiền chưa rõ. |
| Outbox/DLQ | Sự kiện nào chưa publish hoặc cần đối soát. |
| Inventory reconciliation | Số lần chốt sổ và chênh lệch theo kỳ. |
| Email delivery | Độ sâu queue và tỷ lệ gửi thất bại. |
| Public access | Tỷ lệ lỗi đi qua tunnel/Nginx và độ trễ edge. |

Dashboard có biến `service`, `env` và `window` để lọc nhanh trong demo và sự cố.

### 4.4. Ngưỡng cảnh báo baseline

| Cảnh báo | Điều kiện baseline | Hành vi |
| --- | --- | --- |
| High error rate | Error rate > 5% trong 5 phút | Kiểm tra log correlate bằng `X-Request-ID`. |
| High latency | p95 > 500ms trong 10 phút | Đối chiếu NFR-001 và truy vết operation chậm. |
| Pending payment growth | `payments_pending_total` tăng liên tục 10 phút | Kiểm tra sepay.vn và nhánh đối soát. |
| Reconciliation spike | `payment_reconciliation_required_total` tăng bất thường | Mở ca đối soát; không tự release hold. |
| Outbox backlog | `outbox_pending_total` không giảm trong 5 phút | Kiểm tra broker và retry policy. |
| DLQ message | `dlq_messages_total` tăng | Đối soát sự kiện theo `event_id`. |
| Email backlog | `email_queue_depth` tăng 15 phút | Kiểm tra Gmail SMTP. |
| Public endpoint down | `/health` qua tunnel thất bại 2 lần liên tiếp | Kiểm tra tunnel và Nginx. |

Các ngưỡng trên là baseline thiết kế cho phạm vi đồ án; có thể tinh chỉnh khi có SLA vận hành chính thức.

## 5. Kiểm tra triển khai

1. `docker compose config` hợp lệ với đầy đủ bảy service, bảy database, broker, Prometheus và Grafana.
2. Mỗi database đạt `healthy` trước khi service tương ứng khởi động.
3. `/health` của bảy service phản hồi qua mạng nội bộ và qua URL công khai.
4. Prometheus thấy đầy đủ target `UP`.
5. Grafana hiển thị đủ panel trong mục 4.3 và truy vết được một request bằng `X-Request-ID`.
6. Một luồng demo tạo được `orders_confirmed_total`, `stock_consumed_total` và `payments_succeeded_total`.
7. Một luồng lỗi tạo được `payment_reconciliation_required_total` mà không release hold.
8. URL công khai dùng HTTPS và không lộ cổng database hay cổng nội bộ service.

## 6. Liên kết

- [Kiến trúc](ARCHITECTURE.md)
- [Tích hợp và bảo mật](INTEGRATION_SECURITY.md)
- [Kế hoạch kiểm thử](TEST_PLAN.md)
- [Runbook demo](DEMO_RUNBOOK.md)
- [Rubric](assignment_resources/rubric.md)
