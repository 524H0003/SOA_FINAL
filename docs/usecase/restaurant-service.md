# Restaurant Service — Đặc tả Use Case

[Tổng quan](../USE_CASE.md) · [Danh mục](README.md)

Phạm vi: UC-007–UC-012 thuộc Restaurant Service. Các đặc tả dùng quy ước fully dressed use case, trình bày mỗi UC trong một bảng hai cột; đây là quy ước tài liệu, không phải định dạng bảng do ISO quy định. Tác nhân, quy tắc nghiệp vụ chung và vấn đề mở được định nghĩa tại tài liệu tổng quan; các dòng BR dưới đây nêu cách áp dụng trong từng UC. Cart là miền quản lý giỏ, đơn và báo giá được tham chiếu trong các luồng liên service. Các chính sách chưa được phê duyệt được ghi TBD, không được coi là quyết định đã chốt. Priority là đề xuất; Frequency mô tả ngữ cảnh, không thay thế yêu cầu tải hoặc SLA (OI-018).

## UC-007: Xem nhà hàng và thực đơn

| Field | Description |
| --- | --- |
| Use Case ID | UC-007 |
| Use Case Name | Xem nhà hàng và thực đơn |
| Module | Restaurant |
| Primary Actor | ACT-01, ACT-02 |
| Secondary Actor | Không có |
| Description | Người dùng xem danh sách và chi tiết nhà hàng/món ăn được công bố, gồm tên, giá và trạng thái bán. Phạm vi lọc theo chi nhánh, danh mục và lựa chọn bổ sung cần được xác định rõ; chính sách chi tiết TBD. |
| Trigger | Người dùng muốn chọn nơi phục vụ hoặc món. |
| Priority | High — đề xuất |
| Frequency | Mỗi lần xem hoặc chọn món; lưu lượng TBD. |
| Preconditions | Có dữ liệu công bố; chính sách truy cập công khai hay cần đăng nhập TBD tại OI-002. |
| Postconditions | Người dùng xem được dữ liệu công bố; không tạo đơn, giữ tồn hoặc cam kết giá tại checkout. |
| Related Use Cases | UC-009, UC-013, UC-014 |
| Business Rules | BR-005 |
| Main flow — 1 | Người dùng yêu cầu danh sách nhà hàng hoặc thực đơn. |
| Main flow — 2 | Hệ thống trả dữ liệu món cùng giá và trạng thái bán được công bố trong phạm vi xem được phép. |
| Main flow — 3 | Người dùng chọn nhà hàng hoặc món để xem chi tiết. |
| Main flow — 4 | Hệ thống trả chi tiết đối tượng đã chọn. |
| AF-007-01 | Bước 2; điều kiện: chưa có món trong phạm vi xem. Hệ thống trả danh sách rỗng, không coi việc chưa có món là lỗi hệ thống. |
| EF-007-01 | Bước 4; điều kiện: định danh nhà hàng hoặc món không tồn tại. Hệ thống thông báo không tìm thấy đối tượng đã chọn, không trả chi tiết giả hoặc gián đoạn ngoài kiểm soát; người dùng có thể chọn lại từ danh sách. |
| BR-005 — Nguồn giá/món | Giá xem trước không thay thế việc Cart kiểm tra lại giá, món và điều kiện phục vụ từ Restaurant tại checkout. |
| Data — restaurant_id, item_id | Kiểu: chuỗi định danh. Bắt buộc: định danh tương ứng khi xem chi tiết. Kiểm tra: đối tượng tồn tại. Ý nghĩa: nhà hàng hoặc món được chọn. |
| Data — name, sell_price, is_available | Kiểu: chuỗi, số thập phân, giá trị đúng/sai. Bắt buộc: đầu ra của món. Kiểm tra: tên, giá và trạng thái bán phải phản ánh thống nhất dữ liệu công bố của Restaurant; miền giá và tiền tệ theo chính sách TBD tại OI-005. Ý nghĩa: thông tin món để người dùng lựa chọn, không phải cam kết giá checkout. |
| AC-007-01 | Given: có món được công bố. When: người dùng xem danh sách và chi tiết. Then: nhận đúng ID, tên, giá và trạng thái bán. |
| AC-007-02 | Given: định danh không tồn tại. When: người dùng xem chi tiết. Then: nhận thông báo không tìm thấy có kiểm soát, không gặp lỗi hệ thống ngoài dự kiến. |

## UC-008: Quản lý chi nhánh

| Field | Description |
| --- | --- |
| Use Case ID | UC-008 |
| Use Case Name | Quản lý chi nhánh |
| Module | Restaurant |
| Primary Actor | ACT-05 |
| Secondary Actor | ACT-07 |
| Description | Quản trị được cấp quyền tạo, tra cứu và cập nhật thông tin chi nhánh, bao gồm trạng thái phục vụ; thay đổi phải xét ảnh hưởng tới phiên và đơn liên quan. |
| Trigger | Cần khai báo hoặc điều chỉnh điểm phục vụ. |
| Priority | Medium — đề xuất |
| Frequency | Khi cấu hình nhà hàng; lưu lượng TBD. |
| Preconditions | Quản trị có quyền cấu hình chi nhánh; chính sách quyền cụ thể TBD tại OI-002/OI-016. |
| Postconditions | Dữ liệu chi nhánh hợp lệ được lưu; không tự thay đổi tồn kho hoặc đơn ở service khác. |
| Related Use Cases | UC-007, UC-010, UC-014 |
| Business Rules | BR-004, BR-005, BR-020 |
| Main flow — 1 | Quản trị nhập tên, địa chỉ và liên hệ chi nhánh mới. |
| Main flow — 2 | Hệ thống kiểm tra quyền và tính hợp lệ của dữ liệu. |
| Main flow — 3 | Hệ thống lưu chi nhánh và trả mã định danh. |
| AF-008-01 | Bước 1; điều kiện: quản trị sửa thông tin hoặc đổi trạng thái phục vụ. Quản trị chọn chi nhánh có sẵn; hệ thống kiểm tra quyền, dữ liệu và ảnh hưởng tới phiên/đơn trước khi lưu. Chính sách cho phép đóng/mở khi còn phiên hoặc đơn TBD tại OI-004; không tự thay đổi lịch sử liên quan. |
| EF-008-01 | Bước 2; điều kiện: tên rỗng/quá dài hoặc người thao tác không có quyền. Hệ thống không lưu và nêu lý do phù hợp với quyền được phép biết. |
| BR-004 — Phân quyền cấu hình | Không mặc định Quản trị IT có quyền tại mọi chi nhánh; kiểm tra phạm vi được cấp cho thao tác cấu hình. |
| BR-005 — Điều kiện phục vụ | Checkout chỉ chấp nhận chi nhánh đang phục vụ. |
| BR-020 — Sở hữu dữ liệu | Restaurant sở hữu dữ liệu chi nhánh; các service khác trao đổi qua giao diện được công bố, không trực tiếp đọc hoặc thay đổi dữ liệu lưu trữ của Restaurant. |
| Data — name | Kiểu: chuỗi. Bắt buộc: có. Kiểm tra: 1–100 ký tự. Ý nghĩa: tên chi nhánh. |
| Data — address, phone | Kiểu: chuỗi. Bắt buộc: không. Kiểm tra: định dạng số điện thoại TBD. Ý nghĩa: địa chỉ và thông tin liên hệ chi nhánh. |
| Data — service_status | Kiểu: trạng thái theo danh mục. Bắt buộc: TBD theo thao tác. Kiểm tra: danh mục trạng thái và điều kiện chuyển đóng/mở cần được phê duyệt; kiểm tra ảnh hưởng phiên/đơn theo OI-004. Ý nghĩa: khả năng phục vụ của chi nhánh. |
| AC-008-01 | Given: quản trị hợp lệ và tên chi nhánh hợp lệ. When: quản trị tạo chi nhánh. Then: nhận ID và đọc lại đúng thông tin. |
| AC-008-02 | Given: người dùng không có quyền cấu hình. When: người dùng gửi thay đổi chi nhánh. Then: dữ liệu không bị thay đổi. |

## UC-009: Quản lý thực đơn và trạng thái bán

| Field | Description |
| --- | --- |
| Use Case ID | UC-009 |
| Use Case Name | Quản lý thực đơn và trạng thái bán |
| Module | Restaurant |
| Primary Actor | ACT-05 |
| Secondary Actor | ACT-07 |
| Description | Quản trị quản lý món và danh mục, công bố giá, thời gian chế biến và trạng thái bán; thay đổi thực đơn có phiên bản và không làm thay đổi báo giá đã khóa. Chính sách giá/định mức cho lựa chọn bổ sung TBD. |
| Trigger | Cần công bố hoặc điều chỉnh thực đơn. |
| Priority | High — đề xuất |
| Frequency | Theo thay đổi thực đơn; lưu lượng TBD. |
| Preconditions | Có quyền quản lý thực đơn; danh mục hợp lệ khi tạo món. |
| Postconditions | Thực đơn mới được lưu; báo giá đã khóa không bị thay đổi âm thầm. |
| Related Use Cases | UC-007, UC-014, UC-021 |
| Business Rules | BR-004, BR-005, BR-007 |
| Main flow — 1 | Quản trị chọn danh mục và nhập tên, giá, mô tả món. |
| Main flow — 2 | Hệ thống kiểm tra quyền, danh mục, dữ liệu giá và thời gian chế biến. |
| Main flow — 3 | Hệ thống lưu món và công bố dữ liệu thực đơn cập nhật. |
| Main flow — 4 | Quản trị kiểm tra dữ liệu món sau khi lưu. |
| AF-009-01 | Bước 1; điều kiện: quản trị sửa giá/danh mục hoặc tạm ngừng bán. Hệ thống kiểm tra như bước 2 và công bố phiên bản thực đơn cập nhật; không sửa báo giá đã khóa hoặc số tiền của giao dịch đang thanh toán. |
| AF-009-02 | Bước 1; điều kiện: quản trị cấu hình lựa chọn bổ sung cho món. Hệ thống gắn lựa chọn với món và chỉ áp dụng quy tắc giá/định mức được duyệt; không mặc định phát sinh phụ thu. Chính sách lựa chọn, giá và định mức nguyên liệu TBD, cần thống nhất với UC-021 và OI-005. |
| EF-009-01 | Bước 2; điều kiện: danh mục không tồn tại hoặc giá trái quy tắc được duyệt. Hệ thống từ chối lưu, không tạo món không gắn danh mục hợp lệ. |
| BR-004 — Quyền quản lý món | Chỉ người có quyền quản lý thực đơn trong phạm vi được cấp mới được tạo, sửa món, giá, danh mục hoặc trạng thái bán. |
| BR-005 — Giá và trạng thái bán có chủ sở hữu | Restaurant là nguồn xác thực giá, thông tin món và trạng thái bán cho các service sử dụng dữ liệu thực đơn. |
| BR-007 — Bảo toàn báo giá đã khóa | Thay đổi giá không làm đổi giao dịch đang thanh toán; Cart giữ báo giá có phiên bản. Thời điểm khóa chính xác cần thống nhất tại OI-007. |
| Data — name, category_id | Kiểu: chuỗi tên, chuỗi định danh. Bắt buộc: có. Kiểm tra: tên 1–100 ký tự, danh mục tồn tại. Ý nghĩa: nhận diện và phân loại món. |
| Data — sell_price, cost_price | Kiểu: số thập phân. Bắt buộc: có. Kiểm tra: không âm là giả định cần phê duyệt; quy tắc giá bằng 0 và tiền tệ TBD tại OI-005. Ý nghĩa: giá bán và giá chi phí của món. |
| Data — preparation_time | Kiểu: số nguyên. Bắt buộc: không; giá trị mặc định đề xuất 15. Kiểm tra: đơn vị thời gian và giới hạn tối thiểu TBD, cần phê duyệt trước khi áp dụng. Ý nghĩa: thời gian chế biến dự kiến. |
| Data — is_available | Kiểu: giá trị đúng/sai. Bắt buộc: khi thay đổi trạng thái bán. Kiểm tra: thể hiện nhất quán món được bán hay ngừng bán; thay đổi không sửa báo giá đã khóa. Ý nghĩa: khả năng bán của món. |
| AC-009-01 | Given: danh mục hợp lệ và người thao tác đủ quyền. When: quản trị tạo món hợp lệ. Then: đọc lại đúng tên và giá. |
| AC-009-02 | Given: món đã ngừng bán. When: người dùng checkout sau thay đổi. Then: không tạo báo giá thanh toán mới cho món đó. |

## UC-010: Quản lý bàn

| Field | Description |
| --- | --- |
| Use Case ID | UC-010 |
| Use Case Name | Quản lý bàn |
| Module | Restaurant |
| Primary Actor | ACT-02 |
| Secondary Actor | ACT-05 |
| Description | Nhân viên xem tình trạng bàn và phiên phục vụ, khai báo hoặc chỉnh thông tin bàn trong phạm vi chi nhánh được phép mà không làm mất liên kết phục vụ đang hoạt động. |
| Trigger | Nhân viên mở sơ đồ/danh sách bàn hoặc cấu hình bàn. |
| Priority | Medium — đề xuất |
| Frequency | Trong ca phục vụ; lưu lượng TBD. |
| Preconditions | Nhân viên có quyền trong chi nhánh được chọn. |
| Postconditions | Xem đúng trạng thái hoặc lưu cấu hình bàn; không tự mở/đóng phiên. |
| Related Use Cases | UC-008, UC-011, UC-012 |
| Business Rules | BR-004, BR-006 |
| Main flow — 1 | Nhân viên chọn chi nhánh và yêu cầu danh sách bàn. |
| Main flow — 2 | Hệ thống trả thông tin bàn và phiên đang phục vụ nếu có. |
| Main flow — 3 | Nhân viên khai báo hoặc chỉnh thông tin bàn trong phạm vi quyền. |
| Main flow — 4 | Hệ thống kiểm tra tính hợp lệ và lưu cấu hình. |
| AF-010-01 | Bước 2; điều kiện: nhân viên chỉ xem tình trạng bàn. Hệ thống kết thúc sau khi trả danh sách, không thay đổi dữ liệu. |
| EF-010-01 | Bước 4; điều kiện: thay đổi làm mất liên kết phiên đang mở. Hệ thống từ chối hoặc yêu cầu xử lý phiên theo chính sách được duyệt; không xóa âm thầm phiên/đơn. Chính sách xử lý cụ thể TBD tại OI-004. |
| BR-004 — Phạm vi chi nhánh | Chỉ cho thao tác bàn trong chi nhánh được cấp quyền; ánh xạ vai trò sang quyền cần xác nhận tại OI-002/OI-016. |
| BR-006 — Bàn và phiên | Bàn phải thuộc chi nhánh; quy tắc tên, sức chứa và trạng thái TBD tại OI-004. |
| Data — restaurant_id | Kiểu: chuỗi định danh. Bắt buộc: có. Kiểm tra: chi nhánh tồn tại. Ý nghĩa: phạm vi của bàn. |
| Data — table_id, label, capacity | Kiểu: định danh, chuỗi, số nguyên. Bắt buộc: TBD theo thao tác. Kiểm tra: mã duy nhất trong phạm vi và sức chứa dương là giả định cần phê duyệt tại OI-004/OI-017. Ý nghĩa: nhận diện, nhãn hiển thị và sức chứa bàn. |
| AC-010-01 | Given: nhân viên được phép ở chi nhánh A. When: nhân viên xem bàn. Then: chỉ nhận dữ liệu trong phạm vi được phép. |
| AC-010-02 | Given: bàn có phiên đang mở. When: nhân viên yêu cầu xóa bàn làm mất liên kết. Then: không làm mất phiên hoặc đơn đang phục vụ. |

## UC-011: Mở phiên phục vụ bàn

| Field | Description |
| --- | --- |
| Use Case ID | UC-011 |
| Use Case Name | Mở phiên phục vụ bàn |
| Module | Restaurant |
| Primary Actor | ACT-02 |
| Secondary Actor | ACT-09 |
| Description | Nhân viên bắt đầu lượt phục vụ tại bàn bằng phiên gắn đúng bàn/chi nhánh, có kiểm tra xung đột. Tối đa một phiên hoạt động trên một bàn là giả định chờ phê duyệt tại OI-004/OI-017. |
| Trigger | Nhận khách tại bàn. |
| Priority | High — đề xuất |
| Frequency | Mỗi lượt phục vụ tại bàn; lưu lượng TBD. |
| Preconditions | Bàn thuộc chi nhánh đang phục vụ; nhân viên có quyền. |
| Postconditions | Có phiên mở liên kết bàn/chi nhánh, có thể dùng cho giỏ tại Cart; không tự tạo thanh toán. |
| Related Use Cases | UC-010, UC-012, UC-013 |
| Business Rules | BR-006 |
| Main flow — 1 | Nhân viên chọn bàn và yêu cầu mở phiên. |
| Main flow — 2 | Hệ thống kiểm tra chi nhánh, bàn và xung đột phiên. |
| Main flow — 3 | Hệ thống tạo phiên mở và trả mã phiên. |
| AF-011-01 | Bước 2; điều kiện: bàn đã có phiên phù hợp. Hệ thống cho xem hoặc tiếp tục phiên hiện tại nếu có quyền, không tự tạo phiên trùng. |
| EF-011-01 | Bước 2; điều kiện: chi nhánh đóng hoặc yêu cầu mở đồng thời gây xung đột. Hệ thống từ chối thao tác xung đột và trả trạng thái hiện tại. |
| BR-006 — Ràng buộc phiên bàn | Phiên gắn đúng bàn và chi nhánh; xử lý yêu cầu đồng thời theo chính sách được duyệt, không tạo phiên hoạt động trái ràng buộc tại OI-004/OI-017. |
| Data — restaurant_id, table_id | Kiểu: chuỗi định danh. Bắt buộc: có. Kiểm tra: bàn thuộc đúng chi nhánh được chọn. Ý nghĩa: địa điểm phục vụ. |
| Data — session_id, opened_at | Kiểu: định danh, thời điểm UTC. Bắt buộc: đầu ra. Kiểm tra: do hệ thống cấp khi mở phiên. Ý nghĩa: tham chiếu giỏ tại bàn và thời điểm bắt đầu phục vụ. |
| AC-011-01 | Given: bàn hợp lệ chưa có phiên. When: nhân viên mở phiên. Then: nhận phiên mở đúng bàn và chi nhánh. |
| AC-011-02 | Given: hai yêu cầu mở phiên đồng thời. When: hệ thống xử lý. Then: không tạo hai phiên hoạt động trái chính sách đã duyệt. |

## UC-012: Đóng phiên phục vụ bàn

| Field | Description |
| --- | --- |
| Use Case ID | UC-012 |
| Use Case Name | Đóng phiên phục vụ bàn |
| Module | Restaurant |
| Primary Actor | ACT-02 |
| Secondary Actor | ACT-09, ACT-11 |
| Description | Nhân viên kết thúc lượt phục vụ khi điều kiện đóng phiên được xác nhận đáng tin cậy. Yêu cầu tất toán và không còn đơn đang xử lý là giả định cần phê duyệt tại OI-004. |
| Trigger | Nhân viên kết thúc lượt khách. |
| Priority | High — đề xuất |
| Frequency | Mỗi lượt phục vụ hoàn tất; lưu lượng TBD. |
| Preconditions | Phiên tồn tại; người thao tác có quyền. |
| Postconditions | Phiên đóng khi điều kiện được xác nhận; lịch sử đơn và thanh toán được giữ nguyên. |
| Related Use Cases | UC-011, UC-017, UC-033 |
| Business Rules | BR-006, BR-020 |
| Main flow — 1 | Nhân viên yêu cầu đóng phiên. |
| Main flow — 2 | Hệ thống lấy tình trạng đơn/công nợ qua giao diện được công bố của Cart và Payment để kiểm tra điều kiện đóng được duyệt. |
| Main flow — 3 | Hệ thống đóng phiên, cập nhật tình trạng bàn và trả kết quả. |
| AF-012-01 | Bước 1; điều kiện: phiên đã đóng. Hệ thống trả trạng thái đã đóng, không sửa lại lịch sử. |
| EF-012-01 | Bước 2; điều kiện: chưa tất toán hoặc không lấy được trạng thái đáng tin cậy. Hệ thống chưa đóng phiên, chỉ rõ khoản/đơn cần xử lý hoặc yêu cầu thử lại; không coi việc chờ quá hạn hay chưa rõ kết quả thanh toán là đã tất toán. |
| BR-006 — Điều kiện kết thúc phiên | Điều kiện tất toán và xử lý công việc còn dở cần phê duyệt tại OI-004; đóng phiên không tự xóa đơn. |
| BR-020 — Không đọc DB bên kia | Restaurant tra cứu trạng thái qua giao diện service được công bố, không đọc trực tiếp dữ liệu lưu trữ của Cart hoặc Payment; mỗi service chỉ thay đổi dữ liệu thuộc quyền sở hữu của mình. |
| Data — session_id | Kiểu: chuỗi định danh. Bắt buộc: có. Kiểm tra: phiên tồn tại và thuộc đúng chi nhánh được cấp quyền. Ý nghĩa: phiên cần đóng. |
| Data — closure_result, closed_at | Kiểu: kết quả theo danh mục, thời điểm UTC. Bắt buộc: đầu ra khi thành công. Kiểm tra: các điều kiện đóng đã được thỏa mãn. Ý nghĩa: kết quả và thời điểm đóng phiên. |
| AC-012-01 | Given: phiên đạt điều kiện đóng đã duyệt. When: nhân viên đóng phiên. Then: phiên đóng và lịch sử còn nguyên. |
| AC-012-02 | Given: Payment chưa rõ kết quả. When: nhân viên yêu cầu đóng phiên. Then: không mặc định coi đã tất toán. |
