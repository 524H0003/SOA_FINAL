# BÁO CÁO TÓM TẮT: CHUẨN HÓA LUỒNG KHO – NCC – KDS – AUDIT

## 1. Phân quyền Nhà cung cấp (NCC) & Khu vực Kho
- **Phân khu Kho**: Chia thành 2 khu vực **Khu vực Bếp** và **Khu vực Bar** (dropdown lọc trực quan trên UI).
- **Phân tách quyền NCC (SoD)**:
  - **Quản trị Hệ thống**: Quyền duy nhất thêm mới, deal giá và cấu hình NCC trên hệ thống (xác định **1 NCC chính** mặc định).
  - **Quản lý**: Không tự thêm NCC ngoài luồng; chỉ được chuyển đổi đặt hàng sang các **NCC dự phòng có sẵn trên hệ thống** khi NCC chính hết hàng *(lược giản logic chênh lệch giá phức tạp cho phù hợp đồ án)*.

## 2. Chuẩn hóa Mã NVL (SKU Mapping)
- Cùng một nguyên vật liệu (VD: *Bắp bò NK cắt khúc*) nhưng mỗi NCC có mã riêng (NCC A: `I1345`, NCC B: `I2234`).
- Khi đặt/nhận hàng thành công, hệ thống tự động chuẩn hóa toàn bộ về **1 ID kho nội bộ duy nhất của nhà hàng** (VD: `ID: 115`) để quản lý tồn kho tập trung.

## 3. Nhập/Xuất Kho & Tối ưu Chốt sổ cuối ngày (Pull-on-Demand)
- **Nguyên tắc**: Không ghi liên tục vào DB kho chính (`inventory_db`) trong giờ cao điểm; dữ liệu phát sinh trong ngày lưu tạm (Staging/Draft).
- **Tối ưu tự động hóa cho Quản lý vào cuối ngày**:
  1. **Kéo số Nhập hàng**: Quản lý bấm nút kéo $\rightarrow$ hệ thống tự động gom toàn bộ phiếu nhận hàng từ các NCC trong ngày (đã chuẩn hóa ID kho) điền vào cột **Nhập**.
  2. **Kéo số Xuất bán hàng**: Quản lý bấm nút kéo $\rightarrow$ hệ thống tự động tính từ **Báo cáo bán hàng** (theo định lượng BOM các NVL định lượng rõ) + **Phiếu xuất hủy** trong ngày điền vào cột **Xuất**.
  3. **Đối chiếu đếm tay & Chốt kho**: Quản lý đối chiếu bảng số liệu đã kéo sẵn, nhập kiểm kê tay cho các **gia vị/bán thành phẩm** (đường, bột...) nếu có lệch, rồi bấm **Xác nhận** $\rightarrow$ hệ thống tự tính tồn cuối và cập nhật 1 lần vào DB kho chính.

## 4. Minh bạch Xuất kho, Hủy hàng & Khấu hao (Audit)
- **2 luồng Xuất kho**:
  - **Xuất bán hàng (Tab Báo cáo)**: Thống kê số lượng xuất, **Cost**, **% Cost** phục vụ đối soát doanh thu & Audit.
  - **Xuất hủy hàng (Waste/Spoilage)**: Rơi vỡ, hư hỏng, hết hạn (VD: rớt 10kg nạc dâm) $\rightarrow$ bắt buộc nhập lý do và bấm Hủy để trừ kho.
- **Kiểm soát Khấu hao**: Quy đổi thất thoát ra giá trị tiền (kèm ngưỡng cảnh báo, VD: 50 triệu). Trên UI giả lập có nút **Reset khấu hao về 0**, bắt buộc **nhập rõ lý do** để lưu vết minh bạch cho Kế toán và Audit *(khi vấn đáp giải thích thêm: thực tế mất hàng thì bếp/quản lý chịu trách nhiệm đền bù)*.

## 5. Đồng bộ KDS $\leftrightarrow$ Tồn kho $\leftrightarrow$ Order
- **Đề xuất DB**: Tách bảng/cache trạng thái khả dụng theo ca (`daily_stock_availability`) thay vì query/update liên tục vào DB kho gốc.
- **Luồng hoạt động (Đi từ Menu $\rightarrow$ BOM $\rightarrow$ Kho)**:
  1. **Mở KDS đầu ca**: Chỉ lấy danh sách **món đang mở bán trên Menu**, đối chiếu qua **công thức BOM** để lọc đúng các nguyên liệu cấu thành món đó rồi nạp snapshot tồn đầu ca *(không nạp các nguyên liệu của món đã ngưng bán)*.
  2. **Trong ca bán**: Mỗi lượt Order trừ tạm vào số khả dụng của nguyên liệu theo BOM $\rightarrow$ chạm ngưỡng thấp thì **hiện cảnh báo trên KDS**; khi nguyên liệu về **`0`** thì **tự động chuyển các món liên quan sang "Đã hết" trên cả KDS và màn hình Order**.
  3. **Cuối ngày**: Đồng bộ lại số liệu sạch sau khi Quản lý chốt kho.
