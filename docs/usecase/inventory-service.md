# Đặc tả Use Case — Inventory Service

[Tổng quan](../USE_CASE.md) · [Chỉ mục](README.md)

**Sơ đồ trạng thái:** [Vòng đời giữ tồn kho](../diagrams/07-architecture/state-machines/inventory-hold-state.puml)

![Vòng đời giữ tồn kho](../public/07-architecture/state-machines/inventory-hold-state.png)

Phạm vi: UC-019–UC-028, UC-038–UC-040 (nguyên liệu, kho mặc định chi nhánh, bảng giá NVL, kiểm soát Date & tem Date, BOM, nhập/xuất/xuất hủy, kiểm kê, giữ tồn). Mỗi UC dùng bảng 14 trường (`Trường thông tin | Nội dung chi tiết`). ACT/BR theo tài liệu tổng quan.

Inventory sở hữu nguyên liệu, lịch sử giá, kho, quy chuẩn & tem Date, xuất hủy, định mức, ledger và hold; Restaurant sở hữu món/chi nhánh, Order sở hữu đơn/quote, Payment sở hữu kết quả thanh toán. Mỗi service chỉ truy cập DB mình, trao đổi REST/gRPC/sự kiện. **Vai trò: Quản lý (ACT-03), Quản trị HTTT (ACT-05), Bếp/KDS (ACT-06). Hệ thống hỗ trợ: User Service (SYS-01), Restaurant Service (SYS-02), Order Service (SYS-03), Inventory Service (SYS-04), Payment Service (SYS-05), Promotion Service (SYS-06), Cổng thanh toán (SYS-07), Message Broker (SYS-08).**

**Cơ chế tồn kho hai luồng:**
- **Trực tiếp (Tự động):** Nguyên liệu có định lượng BOM (thịt, rau, trứng...). Checkout: trừ Reserved (Available); PaymentSucceeded: chuyển chờ đối soát. Cuối ngày: **Quản lý xác nhận** trừ Physical Stock.
- **Gián tiếp (Thủ công):** Nguyên liệu không định lượng theo món (gia vị, gas, khăn...). Cuối ngày: **Quản lý nhập thực tế** hao hụt hoặc xuất hủy (`UC-040`), cập nhật Physical Stock.

## UC-019: Quản lý nguyên liệu

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-019 |
| Use Case Name | Quản lý danh mục nguyên liệu |
| Version / Status | v2.0 — Đã đồng bộ với Frontend |
| Priority | Cao |
| Primary Actor | ACT-03 (Quản lý) |
| Secondary Actors | Không có |
| Brief Description | Quản lý tạo/sửa nguyên liệu trên form toàn màn hình; hệ thống tự gán kho mặc định chi nhánh, bắt buộc nhập hạn sử dụng (`primaryExpiryDate`) nếu tồn ban đầu > 0, đảm bảo tên không trùng và bảo toàn lịch sử khi xóa mềm. |
| Trigger | Cần khai báo mới hoặc điều chỉnh thông tin nguyên liệu. |
| Preconditions | Có quyền INVENTORY_MAN. |
| Postconditions (Success) | Danh mục và tồn kho mặc định cập nhật hợp lệ, không mất liên kết định mức hay lịch sử. |
| Basic Flow | 1. Quản lý mở trang toàn màn hình khai báo NVL: nhập tên, đơn vị, đơn giá, tồn ban đầu (`physical`), hạn sử dụng (nếu `physical > 0`).<br>2. Hệ thống tự truy xuất kho mặc định của chi nhánh, kiểm tra trùng tên và ràng buộc `primaryExpiryDate` khi `physical > 0`.<br>3. Hệ thống lưu nguyên liệu cùng bản ghi `Stock` ban đầu và trả danh sách cập nhật. |
| Alternative Flows | 1a — Xem/sửa: tra cứu theo ID, tên hoặc danh sách; chỉ cho sửa các trường được phép.<br>1b — Xóa/ngừng dùng: kiểm tra liên kết và lịch sử; xóa mềm, lưu vĩnh viễn. |
| Exception Flows | 2a — Trùng tên hoặc nhập `physical > 0` nhưng thiếu `primaryExpiryDate`: từ chối (`400` / `409 Conflict`).<br>1b — ID không tồn tại: trả `404 Not Found`. |
| Business Rules (BR) | BR-004, BR-012, BR-017 |

![UC-019 Hoạt động](../public/05-activities/04-inventory-service/uc-019-manage-ingredients.png)

![UC-019 Trình tự](../public/06-sequences/04-inventory-service/uc-019-manage-ingredients.png)

## UC-020: Quản lý kho

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-020 |
| Use Case Name | Quản lý kho mặc định chi nhánh |
| Version / Status | v2.0 — Đã đồng bộ với Frontend |
| Priority | Trung bình |
| Primary Actor | ACT-03 (Quản lý), ACT-05 (Quản trị HTTT) |
| Secondary Actors | SYS-02 (Restaurant Service) |
| Brief Description | Vận hành theo mô hình **1 chi nhánh = 1 kho mặc định** (`GET /api/v1/warehouses/default?branch_id={branchId}`); cho phép khai báo/cập nhật kho mặc định mà không tự động tạo chuyển kho ngầm. |
| Trigger | Cần thiết lập hoặc truy xuất kho mặc định của chi nhánh. |
| Preconditions | Có quyền quản lý kho; chi nhánh đã được xác định. |
| Postconditions (Success) | Kho mặc định được xác định/cập nhật chính xác, tồn kho phân biệt đúng chi nhánh. |
| Basic Flow | 1. Quản lý / HTTT chọn chi nhánh để lấy kho mặc định (`GET /api/v1/warehouses/default?branch_id={branchId}`) hoặc cấu hình kho.<br>2. Hệ thống kiểm tra quyền, định danh và chi nhánh tham chiếu qua Restaurant Service.<br>3. Hệ thống trả hoặc lưu cấu hình kho mặc định (`is_default = true`). |
| Alternative Flows | 1a — Điều chỉnh/ngừng dùng kho: kiểm tra tồn kho và hold còn lại trước khi thay đổi. |
| Exception Flows | 2a — Kho trùng lặp hoặc chi nhánh không hợp lệ: từ chối lưu, chỉ rõ cấu hình cần sửa. |
| Business Rules (BR) | BR-012, BR-018 |

![UC-020 Hoạt động](../public/05-activities/04-inventory-service/uc-020-manage-warehouses.png)

![UC-020 Trình tự](../public/06-sequences/04-inventory-service/uc-020-manage-warehouses.png)

## UC-021: Thiết lập định mức

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-021 |
| Use Case Name | Thiết lập định mức món (BOM) |
| Version / Status | v2.0 — Đã đồng bộ với Frontend |
| Priority | Cao |
| Primary Actor | ACT-03 (Quản lý) |
| Secondary Actors | SYS-02 (Restaurant Service), ACT-06 (Bếp / KDS) |
| Brief Description | Thiết lập quan hệ món–nguyên liệu, lượng trên mỗi phần theo BOM có phiên bản; dùng để tính reservation, không làm thay đổi snapshot hold đang có. |
| Trigger | Cần thiết lập hoặc cập nhật công thức nguyên liệu cho món ăn. |
| Preconditions | Món và nguyên liệu đã tồn tại; người dùng có quyền thao tác. |
| Postconditions (Success) | Định mức hợp lệ được lưu kèm phiên bản; hold cũ không bị thay đổi. |
| Basic Flow | 1. Quản lý chọn món, khai báo nguyên liệu và lượng trên mỗi phần.<br>2. Hệ thống kiểm tra món qua Restaurant Service, nguyên liệu và đơn vị nội bộ.<br>3. Hệ thống lưu định mức phiên bản mới để dùng cho tính reservation và tính giá vốn Cost. |
| Alternative Flows | 1a — Thay đổi công thức: tạo phiên bản hiệu lực mới, không sửa snapshot hold đang dùng. |
| Exception Flows | 2a — Nguyên liệu thiếu hoặc đơn vị không quy đổi được: từ chối công bố định mức. |
| Business Rules (BR) | BR-008, BR-012, BR-019 |

![UC-021 Hoạt động](../public/05-activities/04-inventory-service/uc-021-set-recipe.png)

![UC-021 Trình tự](../public/06-sequences/04-inventory-service/uc-021-set-recipe.png)

## UC-022: Nhận hàng và ghi nguồn nguyên liệu

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-022 |
| Use Case Name | Nhận hàng và ghi nguồn nguyên liệu |
| Version / Status | v2.0 — Đã đồng bộ với Frontend |
| Priority | Cao |
| Primary Actor | ACT-03 (Quản lý) |
| Secondary Actors | Không có |
| Brief Description | Ghi nhận lượng thực tế nhận được theo chứng từ, nguồn, lô và hạn sử dụng; lưu phiếu nhập, tăng tồn kho nhất quán, chống nhập trùng. |
| Trigger | Hàng thực tế được giao đến kho chi nhánh. |
| Preconditions | Nguyên liệu và kho hợp lệ; Quản lý có quyền nhận hàng. |
| Postconditions (Success) | Phiếu nhập, nguồn và lô/HSD được lưu; tồn kho tăng đúng lượng nhận 1 lần. |
| Basic Flow | 1. Quản lý nhập chứng từ, nguồn, lô, HSD, nguyên liệu và lượng thực nhận.<br>2. Hệ thống kiểm tra quyền, kho, đơn vị, đầy đủ dữ liệu truy xuất.<br>3. Quản lý xác nhận phần hàng đạt yêu cầu.<br>4. Hệ thống lưu phiếu/lô, tăng tồn kho nhất quán và trả kết quả. |
| Alternative Flows | 3a — Chỉ một phần đạt yêu cầu: ghi đúng lượng nhận, phần từ chối xử lý ngoài hệ thống. |
| Exception Flows | 2a — Thiếu nguồn/HSD bắt buộc hoặc đơn vị sai: không xác nhận nhập.<br>4b — Lỗi ghi phiếu: rollback giao dịch nội bộ; retry không nhập lặp. |
| Business Rules (BR) | BR-010, BR-012 |

![UC-022 Hoạt động](../public/05-activities/04-inventory-service/uc-022-receive-stock.png)

![UC-022 Trình tự](../public/06-sequences/04-inventory-service/uc-022-receive-stock.png)

## UC-023: Xuất và lấy nguyên liệu

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-023 |
| Use Case Name | Xuất và lấy nguyên liệu |
| Version / Status | v2.0 — Đã đồng bộ với Frontend |
| Priority | Cao |
| Primary Actor | ACT-03 (Quản lý); ACT-06 (Bếp / KDS) lấy theo phân quyền |
| Secondary Actors | SYS-03 (Order Service) |
| Brief Description | Ghi phiếu xuất có kiểm soát hoặc xác nhận lấy vật lý cho đơn; đối chiếu available, hold, ledger để không trừ kho lần hai sau khi đã consume. |
| Trigger | Cần xuất hợp lệ hoặc Bếp xác nhận lấy nguyên liệu cho đơn. |
| Preconditions | Có quyền, kho/nguyên liệu tồn tại; biết lượng đã trừ/giữ cho đơn. |
| Postconditions (Success) | Có phiếu xuất hoặc bản ghi pick; mỗi lượng hạch toán tối đa 1 lần; không lấy phần đang giữ cho đơn khác. |
| Basic Flow | 1. Người thao tác gửi nhu cầu xuất, nguyên liệu, lượng, mục đích/đơn tham chiếu.<br>2. Hệ thống kiểm tra quyền, khả dụng, hold, lượng đã hạch toán cho đơn.<br>3. Người thao tác xác nhận lượng thực tế xuất/lấy.<br>4. Hệ thống ghi phiếu/ledger nhất quán, trả kết quả. |
| Alternative Flows | 2a — Nguyên liệu đơn đã được xử lý bởi PaymentSucceeded: chỉ ghi nhận pick/đối chiếu, không trừ thêm. |
| Exception Flows | 2a — Không đủ khả dụng hoặc xung đột hold: từ chối, không dùng tồn đang giữ cho đơn khác. |
| Business Rules (BR) | BR-008, BR-010, BR-012 |

![UC-023 Hoạt động](../public/05-activities/04-inventory-service/uc-023-issue-pick.png)

![UC-023 Trình tự](../public/06-sequences/04-inventory-service/uc-023-issue-pick.png)

## UC-024: Kiểm kê tồn kho

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-024 |
| Use Case Name | Kiểm kê tồn kho và chốt sổ cuối ngày |
| Version / Status | v2.0 — Đã đồng bộ với Frontend |
| Priority | Trung bình |
| Primary Actor | ACT-03 (Quản lý) |
| Secondary Actors | Không có |
| Brief Description | Ghi nhận số lượng thực đếm và sổ sách tại cùng một mốc, lưu sai lệch; chốt sổ cuối ngày (xác nhận lượng giữ định lượng và nhập hao hụt không định lượng). |
| Trigger | Thực hiện đợt kiểm đếm hoặc chốt sổ tồn kho cuối ngày. |
| Preconditions | Có quyền, phạm vi kho/nguyên liệu; nguyên liệu đã phân loại định lượng theo BOM. |
| Postconditions (Success) | Lưu số đếm, chênh lệch; physical stock giảm đúng lượng xác nhận/hao hụt nhập; mọi biến động có ledger. |
| Basic Flow | 1. Quản lý chọn phạm vi và mốc kiểm kê.<br>2. Hệ thống ghi số sổ sách/phiên bản tại mốc.<br>3. Quản lý nhập số lượng thực đếm hoặc đối soát bảng cuối ngày.<br>4. Hệ thống lưu kết quả, chênh lệch; mở rộng đề nghị điều chỉnh (`UC-025`).<br>5. Quản lý xác nhận chốt sổ cuối ngày.<br>6. Hệ thống cập nhật physical stock theo lượng xác nhận và ghi ledger đầy đủ. |
| Alternative Flows | 4a — Chênh lệch được duyệt: chuyển UC-025 điều chỉnh.<br>4b — Không chênh lệch: kết thúc không biến động. |
| Exception Flows | 4a — Sổ sách đã đổi, không đối chiếu được mốc: yêu cầu đối soát lại.<br>5a — Dữ liệu chờ đối soát không nhất quán hoặc physical stock thiếu: từ chối chốt. |
| Business Rules (BR) | BR-010, BR-012, BR-016, BR-019 |

![UC-024 Hoạt động](../public/05-activities/04-inventory-service/uc-024-stocktake.png)

![UC-024 Trình tự](../public/06-sequences/04-inventory-service/uc-024-stocktake.png)

## UC-025: Điều chỉnh sai lệch tồn

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-025 |
| Use Case Name | Điều chỉnh sai lệch tồn |
| Version / Status | v2.0 — Đã đồng bộ với Frontend |
| Priority | Cao |
| Primary Actor | ACT-03 (Quản lý) |
| Secondary Actors | Không có |
| Brief Description | Áp dụng sai lệch kiểm kê đã duyệt vào đúng phiên bản tồn kho, ghi ledger (trước/sau, lý do); kiểm tra ảnh hưởng reservation. |
| Trigger | Có chênh lệch kiểm kê được phê duyệt. |
| Preconditions | Phiếu kiểm kê và chênh lệch còn hợp lệ; phê duyệt hợp lệ; đủ quyền. |
| Postconditions (Success) | Tồn kho và ledger phản ánh điều chỉnh 1 lần; hold bị ảnh hưởng được báo xử lý. |
| Basic Flow | 1. Quản lý chọn sai lệch, nhập lý do, tham chiếu phê duyệt.<br>2. Hệ thống kiểm tra phê duyệt, phiên bản tồn kho, ảnh hưởng reservation.<br>3. Hệ thống ghi điều chỉnh kèm số trước/sau, cập nhật tồn kho nhất quán.<br>4. Hệ thống trả kết quả. |
| Alternative Flows | 2a — Kết quả cần sửa trước duyệt: trở lại kiểm kê; chưa thay đổi tồn kho. |
| Exception Flows | 2a — Chưa duyệt hoặc số tồn kho đã đổi: từ chối.<br>2b — Tồn kho thực tế không đủ bảo đảm hold: báo xung đột. |
| Business Rules (BR) | BR-010, BR-016 |

![UC-025 Hoạt động](../public/05-activities/04-inventory-service/uc-025-adjust-stock.png)

![UC-025 Trình tự](../public/06-sequences/04-inventory-service/uc-025-adjust-stock.png)

## UC-026: Tra cứu tồn kho

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-026 |
| Use Case Name | Tra cứu tồn kho |
| Version / Status | v2.0 — Đã đồng bộ với Frontend |
| Priority | Cao |
| Primary Actor | ACT-03 (Quản lý), ACT-05 (Quản trị HTTT) |
| Secondary Actors | Không có |
| Brief Description | Tra cứu danh sách và chi tiết tồn kho theo nguyên liệu/kho chi nhánh, phân biệt rõ tồn vật lý (`physical`), lượng đang giữ (`reserved`) và tồn khả dụng (`available`). |
| Trigger | Quản lý hoặc Quản trị HTTT xem bảng tồn kho. |
| Preconditions | Có quyền xem tồn kho trong phạm vi chi nhánh. |
| Postconditions (Success) | Hiển thị chính xác tồn vật lý, đang giữ và khả dụng; thao tác đọc không sửa tồn kho. |
| Basic Flow | 1. Quản lý / HTTT chọn kho chi nhánh hoặc nguyên liệu cần xem.<br>2. Hệ thống đọc tồn vật lý, lượng giữ và tính `available = physical - reserved`.<br>3. Hệ thống trả bảng tồn kho kèm hạn sử dụng chính (`primaryExpiryDate`) để hiển thị. |
| Alternative Flows | 2a — Lọc hoặc tìm kiếm theo tên nguyên liệu: trả các dòng khớp phạm vi. |
| Exception Flows | 2b — Bản ghi tồn kho chưa tồn tại: trả `404 Not Found` hoặc danh sách rỗng theo bộ lọc. |
| Business Rules (BR) | BR-008, BR-017 |

![UC-026 Hoạt động](../public/05-activities/04-inventory-service/uc-026-query-stock.png)

![UC-026 Trình tự](../public/06-sequences/04-inventory-service/uc-026-query-stock.png)

## UC-027: Giữ nguyên liệu cho checkout

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-027 |
| Use Case Name | Giữ nguyên liệu cho checkout |
| Version / Status | v2.0 — Đã đồng bộ với Frontend |
| Priority | Cao |
| Primary Actor | SYS-03 (Order Service) |
| Secondary Actors | SYS-04 (Inventory Service) |
| Brief Description | Inventory Service nhận yêu cầu giữ từ Order Service, tính nhu cầu theo BOM, tạo reservation nguyên tử idempotent có thời hạn; chỉ giảm available, chưa giảm physical stock. |
| Trigger | Order Service yêu cầu bảo đảm nguyên liệu cho quote. |
| Preconditions | Client service được xác thực; món/định mức/kho mặc định chi nhánh xác định. |
| Postconditions (Success) | Thành công: 1 hold đủ nguyên liệu, có TTL; available giảm, physical stock không đổi. |
| Basic Flow | 1. Order Service gửi định danh yêu cầu, món/số lượng, phạm vi chi nhánh.<br>2. Inventory Service quy đổi nhu cầu theo BOM, cộng gộp từng nguyên liệu.<br>3. Inventory Service kiểm tra và giữ đủ available nguyên tử.<br>4. Inventory Service trả `hold_id`, lượng giữ, thời hạn. |
| Alternative Flows | Không có. |
| Exception Flows | 1a — Retry cùng request/payload: trả hold cũ, không giữ thêm.<br>2b — Thiếu BOM: từ chối.<br>3c — Không đủ tồn khả dụng: không overbook, rollback phần đã giữ. |
| Business Rules (BR) | BR-008, BR-010, BR-012, BR-019 |

![UC-027 Hoạt động](../public/05-activities/04-inventory-service/uc-027-hold-ingredients.png)

![UC-027 Trình tự](../public/06-sequences/04-inventory-service/uc-027-hold-ingredients.png)

## UC-028: Chốt hoặc giải phóng giữ nguyên liệu

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-028 |
| Use Case Name | Chốt hoặc giải phóng giữ nguyên liệu |
| Version / Status | v2.0 — Đã đồng bộ với Frontend |
| Priority | Cao |
| Primary Actor | SYS-03 (Order Service) hoặc SYS-05 (Payment Service) tùy trigger |
| Secondary Actors | SYS-08 (Message Broker) |
| Brief Description | Xác nhận hold sang `PAYMENT_PENDING` trước thu tiền; chuyển lượng giữ sang chờ đối soát cuối ngày sau `PaymentSucceeded` hoặc release khi thất bại/hủy/hết hạn. |
| Trigger | Bắt đầu thanh toán, nhận kết quả cuối cùng, hold hết hạn hợp lệ. |
| Preconditions | Yêu cầu/sự kiện đáng tin cậy; có hold liên kết order/quote. |
| Postconditions (Success) | Pending: bảo vệ hold; success: chuyển tiêu thụ chờ chốt sổ; failure/cancel: release không giảm physical stock. |
| Basic Flow | 1. Order/Payment yêu cầu bảo vệ hold cho order/quote trước thu tiền.<br>2. Inventory kiểm tra hold hiệu lực, chuyển sang `PAYMENT_PENDING`.<br>3. Payment qua Broker gửi `PaymentSucceeded` có `event_id` sau xác minh.<br>4. Inventory dedup, chuyển lượng giữ sang `CONSUMED` (chờ đối soát cuối ngày), ghi outbox.<br>5. Inventory phát `StockConsumed`; ack sau commit. |
| Alternative Flows | 3a — Payment thất bại/hủy: release hold chưa consume; không trừ physical stock.<br>3c — Sự kiện trùng: ack kết quả cũ, không xử lý lặp. |
| Exception Flows | 2a — Hold hết hạn/không khớp quote: từ chối.<br>3b — Tiền chưa rõ kết quả: giữ `PAYMENT_PENDING`, không tự expire/release. |
| Business Rules (BR) | BR-008, BR-009, BR-010, BR-011, BR-012, BR-019 |

![UC-028 Hoạt động](../public/05-activities/04-inventory-service/uc-028-confirm-release-hold.png)

![UC-028 Trình tự](../public/06-sequences/04-inventory-service/uc-028-confirm-release-hold.png)

## UC-038: Quản lý Bảng giá NVL

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-038 |
| Use Case Name | Quản lý Bảng giá nguyên vật liệu |
| Version / Status | v2.0 — Đã đồng bộ với Frontend |
| Priority | Trung bình |
| Primary Actor | ACT-05 (Quản trị HTTT), ACT-03 (Quản lý) |
| Secondary Actors | SYS-04 (Inventory Service) |
| Brief Description | Cho phép Quản trị HTTT điều chỉnh đơn giá nguyên vật liệu (`unit_cost`) và tự động ghi lịch sử biến động giá; Quản lý xem bảng giá để kiểm soát giá vốn. |
| Trigger | Quản trị HTTT hoặc Quản lý mở mục Bảng giá NVL trong phân hệ Kho & BOM. |
| Preconditions | Tài khoản đăng nhập có quyền xem hoặc cập nhật bảng giá NVL (`BR-004`). |
| Postconditions (Success) | Đơn giá NVL mới được cập nhật và lưu vết vào `ingredient_price_histories` kèm người thực hiện và thời điểm hiệu lực. |
| Basic Flow | 1. Quản lý / Quản trị HTTT yêu cầu xem danh sách bảng giá nguyên vật liệu.<br>2. Hệ thống trả danh sách NVL kèm đơn giá hiện tại và lịch sử thay đổi giá.<br>3. Quản trị HTTT chọn nguyên liệu, nhập đơn giá mới hợp lệ (`>= 0`) và xác nhận lưu.<br>4. Hệ thống kiểm tra quyền `ACT-05`, cập nhật `unit_cost`, lưu bản ghi `IngredientPriceHistory` và trả kết quả. |
| Alternative Flows | 3a — Quản lý chỉ xem bảng giá: hệ thống hiển thị ở chế độ chỉ đọc, ẩn/chặn thao tác sửa giá. |
| Exception Flows | 4a — Đơn giá âm hoặc Quản lý cố tình gửi yêu cầu cập nhật giá: từ chối (`400 Bad Request` / `403 Forbidden`). |
| Business Rules (BR) | BR-004, BR-017 |

![UC-038 Hoạt động](../public/05-activities/04-inventory-service/uc-038-ingredient-price.png)

![UC-038 Trình tự](../public/06-sequences/04-inventory-service/uc-038-ingredient-price.png)

## UC-039: Kiểm soát Date & In tem Date (NVL / BTP)

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-039 |
| Use Case Name | Kiểm soát Date và In tem Date (NVL / BTP) |
| Version / Status | v2.0 — Đã đồng bộ với Frontend |
| Priority | Trung bình |
| Primary Actor | ACT-05 (Quản trị HTTT), ACT-06 (Bếp / KDS) |
| Secondary Actors | SYS-04 (Inventory Service) |
| Brief Description | Quản trị HTTT cấu hình quy chuẩn thời hạn sử dụng (`ShelfLifeRule`) cho nguyên vật liệu và bán thành phẩm; Bếp (KDS) tra cứu quy chuẩn và in tem Date (`ShelfLifeLabel`) khi sơ chế/bảo quản. |
| Trigger | Quản trị HTTT cấu hình quy chuẩn Date hoặc Bếp (KDS) bấm in tem Date trên giao diện KDS. |
| Preconditions | Nguyên liệu tồn tại; người dùng có quyền cấu hình (`ACT-05`) hoặc in tem (`ACT-06`). |
| Postconditions (Success) | Quy chuẩn Date và lịch sử tem đã in (`prepared_at`, `expires_at`, người in) được lưu truy vết đầy đủ. |
| Basic Flow | 1. Quản trị HTTT thiết lập quy chuẩn Date cho NVL/BTP: loại hàng, số giờ sử dụng (`shelf_life_hours`), điều kiện bảo quản.<br>2. Hệ thống kiểm tra quyền, dữ liệu hợp lệ (`shelf_life_hours > 0`) và lưu `ShelfLifeRule`.<br>3. Bếp (KDS) chọn NVL/BTP cần sơ chế, yêu cầu in tem Date.<br>4. Hệ thống tính toán tự động `expires_at = prepared_at + shelf_life_hours`, lưu `ShelfLifeLabel` và trả mẫu tem in. |
| Alternative Flows | 1a — Cập nhật hoặc tạm ngừng quy chuẩn cũ: lưu phiên bản cấu hình đang hoạt động mới. |
| Exception Flows | 2a — `shelf_life_hours <= 0` hoặc NVL chưa có quy chuẩn Date active: từ chối (`400` / `404`). |
| Business Rules (BR) | BR-004, BR-012 |

![UC-039 Hoạt động](../public/05-activities/04-inventory-service/uc-039-shelf-life-labels.png)

![UC-039 Trình tự](../public/06-sequences/04-inventory-service/uc-039-shelf-life-labels.png)

## UC-040: Xuất hủy / Hao hụt kho

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-040 |
| Use Case Name | Xuất hủy và ghi nhận hao hụt kho |
| Version / Status | v2.0 — Đã đồng bộ với Frontend |
| Priority | Trung bình |
| Primary Actor | ACT-03 (Quản lý) |
| Secondary Actors | SYS-04 (Inventory Service) |
| Brief Description | Quản lý lập phiếu xuất hủy nguyên vật liệu hỏng, hết hạn hoặc hao hụt thực tế; hệ thống kiểm tra tồn kho, trừ thẳng `quantity_on_hand` và ghi đồng thời `StockLedger` + `WasteDisposal`. |
| Trigger | Quản lý phát hiện NVL hết hạn/hỏng hoặc hao hụt cần lập phiếu xuất hủy. |
| Preconditions | Kho mặc định và nguyên liệu tồn tại; Quản lý có quyền thao tác kho. |
| Postconditions (Success) | Phiếu xuất hủy và bút toán ledger được lưu trong cùng giao dịch; tồn vật lý và tồn khả dụng giảm đúng số lượng xuất hủy. |
| Basic Flow | 1. Quản lý chọn nguyên liệu, nhập số lượng xuất hủy và lý do chi tiết.<br>2. Hệ thống kiểm tra quyền, kho mặc định chi nhánh và đảm bảo lượng hủy `> 0` không vượt quá tồn khả dụng.<br>3. Hệ thống trừ tồn kho vật lý (`quantity_on_hand`), ghi bút toán `StockLedger` (`WASTE_DISPOSAL`) và lưu bản ghi `WasteDisposal`.<br>4. Hệ thống trả phiếu xuất hủy và tồn kho cập nhật. |
| Alternative Flows | 1a — Quản lý xem lịch sử các phiếu xuất hủy theo chi nhánh/kỳ. |
| Exception Flows | 2a — Số lượng `<= 0`, thiếu lý do hoặc vượt tồn khả dụng (đụng vào phần đang giữ cho đơn): từ chối (`400` / `409 Conflict`). |
| Business Rules (BR) | BR-004, BR-008, BR-017, BR-019 |

![UC-040 Hoạt động](../public/05-activities/04-inventory-service/uc-040-waste-disposal.png)

![UC-040 Trình tự](../public/06-sequences/04-inventory-service/uc-040-waste-disposal.png)
