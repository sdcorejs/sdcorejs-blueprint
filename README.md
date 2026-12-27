# Core 22.3.16 · Kiểm tra riêng 10 ca rời trang Product

[Ảnh và DOM từng bước](gallery.md) · [Kết quả 40 lượt](checks.json) · [Checksum](SHA256SUMS.txt) · [Lượt thử gốc trên Blueprint #24](https://github.com/sdcorejs/sdcorejs-blueprint/issues/24#issuecomment-8123179424)

**40/40 lượt đạt** khi chọn đúng hộp thoại trong trang bằng role, tên và Enter. Chưa tái hiện mất nháp hoặc sai lịch sử sau khi người dùng chọn. Kết quả của bộ gốc vẫn là [79 đạt, 10 trượt ở host mặc định](https://github.com/sdcorejs/sdcorejs-blueprint/blob/9e7bbb16f26a3d30c07c3ce502bc102893ab7c14/logs/default-adapted.txt) và [79 đạt, 10 trượt ở host có initializer](https://github.com/sdcorejs/sdcorejs-blueprint/blob/9e7bbb16f26a3d30c07c3ce502bc102893ab7c14/logs/initializer-adapted.txt). Các lần kiểm này dùng hai bản đã áp dụng [patch search thử](https://github.com/sdcorejs/sdcorejs-blueprint/blob/9e7bbb16f26a3d30c07c3ce502bc102893ab7c14/candidate-only.patch). Mã Product chưa chuyển API vẫn gặp [lỗi biên dịch](https://github.com/sdcorejs/sdcorejs-blueprint/blob/9e7bbb16f26a3d30c07c3ce502bc102893ab7c14/compatibility.json).

| Host | Desktop 1280×720 | Pixel 7 mô phỏng 412×839 | Log cục bộ và mã kiểm |
|---|---|---|---|
| Mặc định | 10/10 | 10/10 | [Log](default/run.txt) · [Ca kiểm](default/default.spec.ts.txt) · [Cấu hình](default/default.config.cjs.txt) |
| Có initializer | 10/10 | 10/10 | [Log](initializer/run.txt) · [Ca kiểm](initializer/initializer.spec.ts.txt) · [Cấu hình](initializer/initializer.config.cjs.txt) |

Ngày 27/12/2026, Windows 11 x64, Node 24.19.0, npm 11.20.0, Playwright 1.63.0, Chromium 153.0.8010.12, Angular 22.3.4. [Tarball Core do chủ kho cung cấp](https://github.com/sdcorejs/sdcorejs-angular/issues/239#issuecomment-8114597162) ở [nguồn 814a2337](https://github.com/sdcorejs/sdcorejs-angular/commit/814a2337e3ddf4a030b4c97132e58be5e1b3234d). Dùng nguyên dist của [lần thử](https://github.com/sdcorejs/sdcorejs-blueprint/blob/9e7bbb16f26a3d30c07c3ce502bc102893ab7c14/README.md) trên Blueprint [fb4acb5](https://github.com/sdcorejs/sdcorejs-blueprint/commit/fb4acb5f0fda9b73e03186b7992714c802ee1880). Trình duyệt nhận đúng SHA-256 main trong từng ca. [Fixture Product](https://github.com/sdcorejs/sdcorejs-blueprint/blob/fb4acb5f0fda9b73e03186b7992714c802ee1880/validation/angular-consumer/src/modules/mdm/e2e/fixtures/api.fixture.ts) mô phỏng API. Chưa thử thiết bị vật lý, trình đọc màn hình hoặc dịch vụ thật ở lượt chẩn đoán này. Đây là kiểm tra cục bộ độc lập. Chưa chạy CI cho gói này.

## Cách đọc

Dựa trên [năm ca gốc × hai form](https://github.com/sdcorejs/sdcorejs-blueprint/blob/fb4acb5f0fda9b73e03186b7992714c802ee1880/validation/angular-consumer/src/modules/mdm/features/product/e2e/specs/unsaved-changes.e2e-spec.ts#L31-L139). Bản chẩn đoán thay thao tác chờ và trả lời native confirm bằng chọn nút trong hộp thoại có tên “Rời đi khi chưa lưu?”. Đếm sự kiện dialog của trình duyệt và kiểm tra số request ghi. Giữ điều kiện URL, giá trị form, điều hướng thử lại, kiểm tra sau lỗi lưu và đồng hồ của các ca gốc. 0 lần thử lại. Bộ gốc chỉ chạy nhóm này trên desktop. Mở rộng thêm mỗi ca trên Pixel 7 mô phỏng trong lượt chẩn đoán.

- Khi bấm Back/Forward, trình duyệt có thể đã hiện URL đích trong lúc hộp thoại chờ. “Ở lại” đưa URL về editor, giữ nháp. Sau “Bỏ thay đổi”, đi ngược lại lịch sử mở form sạch. Xem [Back khi tạo](default/desktop/create/back/steps.json) và [Forward khi sửa](initializer/pixel7/update/forward/steps.json).
- Khi chuyển module, hủy giữ nháp Alpha. Xác nhận mới chuyển sang Beta. Form Beta có thể tự cảnh báo và giữ nháp của Beta. Sau khi lưu lỗi, chọn ở lại vẫn bảo vệ nháp và còn chặn beforeunload. Chỉ ghi đúng một lần cho thao tác lưu lỗi. Ngoài ca lưu lỗi, không có request ghi.
- Các ca đóng tab và reload của [bộ gốc](https://github.com/sdcorejs/sdcorejs-blueprint/blob/fb4acb5f0fda9b73e03186b7992714c802ee1880/validation/angular-consumer/src/modules/mdm/features/product/e2e/specs/unsaved-changes.e2e-spec.ts#L141-L183) vẫn dùng beforeunload của trình duyệt. Chúng nằm ngoài 40 lượt trên.

## Tái hiện

Dùng [hướng dẫn, nguồn và lock ứng viên](https://github.com/sdcorejs/sdcorejs-blueprint/blob/9e7bbb16f26a3d30c07c3ce502bc102893ab7c14/rerun.md) cho hai bản sao tên `default`, `initializer` cùng nằm trong một thư mục mới. Dừng sau khi đã build bằng patch thử và lưu kết quả E2E gốc. Tải evidence này và [evidence gốc](https://github.com/sdcorejs/sdcorejs-blueprint/blob/9e7bbb16f26a3d30c07c3ce502bc102893ab7c14/README.md) vào hai thư mục riêng. Giả sử biến PowerShell `$archive` trỏ tới thư mục bằng chứng này và `$evidence` trỏ tới thư mục bằng chứng gốc, cả hai đều là đường dẫn tuyệt đối. Chạy từ thư mục cha của hai bản sao đã build, lần lượt từng host, cổng 4317 trống.

```powershell
$env:CI = 'true'
$diag = (New-Item -ItemType Directory -Path 'diagnostic-issue').FullName
foreach ($mode in @('default','initializer')) {
    $env:REFERENCE = Join-Path $evidence "$mode/bundle.json"
    foreach ($file in @("$mode.config.cjs","$mode.spec.ts")) {
        Copy-Item -LiteralPath "$archive/$mode/$file.txt" -Destination "$diag/$file"
    }
    Push-Location "$mode/validation/angular-consumer"
    try {
        node node_modules/@playwright/test/cli.js test --config="$diag/$mode.config.cjs"
        if ($LASTEXITCODE) { throw "Kiểm tra thất bại ở $mode" }
    } finally {
        Pop-Location
    }
}
```

Nếu tự build ra main có tên hoặc SHA-256 khác, cần đối chiếu lại nguồn, stats và lock trước khi tạo bản ghi mới. Giữ riêng kết quả của từng lần build. Nhánh này chỉ lưu bằng chứng, không có thay đổi mã ứng dụng.
