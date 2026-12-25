# NestJS Blueprint

## Bắt đầu từ một đơn hàng

Có hai đường đi qua cùng backend. Với Product, tạo từ Angular ở `/alpha/product/create`, mở và đổi tên trên Next.js ở `/mdm/product/<id>` rồi xóa mềm về danh sách. Với Sales, lập và duyệt từ hai tài khoản ở `/sales/order`. Cả hai dùng chung MDM và tồn kho PostgreSQL. Giá niêm yết có sẵn trong dữ liệu Sales. SKU vừa tạo từ form chỉ có tên sẽ cần quy trình niêm yết giá trước khi bán.

Một người lập đơn trên Next.js. Một người khác mở đơn bằng Angular. Cả hai thấy cùng phiên bản và tồn kho qua NestJS. Mở lại sau khi mất phản hồi phải cho biết thao tác đã ghi hay chưa. Mẫu tập trung vào ranh giới backend có thể kiểm chứng bằng PostgreSQL.

| Khi cần | Tài liệu |
| --- | --- |
| Ghép ứng dụng, cấu hình Core và chọn ranh giới | [Kiến trúc](architecture.md) |
| Bảo vệ request và tách tenant | [Phiên và quyền](identity.md) |
| Thêm endpoint, kiểm DTO và mã lỗi | [Hợp đồng HTTP](http.md) |
| Thay đổi dữ liệu, tra giá và giữ kho | [PostgreSQL](persistence.md) |
| Lập, gửi, duyệt và gửi lại | [Giao dịch Sales](sales.md) |
| Nâng schema và tổ chức entity, mapper, repository | [Dữ liệu Product](product-data.md) |
| Tạo, đọc, sửa, xóa từ hai giao diện | [Product](product.md) |
| Cấu hình theo môi trường, kiểm tra sức khỏe, gửi sự kiện duyệt và thử lại | [Tích hợp và worker](operations.md) |
| Cưỡng chế hướng phụ thuộc và phạm vi cấu hình | [ESLint](conventions/eslint.md) |
| Vận hành và kiểm chứng từ trình duyệt | [Kiểm thử](testing.md) |
| Chuyển ứng dụng hiện hữu và diễn tập quay lui | [Hướng dẫn nâng cấp](migration.md) |

## Kết nối Core với dự án

Mẫu dùng `@sdcorejs/nestjs@1.4.1` với TypeORM và PostgreSQL. Bắt đầu từ [host](architecture.md#ghép-host), rồi lần theo [phiên](identity.md), [repository](product-data.md) và [lệnh ghi](product.md). Đối chiếu [manifest](../validation/nestjs-consumer/package.json) và lockfile. Giữ đúng ba peer TypeORM, platform-express và BullMQ theo [hướng dẫn nâng cấp](https://github.com/sdcorejs/sdcorejs-nestjs/blob/v1.4.1/docs/migration-1.4.md). Kiểm tra `npm ls @sdcorejs/nestjs typeorm @nestjs/platform-express bullmq` sau khi cài. Một ứng dụng chỉ dùng một bản TypeORM cho entity, decorator và DI.

Product minh họa quy trình xác minh quyền, ghi có điều kiện theo tenant và phiên bản, rồi lưu audit cùng giao dịch. Sales dùng chung phiên và giữ cách khóa theo từng lệnh nghiệp vụ. Nếu dự án dùng `BaseService`, chỉ bật `requireCanUpdate` sau khi mapper phía server tính quyền trên bản ghi đã khóa. Đối chiếu lại các cột `updatedAt`, `updatedBy`, `expiresAt` và cờ `can…` khi nâng từ phiên bản cũ.

## Chọn mức độ tách

Mặc định dùng một ứng dụng Nest với module theo nghiệp vụ (modular monolith). Khi Sales và Inventory cần cùng cam kết một thay đổi, dùng chung giao dịch PostgreSQL giúp tránh trạng thái đơn đã duyệt nhưng kho chưa giữ. Tách service độc lập khi có yêu cầu triển khai, cô lập lỗi hoặc tải riêng đủ lớn để chấp nhận đồng bộ bất đồng bộ. Khi đó phải định nghĩa trạng thái chờ, giới hạn thời gian và cách bù trừ.

API CRUD nhỏ có thể bắt đầu với controller, service và truy vấn theo tenant. Thêm store riêng khi có nhiều truy vấn, nhiều nguồn dữ liệu hoặc cần kiểm soát khóa. Với hệ thống cũ, giữ URL và hợp đồng, chuyển từng luồng có test đối chiếu trước. Không yêu cầu thay ORM chỉ để giống mẫu.

## Quy tắc chung

- Chọn Simple, Standard hoặc Complex theo độ phức tạp của từng feature. Bắt đầu từ [cây thư mục](architecture.md#quy-ước-module-và-feature).
- Host ghép module, cấu hình, xác thực và giám sát. Mỗi module công bố phần nghiệp vụ mà bên gọi cần.
- MUST lấy danh tính và tenant từ nguồn đã xác thực. Kiểm tra quyền tới từng bản ghi và từng hành động.
- MUST kiểm tra DTO ở biên HTTP, giá trị nghiệp vụ ở service và tính toàn vẹn trong database.
- Một lệnh thay đổi đơn có một chủ giao dịch. Ghi trạng thái, số lượng và audit cùng lúc.
- SHOULD kiểm thử HTTP với đúng loại database trước khi kết luận về tranh chấp. MAY dùng fixture riêng cho danh tính.

## AI review và áp dụng

Dùng [mẫu AGENTS.md](AGENTS.template.md) cho ứng dụng mới hoặc ghép phần cần thiết vào hướng dẫn đang có. Đổi `docs/blueprint/` theo vị trí bản Blueprint đã chọn và ghi lại tag hoặc commit. Không ghi đè hướng dẫn của dự án.

Đọc hướng dẫn của dự án. Xác định phiên bản Nest, Core, ORM và engine thực tế. Lần theo một lệnh từ controller tới câu ghi cuối cùng. Khi review, giữ nguyên source, dẫn file và dòng, hậu quả, cách tái hiện và mục Blueprint. Khi triển khai, giữ tương thích endpoint, migration và dữ liệu đang có. Không mang tài khoản kiểm thử vào ứng dụng thật.

## Kiểm chứng

[Bộ kiểm chứng NestJS](../validation/nestjs-consumer/README.md) trích code từ Markdown, biên dịch strict và mở cổng HTTP trên loopback với PostgreSQL tạm. [Luồng trình duyệt](testing.md#hai-giao-diện) dùng Next.js App Router và Angular với cùng backend.

Bộ tích hợp chạy Product, Sales và phiên trên NestJS. Kiểm thử chuyển phát dùng HTTP loopback riêng. Catalog công khai và bộ SQLite vẫn kiểm riêng. Chưa kết nối IdP, dịch vụ thông báo thực hoặc hạ tầng nhiều máy.

## Nghiệm thu

- [ ] Xác định chủ dữ liệu, ranh giới giao dịch và hợp đồng công khai.
- [ ] Tách phần đã chạy với Core và PostgreSQL khỏi phương án mở rộng.
- [ ] Đối chiếu consumer, phiên bản và dữ liệu trước khi áp dụng.
