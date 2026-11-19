# User Service — Đặc tả Use Case

[Tổng quan](../USE_CASE.md) · [Danh mục](README.md)

Phạm vi: UC-001–UC-006 thuộc User Service. Các đặc tả dùng quy ước fully dressed use case, trình bày mỗi UC trong một bảng hai cột; đây là quy ước tài liệu, không phải định dạng bảng do ISO quy định. Tác nhân, quy tắc nghiệp vụ chung và vấn đề mở được định nghĩa tại tài liệu tổng quan; các dòng BR dưới đây nêu cách áp dụng trong từng UC. Các chính sách chưa được phê duyệt được ghi TBD, không được coi là quyết định đã chốt. Priority là đề xuất; Frequency mô tả ngữ cảnh, không thay thế yêu cầu tải hoặc SLA (OI-018).

## UC-001: Đăng ký tài khoản

| Field | Description |
| --- | --- |
| Use Case ID | UC-001 |
| Use Case Name | Đăng ký tài khoản |
| Module | User |
| Primary Actor | ACT-01 |
| Secondary Actor | Không có |
| Description | Khách hàng tạo tài khoản với định danh duy nhất, thông tin cá nhân hợp lệ và thông tin xác thực được bảo vệ; đăng ký không tự bắt đầu phiên đăng nhập. |
| Trigger | Khách chọn đăng ký. |
| Priority | High — đề xuất |
| Frequency | Mỗi tài khoản mới; lưu lượng TBD. |
| Preconditions | Chưa cần đăng nhập; dịch vụ đăng ký truy cập được. |
| Postconditions | Thành công: tạo một tài khoản có ID, mật khẩu được bảo vệ bằng băm và không được cấp quyền nghiệp vụ khi khởi tạo. Thất bại: không tạo tài khoản trùng. |
| Related Use Cases | UC-002, UC-004, UC-005 |
| Business Rules | BR-001, BR-002 |
| Main flow — 1 | Khách hàng nhập email, số điện thoại, mật khẩu và họ tên. |
| Main flow — 2 | Hệ thống kiểm tra tính hợp lệ của dữ liệu và sự tồn tại của email/số điện thoại. |
| Main flow — 3 | Hệ thống tạo tài khoản với mật khẩu đã băm và quyền mặc định không bao gồm quyền nghiệp vụ. |
| Main flow — 4 | Hệ thống trả thông tin tài khoản, không tiết lộ thông tin xác thực bí mật và không tự coi người dùng đã đăng nhập. |
| AF-001-01 | Bước 1; điều kiện: khách gửi danh sách địa chỉ. Hệ thống phải cho biết rõ địa chỉ có được tiếp nhận trong đăng ký hay cần bổ sung tại UC-004; không xác nhận đã lưu khi chưa lưu. Chính sách tiếp nhận/lưu địa chỉ khi đăng ký TBD tại OI-003; việc tạo tài khoản tiếp tục theo chính sách được duyệt. |
| EF-001-01 | Bước 2; điều kiện: email hoặc số điện thoại đã đăng ký. Hệ thống từ chối đăng ký và không tạo thêm tài khoản trùng. |
| EF-001-02 | Bước 2; điều kiện: email sai định dạng hoặc mật khẩu không hợp lệ. Hệ thống chỉ rõ trường cần sửa, không tạo tài khoản và áp dụng nhất quán quy tắc kiểm tra; chính sách chi tiết TBD tại OI-003. |
| BR-001 — Định danh không trùng | Email và số điện thoại có giá trị phải duy nhất; quy tắc định dạng, chuẩn hóa số điện thoại/email và xử lý giá trị rỗng TBD tại OI-003. |
| BR-002 — Bảo vệ thông tin xác thực | Băm mật khẩu, không trả giá trị băm hoặc ghi mật khẩu rõ vào nhật ký; tài khoản mới không tự có quyền nghiệp vụ. |
| Data — email | Kiểu: chuỗi email. Bắt buộc: có. Kiểm tra: đúng định dạng email và không trùng. Ý nghĩa: định danh đăng nhập. |
| Data — password | Kiểu: chuỗi bí mật. Bắt buộc: có. Kiểm tra: tối thiểu 6 ký tự là yêu cầu đề xuất cần thống nhất tại OI-003. Ý nghĩa: mật khẩu xác thực; không ghi nhật ký dạng rõ. |
| Data — full_name, phone | Kiểu: chuỗi. Bắt buộc: có khi đăng ký. Kiểm tra: số điện thoại không trùng nếu có giá trị; quy tắc rỗng, độ dài và chuẩn hóa TBD tại OI-003. Ý nghĩa: họ tên và số điện thoại của khách. |
| Data — addresses | Kiểu: danh sách địa chỉ. Bắt buộc: không; khi không khai báo hiểu là danh sách rỗng. Kiểm tra: nội dung địa chỉ theo UC-004; chính sách tiếp nhận/lưu lúc đăng ký TBD tại OI-003. Ý nghĩa: địa chỉ cá nhân tùy chọn; việc lưu phải được thông báo chính xác theo AF-001-01. |
| AC-001-01 | Given: email/số điện thoại chưa tồn tại và dữ liệu hợp lệ. When: khách đăng ký. Then: nhận ID tài khoản mới, không có quyền nghiệp vụ mặc định và không nhận giá trị băm mật khẩu. |
| AC-001-02 | Given: email đã tồn tại. When: khách đăng ký lại. Then: yêu cầu bị từ chối và số tài khoản không tăng. |

## UC-002: Đăng nhập hệ thống

| Field | Description |
| --- | --- |
| Use Case ID | UC-002 |
| Use Case Name | Đăng nhập hệ thống |
| Module | User |
| Primary Actor | ACT-01–ACT-06 |
| Secondary Actor | Không có |
| Description | Người dùng xác thực bằng email hoặc số điện thoại và mật khẩu để bắt đầu phiên có thời hạn, nhận hồ sơ tương ứng và sử dụng quyền được cấp. |
| Trigger | Người dùng yêu cầu bắt đầu phiên. |
| Priority | High — đề xuất |
| Frequency | Mỗi lần cần phiên mới; lưu lượng TBD. |
| Preconditions | Có tài khoản và thông tin xác thực. |
| Postconditions | Thành công: cấp phiên được bảo vệ và có thời hạn. Thất bại: không cấp phiên mới. |
| Related Use Cases | UC-001, UC-003, UC-004 |
| Business Rules | BR-002, BR-003 |
| Main flow — 1 | Người dùng nhập email hoặc số điện thoại cùng mật khẩu. |
| Main flow — 2 | Hệ thống tìm tài khoản và đối chiếu mật khẩu với giá trị băm được bảo vệ. |
| Main flow — 3 | Hệ thống cấp phiên có danh tính, quyền và thời hạn; thông tin xác thực phiên được bảo vệ khỏi truy cập trái phép. |
| Main flow — 4 | Hệ thống trả hồ sơ của người dùng để tiếp tục thao tác. |
| AF-002-01 | Bước 1; điều kiện: người dùng dùng số điện thoại thay email. Hệ thống xác định tài khoản theo số điện thoại và tiếp tục bước 2. |
| AF-002-02 | Bước 1; điều kiện: người dùng cung cấp cả email và số điện thoại. Hệ thống phải áp dụng chính sách lựa chọn định danh được công bố, không tự xác thực nhầm chủ thể; việc chỉ nhận một định danh hay nhận cả hai và thứ tự ưu tiên TBD tại OI-003, sau đó tiếp tục bước 2 theo chính sách được duyệt. |
| EF-002-01 | Bước 2; điều kiện: không tìm thấy tài khoản hoặc mật khẩu sai. Hệ thống trả thông báo xác thực thất bại chung, không phân biệt hai nguyên nhân và không cấp phiên mới. |
| BR-002 — Bảo vệ thông tin xác thực | Đối chiếu mật khẩu bằng giá trị băm, không tiết lộ thông tin bí mật hoặc cho biết riêng tài khoản có tồn tại hay không khi xác thực thất bại. |
| BR-003 — Thời hạn và an toàn phiên | Phiên phải có thời hạn, thông tin xác thực phiên không được truy cập bởi mã phía trình duyệt hoặc truyền qua kênh không an toàn; kiểm soát yêu cầu giả mạo và việc gửi thông tin phiên giữa các ngữ cảnh theo chính sách bảo mật. Thời hạn 60 phút là đề xuất cần phê duyệt cùng chính sách gia hạn/thu hồi tại OI-002. |
| Data — email hoặc phone | Kiểu: chuỗi định danh. Bắt buộc: ít nhất một. Kiểm tra: đúng định dạng email nếu dùng email; chuẩn hóa số điện thoại và xử lý khi có cả hai TBD tại OI-003. Ý nghĩa: chọn tài khoản cần xác thực. |
| Data — password | Kiểu: chuỗi bí mật. Bắt buộc: có. Kiểm tra: ít nhất 1 ký tự và khớp mật khẩu được bảo vệ của tài khoản. Ý nghĩa: thông tin xác thực, không được tiết lộ hoặc ghi nhật ký dạng rõ. |
| Data — access_token | Kiểu: thông tin xác thực phiên được bảo vệ. Bắt buộc: đầu ra khi thành công. Kiểm tra: gắn đúng chủ thể, email, quyền được cấp và thời hạn; không tiết lộ trong nội dung hồ sơ hoặc nhật ký. Ý nghĩa: chứng thực phiên cho các thao tác tiếp theo. |
| AC-002-01 | Given: tài khoản hợp lệ. When: người dùng đăng nhập bằng email hoặc số điện thoại và mật khẩu đúng. Then: nhận phiên được bảo vệ khỏi truy cập bởi mã phía trình duyệt và hồ sơ đúng tài khoản. |
| AC-002-02 | Given: mật khẩu sai. When: người dùng đăng nhập. Then: xác thực bị từ chối và không cấp phiên mới. |

## UC-003: Đăng xuất phiên

| Field | Description |
| --- | --- |
| Use Case ID | UC-003 |
| Use Case Name | Đăng xuất phiên |
| Module | User |
| Primary Actor | ACT-01–ACT-06 |
| Secondary Actor | ACT-07 |
| Description | Người dùng kết thúc phiên hiện tại; hệ thống thu hồi khả năng sử dụng lại thông tin xác thực của phiên và xóa dấu vết phiên trên thiết bị. |
| Trigger | Người dùng chọn đăng xuất. |
| Priority | High — đề xuất |
| Frequency | Mỗi lần kết thúc sử dụng; lưu lượng TBD. |
| Preconditions | Có phiên hoặc dấu vết phiên trên thiết bị cần kết thúc. |
| Postconditions | Phiên hiện tại không dùng lại được sau khi đăng xuất thành công; phiên khác không bị ảnh hưởng trừ khi chính sách được duyệt quy định khác. |
| Related Use Cases | UC-002, UC-004 |
| Business Rules | BR-003 |
| Main flow — 1 | Người dùng yêu cầu đăng xuất phiên hiện tại. |
| Main flow — 2 | Hệ thống thu hồi hiệu lực của phiên và thông tin xác thực tương ứng. |
| Main flow — 3 | Hệ thống xóa dấu vết phiên trên thiết bị và thông báo hoàn tất. |
| AF-003-01 | Bước 2; điều kiện: phiên đã hết hạn hoặc không còn dấu vết phiên. Hệ thống xóa dấu vết còn lại trên thiết bị và trả kết quả kết thúc phiên, không tác động đến phiên khác; chính sách đăng xuất lặp không gây thêm tác động là đề xuất cần duyệt tại OI-002. |
| EF-003-01 | Bước 2; điều kiện: không thể ghi nhận việc thu hồi. Hệ thống thông báo chưa bảo đảm phiên đã bị vô hiệu hóa, không tuyên bố thu hồi thành công; chính sách thử lại TBD tại OI-002. |
| BR-003 — Thu hồi phiên | Đăng xuất thành công phải ngăn việc sử dụng lại bản sao thông tin xác thực phiên, không chỉ xóa dấu vết trên thiết bị; cách bảo đảm thu hồi và chính sách phiên khác TBD tại OI-002. |
| Data — session/token reference | Kiểu: chuỗi tham chiếu phiên. Bắt buộc: có nếu còn phiên. Kiểm tra: gắn đúng chủ thể; cấu trúc tham chiếu TBD tại OI-002. Ý nghĩa: xác định phiên cần thu hồi; không ghi thông tin xác thực bí mật dạng rõ vào nhật ký. |
| AC-003-01 | Given: phiên đang hợp lệ. When: người dùng đăng xuất thành công rồi dùng lại thông tin xác thực của phiên. Then: thao tác yêu cầu xác thực bị từ chối. |
| AC-003-02 | Given: phiên đã kết thúc. When: người dùng đăng xuất lặp. Then: không gây tác động lỗi đến phiên khác. |

## UC-004: Xem và cập nhật hồ sơ

| Field | Description |
| --- | --- |
| Use Case ID | UC-004 |
| Use Case Name | Xem và cập nhật hồ sơ |
| Module | User |
| Primary Actor | ACT-01–ACT-06 |
| Secondary Actor | Không có |
| Description | Người dùng xem hồ sơ của chính mình và cập nhật thông tin cá nhân/địa chỉ trong phạm vi được phép, không thay đổi quyền qua hồ sơ. |
| Trigger | Người dùng mở hồ sơ của mình. |
| Priority | Medium — đề xuất |
| Frequency | Theo nhu cầu; lưu lượng TBD. |
| Preconditions | Có phiên hợp lệ và tài khoản còn tồn tại. |
| Postconditions | Đọc: trả đúng hồ sơ. Sửa hợp lệ: lưu thay đổi của chính người dùng. Lỗi: không sửa dữ liệu hoặc quyền. |
| Related Use Cases | UC-002, UC-005 |
| Business Rules | BR-001, BR-004 |
| Main flow — 1 | Người dùng yêu cầu hồ sơ hiện tại. |
| Main flow — 2 | Hệ thống kiểm tra phiên và trả hồ sơ theo danh tính đã xác thực. |
| Main flow — 3 | Người dùng chỉnh trường cá nhân/địa chỉ và yêu cầu lưu. |
| Main flow — 4 | Hệ thống kiểm tra quyền sở hữu, tính hợp lệ của dữ liệu và lưu hồ sơ. |
| AF-004-01 | Bước 2; điều kiện: người dùng chỉ xem hồ sơ. Hệ thống kết thúc sau khi trả hồ sơ, không thay đổi dữ liệu. |
| EF-004-01 | Bước 2; điều kiện: thiếu thông tin xác thực, thông tin xác thực sai/hết hạn hoặc không xác định được chủ thể. Hệ thống từ chối truy cập và không trả hồ sơ. |
| EF-004-02 | Bước 2; điều kiện: tài khoản gắn với phiên không còn tồn tại. Hệ thống thông báo không thể cung cấp hồ sơ tương ứng, không trả dữ liệu của tài khoản khác. |
| EF-004-03 | Bước 4; điều kiện: thay đổi gây trùng định danh hoặc yêu cầu sửa quyền qua hồ sơ. Hệ thống từ chối thay đổi; chính sách cho phép đổi email/số điện thoại TBD tại OI-003. |
| BR-001 — Định danh không trùng | Nếu cho phép đổi email/số điện thoại, định danh sau thay đổi vẫn phải duy nhất; điều kiện cho phép đổi TBD tại OI-003. |
| BR-004 — Quyền và sở hữu | Chỉ cho xem/sửa hồ sơ đúng chủ thể đã xác thực; không cho người dùng tự thay quyền thông qua hồ sơ cá nhân. |
| Data — name, date_of_birth | Kiểu: chuỗi, ngày. Bắt buộc: không. Kiểm tra: miền giá trị tên/ngày hợp lệ chi tiết TBD tại OI-003. Ý nghĩa: thông tin cá nhân. |
| Data — address | Kiểu: đối tượng hoặc danh sách địa chỉ; dạng thống nhất TBD tại OI-003. Bắt buộc: không. Kiểm tra: có đường/phố và thành phố khi khai báo; vĩ độ trong [-90, 90], kinh độ trong [-180, 180] nếu cung cấp. Ý nghĩa: địa chỉ cá nhân. |
| Data — user_id | Kiểu: chuỗi định danh. Bắt buộc: đầu ra. Kiểm tra: xác định từ phiên, không dùng ID người khác do người yêu cầu cung cấp để cấp quyền. Ý nghĩa: chủ hồ sơ. |
| AC-004-01 | Given: phiên của A hợp lệ. When: A xem hồ sơ của mình. Then: chỉ trả hồ sơ của A. |
| AC-004-02 | Given: yêu cầu cập nhật hồ sơ chứa thay đổi tự nâng quyền. When: người dùng lưu hồ sơ. Then: trường thay đổi quyền bị từ chối và quyền không thay đổi. |

## UC-005: Quản trị tài khoản người dùng

| Field | Description |
| --- | --- |
| Use Case ID | UC-005 |
| Use Case Name | Quản trị tài khoản người dùng |
| Module | User |
| Primary Actor | ACT-05 |
| Secondary Actor | ACT-07 |
| Description | Quản trị được cấp quyền tạo, điều chỉnh hoặc khóa tài khoản theo chính sách; mọi thay đổi phải được kiểm soát và truy vết, tách biệt với việc cấp quyền nghiệp vụ. |
| Trigger | Quản trị cần cấp hoặc điều chỉnh tài khoản. |
| Priority | High — đề xuất |
| Frequency | Khi có thay đổi nhân sự; lưu lượng TBD. |
| Preconditions | Quản trị đã xác thực và có quyền thao tác tài khoản theo BR-004. |
| Postconditions | Một thay đổi tài khoản được lưu và truy vết; lỗi không cấp quyền hoặc thay đổi dữ liệu ngoài yêu cầu. |
| Related Use Cases | UC-001, UC-006 |
| Business Rules | BR-001, BR-002, BR-004 |
| Main flow — 1 | Quản trị chọn tạo tài khoản và nhập thông tin. |
| Main flow — 2 | Hệ thống kiểm tra quyền, tính duy nhất của định danh và tính hợp lệ của dữ liệu. |
| Main flow — 3 | Hệ thống tạo tài khoản không có quyền nghiệp vụ mặc định, ghi nhận người thao tác. |
| Main flow — 4 | Hệ thống trả kết quả để quản trị thực hiện phân quyền riêng tại UC-006 nếu cần. |
| AF-005-01 | Bước 1; điều kiện: quản trị cần điều chỉnh hoặc khóa tài khoản hiện có. Quản trị tra cứu và chọn tài khoản; hệ thống kiểm tra quyền, dữ liệu thay đổi và điều kiện khóa, lưu thay đổi cùng dấu vết người thao tác. Chính sách khóa, lý do và ảnh hưởng tới phiên TBD tại OI-002/OI-013. |
| EF-005-01 | Bước 2; điều kiện: người thao tác không đủ quyền. Hệ thống từ chối, không tạo hoặc sửa tài khoản. |
| EF-005-02 | Bước 2; điều kiện: email hoặc số điện thoại bị trùng. Hệ thống thông báo định danh không hợp lệ cho thao tác và không tạo bản ghi thứ hai; cách chuẩn hóa và trình bày lỗi nhất quán TBD tại OI-003. |
| BR-001 — Định danh không trùng | Dùng chung ràng buộc duy nhất cho email/số điện thoại giữa đăng ký và quản trị tài khoản. |
| BR-002 — Bảo vệ mật khẩu | Không tiết lộ giá trị băm hoặc mật khẩu hiện có; bảo vệ mật khẩu khi tạo tài khoản. |
| BR-004 — Quản trị có phân quyền | Thay đổi tài khoản và cấp quyền là hai hành vi được kiểm soát riêng; tạo tài khoản không tự cấp quyền quản trị. |
| Data — email, password | Kiểu: chuỗi email, chuỗi bí mật. Bắt buộc: có khi tạo. Kiểm tra: email đúng định dạng/không trùng, mật khẩu tối thiểu 6 ký tự theo chính sách cần thống nhất tại OI-003. Ý nghĩa: thông tin tạo tài khoản. |
| Data — phone, name, date_of_birth | Kiểu: chuỗi, ngày. Bắt buộc: không. Kiểm tra: số điện thoại có giá trị phải duy nhất; chuẩn hóa và quy tắc ngày TBD tại OI-003. Ý nghĩa: hồ sơ tài khoản được quản trị. |
| Data — account_status, reason | Kiểu: trạng thái theo danh mục, chuỗi lý do. Bắt buộc: TBD khi khóa. Kiểm tra: trạng thái hợp lệ, điều kiện chuyển trạng thái và yêu cầu lý do theo chính sách khóa TBD tại OI-013; ảnh hưởng lên phiên theo OI-002. Ý nghĩa: trạng thái tài khoản và căn cứ thay đổi có thể truy vết. |
| AC-005-01 | Given: quản trị hợp lệ và email mới. When: quản trị tạo tài khoản. Then: tài khoản được tạo và không tự có quyền quản trị. |
| AC-005-02 | Given: người dùng thiếu quyền quản trị tài khoản. When: người dùng yêu cầu tạo tài khoản có quyền quản trị. Then: yêu cầu bị từ chối, không tạo tài khoản hoặc cấp quyền. |

## UC-006: Phân quyền người dùng

| Field | Description |
| --- | --- |
| Use Case ID | UC-006 |
| Use Case Name | Phân quyền người dùng |
| Module | User |
| Primary Actor | ACT-05 |
| Secondary Actor | ACT-07 |
| Description | Quản trị cấp hoặc thu hồi quyền công việc cho tài khoản trong phạm vi được phép; thay đổi được truy vết và có thời điểm hiệu lực rõ ràng đối với các phiên. |
| Trigger | Cần cấp hoặc thu hồi quyền công việc. |
| Priority | High — đề xuất |
| Frequency | Khi phân công nhân sự; lưu lượng TBD. |
| Preconditions | Quản trị được phép phân quyền; tài khoản đích tồn tại. |
| Postconditions | Quyền được cập nhật có kiểm soát và truy vết; thời điểm hiệu lực lên phiên hiện có phải được xác định. |
| Related Use Cases | UC-002, UC-005 |
| Business Rules | BR-004 |
| Main flow — 1 | Quản trị chọn tài khoản và bộ quyền đề nghị. |
| Main flow — 2 | Hệ thống kiểm tra quyền của quản trị và từng quyền được phép cấp trong phạm vi quản lý. |
| Main flow — 3 | Hệ thống lưu bộ quyền và lịch sử thay đổi. |
| Main flow — 4 | Hệ thống thông báo kết quả và hiệu lực của quyền trên phiên. |
| AF-006-01 | Bước 1; điều kiện: quản trị thu hồi quyền. Hệ thống giảm bộ quyền, kiểm tra thẩm quyền và ghi lịch sử như bước 2–3; áp dụng hiệu lực lên phiên hiện có theo chính sách TBD tại OI-002 và thông báo theo bước 4, không chỉ ẩn chức năng trên giao diện. |
| EF-006-01 | Bước 2; điều kiện: tự nâng quyền trái thẩm quyền hoặc cấp quyền ngoài phạm vi được phép. Hệ thống từ chối và giữ nguyên quyền. |
| BR-004 — Kiểm tra đầy đủ quyền bắt buộc | Người dùng phải có đầy đủ mọi quyền bắt buộc của nghiệp vụ trong phạm vi được cấp; có quyền khác không bù cho quyền còn thiếu. Ánh xạ vai trò sang quyền và phạm vi chi nhánh TBD tại OI-002/OI-016. |
| Data — user_id | Kiểu: chuỗi định danh. Bắt buộc: có. Kiểm tra: tài khoản tồn tại. Ý nghĩa: người được cấp hoặc thu hồi quyền. |
| Data — bộ quyền | Kiểu: tập hợp quyền nghiệp vụ. Bắt buộc: có. Kiểm tra: chỉ chứa quyền được chấp thuận và nằm trong thẩm quyền cấp của quản trị. Ý nghĩa: quyền đọc/quản trị người dùng, quản lý thực đơn, tạo/xử lý đơn trong Cart, quản lý kho, thanh toán và khuyến mãi; ánh xạ vai trò/phạm vi TBD tại OI-002/OI-016. |
| Data — reason | Kiểu: chuỗi. Bắt buộc: TBD theo chính sách truy vết. Kiểm tra: điều kiện và nội dung lý do theo chính sách cần duyệt tại OI-002/OI-013. Ý nghĩa: căn cứ thay đổi quyền. |
| AC-006-01 | Given: người thao tác có quyền quản trị hợp lệ. When: cấp bộ quyền cho tài khoản. Then: lưu đúng bộ quyền và có dấu vết người thay đổi. |
| AC-006-02 | Given: người dùng thiếu một quyền bắt buộc. When: người dùng thực hiện nghiệp vụ được bảo vệ. Then: thao tác bị từ chối dù có các quyền khác. |
