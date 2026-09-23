# UC-07: Thanh toán (Pay Order)

## 1. Mô tả chung
| Thuộc tính | Giá trị |
|------------|---------|
| **Mã Use Case** | UC-07 |
| **Tên Use Case** | Thanh toán |
| **Actor chính** | Khách hàng (Customer), Nhân viên (Staff) |
| **Actor thứ cấp** | Payment Service, Payment Provider (VNPay, MoMo, Stripe...), Order Service |
| **Mức độ** | User Goal |
| **Trạng thái** | Hoàn thiện |

## 2. Tóm tắt
Cho phép thanh toán đơn hàng bằng tiền mặt hoặc các phương thức điện tử. Tạo invoice, xử lý thanh toán, cập nhật trạng thái đơn hàng và in hóa đơn.

## 3. Điều kiện tiên quyết
- Đơn hàng ở trạng thái READY_TO_SERVE hoặc SERVED
- Đơn hàng chưa được thanh toán (invoice status != PAID)
- Actor có quyền truy cập đơn hàng

## 4. Điều kiện sau
- Invoice được tạo với status PAID
- Đơn hàng cập nhật trạng thái PAID
- In hóa đơn (receipt)
- Giải phóng bàn (nếu có)
- Ghi nhận doanh thu

## 5. Luồng sự kiện chính
| Bước | Actor | Hệ thống |
|------|-------|----------|
| 1 | Actor chọn đơn hàng, nhấn "Thanh toán" | |
| 2 | | Kiểm tra đơn hàng: status, chưa paid, tính tổng tiền |
| 3 | | Tạo invoice PENDING với order_id, total_amount |
| 4 | Actor chọn phương thức: Tiền mặt / Chuyển khoản / Ví điện tử / Thẻ | |
| 5a | **Tiền mặt**: Actor nhập số tiền khách đưa | |
| 5b | **Điện tử**: Actor chọn provider -> Chuyển sang app/web provider | |
| 6a | Tiền mặt: Hệ thống tính tiền thừa, xác nhận | |
| 6b | Điện tử: Payment Provider xử lý -> Trả về transaction_id / failure | |
| 7 | | Nếu thành công: Cập nhật invoice = PAID, payment_method, transaction_id, paid_at |
| 8 | | Cập nhật order status = PAID |
| 9 | | In hóa đơn (thermal printer / PDF) |
| 10 | | Giải phóng bàn (Table Service) |
| 11 | | Ghi nhận revenue, commission (nếu có) |
| 12 | | Trả về kết quả thanh toán, hóa đơn |

## 6. Luồng thay thế
### 6.1 Thanh toán một phần (Split bill)
- Actor chọn "Chia bill"
- Chọn món/người -> Tạo multiple invoices
- Mỗi invoice xử lý riêng

### 6.2 Thanh toán bằng voucher / điểm thưởng
- Actor nhập mã voucher / chọn dùng điểm
- Validate voucher/điểm -> Áp dụng giảm giá
- Thanh toán phần còn lại

### 6.3 Thanh toán qua QR code (Khách tự thanh toán)
- Khách quét QR trên hóa đơn / màn hình
- Chuyển đến payment page
- Tự động cập nhật khi xong

### 6.4 Tiền mặt không đủ tiền thừa
- Staff nhập số tiền khách đưa < total
- Hệ thống cảnh báo, yêu cầu nhập lại hoặc chuyển phương thức khác

## 7. Luồng ngoại lệ
### 7.1 Thanh toán điện tử thất bại
- Provider trả về failure reason
- Invoice status = FAILED
- Actor thử lại hoặc đổi phương thức
- Ghi log failure reason

### 7.2 Timeout thanh toán
- Khách không hoàn tất trong 10-15 phút (config)
- Invoice status = EXPIRED
- Tạo invoice mới nếu thử lại

### 7.3 Lỗi in hóa đơn
- Printer offline / giấy hết
- Invoice vẫn PAID
- Alert staff, retry in khi printer ready

### 7.4 Refund (Hoàn tiền) - xem UC-05

## 8. Quy tắc nghiệp vụ
| Mã | Quy tắc |
|----|---------|
| BR-01 | Chỉ thanh toán khi order status IN (READY_TO_SERVE, SERVED) |
| BR-02 | Invoice amount = order total (snapshot) |
| BR-03 | Tiền mặt: làm tròn đến 1000 VNĐ (config) |
| BR-04 | Payment fee: có thể chuyển嫁 cho khách (config per method) |
| BR-05 | Split bill: tối đa 10 phần / đơn |
| BR-06 | Voucher: validate expiry, min_order, max_discount, usage_limit |
| BR-07 | Điểm thưởng: 1 điểm = 1 VNĐ, tối đaredeem 50% total |
| BR-08 | Hóa đơn: bắt buộc in/lưu PDF cho mọi giao dịch PAID |

## 9. Dữ liệu liên quan
### Input
- order_id
- payment_method: CASH | CARD | EWALLET | BANK_TRANSFER | VOUCHER | POINTS
- amount_tendered (cho cash)
- provider_transaction_id (cho điện tử)
- voucher_code / points_amount (optional)
- split_details[] (optional)

### Output
- invoice_id
- invoice_status: PAID | FAILED | EXPIRED | PARTIAL
- payment_method, transaction_id, paid_at
- change_amount (cho cash)
- receipt_data (cho in)
- order_status: PAID

## 10. Giao diện liên quan
- Trang thanh toán (/orders/:id/pay)
- Modal chọn phương thức thanh toán
- Trang payment provider (redirect)
- Màn hình POS staff
- QR code thanh toán
- In hóa đơn (thermal printer)

## 11. Yêu cầu phi chức năng
| Yêu cầu | Chi tiết |
|---------|----------|
| **Bảo mật** | PCI DSS compliance cho card payment, không lưu card info |
| **Hiệu năng** | Xử lý payment < 3s (trừ provider time) |
| **Độ tin cậy** | Idempotency key cho mọi payment request |
| **Audit** | Log đầy đủ mọi transaction cho kế toán |

## 12. Use Case liên quan
- **Related**: UC-03 Đặt món, UC-05 Hủy đơn (refund), UC-08 Quản lý bàn, UC-16 Quy trình bếp

## 13. Lịch sử thay đổi
| Phiên bản | Ngày | Người tạo | Mô tả |
|-----------|------|-----------|-------|
| 1.0 | 2026-09-22 | System Analyst | Tạo mới |