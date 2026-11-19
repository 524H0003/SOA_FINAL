# Inventory Service — Đặc tả Use Case

[Tổng quan](../USE_CASE.md) · [Danh mục](README.md)

Phạm vi: UC-019–UC-028, danh mục nguyên liệu, kho, định mức, nhập/xuất, kiểm kê, cảnh báo và vòng đời giữ nguyên liệu. Mỗi UC được trình bày theo quy ước fully dressed use case trong một bảng duy nhất; đây là quy ước tài liệu, không phải định dạng do ISO quy định. ACT, BR và OI giữ nguyên định danh tham chiếu trong tài liệu tổng quan. Priority là đề xuất; Frequency mô tả ngữ cảnh, tải định lượng TBD. Các giả định nghiệp vụ và mục TBD cần được phê duyệt trước nghiệm thu.

Inventory sở hữu nguyên liệu, kho, định mức, ledger và hold; Restaurant sở hữu món/chi nhánh, Cart sở hữu đơn/quote, Payment sở hữu kết quả thanh toán. Mỗi service chỉ truy cập cơ sở dữ liệu của mình, trao đổi qua REST/gRPC hoặc sự kiện qua broker; HTTP liên service qua Client kế thừa BaseClient. Không tạo khóa ngoại hay giao dịch cơ sở dữ liệu xuyên service. Hợp đồng trạng thái, phiên bản sự kiện, TTL/retry và xử lý kết quả trễ cần thống nhất tại OI-006; dedup, thay đổi tồn và outbox được ghi nhất quán trong giao dịch nội bộ, chỉ ack sau commit. Hold PAYMENT_PENDING không tự hết hạn khi chưa rõ kết quả thanh toán; pick vật lý sau consume không trừ tồn lần hai.

## UC-019: Quản lý danh mục nguyên liệu

| Field | Description |
| --- | --- |
| Use Case ID | UC-019 |
| Use Case Name | Quản lý danh mục nguyên liệu |
| Module | Inventory |
| Primary Actor | ACT-03 |
| Secondary Actor | ACT-07 |
| Description | Quản lý kho khai báo, tra cứu và cập nhật các trường được phép của nguyên liệu; kiểm soát tên duy nhất, đơn vị và chi phí, bảo toàn liên kết định mức và lịch sử khi xóa/ngừng dùng. |
| Trigger | Cần khai báo hoặc điều chỉnh nguyên liệu. |
| Priority | High — đề xuất |
| Frequency | Khi thay danh mục; lưu lượng TBD. |
| Preconditions | Có quyền INVENTORY_MAN. |
| Postconditions | Danh mục thay đổi hợp lệ, không làm mất nguồn truy xuất/định mức đã dùng; lỗi không sửa ngoài phạm vi. |
| Related Use Cases | UC-021, UC-022, UC-026 |
| Business Rules | BR-004, BR-012, BR-018 |
| Main flow — 1 | Quản lý kho: Nhập tên, đơn vị, chi phí và tham chiếu nhà cung cấp nếu có. |
| Main flow — 2 | Hệ thống: Kiểm tra quyền, tên duy nhất và dữ liệu. |
| Main flow — 3 | Hệ thống: Lưu nguyên liệu, trả thông tin để tra cứu. |
| AF-019-01 | Bước 1 — Xem hoặc sửa nguyên liệu: Tra cứu theo ID/tên hoặc danh sách; chỉ sửa trường được phép. |
| AF-019-02 | Bước 1 — Yêu cầu xóa/ngừng dùng: Kiểm tra liên kết/lịch sử trước khi quyết định; chính sách xóa vật lý TBD tại OI-013. |
| EF-019-01 | Bước 2 — Trùng tên hoặc dữ liệu sai: Không tạo nguyên liệu trùng; trả lỗi nghiệp vụ nêu rõ tên trùng hoặc dữ liệu cần sửa. |
| EF-019-02 | Bước 1 — ID không tồn tại: Trả kết quả không tìm thấy khi tra cứu, cập nhật hoặc xóa; không thay đổi danh mục. |
| BR-004 | Quyền quản lý kho: Có quyền trước khi sửa danh mục. |
| BR-012 | Nhất quán đơn vị: Không đổi đơn vị gây sai số tồn/định mức mà không chuyển đổi được duyệt. |
| BR-018 | Bảo toàn lịch sử: Xóa dữ liệu đã được sử dụng phải theo chính sách được duyệt, không làm mất dấu vết tham chiếu. |
| Data — name | Kiểu: String; Bắt buộc: Có; Kiểm tra: 1–100 ký tự, duy nhất; Ý nghĩa: Tên nguyên liệu. |
| Data — unit | Kiểu: String; Bắt buộc: Không; Kiểm tra: Mặc định kg, danh mục đơn vị TBD; Ý nghĩa: Đơn vị cơ sở. |
| Data — cost_per_unit | Kiểu: Decimal; Bắt buộc: Có; Kiểm tra: Không âm là giả định cần phê duyệt; Ý nghĩa: Giá chi phí. |
| Data — supplier_id, description | Kiểu: String; Bắt buộc: Không; Kiểm tra: supplier_id là chuỗi tham chiếu nhà cung cấp, quy tắc kiểm tra chi tiết TBD; Ý nghĩa: Tham chiếu nhà cung cấp và mô tả, không thay thế dữ liệu nguồn/lô của từng lần nhận hàng hoặc quy trình quản lý nhà cung cấp. |
| AC-019-01 | Given: Tên mới và dữ liệu hợp lệ; When: Tạo nguyên liệu; Then: Đọc theo ID/tên trả đúng bản ghi. |
| AC-019-02 | Given: Nguyên liệu đã có giao dịch kho; When: Yêu cầu xóa; Then: Không làm mất truy xuất theo chính sách được duyệt. |

## UC-020: Quản lý kho lưu trữ

| Field | Description |
| --- | --- |
| Use Case ID | UC-020 |
| Use Case Name | Quản lý kho lưu trữ |
| Module | Inventory |
| Primary Actor | ACT-03 |
| Secondary Actor | ACT-08 |
| Description | Khai báo và cập nhật nơi lưu nguyên liệu bằng định danh kho và phạm vi phục vụ, để tồn và hold được phân biệt đúng kho; thay đổi cấu hình không tự tạo chuyển kho. |
| Trigger | Cần xác lập nơi lưu nguyên liệu. |
| Priority | Medium — đề xuất |
| Frequency | Khi cấu hình vận hành; lưu lượng TBD. |
| Preconditions | Có quyền quản lý kho; phạm vi chi nhánh được xác định. |
| Postconditions | Kho được khai báo/cập nhật, tồn được phân biệt đúng phạm vi; không phát sinh chuyển kho ngầm. |
| Related Use Cases | UC-022, UC-026 |
| Business Rules | BR-012, BR-020 |
| Main flow — 1 | Quản lý kho: Nhập mã/tên kho và phạm vi phục vụ. |
| Main flow — 2 | Hệ thống: Kiểm tra quyền, định danh và chi nhánh tham chiếu qua API khi cần. |
| Main flow — 3 | Hệ thống: Lưu cấu hình kho và trả kết quả. |
| AF-020-01 | Bước 1 — Điều chỉnh hoặc ngừng dùng kho: Kiểm tra tồn/hold còn lại trước thay đổi; luồng chuyển kho không được tự suy diễn. |
| EF-020-01 | Bước 2 — Kho trùng hoặc chi nhánh không hợp lệ: Từ chối lưu và chỉ rõ cấu hình cần sửa. |
| BR-012 | Phạm vi tồn kho: Tồn/định mức dùng đơn vị và kho rõ ràng; mô hình nhiều kho TBD. |
| BR-020 | Dữ liệu phân tách: Kho thuộc Inventory; không tạo khóa ngoại xuyên cơ sở dữ liệu đến Restaurant. |
| Data — warehouse_id, name | Kiểu: ID, String; Bắt buộc: Theo thao tác; Kiểm tra: Định danh duy nhất, độ dài TBD; Ý nghĩa: Định danh và tên nơi lưu nguyên liệu. |
| Data — restaurant_id | Kiểu: String ID; Bắt buộc: TBD; Kiểm tra: Xác thực nếu có liên kết; Ý nghĩa: Quan hệ kho dùng chung/nhiều chi nhánh cần xác nhận. |
| AC-020-01 | Given: Cấu hình kho hợp lệ; When: Tạo kho; Then: Có ID phân biệt và đọc lại được. |
| AC-020-02 | Given: Kho còn hold; When: Ngừng dùng; Then: Không làm mất hold; áp chính sách ngừng đã duyệt. |

## UC-021: Thiết lập định mức món

| Field | Description |
| --- | --- |
| Use Case ID | UC-021 |
| Use Case Name | Thiết lập định mức món |
| Module | Inventory |
| Primary Actor | ACT-03 |
| Secondary Actor | ACT-08, ACT-06 |
| Description | Thiết lập quan hệ món–nguyên liệu và lượng cho một phần theo định mức/BOM có phiên bản; dùng định mức để tính reservation mà không thay đổi snapshot của hold đang có. |
| Trigger | Cần tính nhu cầu nguyên liệu cho một món. |
| Priority | High — đề xuất |
| Frequency | Khi có món hoặc công thức mới; lưu lượng TBD. |
| Preconditions | Món và nguyên liệu tồn tại; người dùng có quyền. |
| Postconditions | Định mức hợp lệ được lưu có phiên bản; hold cũ không đổi lượng do sửa công thức. |
| Related Use Cases | UC-009, UC-019, UC-027 |
| Business Rules | BR-008, BR-012 |
| Main flow — 1 | Quản lý kho: Chọn món, khai báo nguyên liệu và lượng cho một phần. |
| Main flow — 2 | Hệ thống: Kiểm tra món qua Restaurant và nguyên liệu/đơn vị nội bộ. |
| Main flow — 3 | Hệ thống: Lưu định mức phiên bản mới để tính reservation. |
| AF-021-01 | Bước 1 — Thay công thức đã có: Tạo/cập nhật phiên bản hiệu lực; cách duyệt/hiệu lực TBD, không sửa snapshot hold đang dùng. |
| EF-021-01 | Bước 2 — Nguyên liệu thiếu hoặc đơn vị không quy đổi được: Không công bố định mức không thể tính; báo dòng lỗi. |
| BR-008 | Chuyển nhu cầu món sang nguyên liệu: Số phần nhân định mức, cộng gộp nguyên liệu dùng chung. |
| BR-012 | Đơn vị và phiên bản: Quy tắc hao hụt/thay thế nguyên liệu TBD; không tự thêm hệ số. |
| Data — menu_item_id, ingredient_id | Kiểu: ID; Bắt buộc: Có; Kiểm tra: Tồn tại đúng chủ service; Ý nghĩa: Quan hệ công thức. |
| Data — amount_per_serving, unit | Kiểu: Decimal, String; Bắt buộc: Có; Kiểm tra: Lượng dương là giả định cần phê duyệt, đơn vị quy đổi được; Ý nghĩa: Định mức cho một phần. |
| Data — recipe_version | Kiểu: Integer/ID; Bắt buộc: Đầu ra; Kiểm tra: Phiên bản xác định; Ý nghĩa: Tham chiếu khi giữ nguyên liệu. |
| AC-021-01 | Given: Công thức 0,2 kg cho một phần; When: Tính nhu cầu 3 phần; Then: Nhu cầu 0,6 kg trước các hệ số được duyệt, không tự thêm hao hụt. |
| AC-021-02 | Given: Hold đang dùng phiên bản cũ; When: Sửa định mức; Then: Lượng đã giữ không bị thay đổi âm thầm. |

## UC-022: Nhận hàng và ghi nguồn nguyên liệu

| Field | Description |
| --- | --- |
| Use Case ID | UC-022 |
| Use Case Name | Nhận hàng và ghi nguồn nguyên liệu |
| Module | Inventory |
| Primary Actor | ACT-03 |
| Secondary Actor | Không có hệ thống nhà cung cấp được xác nhận trong phạm vi tích hợp. |
| Description | Ghi nhận lượng hàng thực nhận theo chứng từ, nguồn và lô; lưu phiếu nhập cùng biến động tồn nhất quán, chống nhập trùng và hỗ trợ truy xuất từng dòng nhận hàng. |
| Trigger | Hàng thực tế được giao đến kho. |
| Priority | High — đề xuất |
| Frequency | Mỗi lần nhận hàng; lưu lượng TBD. |
| Preconditions | Nguyên liệu/kho hợp lệ; người dùng có quyền nhận; có thông tin kiểm nhận thực tế. |
| Postconditions | Phiếu nhập và nguồn/lô liên kết được lưu; tồn tăng đúng lượng nhận một lần; đánh giá lại ngưỡng. Lỗi không tăng tồn riêng lẻ thiếu chứng từ. |
| Related Use Cases | UC-019, UC-020, UC-026 |
| Business Rules | BR-010, BR-012, BR-013 |
| Main flow — 1 | Quản lý kho: Nhập chứng từ, nguồn, lô, nguyên liệu và lượng thực nhận. |
| Main flow — 2 | Hệ thống: Kiểm tra quyền, kho, đơn vị và tính đầy đủ dữ liệu truy xuất. |
| Main flow — 3 | Quản lý kho: Xác nhận phần hàng đạt yêu cầu được nhận. |
| Main flow — 4 | Hệ thống: Lưu phiếu/lô và tăng tồn nhất quán, đánh giá ngưỡng rồi trả kết quả. |
| AF-022-01 | Bước 3 — Chỉ một phần hàng đạt yêu cầu: Ghi đúng lượng được nhận và phần từ chối; xử lý trả nhà cung cấp ngoài phạm vi đặc tả/TBD. |
| EF-022-01 | Bước 2 — Thiếu nguồn bắt buộc hoặc đơn vị sai: Không xác nhận nhập; yêu cầu bổ sung/sửa dữ liệu. |
| EF-022-02 | Bước 4 — Lỗi ghi phiếu hoặc cập nhật tồn: Rollback giao dịch nội bộ; retry không nhập lặp. |
| BR-010 | Chống nhập trùng: Định danh nghiệp vụ chứng từ/request phải được giữ khi retry. |
| BR-012 | Truy xuất nguồn: Lô/nguồn gắn với dòng nhập, không chỉ một supplier_id trên nguyên liệu. |
| BR-013 | Đánh giá ngưỡng: Tính lại tồn khả dụng sau nhập. |
| Data — receipt_id/request_id, warehouse_id | Kiểu: ID; Bắt buộc: Có; Kiểm tra: Không xử lý tác động lặp, kho tồn tại; Ý nghĩa: Phiếu và nơi nhận. |
| Data — ingredient_id, quantity, unit | Kiểu: ID, Decimal, String; Bắt buộc: Có; Kiểm tra: Lượng nhận dương là giả định cần phê duyệt, đơn vị tương thích; Ý nghĩa: Dòng nhập. |
| Data — supplier/source, lot_reference | Kiểu: String/ID; Bắt buộc: Có theo yêu cầu truy xuất; Kiểm tra: Tập trường nguồn bắt buộc cụ thể TBD; Ý nghĩa: Dữ liệu nguồn/lô. |
| Data — expiry_date | Kiểu: Date; Bắt buộc: TBD theo loại nguyên liệu; Kiểm tra: Chính sách hạn dùng TBD; Ý nghĩa: Hạn sử dụng, không tự mặc định. |
| AC-022-01 | Given: Tồn 5 kg, phiếu nhận hợp lệ 3 kg; When: Xác nhận phiếu một lần; Then: Tồn 8 kg và truy xuất được phiếu/nguồn. |
| AC-022-02 | Given: Phiếu đã ghi nhận; When: Gửi lại cùng định danh; Then: Tồn vẫn 8 kg, không thêm giao dịch nhập thứ hai. |

## UC-023: Xuất và lấy nguyên liệu

| Field | Description |
| --- | --- |
| Use Case ID | UC-023 |
| Use Case Name | Xuất và lấy nguyên liệu |
| Module | Inventory |
| Primary Actor | ACT-03; ACT-06 cho thao tác lấy theo phân quyền TBD |
| Secondary Actor | ACT-09 |
| Description | Ghi phiếu xuất có kiểm soát hoặc xác nhận lấy nguyên liệu vật lý cho đơn; đối chiếu tồn khả dụng, hold và ledger để phân biệt xuất giảm kho với pick sau khi nguyên liệu đã được consume khi trả tiền. |
| Trigger | Cần xuất nguyên liệu hợp lệ hoặc xác nhận lấy cho đơn. |
| Priority | High — đề xuất |
| Frequency | Theo chế biến/xuất kho; lưu lượng TBD. |
| Preconditions | Có quyền, kho/nguyên liệu tồn tại; biết lượng đã trừ/giữ cho đơn nếu có. |
| Postconditions | Có phiếu xuất hoặc bản ghi pick; mỗi lượng được hạch toán giảm tồn không quá một lần; không lấy phần đã giữ cho đơn khác. |
| Related Use Cases | UC-018, UC-026, UC-028 |
| Business Rules | BR-008, BR-010, BR-012, BR-013 |
| Main flow — 1 | Người thao tác: Gửi nhu cầu xuất, nguyên liệu, lượng và mục đích/đơn tham chiếu. |
| Main flow — 2 | Hệ thống: Kiểm tra quyền, số khả dụng, hold và lượng đã được hạch toán cho đơn. |
| Main flow — 3 | Người thao tác: Xác nhận lượng thực xuất/lấy. |
| Main flow — 4 | Hệ thống: Ghi phiếu và tác động tồn cần thiết đúng một lần, đánh giá ngưỡng. |
| AF-023-01 | Bước 2 — Nguyên liệu đơn đã bị trừ bởi PaymentSucceeded: Chỉ ghi nhận pick vật lý/đối chiếu, không trừ thêm. Chính sách nghiệp vụ cần duyệt OI-010. |
| EF-023-01 | Bước 2 — Không đủ khả dụng hoặc xung đột hold: Từ chối lượng không thể xuất, không dùng tồn đã giữ cho đơn khác. |
| BR-008 | Tôn trọng tồn đã giữ: Xuất thường không chiếm lượng reservation của đơn khác. |
| BR-010 | Chống xuất trùng: Phiếu/request lặp không giảm tồn thêm. |
| BR-012 | Pick không đồng nghĩa consume lần hai: Phân biệt luồng vật lý và hạch toán. |
| BR-013 | Cảnh báo sau biến động: Kiểm tra ngưỡng sau xuất có tác động tồn. |
| Data — issue_id/request_id, warehouse_id | Kiểu: ID; Bắt buộc: Có; Kiểm tra: Duy nhất theo tác động nghiệp vụ; Ý nghĩa: Phiếu xuất. |
| Data — ingredient_id, quantity, unit | Kiểu: ID, Decimal, String; Bắt buộc: Có; Kiểm tra: Lượng dương, đơn vị tương thích, đủ khả dụng; Ý nghĩa: Dòng xuất. |
| Data — order_id, consumption_reference | Kiểu: ID; Bắt buộc: Khi lấy cho đơn; Kiểm tra: Đối chiếu lượng đã hạch toán; Ý nghĩa: Ngăn giảm tồn hai lần. |
| Data — reason | Kiểu: String; Bắt buộc: Có theo yêu cầu truy vết; Kiểm tra: Danh mục lý do TBD; Ý nghĩa: Mục đích xuất. |
| AC-023-01 | Given: Tồn khả dụng 4 kg, yêu cầu xuất thường 2 kg; When: Xác nhận hợp lệ; Then: Ghi phiếu và giảm đúng 2 kg một lần. |
| AC-023-02 | Given: Đơn đã consume 2 kg; When: Bếp xác nhận lấy đúng 2 kg; Then: Không trừ thêm 2 kg. |

## UC-024: Kiểm kê tồn kho

| Field | Description |
| --- | --- |
| Use Case ID | UC-024 |
| Use Case Name | Kiểm kê tồn kho |
| Module | Inventory |
| Primary Actor | ACT-03 |
| Secondary Actor | ACT-15 |
| Description | Ghi nhận số lượng thực đếm và số sổ sách tại cùng mốc, lưu sai lệch để đối chiếu; chỉ mở rộng sang điều chỉnh tồn khi sai lệch được phê duyệt. |
| Trigger | Thực hiện đợt kiểm đếm. |
| Priority | Medium — đề xuất |
| Frequency | Định kỳ/đột xuất; chu kỳ TBD. |
| Preconditions | Có quyền và phạm vi kho/nguyên liệu; cách chốt mốc biến động được duyệt. |
| Postconditions | Lưu số đếm, mốc so sánh và chênh lệch; chưa tự thay tồn nếu chưa có điều chỉnh được duyệt. |
| Related Use Cases | UC-025 (Extend vào UC này), UC-026 |
| Business Rules | BR-012, BR-017 |
| Main flow — 1 | Quản lý kho: Chọn phạm vi và mốc kiểm kê. |
| Main flow — 2 | Hệ thống: Ghi số sổ sách/phiên bản tại mốc để đối chiếu. |
| Main flow — 3 | Quản lý kho: Nhập số lượng thực đếm. |
| Main flow — 4 | Hệ thống: Lưu kết quả và chênh lệch; điểm mở rộng đề nghị điều chỉnh. |
| AF-024-01 | Bước 4 — Có chênh lệch được phê duyệt: UC-025 mở rộng để điều chỉnh; nếu chưa duyệt chỉ lưu sai lệch. |
| AF-024-02 | Bước 4 — Không có chênh lệch: Kết thúc kiểm kê không phát sinh biến động tồn. |
| EF-024-01 | Bước 4 — Sổ sách đã đổi và không đối chiếu được mốc: Yêu cầu đối soát lại; không áp số đếm lên phiên bản không đúng. |
| BR-012 | Đếm theo đơn vị/phạm vi: Không cộng lẫn đơn vị hoặc kho. |
| BR-017 | Kiểm kê khác điều chỉnh: Sai lệch chưa duyệt không tự đổi tồn. |
| Data — stocktake_id, warehouse_id, cutoff | Kiểu: ID, ID, Timestamp/version; Bắt buộc: Có; Kiểm tra: Mốc rõ ràng; Ý nghĩa: Phiếu kiểm kê. |
| Data — ingredient_id, counted_quantity, unit | Kiểu: ID, Decimal, String; Bắt buộc: Có; Kiểm tra: Số đếm không âm là giả định cần phê duyệt, đúng đơn vị; Ý nghĩa: Kết quả thực tế. |
| Data — discrepancy | Kiểu: Decimal; Bắt buộc: Đầu ra; Kiểm tra: Số thực đếm trừ sổ sách tại cùng mốc; Ý nghĩa: Chênh lệch. |
| AC-024-01 | Given: Sổ 10, đếm 9 tại cùng mốc; When: Lưu kiểm kê; Then: Sai lệch -1 được ghi, tồn chưa tự giảm. |
| AC-024-02 | Given: Số đếm bằng sổ sách; When: Hoàn tất; Then: Không phát sinh điều chỉnh kho. |

## UC-025: Điều chỉnh sai lệch tồn

| Field | Description |
| --- | --- |
| Use Case ID | UC-025 |
| Use Case Name | Điều chỉnh sai lệch tồn |
| Module | Inventory |
| Primary Actor | ACT-03 |
| Secondary Actor | ACT-15 |
| Description | Áp dụng sai lệch kiểm kê đã được duyệt vào đúng phiên bản tồn, ghi ledger cùng số trước/sau và lý do; kiểm tra ảnh hưởng reservation, không thay lượng tồn chỉ dựa trên một giá trị tuyệt đối thiếu phê duyệt. |
| Trigger | Có chênh lệch kiểm kê được phê duyệt. |
| Priority | High — đề xuất |
| Frequency | Khi cần xử lý sai lệch; lưu lượng TBD. |
| Preconditions | Phiếu kiểm kê và chênh lệch còn hợp lệ; phê duyệt hợp lệ; đủ quyền. |
| Postconditions | Tồn và ledger phản ánh đúng điều chỉnh một lần, giữ dấu vết trước/sau/lý do; hold bị ảnh hưởng được báo xử lý, không âm thầm mất. |
| Related Use Cases | UC-024 (Extend), UC-026 |
| Business Rules | BR-010, BR-013, BR-017 |
| Main flow — 1 | Quản lý kho: Chọn sai lệch, nhập lý do và tham chiếu phê duyệt. |
| Main flow — 2 | Hệ thống: Kiểm tra phê duyệt, phiên bản tồn và ảnh hưởng reservation. |
| Main flow — 3 | Hệ thống: Ghi điều chỉnh cùng số trước/sau, cập nhật tồn nhất quán. |
| Main flow — 4 | Hệ thống: Đánh giá ngưỡng và trả kết quả điều chỉnh. |
| AF-025-01 | Bước 2 — Kết quả cần sửa trước khi duyệt: Trở lại kiểm kê; chưa đổi tồn. |
| EF-025-01 | Bước 2 — Chưa duyệt hoặc số tồn đã đổi: Từ chối, yêu cầu đối soát/duyệt lại. |
| EF-025-02 | Bước 2 — Tồn thực tế không đủ bảo đảm hold hiện hữu: Báo xung đột và chuyển xử lý theo OI-010; không giả định các đơn vẫn đủ nguyên liệu. |
| BR-010 | Điều chỉnh không lặp: Một phê duyệt không được áp nhiều lần. |
| BR-013 | Kiểm tra ngưỡng mới: Dùng tồn khả dụng sau điều chỉnh. |
| BR-017 | Phê duyệt và audit: Sai lệch phải được duyệt trước khi điều chỉnh; ai duyệt/hạn mức TBD. |
| Data — inventory_id, target_quantity | Kiểu: ID, Decimal; Bắt buộc: Có; Kiểm tra: Khớp sai lệch được duyệt và phiên bản tồn, kiểm tra ảnh hưởng hold; quy tắc tồn không âm cần phê duyệt tại OI-017; Ý nghĩa: Bản ghi tồn và lượng tuyệt đối sau điều chỉnh, không bỏ qua phiếu/ledger. |
| Data — stocktake_id, approval_id, reason | Kiểu: ID, ID, String; Bắt buộc: Có; Kiểm tra: Phê duyệt đúng sai lệch/mốc; Ý nghĩa: Liên kết phiếu kiểm kê, phê duyệt và lý do điều chỉnh. |
| Data — expected_version | Kiểu: Integer/ID; Bắt buộc: Có; Kiểm tra: Khớp dữ liệu đối chiếu; Ý nghĩa: Chống ghi đè biến động mới. |
| AC-025-01 | Given: Sai lệch -1 được duyệt, phiên bản đúng; When: Áp điều chỉnh; Then: Giảm đúng 1 và lưu trước/sau/lý do. |
| AC-025-02 | Given: Phiếu đã được áp; When: Retry; Then: Không điều chỉnh thêm lần nữa. |

## UC-026: Tra cứu tồn và cảnh báo thiếu

| Field | Description |
| --- | --- |
| Use Case ID | UC-026 |
| Use Case Name | Tra cứu tồn và cảnh báo thiếu |
| Module | Inventory |
| Primary Actor | ACT-03 |
| Secondary Actor | ACT-10, ACT-14 |
| Description | Tra cứu tồn theo nguyên liệu/phạm vi kho, phân biệt tồn vật lý, lượng giữ và khả dụng; đánh giá cảnh báo dưới ngưỡng khi xem hoặc sau biến động, không công bố lượng khả dụng có tính cam kết khi dữ liệu chưa đầy đủ. |
| Trigger | Người dùng xem tồn hoặc biến động cần đánh giá ngưỡng. |
| Priority | High — đề xuất |
| Frequency | Theo nhu cầu và sau biến động; lưu lượng TBD. |
| Preconditions | Có quyền xem tồn trong phạm vi; ngưỡng được cấu hình nếu cần cảnh báo. |
| Postconditions | Hiển thị tồn/hold/khả dụng và cảnh báo đúng dữ liệu đã biết; không sửa tồn khi chỉ xem. |
| Related Use Cases | UC-022, UC-023, UC-025, UC-027, UC-028 |
| Business Rules | BR-008, BR-013, BR-018 |
| Main flow — 1 | Quản lý kho: Chọn phạm vi hoặc nguyên liệu cần xem. |
| Main flow — 2 | Hệ thống: Đọc tồn vật lý, lượng giữ và tính khả dụng theo cùng đơn vị/phạm vi. |
| Main flow — 3 | Hệ thống: So khả dụng với ngưỡng, trả dữ liệu và trạng thái cảnh báo. |
| AF-026-01 | Bước 1 — Biến động kho kích hoạt tự động: Hệ thống đánh giá lại ngưỡng và thông báo cho người có trách nhiệm; kênh/chống spam TBD. |
| AF-026-02 | Bước 1 — Khởi tạo bản ghi tồn/ngưỡng: Kiểm tra phạm vi nguyên liệu–kho; quy tắc một bản ghi cho nguyên liệu–kho, min/max và sửa ngưỡng cần xác nhận. Không coi khởi tạo là phiếu nhập. |
| AF-026-03 | Bước 1 — Xóa bản ghi tồn: Kiểm tra giao dịch và hold liên quan, bảo toàn lịch sử; chưa cho phép thao tác phá hủy khi chính sách xóa tại OI-013 chưa được duyệt. |
| EF-026-01 | Bước 2 — Bản ghi không tồn tại: Trả kết quả không tìm thấy theo ID/nguyên liệu; không giả định tồn bằng 0 khi thực tế chưa cấu hình. |
| EF-026-02 | Bước 3 — Thiếu dữ liệu giữ chỗ hoặc nguồn chưa đồng bộ: Chỉ rõ dữ liệu chưa đầy đủ; không công bố available có tính cam kết. |
| BR-008 | Công thức khả dụng: Available = physical − reserved. |
| BR-013 | Cảnh báo dưới ngưỡng: Available < min_threshold; hành vi nghiệp vụ cho ngưỡng max cần xác nhận. |
| BR-018 | Không xóa lịch sử tồn: Chính sách xóa bản ghi có giao dịch/hold TBD. |
| Data — ingredient_id, quantity | Kiểu: ID, Decimal; Bắt buộc: Có khi tạo bản ghi; Kiểm tra: Nguyên liệu hợp lệ, xác nhận tính duy nhất theo nguyên liệu–kho và quy tắc số lượng không âm; Ý nghĩa: Bản ghi tồn vật lý trong phạm vi xác định, không thay phiếu nhập. |
| Data — unit, min_threshold, max_threshold | Kiểu: String, Decimal, Decimal; Bắt buộc: Không; Kiểm tra: Giá trị mặc định kg, 10, 1000; quan hệ min/max TBD; Ý nghĩa: Đơn vị và cấu hình ngưỡng, các mặc định không phải ngưỡng kinh doanh áp chung mọi nguyên liệu. |
| Data — reserved, available | Kiểu: Decimal; Bắt buộc: Đầu ra; Kiểm tra: Cùng đơn vị/phạm vi, available = physical − reserved; Ý nghĩa: Lượng đang giữ và lượng còn khả dụng. |
| Data — skip, limit | Kiểu: Integer; Bắt buộc: Không; Kiểm tra: Mặc định 0/100, giới hạn an toàn TBD; Ý nghĩa: Phân trang. |
| AC-026-01 | Given: Physical 20, reserved 12, min 10; When: Đánh giá; Then: Available 8 và có cảnh báo thiếu. |
| AC-026-02 | Given: Available bằng min; When: Đánh giá theo quy tắc dưới ngưỡng; Then: Không cảnh báo thiếu chỉ vì bằng ngưỡng. |

## UC-027: Giữ nguyên liệu cho checkout

| Field | Description |
| --- | --- |
| Use Case ID | UC-027 |
| Use Case Name | Giữ nguyên liệu cho checkout |
| Module | Inventory |
| Primary Actor | ACT-09 |
| Secondary Actor | ACT-10 |
| Description | Inventory tiếp nhận yêu cầu giữ nguyên liệu từ Cart qua giao diện service, tính nhu cầu theo BOM và tạo reservation nguyên tử, idempotent có thời hạn; chỉ giảm khả dụng, chưa giảm tồn vật lý. |
| Trigger | Cart yêu cầu bảo đảm nguyên liệu cho quote. |
| Priority | High — đề xuất |
| Frequency | Mỗi checkout hợp lệ; lưu lượng TBD. |
| Preconditions | Client service được xác thực; món/định mức/phạm vi kho xác định; có request id ổn định. |
| Postconditions | Thành công: một hold đủ các nguyên liệu, có expiry; available giảm, physical không đổi. Thiếu tồn: không giữ một phần ngoài chính sách. |
| Related Use Cases | UC-014 (được Include), UC-021, UC-028 |
| Business Rules | BR-008, BR-010, BR-012 |
| Main flow — 1 | Cart: Gửi định danh yêu cầu, món/số lượng và phạm vi phục vụ. |
| Main flow — 2 | Inventory: Quy đổi nhu cầu theo BOM, cộng gộp từng nguyên liệu. |
| Main flow — 3 | Inventory: Kiểm tra và giữ đủ lượng khả dụng một cách nguyên tử. |
| Main flow — 4 | Inventory: Trả hold_id, lượng giữ và thời hạn. |
| AF-027-01 | Bước 1 — Retry cùng request/payload: Trả hold/kết quả cũ, không giữ thêm. |
| EF-027-01 | Bước 2 — Thiếu BOM hoặc đơn vị không xác định: Từ chối, chỉ rõ món chưa thể tính tồn. |
| EF-027-02 | Bước 3 — Không đủ tồn hoặc cạnh tranh với checkout khác: Không overbook; rollback phần đã giữ, trả thiếu nguyên liệu/món phù hợp. |
| EF-027-03 | Bước 1 — Cùng request_id khác nội dung: Trả xung đột, không tái sử dụng hold sai. |
| BR-008 | Giữ nguyên tử: Không giảm physical trước payment success. |
| BR-010 | Retry an toàn: Cùng định danh và payload chỉ có một tác động. |
| BR-012 | Snapshot định mức: Lưu lượng đã tính theo phiên bản, không tính lại tùy ý khi consume. |
| Data — request_id, order/checkout_ref | Kiểu: String ID; Bắt buộc: Có; Kiểm tra: Duy nhất, ổn định khi retry; Ý nghĩa: Liên kết checkout. |
| Data — lines, warehouse_scope | Kiểu: List, ID/scope; Bắt buộc: Có; Kiểm tra: Số lượng hợp lệ, BOM đầy đủ; Ý nghĩa: Nhu cầu nguyên liệu. |
| Data — reservation_id, expires_at, reserved_lines | Kiểu: ID, Timestamp, List; Bắt buộc: Đầu ra; Kiểm tra: Thời hạn và lượng chính xác, TTL cụ thể TBD; Ý nghĩa: Kết quả giữ chỗ. |
| AC-027-01 | Given: Physical 10, chưa giữ; When: Giữ 3 thành công; Then: Physical 10, reserved 3, available 7. |
| AC-027-02 | Given: Available chỉ đủ một trong hai yêu cầu đồng thời; When: Cả hai xin giữ toàn lượng; Then: Không tổng giữ vượt khả dụng. |
| AC-027-03 | Given: Request đã thành công; When: Retry cùng payload; Then: Trả cùng hold, reserved không tăng. |

## UC-028: Chốt hoặc giải phóng giữ nguyên liệu

| Field | Description |
| --- | --- |
| Use Case ID | UC-028 |
| Use Case Name | Chốt hoặc giải phóng giữ nguyên liệu |
| Module | Inventory |
| Primary Actor | ACT-09 hoặc ACT-11 tùy trigger |
| Secondary Actor | ACT-14 |
| Description | Xác nhận hold sang PAYMENT_PENDING trước thu tiền, consume sau PaymentSucceeded đáng tin cậy hoặc release khi thất bại/hủy được xác nhận hay hết hạn đủ điều kiện. Inventory xử lý idempotent, lưu kết quả và outbox cùng giao dịch nội bộ để phát cho Cart an toàn. |
| Trigger | Bắt đầu thanh toán, nhận kết quả cuối cùng hoặc hold hết hạn hợp lệ. |
| Priority | High — đề xuất |
| Frequency | Theo vòng đời mỗi hold; lưu lượng TBD. |
| Preconditions | Yêu cầu/sự kiện đáng tin cậy; có hold và liên kết order/quote; trạng thái đầu vào được xác định. |
| Postconditions | Pending: bảo vệ hold; success: giảm physical một lần và kết thúc hold; failure/cancel/expiry đủ điều kiện: release không giảm physical. Kết quả được phát cho Cart có truy vết. |
| Related Use Cases | UC-016, UC-017, UC-027, UC-029, UC-032 |
| Business Rules | BR-008, BR-009, BR-010, BR-011, BR-013 |
| Main flow — 1 | Cart / Payment: Yêu cầu xác nhận hold cho order/quote trước thu tiền. |
| Main flow — 2 | Inventory: Kiểm tra hold còn hiệu lực/đúng liên kết, chuyển sang PAYMENT_PENDING. |
| Main flow — 3 | Payment qua Broker: Gửi sự kiện PaymentSucceeded có định danh sau kết quả được xác minh. |
| Main flow — 4 | Inventory: Kiểm tra trùng và liên kết, giảm physical đúng lượng đã giữ, đánh dấu consumed và ghi kết quả phát sự kiện vào outbox trong cùng giao dịch nội bộ. |
| Main flow — 5 | Inventory: Phát kết quả tiêu thụ, đánh giá ngưỡng; xác nhận nhận sự kiện sau khi commit. |
| AF-028-01 | Bước 3 — Nhận payment failure/cancellation cuối cùng hợp lệ: Release hold chưa consume; không trừ physical; lưu kết quả release để phát lại an toàn. |
| AF-028-02 | Bước 1–2 — Hold hết hạn trước payment pending: Release nếu chưa có payment đang không rõ; Cart phải checkout lại. |
| AF-028-03 | Bước 3–4 — Sự kiện đã xử lý: Trả/ack kết quả cũ, không trừ hoặc giải phóng lần hai. |
| EF-028-01 | Bước 2 — Hold hết hạn/không khớp order/quote: Từ chối xác nhận, không cho bắt đầu thu tiền theo quote đó. |
| EF-028-02 | Bước 3 — Chưa biết kết quả payment: Giữ PAYMENT_PENDING, đối soát; không tự expire/release. |
| EF-028-03 | Bước 4 — Thiếu dữ liệu, mâu thuẫn trạng thái hoặc commit thất bại: Không ack thành công; rollback/retry/escalate có theo dõi, không xác nhận đơn sớm. |
| BR-008 | Consume đúng thời điểm: Chỉ sau payment success đáng tin cậy. |
| BR-009 | Pending không tự hết hạn: Phải giải quyết kết quả thanh toán trước release. |
| BR-010 | Event/ledger idempotent: Dedup và thay tồn trong cùng giao dịch nội bộ, cùng bản ghi outbox; chỉ ack sau commit. |
| BR-011 | Xác nhận đơn chờ tiêu thụ: Cart nhận kết quả độc lập với payment event. |
| BR-013 | Cảnh báo sau tiêu thụ: Kiểm tra ngưỡng sau cập nhật. |
| Data — reservation_id, order_id, quote_version | Kiểu: ID, ID, Version; Bắt buộc: Có; Kiểm tra: Khớp hold đã tạo; Ý nghĩa: Liên kết chốt. |
| Data — event_id, payment_id, outcome | Kiểu: ID, ID, Mã trạng thái; Bắt buộc: Khi nhận kết quả; Kiểm tra: Nguồn đáng tin cậy, dedup, outcome cuối cùng; Ý nghĩa: Định danh sự kiện, giao dịch thanh toán và kết quả tích hợp. |
| Data — processed_at, consumption/release_ref | Kiểu: Timestamp, ID; Bắt buộc: Đầu ra; Kiểm tra: Chỉ khi commit thành công; Ý nghĩa: Audit/bù trừ. |
| AC-028-01 | Given: Physical 10, hold 3; When: PaymentSucceeded được xử lý hai lần; Then: Physical 7, hold consumed đúng một lần. |
| AC-028-02 | Given: Physical 10, hold 3 chưa consume; When: Failure cuối cùng được xác minh; Then: Physical vẫn 10, reserved giảm 3. |
| AC-028-03 | Given: Hold PAYMENT_PENDING, quá TTL gốc; When: Chưa có kết quả cuối; Then: Không tự release; có trạng thái chờ đối soát. |
