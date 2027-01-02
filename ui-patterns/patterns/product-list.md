# Danh sách sản phẩm

Tìm sản phẩm, mở đúng bản ghi và quay lại danh sách đang xem. Bản desktop dùng bảng để so sánh nhiều dòng. Bản mobile dùng thẻ để đọc từng sản phẩm và bảng từ đáy để chọn tiêu chí hoặc thao tác.

## Chọn giao diện

- MUST NOT chọn theo tên thiết bị hoặc user agent. SHOULD chọn theo bề rộng khả dụng của vùng danh sách. MAY dùng bề rộng viewport khi danh sách chiếm toàn màn.
- MUST chỉ dựng một giao diện tại một thời điểm. Hai giao diện đọc chung truy vấn đã áp dụng.
- SHOULD dùng bảng khi các trường ưu tiên 1 và 2 hiển thị đủ mà không cuộn ngang. Nếu không đủ, dùng thẻ. Ứng dụng chốt ngưỡng bằng cách đo nội dung thật.
- MUST giữ truy vấn, bản ghi đang xem, lựa chọn nhiều và tiêu chí chưa áp dụng khi xoay máy hoặc đổi bề rộng.
- SHOULD giữ bảng rút gọn trên màn hẹp khi tác vụ chính là so sánh số liệu giữa các dòng.

## Tham số của màn

Phần riêng của Danh sách sản phẩm. Các quy tắc bên dưới tham chiếu những giá trị này.

| Mã | Tham số | Giá trị |
| --- | --- | --- |
| identity | Định danh, ưu tiên 1 | Tên và mã |
| status | Trạng thái, ưu tiên 1 | Trạng thái bằng chữ |
| decision | Hỗ trợ quyết định, ưu tiên 2 | Tối đa hai trường. Sản phẩm trong mẫu chưa có |
| detail | Chỉ ở chi tiết, ưu tiên 3 | Các trường còn lại, gồm phiên bản |
| order | Sắp xếp mặc định | Mã A→Z |
| size | Cỡ trang | Một giá trị cho cả hai giao diện |
| task | Tác vụ chính | Tìm và mở sản phẩm |

## Quy tắc chuyển đổi

| Mã | Thành phần | Desktop | Mobile | Điều cần giữ | Cách kiểm tra |
| --- | --- | --- | --- | --- | --- |
| record | Bản ghi | MUST có cột cho trường ưu tiên 1 và 2. | MUST hiện trường ưu tiên 1, tên ở dòng đầu. Trường ưu tiên 2 có nhãn. Tên dài xuống dòng, không cắt phần phân biệt hai bản ghi. | Cùng ID, giá trị và trạng thái bằng chữ. Trường bị lược phải xem được ở chi tiết. | Đối chiếu hai sản phẩm UltraWide trên hai màn. Phân biệt được màu đen và màu trắng trước khi mở, kể cả ở 320 px. |
| open | Mở chi tiết | MUST là liên kết trên mã ở cột dữ liệu đầu tiên. | MUST có đúng một liên kết mở chi tiết, vùng chạm phủ phần nội dung thẻ. Thao tác phụ nằm ngoài liên kết. | Cùng địa chỉ. Thiếu quyền xem chi tiết thì nội dung không có liên kết. Quay lại khôi phục truy vấn, trang, vị trí cuộn và focus. Bản ghi không còn trong trang thì focus vào tổng số. | Mở SP-003, chuyển giao diện rồi quay lại bằng nút mũi tên. Trên ứng dụng thật, thử thêm Back của hệ thống. |
| filter | Tìm và lọc | Tìm và chọn trạng thái ngay trên thanh công cụ. | Tìm trực tiếp. Nút Bộ lọc mở bảng từ đáy có Xóa lựa chọn, Hủy và Áp dụng. Escape và Back có tác dụng như Hủy. MAY báo trước số kết quả trên nút Áp dụng. | MUST chờ gõ xong dấu và bỏ kết quả về muộn. SHOULD tìm không phân biệt dấu. Chỉ về trang đầu khi tiêu chí thực sự đổi. | Mẫu đang tìm “chuot” không dấu. Chọn Ngừng hoạt động rồi Hủy. Sau đó thử Áp dụng và đối chiếu hai màn. |
| summary | Tiêu chí đang dùng | Hiện tổng số dưới tiêu đề. Ô tìm, bộ lọc và tiêu đề cột cho thấy giá trị đang dùng. | MUST hiện tổng số và từng bộ lọc đang áp dụng ngoài bảng lọc, mỗi bộ lọc bỏ được bằng một chạm. Số trên nút Bộ lọc không tính sắp xếp. | Cùng tập tiêu chí. Xóa từ khóa và bộ lọc không đổi sắp xếp. MUST báo tổng số mới cho trình đọc màn hình. | Mẫu đang lọc Ngừng hoạt động và sắp xếp theo tên. Nút Bộ lọc ghi 1. Chạm nhãn Ngừng hoạt động để bỏ lọc. |
| sort | Sắp xếp | Bấm tiêu đề cột để đổi chiều sắp xếp. | SHOULD có nút riêng hiện thứ tự đang dùng. Mỗi lựa chọn gồm trường và chiều, chọn là áp dụng. | Giữ thứ tự và trang khi đổi giao diện. Đổi sắp xếp đưa về trang đầu. MUST có khóa phụ để thứ tự ổn định giữa các trang. | Sắp xếp Tên Z→A rồi đối chiếu mã đầu tiên trên hai màn. |
| create | Tạo mới | Đặt hành động chính ngoài cùng bên phải của header. | SHOULD đặt ngoài cùng bên phải của header, giữ nhãn chữ. MAY đặt ở đáy, phía trên vùng an toàn, khi tạo mới là tác vụ chính của màn. | Cùng quyền tạo. Máy chủ kiểm tra lại quyền khi ghi. | Chuyển sang Chỉ xem. Cả hai màn đều ẩn Tạo mới và không để lại vùng trống. |
| action | Thao tác trên bản ghi | Thao tác dòng nằm trên dòng. Ô chọn mở thanh thao tác hàng loạt phía trên bảng. | MUST có đường tới mọi thao tác được phép trên desktop. Một nút trên thẻ mở bảng thao tác từ đáy. Chọn nhiều là chế độ riêng, có thanh thao tác ở đáy và nút Thoát. | Cùng quyền, điều kiện và bước xác nhận. MUST NOT dùng vuốt hoặc nhấn giữ làm cách duy nhất. Lựa chọn theo ID, giữ qua các trang, bỏ khi đổi tiêu chí. | Mẫu đã chọn hai sản phẩm. Chuyển giao diện, sang trang 2 rồi quay lại. Nhấn Ngừng hoạt động và kiểm tra bước xác nhận. |
| page | Phân trang | Chuyển trang ở chân bảng. | Nút Trước và Sau dưới danh sách, có vùng chạm riêng. MAY dùng Tải thêm nếu quay lại khôi phục được đủ số dòng đã tải. | Cùng cỡ trang, tập kết quả và giới hạn điều hướng. Chỉ còn một trang thì ẩn nút. Đổi trang đưa focus về bản ghi đầu. Trang vượt giới hạn thì về trang cuối còn dữ liệu. | Sang trang 2 rồi đổi giao diện. Tìm “chuot”, hai nút chuyển trang biến mất. |

## Trạng thái

- Tải lần đầu thì giữ chỗ cho dữ liệu và báo đang tải. Tải lại hoặc đổi trang thì giữ kết quả cũ và báo đang cập nhật.
- Lỗi lần đầu thì cho thử lại với cùng truy vấn. Lỗi khi đổi trang thì giữ trang đang xem và cho thử lại tại chỗ.
- MUST phân biệt chưa có dữ liệu với không có kết quả. Chưa có dữ liệu thì gợi ý Tạo mới nếu có quyền. Không có kết quả thì cho xóa từ khóa và bộ lọc.
- Chỉ xem vẫn cho phép tìm. Mở chi tiết theo quyền xem chi tiết.
- Giữ bản nháp tạo mới trong phiên khi đổi giao diện.

## Vai trò giao diện

Các tên dưới đây là khóa tra trong bảng của từng thư viện. Vai trò liên kết do framework cung cấp.

| Mã | Desktop | Mobile |
| --- | --- | --- |
| record | table | card |
| open | link | link |
| filter | input + select | input + button + sheet + select |
| summary | input + select | button |
| sort | table | button + sheet |
| create | button | button |
| action | button + checkbox | button + sheet + checkbox |
| page | pagination | button |

## Yêu cầu của vai trò

Yêu cầu về hành vi, không phụ thuộc thư viện. Component được chọn phải đáp ứng đủ, hoặc ứng dụng tự bổ sung phần thiếu.

| Mã | Yêu cầu |
| --- | --- |
| sheet | MUST chặn thao tác phía sau, nhận focus khi mở và trả focus về nút mở. Đóng được bằng nút, Escape và Back. Nội dung dài cuộn bên trong, nút xác nhận luôn nhìn thấy. |
| card | MUST nằm trong danh sách có ngữ nghĩa, mỗi bản ghi là một mục. |
| link | MUST có địa chỉ thật để mở ở tab mới. |
| button | SHOULD có vùng chạm từ 44 x 44 px trên mobile. Nút chỉ có biểu tượng phải có tên đọc được, kèm tên bản ghi khi nằm trên thẻ hoặc dòng. |

## Phạm vi

Bản đề xuất để review UX trên hai giao diện riêng. Ví dụ thư viện chỉ minh họa phần hiển thị và mở bản ghi. Dữ liệu, kiểu ứng dụng, quyền, truy vấn và bố cục chi tiết thuộc consumer.

Hai khung minh họa dùng chung dữ liệu trong bộ nhớ. Tải lại trang sẽ khôi phục dữ liệu mẫu. Nhân bản và Ngừng hoạt động trong mẫu là thao tác giả định để thử quy tắc. Mẫu không mô phỏng Back của hệ thống và chưa có trường ưu tiên 2.

Xem [cách ghép các lớp](../README.md) và [triển khai list trên Core Angular](../../angular/ui-patterns.md#list--bố-cục-chuẩn). Hợp đồng API và mã consumer hiện có vẫn do các tài liệu tương ứng quản lý.
