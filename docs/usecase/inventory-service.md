# Đặc tả Use Case — Inventory Service

[Tổng quan](../USE_CASE.md) · [Chỉ mục](README.md)

**Sơ đồ trạng thái:** [Vòng đời giữ tồn kho](../diagrams/07-architecture/state-machines/inventory-hold-state.puml)

![Vòng đời giữ tồn kho](../public/07-architecture/state-machines/inventory-hold-state.png)

Phạm vi: UC-019–UC-028 gồm danh mục nguyên liệu, kho, định mức, nhập xuất, kiểm kê, cảnh báo và giữ tồn. Mỗi Use Case dùng một bảng Markdown có 14 trường. Cột của bảng là `Trường thông tin | Nội dung chi tiết`. Đây là quy ước của dự án, không phải định dạng ISO. Mã ACT và BR giống tài liệu tổng quan. Mức ưu tiên chỉ là giá trị lập kế hoạch. Giả định nghiệp vụ và quyết định thiết kế đã được chốt.

Inventory sở hữu nguyên liệu, kho, định mức, ledger và hold; Restaurant sở hữu món/chi nhánh, Order sở hữu đơn/quote, Payment sở hữu kết quả thanh toán. Mỗi service chỉ truy cập cơ sở dữ liệu của mình, trao đổi qua REST/gRPC hoặc sự kiện qua broker; HTTP liên service qua Client kế thừa BaseClient. Không tạo khóa ngoại hay giao dịch cơ sở dữ liệu xuyên service. Hợp đồng trạng thái, phiên bản sự kiện, TTL/retry và xử lý kết quả trễ đã chốt; dedup, thay đổi tồn và outbox được ghi nhất quán trong giao dịch nội bộ, chỉ ack sau commit. Hold PAYMENT_PENDING không tự hết hạn khi chưa rõ kết quả thanh toán; pick vật lý sau consume không trừ tồn lần hai.

**Cơ chế tồn kho hai luồng:**
- **Luồng trực tiếp (Tự động):** Nguyên liệu có định lượng theo BOM (thịt, rau, trứng...). Khi checkout, hệ thống trừ vào **Reserved (Available)**; sau PaymentSucceeded, lượng giữ chuyển sang trạng thái chờ đối soát. Cuối ngày, **Quản lý xác nhận** tổng hợp số lượng đó để trừ vào **Physical Stock**.
- **Luồng gián tiếp (Thủ công):** Nguyên liệu không định lượng được theo món (gia vị, gas, khăn giấy...). Cuối ngày, **Quản lý nhập thực tế** hao hụt, hệ thống cập nhật trực tiếp vào **Physical Stock**.

## UC-019: Quản lý danh mục nguyên liệu

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-019 |
| Use Case Name | Quản lý danh mục nguyên liệu |
| Version / Status | v1.0 — Baseline thiết kế |
| Priority | Cao |
| Primary Actor | ACT-03 |
| Secondary Actors | ACT-07 |
| Brief Description | Quản lý khai báo, tra cứu và cập nhật các trường được phép của nguyên liệu; kiểm soát tên duy nhất, đơn vị và chi phí, bảo toàn liên kết định mức và lịch sử khi xóa/ngừng dùng. |
| Trigger | Cần khai báo hoặc điều chỉnh nguyên liệu. |
| Preconditions | Có quyền INVENTORY_MAN. |
| Postconditions (Success) | Danh mục thay đổi hợp lệ, không làm mất nguồn truy xuất/định mức đã dùng; lỗi không sửa ngoài phạm vi. |
| Basic Flow | 1. Quản lý: Nhập tên, đơn vị, chi phí và tham chiếu nhà cung cấp nếu có.<br>2. Hệ thống: Kiểm tra quyền, tên duy nhất và dữ liệu.<br>3. Hệ thống: Lưu nguyên liệu, trả thông tin để tra cứu. |
| Alternative Flows | AF-019-01: Bước 1 — Xem hoặc sửa nguyên liệu: Tra cứu theo ID/tên hoặc danh sách; chỉ sửa trường được phép.<br>AF-019-02: Bước 1 — Yêu cầu xóa/ngừng dùng: Kiểm tra liên kết/lịch sử trước khi quyết định; xóa mềm, lưu vĩnh viễn, không ẩn danh. |
| Exception Flows | EF-019-01: Bước 2 — Trùng tên hoặc dữ liệu sai: Không tạo nguyên liệu trùng; trả lỗi nghiệp vụ nêu rõ tên trùng hoặc dữ liệu cần sửa.<br>EF-019-02: Bước 1 — ID không tồn tại: Trả kết quả không tìm thấy khi tra cứu, cập nhật hoặc xóa; không thay đổi danh mục. |
| Business Rules (BR) | BR-004, BR-012, BR-017 |

![UC-019 Hoạt động](../public/05-activities/04-inventory-service/uc-019-manage-ingredients.png)

![UC-019 Trình tự](../public/06-sequences/04-inventory-service/uc-019-manage-ingredients.png)

## UC-020: Quản lý kho lưu trữ

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-020 |
| Use Case Name | Quản lý kho lưu trữ |
| Version / Status | v1.0 — Baseline thiết kế |
| Priority | Trung bình |
| Primary Actor | ACT-03 |
| Secondary Actors | ACT-08 |
| Brief Description | Khai báo và cập nhật nơi lưu nguyên liệu bằng định danh kho và phạm vi phục vụ, để tồn và hold được phân biệt đúng kho; thay đổi cấu hình không tự tạo chuyển kho. |
| Trigger | Cần xác lập nơi lưu nguyên liệu. |
| Preconditions | Có quyền quản lý kho; phạm vi chi nhánh được xác định. |
| Postconditions (Success) | Kho được khai báo/cập nhật, tồn được phân biệt đúng phạm vi; không phát sinh chuyển kho ngầm. |
| Basic Flow | 1. Quản lý: Nhập mã/tên kho và phạm vi phục vụ.<br>2. Hệ thống: Kiểm tra quyền, định danh và chi nhánh tham chiếu qua API khi cần.<br>3. Hệ thống: Lưu cấu hình kho và trả kết quả. |
| Alternative Flows | AF-020-01: Bước 1 — Điều chỉnh hoặc ngừng dùng kho: Kiểm tra tồn/hold còn lại trước thay đổi; luồng chuyển kho không được tự suy diễn. |
| Exception Flows | EF-020-01: Bước 2 — Kho trùng hoặc chi nhánh không hợp lệ: Từ chối lưu và chỉ rõ cấu hình cần sửa. |
| Business Rules (BR) | BR-012, BR-018 |

![UC-020 Hoạt động](../public/05-activities/04-inventory-service/uc-020-manage-warehouses.png)

![UC-020 Trình tự](../public/06-sequences/04-inventory-service/uc-020-manage-warehouses.png)

## UC-021: Thiết lập định mức món

| Trường thông tin | Nội dung chi tiết |
| --- | --- |
| Use Case ID | UC-021 |
| Use Case Name | Thiết lập định mức món |
| Version / Status | v1.0 — Baseline thiết kế |
| Priority | Cao |
| Primary Actor | ACT-03 |
| Secondary Actors | ACT-08, ACT-06 |
| Brief Description | Thiết lập quan hệ món–nguyên liệu và lượng cho một phần theo định mức/BOM có phiên bản; dùng định mức để tính reservation mà không thay đổi snapshot của hold đang có. |
| Trigger | Cần tính nhu cầu nguyên liệu cho một món. |
| Preconditions | Món và nguyên liệu tồn tại; người dùng có quyền. |
| Postconditions (Success) | Định mức hợp lệ được lưu có phiên bản; hold cũ không đổi lượng do sửa công thức. |
| Basic Flow | 1. Quản lý: Chọn món, khai báo nguyên liệu và lượng cho một phần.<br>2. Hệ thống: Kiểm tra món qua Restaurant và nguyên liệu/đơn vị nội bộ.<br>3. Hệ thống: Lưu định mức phiên bản mới để tính reservation. |
| Alternative Flows | AF-021-01: Bước 1 — Thay công thức đã có: Tạo/cập nhật phiên bản hiệu lực; ngưỡng kho do ACT-03 chốt theo từng nguyên liệu, không sửa snapshot hold đang dùng. |
| Exception Flows | EF-021-01: Bước 2 — Nguyên liệu thiếu hoặc đơn vị không quy đổi được: Không công bố định mức không thể tính; báo dòng lỗi. |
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
| Primary Actor | ACT-03 |
| Secondary Actors | Không có hệ thống nhà cung cấp được xác nhận trong phạm vi tích hợp. |
| Brief Description | Ghi nhận lượng hàng thực nhận theo chứng từ, nguồn và lô; lưu phiếu nhập cùng biến động tồn nhất quán, chống nhập trùng và hỗ trợ truy xuất từng dòng nhận hàng. |
| Trigger | Hàng thực tế được giao đến kho. |
| Preconditions | Nguyên liệu/kho hợp lệ; người dùng có quyền nhận; có thông tin kiểm nhận thực tế. |
| Postconditions (Success) | Phiếu nhập và nguồn/lô liên kết được lưu; tồn tăng đúng lượng nhận một lần; đánh giá lại ngưỡng. Lỗi không tăng tồn riêng lẻ thiếu chứng từ. |
| Basic Flow | 1. Quản lý: Nhập chứng từ, nguồn, lô, nguyên liệu và lượng thực nhận.<br>2. Hệ thống: Kiểm tra quyền, kho, đơn vị và tính đầy đủ dữ liệu truy xuất.<br>3. Quản lý: Xác nhận phần hàng đạt yêu cầu được nhận.<br>4. Hệ thống: Lưu phiếu/lô và tăng tồn nhất quán, đánh giá ngưỡng rồi trả kết quả. |
| Alternative Flows | AF-022-01: Bước 3 — Chỉ một phần hàng đạt yêu cầu: Ghi đúng lượng được nhận và phần từ chối; xử lý trả nhà cung cấp ngoài phạm vi đặc tả (mua vật tư và phê duyệt nhà cung cấp ngoài phạm vi). |
| Exception Flows | EF-022-01: Bước 2 — Thiếu nguồn bắt buộc hoặc đơn vị sai: Không xác nhận nhập; yêu cầu bổ sung/sửa dữ liệu.<br>EF-022-02: Bước 4 — Lỗi ghi phiếu hoặc cập nhật tồn: Rollback giao dịch nội bộ; retry không nhập lặp. |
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
| Primary Actor | ACT-03; ACT-06 (Quản lý đơn hàng) cho thao tác lấy theo phân quyền |
| Secondary Actors | ACT-09 |
| Brief Description | Ghi phiếu xuất có kiểm soát hoặc xác nhận lấy nguyên liệu vật lý cho đơn; đối chiếu tồn khả dụng, hold và ledger để phân biệt xuất giảm kho với pick sau khi nguyên liệu đã được consume khi trả tiền. **Trong ngày chỉ trừ available (reserved); trừ physical cuối ngày sau khi Quản lý xác nhận đối chiếu.** |
| Trigger | Cần xuất nguyên liệu hợp lệ hoặc xác nhận lấy cho đơn. |
| Preconditions | Có quyền, kho/nguyên liệu tồn tại; biết lượng đã trừ/giữ cho đơn nếu có. |
| Postconditions (Success) | Có phiếu xuất hoặc bản ghi pick; mỗi lượng được hạch toán giảm tồn không quá một lần; không lấy phần đã giữ cho đơn khác. |
| Basic Flow | 1. Người thao tác: Gửi nhu cầu xuất, nguyên liệu, lượng và mục đích/đơn tham chiếu.<br>2. Hệ thống: Kiểm tra quyền, số khả dụng, hold và lượng đã được hạch toán cho đơn.<br>3. Người thao tác: Xác nhận lượng thực xuất/lấy.<br>4. Hệ thống: Ghi phiếu và trừ available (reserved) đúng một lần, đánh giá ngưỡng. |
| Alternative Flows | AF-023-01: Bước 2 — Nguyên liệu đơn đã bị trừ bởi PaymentSucceeded: Chỉ ghi nhận pick vật lý/đối chiếu, không trừ thêm. **Trừ physical cuối ngày sau khi Quản lý xác nhận.** |
| Exception Flows | EF-023-01: Bước 2 — Không đủ khả dụng hoặc xung đột hold: Từ chối lượng không thể xuất, không dùng tồn đã giữ cho đơn khác. |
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
| Primary Actor | ACT-03 |
| Secondary Actors | Không có |
| Brief Description | Ghi nhận số lượng thực đếm và số sổ sách tại cùng mốc, lưu sai lệch để đối chiếu; thực hiện chốt sổ cuối ngày cho hai cơ chế: xác nhận lượng đã giữ của nguyên liệu định lượng và nhập hao hụt của nguyên liệu không định lượng. Chỉ mở rộng sang điều chỉnh tồn khi sai lệch được phê duyệt. |
| Trigger | Thực hiện đợt kiểm đếm hoặc chốt sổ tồn kho cuối ngày. |
| Preconditions | Có quyền và phạm vi kho/nguyên liệu; cách chốt mốc biến động được duyệt; danh sách nguyên liệu không định lượng đã được phân loại theo BOM có định mức số lượng và đơn vị rõ ràng. |
| Postconditions (Success) | Lưu số đếm, mốc so sánh và chênh lệch; physical stock giảm đúng lượng đã giữ được xác nhận hoặc hao hụt đã nhập; mọi biến động có ledger và truy vết; chưa tự thay tồn nếu chưa có điều chỉnh được duyệt. |
| Basic Flow | 1. Quản lý: Chọn phạm vi và mốc kiểm kê.<br>2. Hệ thống: Ghi số sổ sách/phiên bản tại mốc để đối chiếu.<br>3. Quản lý: Nhập số lượng thực đếm.<br>4. Hệ thống: Lưu kết quả và chênh lệch; điểm mở rộng đề nghị điều chỉnh.<br>5. Quản lý: Xem bảng đối soát gồm lượng đã giữ chờ xác nhận và danh sách nguyên liệu không định lượng; nhập hao hụt hoặc xác nhận chốt sổ.<br>6. Hệ thống: Cập nhật physical stock theo lượng đã xác nhận hoặc đã nhập, ghi ledger kèm số trước/sau, lý do, người thao tác và thời gian; đánh giá ngưỡng cảnh báo. |
| Alternative Flows | AF-024-01: Bước 4 — Có chênh lệch được phê duyệt: UC-025 mở rộng để điều chỉnh; nếu chưa duyệt chỉ lưu sai lệch. Bước 5 — Với nguyên liệu định lượng, Quản lý xác nhận tổng hợp lượng đã giữ chờ đối soát; hệ thống trừ physical stock đúng lượng đã xác nhận và không trừ lần hai.<br>AF-024-02: Bước 4 — Không có chênh lệch: Kết thúc kiểm kê không phát sinh biến động tồn. Bước 5 — Với nguyên liệu không định lượng, Quản lý nhập hao hụt thực tế hoặc số tồn thực tế; hệ thống tính hao hụt, trừ physical stock và ghi ledger với lý do hao hụt nguyên liệu không định lượng. |
| Exception Flows | EF-024-01: Bước 4 — Sổ sách đã đổi và không đối chiếu được mốc: Yêu cầu đối soát lại; không áp số đếm lên phiên bản không đúng. Bước 5 — Dữ liệu chờ đối soát không nhất quán, physical stock không đủ hoặc hao hụt nhập không hợp lệ: Từ chối chốt, yêu cầu đối soát hoặc nhập lại; xử lý theo UC-025. |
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
| Primary Actor | ACT-03 |
| Secondary Actors | Không có |
| Brief Description | Áp dụng sai lệch kiểm kê đã được duyệt vào đúng phiên bản tồn, ghi ledger cùng số trước/sau và lý do; kiểm tra ảnh hưởng reservation, không thay lượng tồn chỉ dựa trên một giá trị tuyệt đối thiếu phê duyệt. |
| Trigger | Có chênh lệch kiểm kê được phê duyệt. |
| Preconditions | Phiếu kiểm kê và chênh lệch còn hợp lệ; phê duyệt hợp lệ; đủ quyền. |
| Postconditions (Success) | Tồn và ledger phản ánh đúng điều chỉnh một lần, giữ dấu vết trước/sau/lý do; hold bị ảnh hưởng được báo xử lý, không âm thầm mất. |
| Basic Flow | 1. Quản lý: Chọn sai lệch, nhập lý do và tham chiếu phê duyệt.<br>2. Hệ thống: Kiểm tra phê duyệt, phiên bản tồn và ảnh hưởng reservation.<br>3. Hệ thống: Ghi điều chỉnh cùng số trước/sau, cập nhật tồn nhất quán.<br>4. Hệ thống: Đánh giá ngưỡng và trả kết quả điều chỉnh. |
| Alternative Flows | AF-025-01: Bước 2 — Kết quả cần sửa trước khi duyệt: Trở lại kiểm kê; chưa đổi tồn. |
| Exception Flows | EF-025-01: Bước 2 — Chưa duyệt hoặc số tồn đã đổi: Từ chối, yêu cầu đối soát/duyệt lại.<br>EF-025-02: Bước 2 — Tồn thực tế không đủ bảo đảm hold hiện hữu: Báo xung đột và chuyển xử lý theo **trừ physical cuối ngày**; không giả định các đơn vẫn đủ nguyên liệu. |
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
| Primary Actor | ACT-03 |
| Secondary Actors | ACT-10, ACT-14 |
| Brief Description | Tra cứu tồn theo nguyên liệu/phạm vi kho, phân biệt tồn vật lý, lượng giữ và khả dụng; đánh giá cảnh báo dưới ngưỡng khi xem hoặc sau biến động, không công bố lượng khả dụng có tính cam kết khi dữ liệu chưa đầy đủ. |
| Trigger | Người dùng xem tồn hoặc biến động cần đánh giá ngưỡng. |
| Preconditions | Có quyền xem tồn trong phạm vi; ngưỡng được cấu hình nếu cần cảnh báo. |
| Postconditions (Success) | Hiển thị tồn/hold/khả dụng và cảnh báo đúng dữ liệu đã biết; không sửa tồn khi chỉ xem. |
| Basic Flow | 1. Quản lý: Chọn phạm vi hoặc nguyên liệu cần xem.<br>2. Hệ thống: Đọc tồn vật lý, lượng giữ và tính khả dụng theo cùng đơn vị/phạm vi.<br>3. Hệ thống: So khả dụng với ngưỡng, trả dữ liệu và trạng thái cảnh báo. |
| Alternative Flows | AF-026-01: Bước 1 — Biến động kho kích hoạt tự động: Hệ thống đánh giá lại ngưỡng và thông báo cho người có trách nhiệm; cảnh báo trong ứng dụng, dedup theo nguyên liệu–kho.<br>AF-026-02: Bước 1 — Khởi tạo bản ghi tồn/ngưỡng: Kiểm tra phạm vi nguyên liệu–kho; quy tắc một bản ghi cho nguyên liệu–kho, min/max và sửa ngưỡng cần xác nhận. Ngưỡng kho do ACT-03 chốt theo từng nguyên liệu. Không coi khởi tạo là phiếu nhập.<br>AF-026-03: Bước 1 — Xóa bản ghi tồn: Kiểm tra giao dịch và hold liên quan, bảo toàn lịch sử; xóa mềm, lưu vĩnh viễn, không ẩn danh. |
| Exception Flows | EF-026-01: Bước 2 — Bản ghi không tồn tại: Trả kết quả không tìm thấy theo ID/nguyên liệu; không giả định tồn bằng 0 khi thực tế chưa cấu hình.<br>EF-026-02: Bước 3 — Thiếu dữ liệu giữ chỗ hoặc nguồn chưa đồng bộ: Chỉ rõ dữ liệu chưa đầy đủ; không công bố available có tính cam kết. |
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
| Primary Actor | ACT-09 |
| Secondary Actors | ACT-10 |
| Brief Description | Inventory tiếp nhận yêu cầu giữ nguyên liệu từ Order qua giao diện service, tính nhu cầu theo BOM và tạo reservation nguyên tử, idempotent có thời hạn; chỉ giảm khả dụng, chưa giảm tồn vật lý. |
| Trigger | Order yêu cầu bảo đảm nguyên liệu cho quote. |
| Preconditions | Client service được xác thực; món/định mức/phạm vi kho xác định; có request id ổn định. |
| Postconditions (Success) | Thành công: một hold đủ các nguyên liệu, có expiry; available giảm, physical không đổi. Thiếu tồn: không giữ một phần ngoài chính sách. |
| Basic Flow | 1. Order: Gửi định danh yêu cầu, món/số lượng và phạm vi phục vụ.<br>2. Inventory: Quy đổi nhu cầu theo BOM, cộng gộp từng nguyên liệu.<br>3. Inventory: Kiểm tra và giữ đủ lượng khả dụng một cách nguyên tử.<br>4. Inventory: Trả hold_id, lượng giữ và thời hạn. |
| Alternative Flows | Không có. |
| Exception Flows | EF-027-01: Bước 1 — Retry cùng request/payload: Trả hold/kết quả cũ, không giữ thêm.<br>EF-027-02: Bước 2 — Thiếu BOM hoặc đơn vị không xác định: Từ chối, chỉ rõ món chưa thể tính tồn.<br>EF-027-03: Bước 3 — Không đủ tồn hoặc cạnh tranh với checkout khác: Không overbook; rollback phần đã giữ, trả thiếu nguyên liệu/món phù hợp.<br>EF-027-04: Bước 1 — Cùng request_id khác nội dung: Trả xung đột, không tái sử dụng hold sai. |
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
| Primary Actor | ACT-09 hoặc ACT-11 tùy trigger |
| Secondary Actors | ACT-14 |
| Brief Description | Xác nhận hold sang PAYMENT_PENDING trước thu tiền, đánh dấu tiêu thụ ở mức reserved sau PaymentSucceeded đáng tin cậy hoặc release khi thất bại/hủy được xác nhận hay hết hạn đủ điều kiện. Inventory xử lý idempotent, lưu kết quả và outbox cùng giao dịch nội bộ để phát cho Order an toàn. Sau PaymentSucceeded, lượng đã giữ chuyển sang trạng thái chờ đối soát cuối ngày, chưa trừ physical ngay. |
| Trigger | Bắt đầu thanh toán, nhận kết quả cuối cùng hoặc hold hết hạn hợp lệ. |
| Preconditions | Yêu cầu/sự kiện đáng tin cậy; có hold và liên kết order/quote; trạng thái đầu vào được xác định. |
| Postconditions (Success) | Pending: bảo vệ hold; success: chuyển lượng giữ sang trạng thái chờ đối soát cuối ngày, chưa giảm physical; failure/cancel/expiry đủ điều kiện: release không giảm physical. Kết quả được phát cho Order có truy vết. |
| Basic Flow | 1. Order / Payment: Yêu cầu xác nhận hold cho order/quote trước thu tiền.<br>2. Inventory: Kiểm tra hold còn hiệu lực/đúng liên kết, chuyển sang PAYMENT_PENDING.<br>3. Payment qua Broker: Gửi sự kiện PaymentSucceeded có định danh sau kết quả được xác minh.<br>4. Inventory: Kiểm tra trùng và liên kết, chuyển lượng giữ sang trạng thái chờ đối soát cuối ngày, ghi kết quả phát sự kiện vào outbox trong cùng giao dịch nội bộ.<br>5. Inventory: Phát kết quả tiêu thụ, đánh giá ngưỡng; xác nhận nhận sự kiện sau khi commit. |
| Alternative Flows | AF-028-01: Bước 3 — Nhận payment failure/cancellation cuối cùng hợp lệ: Release hold chưa consume; không trừ physical; lưu kết quả release để phát lại an toàn.<br>AF-028-02: Bước 1–2 — Hold hết hạn trước payment pending: Release nếu chưa có payment đang không rõ; Order phải checkout lại.<br>AF-028-03: Bước 3–4 — Sự kiện đã xử lý: Trả/ack kết quả cũ, không trừ hoặc giải phóng lần hai. |
| Exception Flows | EF-028-01: Bước 2 — Hold hết hạn/không khớp order/quote: Từ chối xác nhận, không cho bắt đầu thu tiền theo quote đó.<br>EF-028-02: Bước 3 — Chưa biết kết quả payment: Giữ PAYMENT_PENDING, đối soát; không tự expire/release.<br>EF-028-03: Bước 4 — Thiếu dữ liệu, mâu thuẫn trạng thái hoặc commit thất bại: Không ack thành công; rollback/retry/escalate có theo dõi, không xác nhận đơn sớm. |
| Business Rules (BR) | BR-008, BR-009, BR-010, BR-011, BR-012, BR-019 |

![UC-028 Hoạt động](../public/05-activities/04-inventory-service/uc-028-confirm-release-hold.png)

![UC-028 Trình tự](../public/06-sequences/04-inventory-service/uc-028-confirm-release-hold.png)