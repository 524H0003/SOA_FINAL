# Triển khai và giám sát — SOA_FINAL

## 1. Phạm vi

Tài liệu mô tả topology triển khai baseline, cách công khai hệ thống qua Internet và thiết kế giám sát bằng Prometheus/Grafana, nhất quán với [Deployment Diagram](diagrams/07-architecture/deployment-diagram.puml) và [Component Diagram](diagrams/07-architecture/component-diagram.puml).

## 2. Topology baseline

| Tầng | Thành phần | Vai trò |
| --- | --- | --- |
| Client | Unified Web App (SPA — React/Vite) | Giao diện hợp nhất gồm Cổng Khách hàng QR và Cổng Điều hành Nhân sự (Phục vụ POS, Bếp KDS, Kho & PO, Quản lý, Marketing, Quản trị Hệ thống). |
| Public access | `ngrok` | Công khai HTTPS mà không mở cổng inbound trực tiếp tới máy chủ. |
| Edge | Nginx reverse proxy | TLS termination, phục vụ Static SPA, route REST API `/api/v1/*` tới từng service, giới hạn request và thiết lập header bảo mật. |
| Core services | User Auth, Restaurant, Order, Inventory, Payment, Promotion | Xử lý toàn bộ **44 Use Case (`UC-001`–`UC-005`, `UC-007`–`UC-045`, lược bỏ `UC-006`)**. |
| Data | Mỗi service một database PostgreSQL | Database per Service theo `BR-018` (**6 database riêng biệt**). |
| Infrastructure | RabbitMQ, Prometheus, Grafana | Chuyển sự kiện, thu thập và hiển thị metrics. |
| External Services | `sepay.vn` (mặc định), các cổng thanh toán mở rộng | Cổng thanh toán trực tuyến VietQR và webhook xác nhận chuyển khoản. |

Luồng công khai: `Internet → Public Tunnel (ngrok) → Nginx → Unified Web App / Services`. Service và database chỉ liên lạc qua tên service nội bộ trong mạng Compose. Không công khai trực tiếp cổng database.

## 3. Docker Compose — cấu hình baseline

### 3.1. Service và database

- **Sáu service ứng dụng**, mỗi service có một database PostgreSQL riêng.
- Mỗi database có `healthcheck` riêng.
- Mỗi service khai báo `depends_on` với điều kiện `service_healthy` cho database tương ứng.
- Mỗi service API có endpoint `/health` và được đưa vào `healthcheck` của Compose.
- RabbitMQ có healthcheck và là điều kiện phụ thuộc của các service phát/nhận sự kiện.
- Prometheus và Grafana là thành phần hạ tầng quan sát, không phải dependency nghiệp vụ của service.

### 3.2. Biến môi trường

Nhóm biến môi trường baseline, quản lý qua cấu hình có kiểu dữ liệu rõ ràng:

| Nhóm | Ví dụ tên biến | Mục đích |
| --- | --- | --- |
| Database | `DATABASE_URL` | Kết nối database riêng của service. |
| Broker | `RABBITMQ_URL`, `EXCHANGE_NAME`, `DLQ_NAME` | Kết nối và hợp đồng sự kiện. |
| Auth | `SECRET_KEY`, `SESSION_INACTIVITY_MINUTES`, `REFRESH_TOKEN_EXPIRE_DAYS`, `COOKIE_SECURE`, `CORS_ORIGINS` | Bảo vệ phiên cookie và danh sách origin được phê duyệt. |
| Service URLs | `USER_AUTH_SERVICE_URL`, `RESTAURANT_SERVICE_URL`, `ORDER_SERVICE_URL`, `INVENTORY_SERVICE_URL`, `PAYMENT_SERVICE_URL`, `PROMOTION_SERVICE_URL` | Địa chỉ nội bộ cho HTTP client liên service. |
| Payment | `PAYMENT_GATEWAY_CONFIG`, `SEPAY_BANK_CODE`, `SEPAY_ACCOUNT_NUMBER`, `SEPAY_ACCOUNT_NAME`, `SEPAY_WEBHOOK_API_KEY` | Cấu hình cổng thanh toán active và khóa xác thực webhook `sepay.vn` (fail-closed). |
| Observability | `METRICS_ENABLED`, `LOG_LEVEL` | Bật `/metrics` và mức log. |
| Public access | `PUBLIC_BASE_URL`, `NGROK_AUTHTOKEN` | URL công khai và token tunnel. |

Giá trị thật không được lưu trong repository. Sử dụng secret store hoặc tệp `.env` ngoài quản lý phiên bản của môi trường triển khai.

### 3.3. Volume và dữ liệu

| Volume | Nội dung | Ghi chú |
| --- | --- | --- |
| `user_auth_db_data` … `promotion_db_data` | Dữ liệu **sáu database** | Tách riêng hoàn toàn theo service. |
| `prometheus_data` | Time-series metrics | Cấu hình retention theo dung lượng được duyệt. |
| `grafana_data` | Dashboard, datasource và alert rule | Sao lưu cùng cấu hình quan sát. |
| `broker_data` | Queue và trạng thái RabbitMQ | Cần cho phát lại sự kiện có kiểm soát. |

Không mount source code vào container production. Không dùng volume dùng chung giữa hai database service.

### 3.4. Nginx và public tunnel

- Nginx nhận HTTPS từ tunnel, phục vụ bản build Frontend SPA và chuyển tiếp nội bộ `/api/v1/...` tới từng service (bảo đảm khớp đường dẫn chính xác, không rơi về `index.html`).
- Cấu hình `proxy_set_header` cho `X-Request-ID`, `X-Forwarded-For` và `X-Forwarded-Proto` để correlate log và metric.
- Bật CORS theo danh sách origin được phê duyệt; không dùng wildcard cho credential request.
- Giới hạn request theo IP và theo tài khoản cho thao tác đăng ký, đăng nhập và thanh toán.
- `ngrok` tạo URL HTTPS công khai trỏ tới Nginx để trình duyệt khách hàng và webhook `sepay.vn` truy cập an toàn. Không mở cổng service hoặc database trực tiếp ra Internet.

## 4. Chiến lược quan sát

### 4.1. Prometheus

Mỗi service và RabbitMQ expose `/metrics` ở dạng Prometheus text. Nhãn `path` dùng route template (ví dụ `/api/v1/orders/{order_id}`) để tránh bùng nổ cardinality theo UUID. Prometheus scrape theo tên service nội bộ:

| Job | Target | Interval | Timeout |
| --- | --- | --- | --- |
| `user-auth-service` | service nội bộ | 15s | 5s |
| `restaurant-service` | service nội bộ | 15s | 5s |
| `order-service` | service nội bộ | 15s | 5s |
| `inventory-service` | service nội bộ | 15s | 5s |
| `payment-service` | service nội bộ | 15s | 5s |
| `promotion-service` | service nội bộ | 15s | 5s |
| `rabbitmq` | broker nội bộ | 15s | 5s |

### 4.2. Metric catalog

| Nhóm | Metric | Ý nghĩa |
| --- | --- | --- |
| RED | `http_requests_total` | Số request theo service, route template, status. |
| RED | `http_request_errors_total` | Số request lỗi 4xx/5xx theo lý do. |
| RED | `http_request_duration_seconds` | Phân vị latency theo route template. |
| Reliability | `outbox_pending_total` | Số bản ghi chờ publish. |
| Reliability | `dlq_messages_total` | Số sự kiện vào DLQ. |
| Reliability | `dedup_duplicates_total` | Số yêu cầu/sự kiện trùng bị bỏ qua. |
| Order | `orders_confirmed_total` | Số đơn chuyển `CONFIRMED`. |
| Order | `orders_cancelled_total` | Số đơn hủy theo lý do. |
| Payment | `payments_succeeded_total` | Số attempt có kết quả thành công (đơn lẻ và gộp phiên bàn). |
| Payment | `payments_pending_total` | Số attempt ở `PENDING_CASH` / `PAYMENT_PENDING`. |
| Payment | `payment_reconciliation_required_total` | Số ca cần đối soát. |
| Inventory | `stock_holds_active` | Số hold đang hoạt động. |
| Inventory | `stock_holds_aged_seconds` | Tuổi hold theo trạng thái bảo vệ. |
| Inventory | `stock_consumed_total` | Số reserved hold đã consume. |
| Inventory | `stock_reconciled_total` | Số lần chốt sổ vật lý và nhận hàng PO. |
| Promotion | `voucher_holds_active` | Số lượt voucher đang giữ. |
| Promotion | `voucher_consumed_total` | Số lượt voucher đã chốt. |

### 4.3. Dashboard Grafana

| Panel | Câu hỏi trả lời |
| --- | --- |
| Service health | Sáu service và broker đang up/down, healthcheck có ổn định không. |
| Request rate | Lưu lượng theo service và operation. |
| Error rate | Tỷ lệ lỗi theo service, status và reason. |
| Latency p95/p99 | Service nào vượt ngưỡng 500ms của `NFR-001`. |
| Order funnel | snapshot → hold → payment → consume → confirmed; điểm rớt ở đâu. |
| Payment state | Phân bố `CREATED`, `PENDING`, `PENDING_CASH`, `PAYMENT_PENDING`, `SUCCEEDED`, `FAILED`, `RECONCILING`. |
| Hold aging | Hold nào bị bảo vệ quá lâu do tiền chưa rõ. |
| Outbox/DLQ | Sự kiện nào chưa publish hoặc cần đối soát. |
| Inventory reconciliation | Số lần chốt sổ, xuất hủy và biến động nhận hàng PO theo kỳ. |
| Public access | Tỷ lệ lỗi đi qua tunnel/Nginx và độ trễ edge. |

### 4.4. Ngưỡng cảnh báo baseline

| Cảnh báo | Điều kiện baseline | Hành vi |
| --- | --- | --- |
| High error rate | Error rate > 5% trong 5 phút | Kiểm tra log correlate bằng `X-Request-ID`. |
| High latency | `p95 > 500ms` trong 10 phút | Đối chiếu `NFR-001` và truy vết operation chậm. |
| Pending payment growth | `payments_pending_total` tăng liên tục 10 phút | Kiểm tra `sepay.vn` và nhánh đối soát. |
| Reconciliation spike | `payment_reconciliation_required_total` tăng bất thường | Mở ca đối soát; không tự release hold. |
| Outbox backlog | `outbox_pending_total` không giảm trong 5 phút | Kiểm tra RabbitMQ và retry policy. |
| DLQ message | `dlq_messages_total` tăng | Đối soát sự kiện theo `event_id`. |
| Public endpoint down | `/health` qua tunnel thất bại 2 lần liên tiếp | Kiểm tra tunnel và Nginx. |

## 5. Kiểm tra triển khai

1. `docker compose config` hợp lệ với đầy đủ sáu service, sáu database, RabbitMQ, Prometheus, Grafana và `ngrok`.
2. Mỗi database đạt `healthy` trước khi service tương ứng khởi động.
3. `/health` của sáu service phản hồi qua mạng nội bộ và qua URL công khai.
4. Prometheus thấy đầy đủ 7 target `UP` (6 service + RabbitMQ).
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
