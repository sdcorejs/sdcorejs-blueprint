# Danh sách sản phẩm

Tìm sản phẩm, mở đúng bản ghi và quay lại danh sách đang xem. Bản desktop dùng bảng để so sánh nhiều dòng. Bản mobile dùng thẻ và bộ lọc từ đáy để thao tác bằng một tay.

## Quy tắc chuyển đổi

| Mã | Thành phần | Desktop | Mobile | Điều cần giữ | Cách kiểm tra |
| --- | --- | --- | --- | --- | --- |
| record | Bản ghi | Bảng có cột mã, tên và trạng thái. | Mỗi sản phẩm là một thẻ. Dòng đầu là tên, bên dưới là mã và trạng thái. | Cùng ID, tên, mã và trạng thái bằng chữ. | Đối chiếu SP-003 trên hai màn, kể cả khi không phân biệt được màu. |
| open | Mở chi tiết | Mở liên kết mã ở cột đầu. | Chạm vào thẻ để mở chi tiết. | Cùng ID. Khi quay lại, khôi phục truy vấn, trang và focus vào bản ghi nếu còn trong kết quả. | Mở SP-003, chuyển giao diện rồi quay lại bằng nút mũi tên. Kiểm tra vị trí focus. |
| filter | Tìm và lọc | Tìm theo mã hoặc tên và chọn trạng thái ngay trên thanh công cụ. | Tìm trực tiếp. Nút Bộ lọc mở bảng từ đáy. Áp dụng để xác nhận, Hủy để bỏ lựa chọn tạm. | Cùng truy vấn đã áp dụng. Thay đổi tiêu chí tìm kiếm đưa về trang đầu. | Tìm “chuột”, chọn Ngừng hoạt động rồi Hủy. Sau đó thử Áp dụng và đối chiếu hai màn. |
| sort | Sắp xếp | Bấm tiêu đề cột để đổi chiều sắp xếp. | Chọn trường và chiều trong Bộ lọc rồi nhấn Áp dụng. | Giữ thứ tự và trang khi đổi giao diện. | Sắp xếp tên giảm dần rồi đối chiếu mã đầu tiên. |
| create | Tạo mới | Đặt hành động chính ngoài cùng bên phải của header. | Đặt nút ở đáy, phía trên vùng an toàn, chừa chỗ để cuộn tới bản ghi cuối. | Cùng quyền tạo. Máy chủ kiểm tra lại quyền khi ghi. | Chuyển sang Chỉ xem. Cả hai màn đều ẩn Tạo mới. |
| page | Phân trang | Chuyển trang ở chân bảng. | Nút Trước và Sau dưới danh sách, có vùng chạm riêng. | Cùng tập kết quả, số trang và giới hạn điều hướng. | Sang trang 2 rồi đổi giao diện. Tìm từ khóa mới và kiểm tra về trang 1. |

## Trạng thái

- Khi tải, giữ chỗ cho dữ liệu và báo đang tải. Nếu lỗi, cho thử lại với cùng truy vấn.
- Khi không có kết quả, cho xóa tiêu chí lọc. Chỉ xem vẫn cho phép tìm và mở chi tiết.
- Khi đổi giao diện, dùng lại truy vấn đã áp dụng, bỏ thay đổi chưa xác nhận trong bộ lọc. Giữ bản nháp tạo mới trong phiên.
- Hai khung minh họa dùng chung dữ liệu trong bộ nhớ. Tải lại trang sẽ khôi phục dữ liệu mẫu.

## Vai trò giao diện

Các tên dưới đây là khóa tra trong bảng của từng thư viện. Vai trò liên kết do framework cung cấp.

| Mã | Desktop | Mobile |
| --- | --- | --- |
| record | table | card |
| open | link | link |
| filter | input + select | input + sheet + select |
| sort | table | select |
| create | button | button |
| page | pagination | button |

## Phạm vi

Bản đề xuất để review UX trên hai giao diện riêng. Cách chọn giao diện trên thiết bị thật do ứng dụng quyết định. Ví dụ chỉ minh họa phần hiển thị và mở bản ghi. Dữ liệu, kiểu ứng dụng, quyền, truy vấn và bố cục chi tiết thuộc consumer.

Xem [cách ghép các lớp](../README.md) và [triển khai list trên Core Angular](../../angular/ui-patterns.md#list--bố-cục-chuẩn). Hợp đồng API và mã consumer hiện có vẫn do các tài liệu tương ứng quản lý.
