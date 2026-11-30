# Đặc tả Use Case — Inventory Service

[Tổng quan](../USE_CASE.md) · [Chỉ mục](README.md)

**Sơ đồ trạng thái:** [Vòng đời giữ tồn kho](../diagrams/07-architecture/state-machines/inventory-hold-state.puml)

![Vòng đời giữ tồn kho](../public/07-architecture/state-machines/inventory-hold-state.png)

Phạm vi: `UC-019`–`UC-028`, `UC-038`–`UC-040`, `UC-043` (nguyên liệu, kho mặc định chi nhánh, nhà cung cấp & PO, bảng giá NVL, kiểm soát hạn sử dụng / mẫu BTP / mẫu tem nhiệt, BOM, nhập/xuất/xuất hủy, kiểm kê kèm lịch sử, cảnh báo tồn thấp và giữ tồn). Mỗi UC dùng bảng 14 trường (`Trường thông tin | Nội dung chi tiết`). Tài liệu tổng quan định nghĩa ACT, SYS và BR.

**Cơ chế tồn kho hai luồng:**
- **Trực tiếp (Tự động theo BOM):** Khâu thanh toán giảm `available` (`reserved`); `PaymentSucceeded` chuyển sang chờ đối soát cuối ngày; cuối ngày Quản lý xác nhận chốt sổ trừ `physical` (`quantity_on_hand`).
- **Gián tiếp (Thủ công):** Nguyên liệu không định lượng theo món; Quản lý nhập hao hụt cuối ngày (`UC-024`), duyệt hủy lô hết hạn từ tem hạn sử dụng (`UC-039`) hoặc lập phiếu xuất hủy (`UC-040`) để giảm `physical`.

## UC-019: Quản lý nguyên liệu

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-019 |
| Use Case Name | Quản lý nguyên liệu |
| Version / Status | v3.0 — Đã chốt |
| Priority | Cao |
| Primary Actor | ACT-03 (Quản lý) |
| Secondary Actors | SYS-04 (Inventory Service) |
| Brief Description | Quản lý tạo và cập nhật nguyên liệu kèm nhóm hàng (`category`), đơn vị, đơn giá, ngưỡng cảnh báo tồn thấp (`min_threshold`), thời hạn sử dụng sau mở bao (`opened_shelf_life_hours`); hệ thống tự gán kho mặc định chi nhánh và bắt buộc nhập `primary_expiry_date` khi tồn ban đầu `> 0`. |
| Trigger | Quản lý khai báo mới hoặc điều chỉnh thông tin nguyên liệu. |
| Preconditions | Tài khoản có quyền `INVENTORY_MAN`; chi nhánh đã có kho mặc định. |
| Postconditions (Success) | Nguyên liệu và bản ghi tồn kho mặc định được lưu hợp lệ; thao tác xóa dùng xóa mềm (`is_deleted = true`) bảo toàn BOM và lịch sử. |
| Basic Flow | 1. Quản lý nhập tên, nhóm hàng (`category`), đơn vị, đơn giá, `min_threshold`, `opened_shelf_life_hours`, tồn ban đầu (`physical`) và `primary_expiry_date` (bắt buộc khi `physical > 0`).<br>2. Hệ thống tự truy xuất kho mặc định chi nhánh, kiểm tra trùng tên và ràng buộc `primary_expiry_date` khi `physical > 0`.<br>3. Hệ thống lưu nguyên liệu cùng bản ghi tồn kho ban đầu và trả kết quả cập nhật. |
| Alternative Flows | 1a — Cập nhật thông tin nguyên liệu (`PATCH /api/v1/ingredients/{ingredientId}`) — kiểm tra quyền và cập nhật các trường hợp lệ (riêng sửa đơn giá thực hiện qua `UC-038`).<br>1b — Ngừng dùng nguyên liệu: thực hiện xóa mềm `is_deleted = true`, bảo toàn liên kết BOM và lịch sử sổ cái. |
| Exception Flows | 2a — Trùng tên, `min_threshold < 0`, hoặc `physical > 0` nhưng thiếu `primary_expiry_date`: trả `400`/`409`.<br>1c — Định danh không tồn tại: trả `404 Not Found`. |
| Business Rules (BR) | BR-004, BR-012, BR-013, BR-017 |

![UC-019 Hoạt động](../public/05-activities/04-inventory-service/uc-019-manage-ingredients.png)

![UC-019 Trình tự](../public/06-sequences/04-inventory-service/uc-019-manage-ingredients.png)

## UC-020: Quản lý kho

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-020 |
| Use Case Name | Quản lý kho |
| Version / Status | v3.0 — Đã chốt |
| Priority | Trung bình |
| Primary Actor | ACT-03 (Quản lý), ACT-05 (Quản trị HTTT) |
| Secondary Actors | SYS-02 (Restaurant Service), SYS-04 (Inventory Service) |
| Brief Description | Vận hành theo mô hình 1 chi nhánh = 1 kho mặc định (`GET /api/v1/warehouses/default?branch_id={branchId}`); cho phép khai báo hoặc cập nhật kho chi nhánh mà không tự động tạo chuyển kho ngầm. |
| Trigger | Quản lý hoặc Quản trị HTTT thiết lập hoặc truy xuất kho mặc định chi nhánh. |
| Preconditions | Tài khoản có quyền `INVENTORY_MAN`; chi nhánh tham chiếu hợp lệ. |
| Postconditions (Success) | Kho mặc định (`is_default = true`) được xác định chính xác và tách biệt tồn kho theo từng chi nhánh. |
| Basic Flow | 1. Quản lý hoặc Quản trị HTTT chọn chi nhánh để lấy kho mặc định hoặc khai báo kho (`POST /api/v1/warehouses`).<br>2. Hệ thống kiểm tra quyền, xác minh chi nhánh qua Restaurant Service và kiểm tra tính duy nhất kho mặc định.<br>3. Hệ thống lưu hoặc trả cấu hình kho mặc định chi nhánh. |
| Alternative Flows | 1a — Điều chỉnh hoặc ngừng dùng kho: kiểm tra tồn kho và hold đang mở trước khi thay đổi. |
| Exception Flows | 2a — Trùng kho mặc định trên cùng chi nhánh hoặc chi nhánh không tồn tại: trả `409`/`404`. |
| Business Rules (BR) | BR-012, BR-017, BR-018 |

![UC-020 Hoạt động](../public/05-activities/04-inventory-service/uc-020-manage-warehouses.png)

![UC-020 Trình tự](../public/06-sequences/04-inventory-service/uc-020-manage-warehouses.png)

## UC-021: Thiết lập định mức món (BOM)

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-021 |
| Use Case Name | Thiết lập định mức món (BOM) |
| Version / Status | v3.0 — Đã chốt |
| Priority | Cao |
| Primary Actor | ACT-03 (Quản lý) |
| Secondary Actors | ACT-06 (Bếp / KDS), SYS-02 (Restaurant Service), SYS-04 (Inventory Service) |
| Brief Description | Thiết lập quan hệ món–nguyên liệu và lượng tiêu hao trên mỗi phần theo BOM có phiên bản; dùng để tính giữ chỗ và giá vốn mà không làm biến đổi bản chụp hold đang tồn tại. |
| Trigger | Quản lý thiết lập hoặc cập nhật công thức nguyên liệu cho một món ăn. |
| Preconditions | Món ăn tại Restaurant và nguyên liệu tại Inventory đều tồn tại; tài khoản có quyền `INVENTORY_MAN`. |
| Postconditions (Success) | Định mức hợp lệ được lưu với phiên bản mới; các hold đang mở giữ nguyên bản chụp phiên bản cũ. |
| Basic Flow | 1. Quản lý chọn món, khai báo danh sách nguyên liệu và lượng tiêu hao trên mỗi phần.<br>2. Hệ thống xác minh món qua Restaurant Service, kiểm tra nguyên liệu và đơn vị quy đổi nội bộ.<br>3. Hệ thống lưu BOM phiên bản mới dùng cho tính reservation và Ma trận Giá vốn (`UC-041`). |
| Alternative Flows | 1a — Cập nhật định mức hiện có: tạo phiên bản hiệu lực mới, không sửa ngược hold đang chạy. |
| Exception Flows | 2a — Nguyên liệu không tồn tại, số lượng `<= 0` hoặc đơn vị không quy đổi được: từ chối `400`/`404`. |
| Business Rules (BR) | BR-008, BR-012, BR-019 |

![UC-021 Hoạt động](../public/05-activities/04-inventory-service/uc-021-set-recipe.png)

![UC-021 Trình tự](../public/06-sequences/04-inventory-service/uc-021-set-recipe.png)

## UC-022: Nhận hàng và ghi nguồn nguyên liệu

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-022 |
| Use Case Name | Nhận hàng và ghi nguồn nguyên liệu |
| Version / Status | v3.0 — Đã chốt |
| Priority | Cao |
| Primary Actor | ACT-03 (Quản lý) |
| Secondary Actors | SYS-04 (Inventory Service) |
| Brief Description | Ghi nhận lượng thực tế nhận vào kho theo chứng từ, nguồn/nhà cung cấp, số lô và hạn sử dụng (trực tiếp hoặc liên kết đơn đặt hàng PO từ `UC-043`); tăng `physical` stock nhất quán và chống nhập trùng. |
| Trigger | Hàng thực tế được giao đến kho chi nhánh hoặc Quản lý xác nhận nhận hàng PO. |
| Preconditions | Nguyên liệu và kho hợp lệ; Quản lý có quyền `INVENTORY_MAN`. |
| Postconditions (Success) | Phiếu nhập (`stock_receipts`, `stock_receipt_lines`), lô/HSD và bút toán `stock_ledger` được lưu trong cùng giao dịch; tồn vật lý tăng đúng lượng nhận một lần. |
| Basic Flow | 1. Quản lý nhập số chứng từ, nguồn/nhà cung cấp (hoặc mã PO liên kết), số lô, HSD, nguyên liệu và số lượng thực nhận.<br>2. Hệ thống kiểm tra quyền, khóa chống trùng `document_no`/`Idempotency-Key`, kho mặc định và tính hợp lệ của đơn vị/HSD.<br>3. Quản lý xác nhận phần hàng đạt yêu cầu.<br>4. Hệ thống ghi phiếu nhập, cập nhật `quantity_on_hand`, cập nhật `primary_expiry_date` và ghi `stock_ledger` trong cùng giao dịch nội bộ. |
| Alternative Flows | 3a — Giao thiếu hoặc chỉ một phần đạt yêu cầu: hệ thống ghi đúng lượng thực nhận đạt chuẩn. |
| Exception Flows | 2a — Thiếu nguồn/HSD bắt buộc, đơn vị sai hoặc số lượng `<= 0`: trả `400 Bad Request`.<br>2b — Trùng chứng từ / thử lại cùng `Idempotency-Key`: trả phiếu cũ, không cộng tồn lặp. |
| Business Rules (BR) | BR-010, BR-012, BR-017, BR-022 |

![UC-022 Hoạt động](../public/05-activities/04-inventory-service/uc-022-receive-stock.png)

![UC-022 Trình tự](../public/06-sequences/04-inventory-service/uc-022-receive-stock.png)

## UC-023: Xuất và lấy nguyên liệu

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-023 |
| Use Case Name | Xuất và lấy nguyên liệu |
| Version / Status | v3.0 — Đã chốt |
| Priority | Cao |
| Primary Actor | ACT-03 (Quản lý), ACT-06 (Bếp / KDS) |
| Secondary Actors | SYS-03 (Order Service), SYS-04 (Inventory Service) |
| Brief Description | Ghi phiếu xuất kho có kiểm soát hoặc xác nhận lấy vật lý cho đơn; đối chiếu `available`, hold và sổ cái để không trừ tồn lần hai sau khi hold đã tiêu thụ. |
| Trigger | Quản lý xuất kho vận hành hoặc Bếp xác nhận lấy nguyên liệu cho đơn. |
| Preconditions | Tài khoản có quyền `INVENTORY_MAN` hoặc `ORDER_PROCESS`; kho và nguyên liệu tồn tại. |
| Postconditions (Success) | Lưu phiếu xuất hoặc bản ghi xác nhận lấy nguyên liệu kèm sổ cái; mỗi lượng chỉ hạch toán tối đa một lần, không xâm phạm phần đang giữ cho đơn khác. |
| Basic Flow | 1. Người thao tác gửi nhu cầu xuất/lấy nguyên liệu gồm mã nguyên liệu, số lượng và mục đích hoặc mã đơn tham chiếu.<br>2. Hệ thống kiểm tra quyền, `available`, trạng thái hold và lượng đã hạch toán của đơn.<br>3. Người thao tác xác nhận lượng thực tế xuất/lấy (`POST /api/v1/stock-issues/{issueId}/confirm`).<br>4. Hệ thống ghi phiếu và `stock_ledger` nhất quán, trả kết quả. |
| Alternative Flows | 2a — Nguyên liệu đơn đã được `PaymentSucceeded` tiêu thụ qua hold: chỉ ghi nhận xác nhận lấy hàng/đối chiếu, không trừ tồn lần hai. |
| Exception Flows | 2b — Không đủ tồn khả dụng hoặc xung đột hold đơn khác: từ chối `409 Conflict`. |
| Business Rules (BR) | BR-008, BR-010, BR-012, BR-017 |

![UC-023 Hoạt động](../public/05-activities/04-inventory-service/uc-023-issue-pick.png)

![UC-023 Trình tự](../public/06-sequences/04-inventory-service/uc-023-issue-pick.png)

## UC-024: Kiểm kê tồn kho và chốt sổ cuối ngày

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-024 |
| Use Case Name | Kiểm kê tồn kho và chốt sổ cuối ngày |
| Version / Status | v3.0 — Đã chốt |
| Priority | Trung bình |
| Primary Actor | ACT-03 (Quản lý) |
| Secondary Actors | SYS-04 (Inventory Service), SYS-08 (Bộ trung chuyển thông điệp) |
| Brief Description | Ghi nhận số đếm thực tế đối chiếu sổ sách tại cùng mốc, chốt sổ cuối ngày (trừ `physical` theo lượng tiêu thụ BOM và hao hụt nguyên liệu gián tiếp), phát `StockReconciled` và lưu lịch sử biên bản kiểm kê. |
| Trigger | Quản lý thực hiện kiểm đếm hoặc chốt sổ tồn kho cuối ca/cuối ngày. |
| Preconditions | Tài khoản có quyền `INVENTORY_MAN`; kho chi nhánh tồn tại và nguyên liệu đã phân loại định mức BOM. |
| Postconditions (Success) | Số đếm, sai lệch và biên bản lịch sử kiểm kê (`total_items`, `discrepancy_count`, `summary`, `closed_by`, `closed_at`) được lưu; tồn vật lý `physical` giảm đúng lượng chốt sổ kèm `stock_ledger` và sự kiện `StockReconciled`. |
| Basic Flow | 1. Quản lý tạo phiếu kiểm kê theo kho chi nhánh (`POST /api/v1/stocktakes`).<br>2. Hệ thống chụp số sổ sách và phiên bản tại mốc kiểm kê.<br>3. Quản lý nhập số lượng thực đếm và lượng tiêu thụ thực tế (`POST /api/v1/stocktakes/{stockTakeId}/counts`).<br>4. Hệ thống tính chênh lệch và lưu kết quả đối chiếu (điểm mở rộng đề nghị điều chỉnh `UC-025`).<br>5. Quản lý xác nhận chốt sổ cuối ngày (`POST /api/v1/stocktakes/{stockTakeId}/close`).<br>6. Hệ thống trừ `quantity_on_hand`, ghi `stock_ledger`, lưu tóm tắt biên bản lịch sử và ghi outbox `StockReconciled`. |
| Alternative Flows | 1a — Tra cứu lịch sử kiểm kê (`GET /api/v1/stocktakes?branch_id={branchId}`) — trả danh sách biên bản đã chốt theo thời gian.<br>4a — Phát sinh chênh lệch cần phê duyệt riêng: chuyển `UC-025`. |
| Exception Flows | 4b — Sổ sách đã biến động không khớp mốc kiểm kê: yêu cầu đối soát lại.<br>5a — Dữ liệu không nhất quán hoặc `physical` không đủ bù lượng chốt: từ chối `409 Conflict`. |
| Business Rules (BR) | BR-010, BR-012, BR-016, BR-019 |

![UC-024 Hoạt động](../public/05-activities/04-inventory-service/uc-024-stocktake.png)

![UC-024 Trình tự](../public/06-sequences/04-inventory-service/uc-024-stocktake.png)

## UC-025: Điều chỉnh sai lệch tồn

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-025 |
| Use Case Name | Điều chỉnh sai lệch tồn |
| Version / Status | v3.0 — Đã chốt |
| Priority | Cao |
| Primary Actor | ACT-03 (Quản lý) |
| Secondary Actors | SYS-04 (Inventory Service) |
| Brief Description | Áp dụng sai lệch kiểm kê đã được phê duyệt vào đúng phiên bản tồn kho, ghi sổ `stock_ledger` (số trước/sau, lý do, người duyệt) và bảo vệ các hold đang mở. |
| Trigger | Có chênh lệch kiểm kê đã được phê duyệt cần điều chỉnh. |
| Preconditions | Phiếu kiểm kê và phê duyệt còn hiệu lực; tài khoản có quyền `INVENTORY_MAN`. |
| Postconditions (Success) | Tồn kho và sổ cái phản ánh điều chỉnh đúng một lần kèm kiểm toán; mọi xung đột hold được phát hiện trước khi lưu. |
| Basic Flow | 1. Quản lý chọn dòng sai lệch, nhập lý do và tham chiếu phê duyệt (`POST /api/v1/stock-adjustments`).<br>2. Hệ thống kiểm tra quyền, phê duyệt, phiên bản tồn kho và ảnh hưởng đến `reserved_quantity`.<br>3. Hệ thống ghi `stock_adjustments`, cập nhật tồn kho và ghi `stock_ledger` trong cùng giao dịch.<br>4. Hệ thống trả kết quả điều chỉnh. |
| Alternative Flows | 2a — Số đếm cần rà soát lại trước phê duyệt: quay lại phiếu kiểm kê, chưa thay đổi tồn kho. |
| Exception Flows | 2b — Chưa được duyệt hoặc phiên bản tồn đã thay đổi: trả `409 Conflict`.<br>2c — Tồn thực tế sau điều chỉnh nhỏ hơn tổng lượng đang giữ (`reserved_quantity`): trả `409 Conflict` báo xung đột hold. |
| Business Rules (BR) | BR-004, BR-010, BR-016, BR-017 |

![UC-025 Hoạt động](../public/05-activities/04-inventory-service/uc-025-adjust-stock.png)

![UC-025 Trình tự](../public/06-sequences/04-inventory-service/uc-025-adjust-stock.png)

## UC-026: Tra cứu tồn kho và cảnh báo tồn thấp

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-026 |
| Use Case Name | Tra cứu tồn kho và cảnh báo tồn thấp |
| Version / Status | v3.0 — Đã chốt |
| Priority | Cao |
| Primary Actor | ACT-03 (Quản lý), ACT-05 (Quản trị HTTT) |
| Secondary Actors | SYS-04 (Inventory Service) |
| Brief Description | Tra cứu danh sách và chi tiết tồn kho theo kho chi nhánh, hiển thị rõ tồn vật lý (`physical`), lượng giữ (`reserved`), tồn khả dụng (`available`), hạn sử dụng chính (`primary_expiry_date`) và đánh dấu cảnh báo tồn thấp khi `available <= min_threshold`. |
| Trigger | Quản lý hoặc Quản trị HTTT mở bảng tồn kho hoặc lọc mặt hàng sắp hết. |
| Preconditions | Tài khoản có quyền `INVENTORY_MAN` trong phạm vi chi nhánh. |
| Postconditions (Success) | Hiển thị chính xác `physical`, `reserved`, `available`, trạng thái cảnh báo `is_low_stock`; thao tác đọc không sửa tồn kho và không tự sinh PO. |
| Basic Flow | 1. Quản lý hoặc Quản trị HTTT chọn chi nhánh và gửi yêu cầu tra cứu (`GET /api/v1/stock?branch_id={branchId}&q={keyword}&low_stock_only={bool}`).<br>2. Hệ thống đọc tồn vật lý, tồn giữ, tính `available = physical - reserved` và so sánh `available <= min_threshold`.<br>3. Hệ thống trả danh sách tồn kho kèm cờ `is_low_stock`, tổng số mặt hàng tồn thấp và `primary_expiry_date`. |
| Alternative Flows | 2a — Bật bộ lọc `low_stock_only=true` hoặc tìm kiếm theo tên/nhóm nguyên liệu: trả các dòng khớp điều kiện. |
| Exception Flows | 2b — Kho chi nhánh không tồn tại hoặc thiếu quyền: trả `404`/`403`. |
| Business Rules (BR) | BR-004, BR-008, BR-013, BR-017 |

![UC-026 Hoạt động](../public/05-activities/04-inventory-service/uc-026-query-stock.png)

![UC-026 Trình tự](../public/06-sequences/04-inventory-service/uc-026-query-stock.png)

## UC-027: Giữ nguyên liệu cho khâu thanh toán

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-027 |
| Use Case Name | Giữ nguyên liệu cho khâu thanh toán |
| Version / Status | v3.0 — Đã chốt |
| Priority | Cao |
| Primary Actor | SYS-03 (Order Service) |
| Secondary Actors | SYS-04 (Inventory Service) |
| Brief Description | Inventory Service nhận yêu cầu giữ tồn từ Order Service, quy đổi nhu cầu theo BOM (có nhân `quantity_factor`), thực hiện khóa hàng cạnh tranh và tạo reservation nguyên tử idempotent có TTL; chỉ giảm `available`, chưa giảm `physical`. |
| Trigger | Order Service yêu cầu bảo đảm nguyên liệu khi chốt báo giá (`UC-014`). |
| Preconditions | Service client được xác thực; món, định mức BOM và kho mặc định chi nhánh hợp lệ. |
| Postconditions (Success) | Tạo 1 bản ghi hold đủ toàn bộ nguyên liệu kèm TTL; `reserved_quantity` tăng, `available` giảm, `quantity_on_hand` giữ nguyên. |
| Basic Flow | 1. Order Service gửi `Idempotency-Key`, danh sách món/số lượng/hệ số tùy chọn món và `branch_id` (`POST /api/v1/holds`).<br>2. Inventory quy đổi BOM và cộng gộp nhu cầu theo từng nguyên liệu.<br>3. Inventory khóa dòng tồn (`SELECT ... FOR UPDATE`), kiểm tra `available >= required` và tăng `reserved_quantity` nguyên tử.<br>4. Inventory trả `hold_id`, chi tiết lượng giữ và thời điểm hết hạn `expires_at`. |
| Alternative Flows | 1a — Thử lại cùng `Idempotency-Key` và payload: trả `hold_id` đã tạo, không giữ thêm. |
| Exception Flows | 2a — Thiếu BOM cho món định lượng: trả `422 Unprocessable Entity`.<br>3a — Bất kỳ nguyên liệu nào không đủ tồn khả dụng: rollback toàn bộ giao dịch, trả `409 Conflict` kèm nguyên liệu thiếu. |
| Business Rules (BR) | BR-008, BR-010, BR-012, BR-019 |

![UC-027 Hoạt động](../public/05-activities/04-inventory-service/uc-027-hold-ingredients.png)

![UC-027 Trình tự](../public/06-sequences/04-inventory-service/uc-027-hold-ingredients.png)

## UC-028: Chốt hoặc giải phóng giữ nguyên liệu

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-028 |
| Use Case Name | Chốt hoặc giải phóng giữ nguyên liệu |
| Version / Status | v3.0 — Đã chốt |
| Priority | Cao |
| Primary Actor | SYS-03 (Order Service), SYS-05 (Payment Service) |
| Secondary Actors | SYS-04 (Inventory Service), SYS-08 (Bộ trung chuyển thông điệp) |
| Brief Description | Bảo vệ hold sang `PAYMENT_PENDING` trước khi thu tiền; chuyển lượng giữ sang `CONSUMED` (chờ đối soát cuối ngày) khi nhận `PaymentSucceeded` hoặc giải phóng (`RELEASED`) khi thất bại/hủy/hết hạn hợp lệ. |
| Trigger | Yêu cầu bảo vệ hold trước thanh toán, sự kiện kết quả thanh toán từ RabbitMQ hoặc hết hạn TTL hợp lệ. |
| Preconditions | Yêu cầu hoặc sự kiện hợp lệ; tồn tại hold liên kết với order/quote. |
| Postconditions (Success) | Đang chờ: hold được bảo vệ khỏi tự hết hạn; thành công: hold chuyển `CONSUMED` và phát `StockConsumed`; thất bại/hủy: hold chuyển `RELEASED`, khôi phục `available` mà không đổi `physical`. |
| Basic Flow | 1. Order hoặc Payment yêu cầu bảo vệ hold trước khi gửi thu tiền.<br>2. Inventory kiểm tra hold còn hiệu lực và chuyển trạng thái sang `PAYMENT_PENDING`.<br>3. Payment phát `PaymentSucceeded` kèm `event_id` qua RabbitMQ sau khi xác minh kết quả.<br>4. Inventory kiểm tra `processed_events` chống trùng, chuyển hold sang `CONSUMED` và ghi outbox `StockConsumed` trong cùng giao dịch.<br>5. Inventory phát `StockConsumed` và xác nhận sau khi cam kết. |
| Alternative Flows | 3a — Nhận `PaymentFailed` hoặc `OrderCancelled`: giải phóng hold chưa tiêu thụ (`RELEASED`), giảm `reserved_quantity`, không trừ `physical`.<br>4a — Nhận sự kiện trùng `event_id`: bỏ qua xử lý lặp và xác nhận kết quả cũ. |
| Exception Flows | 2a — Hold đã hết hạn hoặc không khớp `quote_version`: trả `409 Conflict`.<br>3b — Kết quả thanh toán chưa rõ (`PAYMENT_PENDING`/`RECONCILING`): tiếp tục giữ trạng thái bảo vệ, không tự hết hạn hoặc giải phóng. |
| Business Rules (BR) | BR-008, BR-009, BR-010, BR-011, BR-012, BR-019 |

![UC-028 Hoạt động](../public/05-activities/04-inventory-service/uc-028-confirm-release-hold.png)

![UC-028 Trình tự](../public/06-sequences/04-inventory-service/uc-028-confirm-release-hold.png)

## UC-038: Quản lý bảng giá nguyên vật liệu

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-038 |
| Use Case Name | Quản lý bảng giá nguyên vật liệu |
| Version / Status | v3.0 — Đã chốt |
| Priority | Trung bình |
| Primary Actor | ACT-05 (Quản trị HTTT), ACT-03 (Quản lý) |
| Secondary Actors | SYS-04 (Inventory Service) |
| Brief Description | Quản trị HTTT điều chỉnh đơn giá nguyên vật liệu (`unit_cost`) và tự động ghi lịch sử biến động giá vào `ingredient_price_histories`; Quản lý tra cứu bảng giá ở chế độ chỉ đọc để đối chiếu giá vốn. |
| Trigger | Quản trị HTTT cập nhật giá vốn NVL hoặc Quản lý xem bảng giá NVL. |
| Preconditions | Luồng đọc: quyền `INVENTORY_MAN` hoặc `INVENTORY_PRICE_WRITE`; luồng sửa giá: quyền `INVENTORY_PRICE_WRITE`. |
| Postconditions (Success) | Đơn giá NVL mới được lưu đồng thời với bản ghi `IngredientPriceHistory` gồm giá cũ, giá mới, người sửa và thời điểm hiệu lực. |
| Basic Flow | 1. Quản lý hoặc Quản trị HTTT yêu cầu xem bảng giá NVL theo chi nhánh (`GET /api/v1/ingredients/prices?branch_id={branchId}`).<br>2. Hệ thống trả danh sách NVL kèm `unit_cost` hiện tại và lịch sử thay đổi giá.<br>3. Quản trị HTTT chọn nguyên liệu, nhập đơn giá mới (`>= 0`) và gửi cập nhật (`PATCH /api/v1/ingredients/{ingredientId}/price`).<br>4. Hệ thống kiểm tra quyền `INVENTORY_PRICE_WRITE`, cập nhật `unit_cost`, lưu `IngredientPriceHistory` kèm kiểm toán và trả kết quả. |
| Alternative Flows | 3a — Quản lý chỉ tra cứu bảng giá: kết thúc ở bước 2, không thực hiện thao tác ghi. |
| Exception Flows | 4a — Đơn giá âm hoặc tài khoản thiếu quyền `INVENTORY_PRICE_WRITE`: trả `400 Bad Request` hoặc `403 Forbidden`. |
| Business Rules (BR) | BR-004, BR-017 |

![UC-038 Hoạt động](../public/05-activities/04-inventory-service/uc-038-ingredient-price.png)

![UC-038 Trình tự](../public/06-sequences/04-inventory-service/uc-038-ingredient-price.png)

## UC-039: Kiểm soát hạn sử dụng, mẫu sơ chế và in tem hạn sử dụng

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-039 |
| Use Case Name | Kiểm soát hạn sử dụng, mẫu sơ chế và in tem hạn sử dụng |
| Version / Status | v3.0 — Đã chốt |
| Priority | Trung bình |
| Primary Actor | ACT-05 (Quản trị HTTT), ACT-06 (Bếp / KDS), ACT-03 (Quản lý) |
| Secondary Actors | SYS-04 (Inventory Service) |
| Brief Description | Quản trị HTTT cấu hình quy chuẩn hạn sử dụng NVL (`ShelfLifeRule`), mẫu bán thành phẩm sơ chế (`PrepTemplate`) và mẫu tem nhiệt (`LabelTemplateConfig`); Bếp in tem hạn sử dụng (`RAW_OPENED`/`PREP_BATCH`) tính tự động `min(primary, secondary)` và báo hủy lô hết hạn (`PENDING_DISPOSAL`); Quản lý duyệt hủy (`DISPOSED`) trừ tồn vật lý; HTTT hủy tem in lỗi. |
| Trigger | HTTT cấu hình quy chuẩn/BTP/mẫu tem, Bếp mở gói/sơ chế cần in tem hoặc báo hủy, hoặc Quản lý duyệt hủy lô hết hạn. |
| Preconditions | Nguyên liệu tồn tại; phân quyền tương ứng: `SHELF_LIFE_CONFIG` (`ACT-05`), `ORDER_PROCESS` (`ACT-06`), `INVENTORY_MAN` (`ACT-03`). |
| Postconditions (Success) | Quy chuẩn, mẫu BTP, cấu hình tem và vòng đời tem hạn sử dụng (`ACTIVE` → `PENDING_DISPOSAL` → `DISPOSED`) được lưu truy vết đầy đủ; duyệt hủy trừ `physical` và ghi `stock_ledger`. |
| Basic Flow | 1. Quản trị HTTT cấu hình `ShelfLifeRule` (`PUT /api/v1/shelf-life/rules`), mẫu sơ chế `PrepTemplate` (`PUT /api/v1/shelf-life/prep-templates`) và bố cục tem nhiệt `LabelTemplateConfig` (`PUT /api/v1/shelf-life/label-config`).<br>2. Hệ thống kiểm tra quyền `SHELF_LIFE_CONFIG`, `shelf_life_hours > 0` và lưu cấu hình.<br>3. Bếp (KDS) tra cứu NVL/BTP (`GET /api/v1/shelf-life/items?branch_id={branchId}&mode={mode}`) và gửi yêu cầu tạo tem (`POST /api/v1/shelf-life/labels`) cho gói vừa mở (`RAW_OPENED`) hoặc mẻ sơ chế (`PREP_BATCH`).<br>4. Hệ thống tính `effective_expiry_at = min(primary_expiry_date, started_at + shelf_life_hours)`, lưu `ShelfLifeLabel` ở trạng thái `ACTIVE` và trả dữ liệu tem in nhiệt.<br>5. Khi lô hết hạn hoặc cần loại bỏ, Bếp báo hủy (`POST /api/v1/shelf-life/labels/{labelId}/report-disposal` → `PENDING_DISPOSAL`).<br>6. Quản lý kiểm tra và duyệt hủy (`POST /api/v1/shelf-life/labels/{labelId}/approve-disposal` → `DISPOSED`), hệ thống trừ `quantity_on_hand` theo `deduct_stock_qty` và ghi `stock_ledger` trong cùng giao dịch. |
| Alternative Flows | 4a — Quản trị HTTT hủy tem in nhầm trước khi duyệt hủy (`DELETE /api/v1/shelf-life/labels/{labelId}`) — đánh dấu xóa mềm kèm kiểm toán, không trừ tồn kho. |
| Exception Flows | 2a — `shelf_life_hours <= 0` hoặc thiếu quyền `SHELF_LIFE_CONFIG`: trả `400`/`403`.<br>6a — Lượng trừ vượt `available` hoặc tem không ở trạng thái `PENDING_DISPOSAL`: trả `409 Conflict`. |
| Business Rules (BR) | BR-004, BR-008, BR-012 |

![UC-039 Hoạt động](../public/05-activities/04-inventory-service/uc-039-shelf-life-labels.png)

![UC-039 Trình tự](../public/06-sequences/04-inventory-service/uc-039-shelf-life-labels.png)

## UC-040: Xuất hủy và ghi nhận hao hụt kho

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-040 |
| Use Case Name | Xuất hủy và ghi nhận hao hụt kho |
| Version / Status | v3.0 — Đã chốt |
| Priority | Trung bình |
| Primary Actor | ACT-03 (Quản lý) |
| Secondary Actors | SYS-04 (Inventory Service) |
| Brief Description | Quản lý lập phiếu xuất hủy cho nguyên liệu hỏng, đổ vỡ hoặc hao hụt ngoài luồng tem hạn sử dụng, phân loại theo `reason_category` và `reason_detail`; hệ thống kiểm tra tồn khả dụng, trừ thẳng `quantity_on_hand` và ghi đồng thời `stock_ledger` + `waste_disposals`. |
| Trigger | Quản lý phát hiện nguyên liệu hỏng, đổ vỡ hoặc hao hụt thực tế cần xuất hủy. |
| Preconditions | Kho mặc định và nguyên liệu tồn tại; Quản lý có quyền `INVENTORY_MAN`. |
| Postconditions (Success) | Phiếu xuất hủy và bút toán `WASTE_DISPOSAL` trong `stock_ledger` được lưu trong cùng giao dịch; `physical` và `available` giảm đúng số lượng hủy. |
| Basic Flow | 1. Quản lý chọn nguyên liệu, nhập số lượng xuất hủy (`> 0`), chọn nhóm lý do (`reason_category`) và mô tả chi tiết (`reason_detail`).<br>2. Hệ thống kiểm tra quyền `INVENTORY_MAN`, kho mặc định chi nhánh và bảo đảm lượng hủy không vượt `available`.<br>3. Hệ thống trừ `quantity_on_hand`, ghi bút toán `stock_ledger` và lưu `waste_disposals` kèm kiểm toán trong cùng giao dịch.<br>4. Hệ thống trả phiếu xuất hủy và tồn kho cập nhật. |
| Alternative Flows | 1a — Quản lý tra cứu danh sách phiếu xuất hủy theo chi nhánh và khoảng ngày. |
| Exception Flows | 2a — Số lượng `<= 0`, thiếu lý do hoặc vượt `available` (xâm phạm phần đang giữ cho đơn): trả `400`/`409`. |
| Business Rules (BR) | BR-004, BR-008, BR-017, BR-019 |

![UC-040 Hoạt động](../public/05-activities/04-inventory-service/uc-040-waste-disposal.png)

![UC-040 Trình tự](../public/06-sequences/04-inventory-service/uc-040-waste-disposal.png)

## UC-043: Quản lý nhà cung cấp và đơn đặt hàng nhập kho

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-043 |
| Use Case Name | Quản lý nhà cung cấp và đơn đặt hàng nhập kho |
| Version / Status | v3.0 — Đã chốt |
| Priority | Trung bình |
| Primary Actor | ACT-03 (Quản lý), ACT-05 (Quản trị HTTT) |
| Secondary Actors | SYS-04 (Inventory Service) |
| Brief Description | Khai báo và quản lý nhà cung cấp ký hợp đồng (`Supplier`), tạo đơn đặt hàng nhập kho (`PurchaseOrder`: `PENDING`), kiểm đếm số lượng thực nhận tại kho để chốt nhận hàng (`RECEIVED`) kèm tăng tồn qua `UC-022`, hoặc hủy PO đang chờ (`CANCELLED`). |
| Trigger | Quản lý hoặc Quản trị HTTT thêm nhà cung cấp, lập đơn đặt hàng bổ sung kho hoặc kiểm đếm lô hàng NCC giao tới. |
| Preconditions | Tài khoản có quyền `SUPPLIER_MANAGE`; chi nhánh có kho mặc định và danh mục nguyên liệu tồn tại. |
| Postconditions (Success) | Hồ sơ NCC hoặc đơn PO được lưu; khi nhận hàng, trạng thái PO chuyển `RECEIVED` đồng thời ghi `stock_receipts`, `stock_ledger` và tăng `quantity_on_hand` đúng một lần. |
| Basic Flow | 1. Quản lý hoặc Quản trị HTTT khai báo hồ sơ nhà cung cấp gồm tên, SĐT, nhóm hàng và mã hợp đồng (`POST /api/v1/suppliers`).<br>2. Người thao tác lập đơn đặt hàng PO cho chi nhánh gồm NCC, ngày giao dự kiến và các dòng nguyên liệu (`ordered_qty`, `unit_cost`) qua `POST /api/v1/purchase-orders`.<br>3. Hệ thống kiểm tra quyền `SUPPLIER_MANAGE`, NCC đang hoạt động, `ordered_qty > 0`, `unit_cost >= 0` và lưu PO ở trạng thái `PENDING`.<br>4. Khi NCC giao hàng, Quản lý nhập số lượng kiểm đếm thực tế (`received_qty`) và HSD lô hàng rồi xác nhận nhận hàng (`POST /api/v1/purchase-orders/{poId}/receive`).<br>5. Hệ thống khóa PO chống nhận lặp, thực hiện luồng `UC-022` ghi phiếu nhập/sổ cái, cập nhật tồn kho và chuyển PO sang `RECEIVED`. |
| Alternative Flows | 4a — Hủy đơn PO chưa giao (`POST /api/v1/purchase-orders/{poId}/cancel`) — chuyển PO từ `PENDING` sang `CANCELLED`, không thay đổi tồn kho.<br>4b — Thực nhận ít hơn đặt mua: ghi đúng `received_qty` thực tế vào phiếu nhập và tồn kho. |
| Exception Flows | 3a — Thiếu quyền `SUPPLIER_MANAGE`, NCC ngừng hoạt động hoặc danh sách dòng hàng rỗng: trả `403`/`400`.<br>5a — PO đã `RECEIVED` hoặc `CANCELLED`: trả `409 Conflict`, chống cộng tồn hai lần. |
| Business Rules (BR) | BR-004, BR-010, BR-012, BR-017, BR-022 |

![UC-043 Hoạt động](../public/05-activities/04-inventory-service/uc-043-manage-suppliers-po.png)

![UC-043 Trình tự](../public/06-sequences/04-inventory-service/uc-043-manage-suppliers-po.png)
