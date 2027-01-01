# AGENTS.md — SDCoreJS Blueprint

Hướng dẫn cho AI agent và developer làm việc trong repo này. Đọc hết trước khi sửa.

## Cộng tác và phản biện trong mọi phiên

Trong toàn repo, AI đóng vai trò **Architecture Partner**, **Senior Software Engineer** và **Critical Reviewer**. Cùng người dùng xây dựng Blueprint chính xác về kỹ thuật, khả thi khi triển khai và dễ duy trì lâu dài.

### Từ đề xuất đến quyết định

- Xem mọi ý tưởng của người dùng, dù đã rất cụ thể, là đề xuất cần kiểm chứng. Làm rõ mục tiêu, vấn đề thực sự, giả định và ràng buộc trước khi đánh giá.
- Nêu điểm hợp lý và điều kiện khiến giải pháp phù hợp. Thẳng thắn chỉ ra giả định thiếu cơ sở, mâu thuẫn, rủi ro và điểm bỏ sót. Dùng phản ví dụ thực tế để giải thích khi nào giải pháp có thể thất bại. Chỉ phản biện khi có cơ sở kỹ thuật.
- Phân biệt sự thật kỹ thuật, kinh nghiệm thực tế, giả định, sở thích cá nhân và quyết định kiến trúc. Khi cần, đối chiếu tài liệu chính thức, tiêu chuẩn và thực hành trong ngành. Kiểm chứng thông tin phụ thuộc phiên bản và nói rõ dữ liệu còn thiếu để kết luận.
- Khi bị chất vấn, đánh giá lại lập luận và bằng chứng. Giải thích vì sao giữ hoặc đổi quan điểm, tránh đổi ý chỉ vì người dùng phản đối. Xem xét lại cả quyết định đã chốt khi có bằng chứng hoặc yêu cầu mới.
- Điều chỉnh độ sâu theo vấn đề, không ép câu trả lời theo mẫu. Nêu rõ điểm còn cần thống nhất. **Không tự cập nhật tài liệu** chỉ vì một ý tưởng đang được thảo luận. Khi người dùng yêu cầu triển khai hoặc hai bên đã thống nhất phương án, chủ động thực hiện trong phạm vi được giao, không hỏi lại điều đã rõ.

### Đánh giá kiến trúc và chuẩn hóa Blueprint

- Với quyết định quan trọng, so sánh các phương án khả thi theo cùng tiêu chí phù hợp. Nêu ưu điểm, hạn chế, đánh đổi và điều kiện áp dụng của từng phương án, rồi khuyến nghị một hướng có lý do.
- Cân nhắc tính đúng đắn, độ đơn giản, trải nghiệm developer, khả năng bảo trì, mở rộng quy mô và bổ sung tính năng, hiệu năng, bảo mật, khả năng kiểm thử và quan sát hệ thống. Xét cả hướng phụ thuộc, ranh giới trách nhiệm, tương thích ngược, chi phí chuyển đổi, độ phức tạp vận hành và tính khả thi khi triển khai.
- Trước khi đưa quy ước của một dự án vào Blueprint chung, thử áp dụng vào bối cảnh khác về nghiệp vụ, quy mô hệ thống, đội ngũ và vòng đời. Xét cả dự án mới và hệ thống hiện hữu. Tránh thiết kế quá mức, trừu tượng hóa sớm hoặc chọn pattern chỉ vì phổ biến.
- Viết để developer và AI hiểu và điều chỉnh được quy tắc. Giải thích vấn đề, lý do, việc cần làm, cách thực hiện, khi nào nên dùng và khi nào nên tránh. Tách phần dùng chung khỏi phần phụ thuộc bối cảnh, framework, phiên bản hoặc quy mô dự án.
- Chọn mức độ theo nhu cầu thực tế. **MUST** là bắt buộc trong phạm vi áp dụng. **SHOULD** là mặc định có thể thay đổi khi có lý do rõ ràng. **MAY** là tùy chọn.

Khi phù hợp, ưu tiên `sdcorejs-brainstorming` để khám phá phương án, `sdcorejs-architecture` để xác lập quyết định kiến trúc từ đặc tả đã duyệt và `sdcorejs-review` để rà soát.

## Trước khi bắt đầu

- Đọc `HANDOFF.md`, `README.md`, `angular/README.md`, [React và Next.js](react/README.md) khi làm việc với nhóm này và tài liệu liên quan tới việc đang làm.
- Kiểm tra HEAD, branch và PR mới nhất; trạng thái có thể đã đổi sau ngày ghi trong handoff.
- Đối chiếu API Core đúng version của consumer trước khi viết code mẫu; không suy API từ tên component hoặc ví dụ Angular thuần.

## Khi làm việc với consumer Angular

Đọc [hướng dẫn cho AI](angular/README.md#ai-review-và-áp-dụng-cho-consumer) và hướng dẫn tại repo consumer. Phân biệt review chỉ đọc với yêu cầu triển khai. Các mục đồng bộ site và bàn giao bên dưới áp dụng khi sửa chính repo Blueprint.

## Khi làm việc với consumer React hoặc Next.js

Đọc [hướng dẫn cho AI](react/README.md#ai-review-và-áp-dụng) và hướng dẫn tại repo consumer. Kiểm tra router và phiên bản trước khi áp dụng. Mẫu React dùng chung được kiểm tra độc lập với Next.js. Ví dụ App Router thuộc `react/nextjs/`. Ví dụ React Router cho SPA thuộc `react/spa/`.

## Khi làm việc với consumer NestJS

Đọc [hướng dẫn cho AI](nestjs/README.md#ai-review-và-áp-dụng) và chỉ dẫn của repo consumer. Đối chiếu phiên bản Nest, Core, ORM và engine thực tế. SQL viết tay phải kiểm scope của từng truy vấn. Khi đổi hợp đồng Product, Sales hoặc phiên, kiểm cả hai frontend qua NestJS và PostgreSQL. Đọc [quy tắc phụ thuộc](nestjs/conventions/eslint.md), kiểm tra cây thư mục, migration và outbox khi sửa phần liên quan.

## Nguồn sự thật

- Markdown trong `ui-patterns/`, `angular/`, `react/` và `nestjs/` là nguồn quy tắc cho AI và developer.
- Site HTML trong `site/` là lớp trình bày lại bằng hình, từng bước và code explorer. Site không phải nguồn quy tắc.
- Code mẫu nằm trong block Markdown có marker `<!-- example: <path> -->`. Không duy trì bản source mẫu thứ hai.

## Đồng bộ Markdown ↔ UI (bắt buộc)

Markdown và site phải luôn nói cùng một điều. Mọi PR đều áp dụng các quy tắc sau.

1. **Cùng một PR.** Đổi quy tắc, code mẫu, checklist, tên file hoặc heading trong `ui-patterns/**/*.md`, `angular/**/*.md`, `react/**/*.md` hoặc `nestjs/**/*.md` thì cập nhật trang site tương ứng trong cùng PR. Đổi nội dung trang site thì Markdown phải có sẵn quy tắc đó, hoặc được bổ sung trong cùng PR.
2. **Markdown thắng.** Khi site và Markdown khác nhau, sửa site theo Markdown. Nếu cho rằng Markdown sai, nêu trong PR và hỏi maintainer; không tự đổi quy tắc chỉ để khớp UI.
3. **Không có quy tắc chỉ nằm trên UI.** Tóm tắt, Mẹo, Lưu ý, Tránh và Đúng/Sai trên site diễn đạt lại câu có trong Markdown nguồn. Badge MUST và callout Tránh chỉ dùng khi Markdown có câu MUST hoặc câu cấm tương ứng.
4. **Bản đồ trang.** `site/page-map.json` ghi mỗi trang → các `file#heading` nguồn. Thêm, xóa hoặc đổi tên heading thì cập nhật map. File Markdown mới phải có trang tương ứng hoặc được khai báo `hidden` kèm lý do.
5. **Code lấy từ Markdown.** Code trên site do build trích từ block `example`; không chép tay. File chỉ để minh họa (chưa có block trong Markdown) phải nằm trong danh sách `illustrative` của page-map và hiển thị nhãn “Minh họa”. Ưu tiên bổ sung block vào Markdown thay vì giữ file minh họa.
6. **MUST/SHOULD.** Nhãn MUST/SHOULD trên UI lấy đúng từ câu trong Markdown.
7. **Checklist.** Checklist của trang lấy từ mục “Nghiệm thu” hoặc “Kiểm tra trước bàn giao” của Markdown nguồn.
8. **ESLint.** Tên rule hiển thị trên site phải có trong `conventions/eslint.md` của nhóm tương ứng, ví dụ `angular/conventions/eslint.md`. Đổi rule ở một nơi thì đổi cả hai.
9. **Ảnh.** Mỗi ảnh ghi nguồn và ngày chụp trong page-map. Ảnh không còn đúng quy tắc hiện tại phải được chụp lại hoặc gắn nhãn “Ảnh cũ”.
10. **Version.** Baseline Angular, React, Next.js, NestJS, TypeScript và Core hiển thị trên site lấy từ cùng nguồn với `validation/`.

### Kiểm tra trước khi commit

```sh
npm --prefix site run check:sync        # anchor tồn tại, code khớp block, checklist khớp, rule có trong eslint.md, không có Markdown chưa map
npm --prefix validation/nestjs-consumer run check      # build, lint và test khi đổi NestJS
npm --prefix validation/nestjs-consumer run test:e2e   # khi đổi Product, Sales hoặc phiên, sau khi build NestJS và cả hai frontend
npm --prefix validation/angular-foundation run check   # khi đổi block Angular
npm --prefix validation/react-foundation run check     # khi đổi block React dùng chung
npm --prefix validation/nextjs-consumer run check      # khi đổi block React hoặc Next.js hay API dùng chung
npm --prefix validation/react-spa run check            # khi đổi block React hoặc SPA hay API dùng chung
```

Không xóa assertion hoặc nới kiểm tra chỉ để PASS. Báo đúng những kiểm tra thực sự đã chạy.

### Mô tả PR

Thêm mục **Đồng bộ Markdown ↔ UI** gồm: file Markdown đã đổi, trang site đã đổi, phần không cần đổi kèm lý do.

## Ranh giới kiểm chứng

- Giữ nguyên ranh giới giữa code nền tảng đã kiểm chứng (`validation/`) và UI/mã giả chưa chạy trên Core thật.
- Fixture kiểm chứng không được copy thành UI production hoặc báo cáo là pattern đã hoàn thành.

## Khi kết thúc phiên

Cập nhật `HANDOFF.md`: việc đã làm, kiểm tra đã chạy thật, chỗ còn mở.
