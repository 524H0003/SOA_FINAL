# Prompt Sửa Lỗi & Hoàn Thiện Luồng Kho – NCC – KDS – Thanh Toán (`vanh-fix`)

> Copy toàn bộ nội dung trong khung dưới đây để gửi cho Việt Anh / AI Agent xử lý trên nhánh `vanh-fix`.

text
Hãy kiểm tra và sửa triệt để toàn bộ các lỗi đang gặp và hoàn thiện nghiệp vụ trên nhánh `vanh-fix` (cả Backend lẫn Frontend, đảm bảo mọi thứ lưu DB thật, không hardcode role và tuân thủ phân quyền bitmask):

### PHẦN 1 — SỬA LỖI VẬN HÀNH ĐANG BỊ CHẶN
1. Sửa lỗi `Method Not Allowed` (HTTP 405) khi bấm Hoàn tất ra món trên KDS:
   - Kiểm tra request từ `pages/kitchen/index.tsx` -> `OrderService.ts` -> `services/api/order.ts` -> `nginx.conf` -> `services/order-service/app/routers/order.py` (`/{order_id}/serve` và `/{order_id}/complete`).
   - Đảm bảo HTTP method (POST), URL và payload khớp 100% giữa Frontend, Nginx và `order-service` để bấm hoàn tất món trên KDS thành công.

2. Sửa lỗi không tạo được QR SePay, không thu được tiền mặt & chuẩn hóa luồng Tip:
   - Sau khi hết lỗi KDS `COMPLETED`, kiểm tra thêm `usePosController.ts` -> `usePosQrPayment.ts` -> `sepayApi.ts` -> `payment-service` (`POST /api/v1/payments/online`, `POST /api/v1/payments/session-settlement`, cấu hình `SEPAY_ACCOUNT_NUMBER` trong `.env`) để tạo được QR SePay và thu tiền mặt thành công 100%.
   - **Bỏ ô nhập Tiền Tip khỏi màn hình POS thu ngân/phục vụ** (`PosWorkspaceView.tsx` / `usePosController.ts`) để tránh nhân viên bấm nhầm khi khách bỏ thùng Tip vật lý.
   - **Chỉ giữ tính năng chọn Tip ở màn hình Khách tự thanh toán QR** (Customer Checkout), đảm bảo truyền đúng `tip_amount`, lưu chuẩn xuống `payment-service` DB và hiển thị tách riêng chính xác ở Báo cáo Quỹ tiền Tip (`ReportsTipTab.tsx`, không gộp vào Doanh thu).

3. Sửa lỗi duplicate `Quản lý Kho`, mất danh sách kho & `Kho nguồn / Kho đích: N/A` ở `/ops/inventory`:
   - Trong `InventoryMainView.tsx`, bọc đúng `<InventoryWarehouseSection />` vào `<TabsContent value="warehouse">` và `<InventoryStockTransferSection />` vào `<TabsContent value="stock-transfer">` để không bị lặp và không tràn xuống các tab khác.
   - Kiểm tra `StateLoaderService.ts`, `utils.ts` và `WarehouseController` để hiển thị đủ danh sách kho thuộc chi nhánh đang chọn; map đúng tên `Kho nguồn` / `Kho đích` trên bảng chuyển kho thay vì `N/A`.

### PHẦN 2 — HOÀN THIỆN NGHIỆP VỤ KHO – NCC – AUDIT – KDS
4. Phân khu Kho (`MAIN`, `KITCHEN`, `BAR`) & Phân tách quyền NCC (SoD):
   - Mở rộng `WarehouseType` hỗ trợ đầy đủ **Kho chính (`MAIN`)** và **2 Kho khu vực (`KITCHEN`, `BAR`)**; hỗ trợ chuyển kho `MAIN -> KITCHEN` và `MAIN -> BAR`.
   - Tách bạch quyền NCC trong `supplier.py` và `purchase_order.py`:
     + Quản trị Hệ thống: quyền duy nhất thêm/sửa/xóa NCC và cấu hình **1 NCC chính mặc định (`is_primary`)** + các NCC dự phòng.
     + Quản lý: chỉ được đặt PO từ NCC có sẵn và chuyển sang NCC dự phòng khi NCC chính hết hàng (không tự tạo/sửa/xóa NCC mới).

5. Chuẩn hóa Mã NVL (SKU Mapping):
   - Bổ sung bảng/field mapping mã sản phẩm riêng của từng NCC (VD: NCC A `I1345`, NCC B `I2234`) về **1 `ingredient_id` kho nội bộ duy nhất** khi tạo/nhận phiếu PO để tồn kho tập trung về cùng 1 mã.

6. Kéo số tự động khi Chốt sổ cuối ngày (Pull-on-Demand) trong `StocktakeService`:
   - Bổ sung 2 API/nút hỗ trợ Quản lý chốt kho cuối ngày:
     + **Kéo số Nhập hàng:** Tự động gom toàn bộ phiếu nhận hàng (`PO receive` / `StockReceipt`) trong ngày điền vào cột **Nhập**.
     + **Kéo số Xuất bán hàng:** Tự động tính tổng lượng xuất theo **BOM bán hàng** + **Phiếu xuất hủy** trong ngày điền vào cột **Xuất** để Quản lý đối chiếu đếm tay gia vị/BTP rồi bấm Xác nhận cập nhật 1 lần vào DB kho chính.

7. Kiểm soát Khấu hao & Reset có Audit Log:
   - Quy đổi thất thoát/chênh lệch kiểm kê ra giá trị tiền kèm ngưỡng cảnh báo (VD: 50 triệu).
   - Bổ sung API + nút **Reset khấu hao về `0`** bắt buộc **nhập lý do**, ghi Audit Log đầy đủ (ai reset, thời gian, giá trị trước reset, lý do).

8. Luồng đồng bộ 2 tầng: Kho `MAIN` ↔ Khu vực chế biến (`KITCHEN`/`BAR`) ↔ KDS ↔ Order:
   - **Mở KDS đầu ca:** Chỉ lấy các món **đang mở bán trên Menu** -> đối chiếu qua **công thức BOM** -> tính & hiển thị bảng **"Chuẩn bị nguyên liệu đầu ca"** với lượng tồn khả dụng tại **khu vực chế biến** (`KITCHEN` / `BAR`).
   - **Trong ca bán (vì cuối ngày mới chốt kho DB chính):** Mỗi lượt Order trừ tạm vào khả dụng tại **khu vực chế biến** (`KITCHEN` / `BAR`).
     + Nếu khu vực chế biến chạm ngưỡng thấp hoặc về `0` **nhưng Kho `MAIN` vẫn còn hàng**: hiện **cảnh báo bổ sung ngay trên KDS** để bếp/quản lý thực hiện chuyển kho `MAIN -> KITCHEN/BAR` tiếp tục phục vụ (chưa khóa món).
     + **Chỉ khi cả Khu vực chế biến (`KITCHEN`/`BAR`) lẫn Kho `MAIN` đều hết (`= 0`)**: tự động chuyển các món liên quan sang trạng thái `"Đã hết"` (`is_available = False`) trên cả KDS và màn hình Order.

9. Sau khi sửa xong toàn bộ, chạy lại `pnpm run build` và `pytest` E2E để xác nhận mọi luồng pass sạch.
