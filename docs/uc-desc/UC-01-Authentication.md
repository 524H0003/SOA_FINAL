# UC-01: Đăng nhập / Đăng xuất (Authentication)

## 1. Mô tả chung
| Thuộc tính | Giá trị |
|------------|---------|
| **Mã Use Case** | UC-01 |
| **Tên Use Case** | Đăng nhập / Đăng xuất |
| **Actor chính** | Người dùng (User) - bao gồm Khách hàng, Nhân viên, Quản lý, Quản trị viên |
| **Actor thứ cấp** | Hệ thống xác thực (Auth Service) |
| **Mức độ** | User Goal (Mục tiêu người dùng) |
| **Trạng thái** | Hoàn thiện |

## 2. Tóm tắt
Use case này cho phép người dùng đăng nhập vào hệ thống bằng thông tin đăng nhập (email/username và mật khẩu) để nhận được access token và refresh token, hoặc đăng xuất để vô hiệu hóa phiên làm việc hiện tại.

## 3. Điều kiện tiên quyết (Preconditions)
- Người dùng đã có tài khoản trong hệ thống
- Hệ thống Auth Service đang hoạt động bình thường
- Người dùng có kết nối mạng đến server

## 4. Điều kiện sau (Postconditions)
**Đăng nhập thành công:**
- Hệ thống trả về access token (JWT) và refresh token
- Phiên làm việc được tạo và lưu trữ
- Người dùng được chuyển hướng đến trang chủ/phù hợp với vai trò

**Đăng nhập thất bại:**
- Hệ thống trả về thông báo lỗi phù hợp
- Không tạo phiên làm việc
- Tài khoản không bị khóa (trừ khi vượt quá số lần thử cho phép)

**Đăng xuất:**
- Access token và refresh token bị vô hiệu hóa (blacklist)
- Phiên làm việc bị xóa
- Người dùng được chuyển về trang đăng nhập

## 5. Luồng sự kiện chính (Main Flow)

### 5.1 Đăng nhập
| Bước | Actor | Hệ thống |
|------|-------|----------|
| 1 | Người dùng nhập email/username và mật khẩu, nhấn "Đăng nhập" | |
| 2 | | Tìm kiếm tài khoản trong cơ sở dữ liệu |
| 3 | | Kiểm tra tài khoản có tồn tại không |
| 4 | | Xác thực mật khẩu (so sánh hash) |
| 5 | | Kiểm tra tài khoản có đang active không |
| 6 | | Giải quyết quyền hạn (permissions) dựa trên vai trò |
| 7 | | Tạo access token (JWT, thời hạn ngắn ~15-30 phút) |
| 8 | | Tạo refresh token (thời hạn dài ~7-30 ngày) |
| 9 | | Lưu refresh token vào database (hashed) |
| 10 | | Trả về tokens cho client |

### 5.2 Đăng xuất
| Bước | Actor | Hệ thống |
|------|-------|----------|
| 1 | Người dùng nhấn "Đăng xuất" | |
| 2 | Gửi access token và refresh token lên server | |
| 3 | | Thêm access token vào blacklist (Redis) |
| 4 | | Xóa refresh token khỏi database |
| 5 | | Xóa phiên làm việc |
| 6 | | Trả về xác nhận đăng xuất thành công |

## 6. Luồng thay thế (Alternative Flows)

### 6.1 Tài khoản không tồn tại
- Tại bước 3 (Main Flow): Nếu tài khoản không tồn tại
- Hệ thống trả về lỗi: "Thông tin đăng nhập không chính xác" (không tiết lộ tài khoản có tồn tại hay không)
- Quay lại bước 1

### 6.2 Mật khẩu không đúng
- Tại bước 4: Nếu mật khẩu không khớp
- Hệ thống tăng bộ đếm lần đăng nhập sai
- Nếu vượt quá ngưỡng (ví dụ 5 lần): Khóa tài khoản tạm thời 15 phút
- Trả về lỗi: "Thông tin đăng nhập không chính xác"
- Quay lại bước 1

### 6.3 Tài khoản bị khóa/không active
- Tại bước 5: Nếu tài khoản không active
- Trả về lỗi: "Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên."
- Kết thúc use case

### 6.3 Refresh Token (Gia hạn Access Token)
| Bước | Actor | Hệ thống |
|------|-------|----------|
| 1 | Client gửi refresh token (khi access token hết hạn) | |
| 2 | | Xác thực refresh token (kiểm tra hash, hết hạn, blacklist) |
| 3 | | Nếu hợp lệ: Tạo access token mới |
| 4 | | Tạo refresh token mới (rotation) |
| 5 | | Xóa refresh token cũ, lưu refresh token mới |
| 6 | | Trả về cặp token mới |

## 7. Luồng ngoại lệ (Exception Flows)
- **Lỗi kết nối database**: Trả về lỗi 503 Service Unavailable
- **Lỗi server nội bộ**: Trả về lỗi 500 Internal Server Error
- **Token bị tấn công (reuse detection)**: Thu hồi tất cả token của user, yêu cầu đăng nhập lại

## 8. Quy tắc nghiệp vụ (Business Rules)
| Mã | Quy tắc |
|----|---------|
| BR-01 | Mật khẩu phải được hash bằng bcrypt (cost factor ≥ 12) |
| BR-02 | Access token hết hạn sau 15-30 phút |
| BR-03 | Refresh token hết hạn sau 7-30 ngày |
| BR-04 | Refresh token rotation: mỗi lần dùng tạo token mới, token cũ bị vô hiệu hóa |
| BR-05 | Tối đa 5 lần đăng nhập sai liên tiếp -> khóa 15 phút |
| BR-06 | Mật khẩu tối thiểu 8 ký tự, có chữ hoa, chữ thường, số, ký tự đặc biệt |
| BR-07 | Access token chứa: user_id, roles, permissions, iat, exp |
| BR-08 | Hệ thống không lưu access token, chỉ lưu refresh token (hashed) |

## 9. Dữ liệu liên quan (Data)
### Input
- Email/Username (string, required)
- Mật khẩu (string, required)
- Remember me (boolean, optional)

### Output (Đăng nhập thành công)
- Access token (JWT string)
- Refresh token (string)
- Thông tin user: id, email, full_name, roles, permissions
- Thời gian hết hạn access token

### Output (Lỗi)
- Mã lỗi (error code)
- Thông báo lỗi (message)
- HTTP status code

## 10. Giao diện liên quan (UI References)
- Trang đăng nhập (/login)
- Trang quên mật khẩu (/forgot-password) - liên quan nhưng UC riêng
- Header/Navigation bar (hiển thị avatar, menu đăng xuất)

## 11. Yêu cầu phi chức năng (Non-functional Requirements)
| Yêu cầu | Chi tiết |
|---------|----------|
| **Hiệu năng** | Thời gian phản hồi < 500ms cho đăng nhập |
| **Bảo mật** | TLS 1.2+ bắt buộc, rate limiting (10 req/min/IP),防暴力破解 |
| **Khả dụng** | 99.9% uptime cho Auth Service |
| **Khả mở rộng** | Stateless auth service, có thể scale horizontal |

## 12. Use Case liên quan
- **Include**: Không có
- **Extend**: Không có
- **Generalization**: Không có
- **Related**: UC-Quên mật khẩu, UC-Đăng ký, UC-Quản lý quyền & vai trò

## 13. Lịch sử thay đổi
| Phiên bản | Ngày | Người tạo | Mô tả |
|-----------|------|-----------|-------|
| 1.0 | 2026-09-22 | System Analyst | Tạo mới |