# Đặc tả Use Case — Inventory Service

[Tổng quan](../USE_CASE.md) · [Chỉ mục](README.md)

**Sơ đồ trạng thái:** [Vòng đời giữ tồn kho](../diagrams/07-architecture/state-machines/inventory-hold-state.puml)

![Vòng đời giữ tồn kho](../public/07-architecture/state-machines/inventory-hold-state.png)

Phạm vi: UC-019–UC-028 (nguyên liệu, kho, định mức, nhập/xuất, kiểm kê, cảnh báo, giữ tồn). Mỗi UC dùng bảng 14 trường (`Trường thông tin | Nội dung chi tiết`). ACT/BR theo tài liệu tổng quan. Ưu tiên là giá trị lập kế hoạch.

Inventory sở hữu nguyên liệu, kho, định mức, ledger, hold; Restaurant sở hữu món/chi nhánh, Order sở hữu đơn/quote, Payment sở hữu kết quả thanh toán. Mỗi service chỉ truy cập DB mình, trao đổi REST/gRPC/sự kiện; HTTP qua Client kế thừa BaseClient. Không khóa ngoại/giao dịch DB xuyên service. Hợp đồng trạng thái, phiên bản sự kiện, TTL/retry, kết quả trễ đã chốt; dedup, thay đổi tồn, outbox ghi nhất quán giao dịch nội bộ, ack sau commit. Hold PAYMENT_PENDING không tự hết hạn khi chưa rõ kết quả; pick sau consume không trừ tồn lần hai.

**Cơ chế tồn kho hai luồng:**
- **Trực tiếp (Tự động):** Nguyên liệu có định lượng BOM (thịt, rau, trứng...). Checkout: trừ Reserved (Available); PaymentSucceeded: chuyển chờ đối soát. Cuối ngày: **Quản lý xác nhận** trừ Physical Stock.
- **Gián tiếp (Thủ công):** Nguyên liệu không định lượng theo món (gia vị, gas, khăn...). Cuối ngày: **Quản lý nhập thực tế** hao hụt, cập nhật Physical Stock.

## UC-019: Quản lý nguyên liệu

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-019 |
| Use Case Name | Quản lý danh mục nguyên liệu |
| Version / Status | v1.0 — Baseline thiết kế |
| Priority | Cao |
| Primary Actor | ACT-03 (Quản lý kho) |
| Secondary Actors | Không có |
| Brief Description | Quản lý khai báo, tra cứu, cập nhật nguyên liệu; đảm bảo tên duy nhất, đơn vị, chi phí chính xác; bảo toàn liên kết định mức và lịch sử khi xóa hoặc ngừng dùng. |
| Trigger | Cần khai báo mới hoặc điều chỉnh thông tin nguyên liệu. |
| Preconditions | Có quyền INVENTORY_MAN. |
| Postconditions (Success) | Danh mục cập nhật hợp lệ, không mất liên kết định mức hay lịch sử đã dùng; lỗi không ảnh hưởng ngoài phạm vi. |
| Basic Flow | 1. Quản lý kho nhập tên, đơn vị, chi phí.<br>2. Hệ thống kiểm tra quyền, tên không trùng, dữ liệu hợp lệ.<br>3. Hệ thống lưu nguyên liệu và trả thông tin để tra cứu. |
| Alternative Flows | 1a — Xem/sửa: tra cứu theo ID, tên hoặc danh sách; chỉ cho sửa các trường được phép.<br>1b — Xóa/ngừng dùng: kiểm tra liên kết và lịch sử; xóa mềm, lưu vĩnh viễn, không ẩn danh. |
| Exception Flows | 2a — Trùng tên hoặc dữ liệu sai: không tạo bản ghi trùng; trả lỗi nêu rõ tên trùng hoặc dữ liệu cần sửa.<br>1b — ID không tồn tại: trả "không tìm thấy" khi tra cứu/cập nhật/xóa; không thay đổi danh mục. |
| Business Rules (BR) | BR-004, BR-012, BR-017 |

![UC-019 Hoạt động](../public/05-activities/04-inventory-service/uc-019-manage-ingredients.png)

![UC-019 Trình tự](../public/06-sequences/04-inventory-service/uc-019-manage-ingredients.png)

## UC-020: Quản lý kho

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-020 |
| Use Case Name | Quản lý kho lưu trữ |
| Version / Status | v1.0 — Baseline thiết kế |
| Priority | Trung bình |
| Primary Actor | ACT-03 (Quản lý kho) |
| Secondary Actors | ACT-08 (Hệ thống chi nhánh) |
| Brief Description | Khai báo hoặc cập nhật nơi lưu nguyên liệu (mã, tên kho, phạm vi phục vụ) để tồn kho và hold được phân biệt đúng kho; thay đổi cấu hình không tự động tạo chuyển kho. |
| Trigger | Cần thiết lập hoặc thay đổi nơi lưu nguyên liệu. |
| Preconditions | Có quyền quản lý kho; phạm vi chi nhánh đã được xác định. |
| Postconditions (Success) | Kho được khai báo/cập nhật, tồn kho phân biệt đúng phạm vi; không phát sinh chuyển kho ngầm. |
| Basic Flow | 1. Quản lý kho nhập mã, tên kho và phạm vi phục vụ.<br>2. Hệ thống kiểm tra quyền, định danh, chi nhánh tham chiếu qua API.<br>3. Hệ thống lưu cấu hình kho và trả kết quả. |
| Alternative Flows | 1a — Điều chỉnh/ngừng dùng kho: kiểm tra tồn kho và hold còn lại trước khi thay đổi; chuyển kho không được tự động suy diễn. |
| Exception Flows | 2a — Kho trùng lặp hoặc chi nhánh không hợp lệ: từ chối lưu, chỉ rõ cấu hình cần sửa. |
| Business Rules (BR) | BR-012, BR-018 |

![UC-020 Hoạt động](../public/05-activities/04-inventory-service/uc-020-manage-warehouses.png)

![UC-020 Trình tự](../public/06-sequences/04-inventory-service/uc-020-manage-warehouses.png)

## UC-021: Thiết lập định mức

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-021 |
| Use Case Name | Thiết lập định mức món |
| Version / Status | v1.0 — Baseline thiết kế |
| Priority | Cao |
| Primary Actor | ACT-03 (Quản lý kho) |
| Secondary Actors | ACT-08 (Hệ thống chi nhánh), ACT-06 (Quản lý đơn hàng) |
| Brief Description | Thiết lập quan hệ món–nguyên liệu, lượng trên mỗi phần theo BOM có phiên bản; dùng để tính reservation, không làm thay đổi snapshot hold đang có. |
| Trigger | Cần tính nhu cầu nguyên liệu cho một món. |
| Preconditions | Món và nguyên liệu đã tồn tại; người dùng có quyền thao tác. |
| Postconditions (Success) | Định mức hợp lệ được lưu kèm phiên bản; hold cũ không bị thay đổi lượng do sửa công thức. |
| Basic Flow | 1. Quản lý kho chọn món, khai báo nguyên liệu và lượng trên mỗi phần.<br>2. Hệ thống kiểm tra món qua Restaurant Service, nguyên liệu và đơn vị nội bộ.<br>3. Hệ thống lưu định mức phiên bản mới để dùng cho tính reservation. |
| Alternative Flows | 1a — Thay đổi công thức: tạo hoặc cập nhật phiên bản có hiệu lực; ngưỡng kho do ACT-03 chốt theo từng nguyên liệu, không sửa snapshot hold đang dùng. |
| Exception Flows | 2a — Nguyên liệu thiếu hoặc đơn vị không quy đổi được: không công bố định mức không thể tính; báo lỗi chi tiết từng dòng. |
| Business Rules (BR) | BR-008, BR-012, BR-019 |

![UC-021 Hoạt động](../public/05-activities/04-inventory-service/uc-021-set-recipe.png)

![UC-021 Trình tự](../public/06-sequences/04-inventory-service/uc-021-set-recipe.png)

## UC-022: Nhận hàng và ghi nguồn nguyên liệu

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-022 |
| Use Case Name | Nhận hàng và ghi nguồn nguyên liệu |
| Version / Status | v1.0 — Baseline thiết kế |
| Priority | Cao |
| Primary Actor | ACT-03 (Quản lý kho) |
| Secondary Actors | Không có hệ thống nhà cung cấp trong phạm vi tích hợp. |
| Brief Description | Ghi nhận lượng thực tế nhận được theo chứng từ, nguồn, lô; lưu phiếu nhập, biến động tồn kho nhất quán, chống nhập trùng, cho phép truy xuất từng dòng. |
| Trigger | Hàng thực tế được giao đến kho. |
| Preconditions | Nguyên liệu và kho hợp lệ; người dùng có quyền nhận hàng; có thông tin kiểm nhận thực tế. |
| Postconditions (Success) | Phiếu nhập, nguồn và lô được lưu; tồn kho tăng đúng lượng nhận 1 lần; đánh giá ngưỡng. Lỗi không làm tăng tồn kho nếu thiếu chứng từ. |
| Basic Flow | 1. Quản lý kho nhập chứng từ, nguồn, lô, nguyên liệu và lượng thực nhận.<br>2. Hệ thống kiểm tra quyền, kho, đơn vị, đầy đủ dữ liệu truy xuất.<br>3. Quản lý kho xác nhận phần hàng đạt yêu cầu được nhận.<br>4. Hệ thống lưu phiếu/lô, tăng tồn kho nhất quán, đánh giá ngưỡng, trả kết quả. |
| Alternative Flows | 3a — Chỉ một phần đạt yêu cầu: ghi đúng lượng nhận, phần từ chối; xử lý trả hàng ngoài phạm vi tích hợp. |
| Exception Flows | 2a — Thiếu nguồn bắt buộc hoặc đơn vị sai: không xác nhận nhập; yêu cầu bổ sung/sửa.<br>4b — Lỗi ghi phiếu hoặc cập nhật tồn kho: rollback giao dịch nội bộ; retry không nhập lặp. |
| Business Rules (BR) | BR-010, BR-012, BR-013 |

![UC-022 Hoạt động](../public/05-activities/04-inventory-service/uc-022-receive-stock.png)

![UC-022 Trình tự](../public/06-sequences/04-inventory-service/uc-022-receive-stock.png)

## UC-023: Xuất và lấy nguyên liệu

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-023 |
| Use Case Name | Xuất và lấy nguyên liệu |
| Version / Status | v1.0 — Baseline thiết kế |
| Priority | Cao |
| Primary Actor | ACT-03 (Quản lý kho); ACT-06 (Quản lý đơn hàng) lấy theo phân quyền |
| Secondary Actors | ACT-09 (Order Service) |
| Brief Description | Ghi phiếu xuất có kiểm soát hoặc xác nhận lấy vật lý cho đơn; đối chiếu available, hold, ledger để phân biệt xuất giảm kho với pick sau khi đã consume. **Trong ngày trừ available (reserved); trừ physical stock cuối ngày sau khi Quản lý xác nhận.** |
| Trigger | Cần xuất hợp lệ hoặc xác nhận lấy nguyên liệu cho đơn. |
| Preconditions | Có quyền, kho/nguyên liệu tồn tại; biết lượng đã trừ/giữ cho đơn. |
| Postconditions (Success) | Có phiếu xuất hoặc bản ghi pick; mỗi lượng được hạch toán giảm tồn kho tối đa 1 lần; không lấy phần đang giữ cho đơn khác. |
| Basic Flow | 1. Người thao tác gửi nhu cầu xuất, nguyên liệu, lượng, mục đích/đơn tham chiếu.<br>2. Hệ thống kiểm tra quyền, khả dụng, hold, lượng đã hạch toán cho đơn.<br>3. Người thao tác xác nhận lượng thực tế xuất/lấy.<br>4. Hệ thống ghi phiếu, trừ available (reserved) 1 lần, đánh giá ngưỡng. |
| Alternative Flows | 2a — Nguyên liệu đơn đã bị trừ bởi PaymentSucceeded: chỉ ghi nhận pick/đối chiếu, không trừ thêm. **Trừ physical stock cuối ngày sau khi Quản lý xác nhận.** |
| Exception Flows | 2a — Không đủ khả dụng hoặc xung đột hold: từ chối lượng không thể xuất, không dùng tồn kho đang giữ cho đơn khác. |
| Business Rules (BR) | BR-008, BR-010, BR-012, BR-013 |

![UC-023 Hoạt động](../public/05-activities/04-inventory-service/uc-023-issue-pick.png)

![UC-023 Trình tự](../public/06-sequences/04-inventory-service/uc-023-issue-pick.png)

## UC-024: Kiểm kê tồn kho

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-024 |
| Use Case Name | Kiểm kê tồn kho |
| Version / Status | v1.0 — Baseline thiết kế |
| Priority | Trung bình |
| Primary Actor | ACT-03 (Quản lý kho) |
| Secondary Actors | Không có |
| Brief Description | Ghi nhận số lượng thực đếm và sổ sách tại cùng một mốc, lưu sai lệch; chốt sổ cuối ngày: xác nhận lượng giữ nguyên liệu định lượng, nhập hao hụt nguyên liệu không định lượng. Mở rộng điều chỉnh khi sai lệch được duyệt. |
| Trigger | Thực hiện đợt kiểm đếm hoặc chốt sổ tồn kho cuối ngày. |
| Preconditions | Có quyền, phạm vi kho/nguyên liệu; cách chốt mốc được duyệt; nguyên liệu không định lượng đã phân loại theo BOM có định mức/đơn vị rõ. |
| Postconditions (Success) | Lưu số đếm, mốc, chênh lệch; physical stock giảm đúng lượng giữ xác nhận/hao hụt nhập; mọi biến động có ledger, truy vết; chưa tự thay đổi tồn kho nếu chưa duyệt điều chỉnh. |
| Basic Flow | 1. Quản lý kho chọn phạm vi và mốc kiểm kê.<br>2. Hệ thống ghi số sổ sách/phiên bản tại mốc để đối chiếu.<br>3. Quản lý kho nhập số lượng thực đếm.<br>4. Hệ thống lưu kết quả, chênh lệch; mở rộng đề nghị điều chỉnh.<br>5. Quản lý kho xem bảng đối soát (lượng giữ chờ xác nhận, nguyên liệu không định lượng); nhập hao hụt/xác nhận chốt sổ.<br>6. Hệ thống cập nhật physical stock theo lượng xác nhận/nhập, ghi ledger (trước/sau, lý do, người, thời gian); đánh giá ngưỡng. |
| Alternative Flows | 4a — Chênh lệch được duyệt: UC-025 điều chỉnh; chưa duyệt chỉ lưu sai lệch. Bước 5 — Định lượng: Quản lý xác nhận tổng hợp lượng giữ chờ đối soát; trừ physical stock đúng lượng, không trừ 2 lần.<br>4b — Không chênh lệch: kết thúc không biến động. Bước 5 — Không định lượng: Quản lý nhập hao hụt thực tế/số tồn thực tế; trừ physical stock, ghi ledger lý do hao hụt. |
| Exception Flows | 4a — Sổ sách đã đổi, không đối chiếu được mốc: yêu cầu đối soát lại; không áp số đếm lên phiên bản sai. Bước 5 — Dữ liệu chờ đối soát không nhất quán, physical stock thiếu, hao hụt không hợp lệ: từ chối chốt, yêu cầu đối soát/nhập lại; xử lý UC-025. |
| Business Rules (BR) | BR-010, BR-012, BR-013, BR-016, BR-019 |

![UC-024 Hoạt động](../public/05-activities/04-inventory-service/uc-024-stocktake.png)

![UC-024 Trình tự](../public/06-sequences/04-inventory-service/uc-024-stocktake.png)

## UC-025: Điều chỉnh sai lệch tồn

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-025 |
| Use Case Name | Điều chỉnh sai lệch tồn |
| Version / Status | v1.0 — Baseline thiết kế |
| Priority | Cao |
| Primary Actor | ACT-03 (Quản lý kho) |
| Secondary Actors | Không có |
| Brief Description | Áp dụng sai lệch kiểm kê đã duyệt vào đúng phiên bản tồn kho, ghi ledger (trước/sau, lý do); kiểm tra ảnh hưởng reservation, không thay đổi tồn kho chỉ dựa trên giá trị tuyệt đối thiếu phê duyệt. |
| Trigger | Có chênh lệch kiểm kê được phê duyệt. |
| Preconditions | Phiếu kiểm kê và chênh lệch còn hợp lệ; phê duyệt hợp lệ; đủ quyền. |
| Postconditions (Success) | Tồn kho và ledger phản ánh điều chỉnh 1 lần, giữ dấu vết trước/sau/lý do; hold bị ảnh hưởng được báo xử lý, không âm thầm mất. |
| Basic Flow | 1. Quản lý kho chọn sai lệch, nhập lý do, tham chiếu phê duyệt.<br>2. Hệ thống kiểm tra phê duyệt, phiên bản tồn kho, ảnh hưởng reservation.<br>3. Hệ thống ghi điều chỉnh kèm số trước/sau, cập nhật tồn kho nhất quán.<br>4. Hệ thống đánh giá ngưỡng, trả kết quả. |
| Alternative Flows | 2a — Kết quả cần sửa trước duyệt: trở lại kiểm kê; chưa thay đổi tồn kho. |
| Exception Flows | 2a — Chưa duyệt hoặc số tồn kho đã đổi: từ chối, yêu cầu đối soát/duyệt lại.<br>2b — Tồn kho thực tế không đủ bảo đảm hold: báo xung đột, chuyển xử lý **trừ physical stock cuối ngày**; không giả định đơn vẫn đủ nguyên liệu. |
| Business Rules (BR) | BR-010, BR-013, BR-016 |

![UC-025 Hoạt động](../public/05-activities/04-inventory-service/uc-025-adjust-stock.png)

![UC-025 Trình tự](../public/06-sequences/04-inventory-service/uc-025-adjust-stock.png)

## UC-026: Tra cứu tồn và cảnh báo thiếu

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-026 |
| Use Case Name | Tra cứu tồn và cảnh báo thiếu |
| Version / Status | v1.0 — Baseline thiết kế |
| Priority | Cao |
| Primary Actor | ACT-03 (Quản lý kho) |
| Secondary Actors | ACT-10 (Inventory Service), ACT-14 (Message Broker) |
| Brief Description | Tra cứu tồn kho theo nguyên liệu/kho, phân biệt tồn vật lý, lượng giữ và khả dụng; đánh giá cảnh báo dưới ngưỡng khi xem hoặc sau biến động, không công bố available có tính cam kết khi dữ liệu chưa đầy đủ. |
| Trigger | Người dùng xem tồn kho hoặc biến động cần đánh giá ngưỡng. |
| Preconditions | Có quyền xem tồn kho trong phạm vi; ngưỡng đã cấu hình nếu cần cảnh báo. |
| Postconditions (Success) | Hiển thị tồn/hold/khả dụng, cảnh báo đúng dữ liệu đã biết; không sửa tồn kho khi chỉ xem. |
| Basic Flow | 1. Quản lý kho chọn phạm vi/nguyên liệu cần xem.<br>2. Hệ thống đọc tồn vật lý, lượng giữ, tính khả dụng theo cùng đơn vị/phạm vi.<br>3. Hệ thống so sánh khả dụng với ngưỡng, trả dữ liệu và trạng thái cảnh báo. |
| Alternative Flows | 1a — Biến động kho tự động: hệ thống đánh giá lại ngưỡng, thông báo người có trách nhiệm; cảnh báo trong ứng dụng, dedup theo cặp nguyên liệu–kho.<br>1b — Khởi tạo bản ghi tồn/ngưỡng: kiểm tra phạm vi nguyên liệu–kho; 1 bản ghi cho mỗi cặp nguyên liệu–kho, min/max sửa ngưỡng cần xác nhận. Ngưỡng kho do ACT-03 chốt theo từng nguyên liệu. Không coi khởi tạo là phiếu nhập.<br>1c — Xóa bản ghi tồn: kiểm tra giao dịch/hold liên quan, bảo toàn lịch sử; xóa mềm, lưu vĩnh viễn, không ẩn danh. |
| Exception Flows | 2a — Bản ghi không tồn tại: trả "không tìm thấy" theo ID/nguyên liệu; không giả định tồn = 0 khi chưa cấu hình.<br>3b — Thiếu dữ liệu giữ chỗ/nguồn chưa đồng bộ: chỉ rõ dữ liệu chưa đầy đủ; không công bố available có tính cam kết. |
| Business Rules (BR) | BR-008, BR-013, BR-017 |

![UC-026 Hoạt động](../public/05-activities/04-inventory-service/uc-026-query-stock.png)

![UC-026 Trình tự](../public/06-sequences/04-inventory-service/uc-026-query-stock.png)

## UC-027: Giữ nguyên liệu cho checkout

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-027 |
| Use Case Name | Giữ nguyên liệu cho checkout |
| Version / Status | v1.0 — Baseline thiết kế |
| Priority | Cao |
| Primary Actor | ACT-09 (Order Service) |
| Secondary Actors | ACT-10 (Inventory Service) |
| Brief Description | Inventory Service nhận yêu cầu giữ từ Order Service, tính nhu cầu theo BOM, tạo reservation nguyên tử idempotent có thời hạn; chỉ giảm available, chưa giảm physical stock. |
| Trigger | Order Service yêu cầu bảo đảm nguyên liệu cho quote. |
| Preconditions | Client service được xác thực; món/định mức/phạm vi kho xác định; có request id ổn định. |
| Postconditions (Success) | Thành công: 1 hold đủ nguyên liệu, có thời hạn (expiry); available giảm, physical stock không đổi. Thiếu tồn kho: không giữ một phần ngoài chính sách. |
| Basic Flow | 1. Order Service gửi định danh yêu cầu, món/số lượng, phạm vi phục vụ.<br>2. Inventory Service quy đổi nhu cầu theo BOM, cộng gộp từng nguyên liệu.<br>3. Inventory Service kiểm tra và giữ đủ available nguyên tử.<br>4. Inventory Service trả hold_id, lượng giữ, thời hạn. |
| Alternative Flows | Không có. |
| Exception Flows | 1a — Retry cùng request/payload: trả hold/kết quả cũ, không giữ thêm.<br>2b — Thiếu BOM hoặc đơn vị không xác định: từ chối, chỉ rõ món chưa tính được tồn kho.<br>3c — Không đủ tồn kho hoặc cạnh tranh checkout: không overbook; rollback phần đã giữ, trả thiếu nguyên liệu/món.<br>1d — Cùng request_id nhưng nội dung khác: trả xung đột, không tái dùng hold sai. |
| Business Rules (BR) | BR-008, BR-010, BR-012, BR-019 |

![UC-027 Hoạt động](../public/05-activities/04-inventory-service/uc-027-hold-ingredients.png)

![UC-027 Trình tự](../public/06-sequences/04-inventory-service/uc-027-hold-ingredients.png)

## UC-028: Chốt hoặc giải phóng giữ nguyên liệu

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-028 |
| Use Case Name | Chốt hoặc giải phóng giữ nguyên liệu |
| Version / Status | v1.0 — Baseline thiết kế |
| Priority | Cao |
| Primary Actor | ACT-09 (Order Service) hoặc ACT-11 (Payment Service) tùy trigger |
| Secondary Actors | ACT-14 (Message Broker) |
| Brief Description | Xác nhận hold sang PAYMENT_PENDING trước thu tiền; chuyển lượng giữ sang chờ đối soát cuối ngày sau PaymentSucceeded (chưa trừ physical stock) hoặc release khi thất bại/hủy/hết hạn. Xử lý idempotent, lưu kết quả/outbox cùng giao dịch nội bộ. |
| Trigger | Bắt đầu thanh toán, nhận kết quả cuối cùng, hold hết hạn hợp lệ. |
| Preconditions | Yêu cầu/sự kiện đáng tin cậy; có hold, liên kết order/quote; trạng thái đầu vào xác định. |
| Postconditions (Success) | Pending: bảo vệ hold; success: chuyển lượng giữ sang chờ đối soát cuối ngày, chưa giảm physical stock; failure/cancel/expiry: release không giảm physical stock. Kết quả phát cho Order có truy vết. |
| Basic Flow | 1. Order/Payment: yêu cầu xác nhận hold cho order/quote trước thu tiền.<br>2. Inventory: kiểm tra hold hiệu lực/đúng liên kết, chuyển sang PAYMENT_PENDING.<br>3. Payment qua Broker: gửi PaymentSucceeded có định danh sau xác minh.<br>4. Inventory: kiểm tra trùng/liên kết, chuyển lượng giữ sang chờ đối soát cuối ngày, ghi kết quả/outbox cùng giao dịch nội bộ.<br>5. Inventory: phát kết quả tiêu thụ, đánh giá ngưỡng; ack sau commit. |
| Alternative Flows | 3a — Payment failure/cancellation hợp lệ: release hold chưa consume; không trừ physical stock; lưu release để phát lại.<br>1b–2 — Hold hết hạn trước payment pending: release nếu chưa có payment không rõ; Order checkout lại.<br>3c–4 — Sự kiện đã xử lý: trả/ack kết quả cũ, không trừ/giải phóng lần 2. |
| Exception Flows | 2a — Hold hết hạn/không khớp order/quote: từ chối xác nhận, không cho thu tiền theo quote đó.<br>3b — Chưa biết kết quả payment: giữ PAYMENT_PENDING, đối soát; không tự expire/release.<br>4c — Thiếu dữ liệu/mâu thuẫn/commit thất bại: không ack thành công; rollback/retry/escalate có theo dõi, không xác nhận đơn sớm. |
| Business Rules (BR) | BR-008, BR-009, BR-010, BR-011, BR-012, BR-019 |

![UC-028 Hoạt động](../public/05-activities/04-inventory-service/uc-028-confirm-release-hold.png)

![UC-028 Trình tự](../public/06-sequences/04-inventory-service/uc-028-confirm-release-hold.png)