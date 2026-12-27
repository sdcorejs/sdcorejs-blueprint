# Chạy lại hai host trong thư mục riêng

Dùng PowerShell 7, Git, Node 24.19.0 và npm 11.20.0. Cần Chromium của Playwright và các cổng 4317, 4321, 4322, 4330 còn trống. Dùng môi trường thử cho PostgreSQL nhúng. [Lệnh, giờ chạy, mã thoát và số ca](commands.json) ghi lần đo ngày 27/12/2026.

## Chuẩn bị

Mở thư mục gốc của bản tải evidence tại commit ghim trong [Blueprint #24](https://github.com/sdcorejs/sdcorejs-blueprint/issues/24), giữ nguyên LF. Dùng thư mục mới cho từng host. Chạy lần lượt với `$mode = 'default'` và `$mode = 'initializer'`, quay lại gốc evidence trước mỗi lần. Không dùng tên biến PowerShell `$Host`.

```powershell
$ErrorActionPreference = 'Stop'
$env:CI = 'true'
$env:NG_CLI_ANALYTICS = 'false'
$env:NEXT_TELEMETRY_DISABLED = '1'
$env:NG_BUILD_MAX_WORKERS = '4'
$env:PORT = '24744'
$evidence = (Get-Location).Path
$mode = 'default'
if ($mode -notin @('default','initializer')) { throw 'Invalid mode' }
$trial = Join-Path (Split-Path $evidence) "trial-$mode"
if (Test-Path -LiteralPath $trial) { throw 'Use a new directory' }
git clone -c core.autocrlf=false --no-checkout https://github.com/sdcorejs/sdcorejs-blueprint.git "$trial"
if ($LASTEXITCODE) { throw 'Clone failed' }
Set-Location -LiteralPath $trial
git switch --detach fb4acb5f0fda9b73e03186b7992714c802ee1880
if ($LASTEXITCODE) { throw 'Checkout failed' }
$consumer = 'validation/angular-consumer'
if ($mode -eq 'default') {
    git restore --source=b78ae149071b4f0581f4323bc76bc20dd791fa2c -- "$consumer/src/main.ts"
    if ($LASTEXITCODE) { throw 'Host source missing' }
}
Push-Location $consumer
$file = 'sdcorejs-angular-22.3.16.tgz'
curl.exe -fsSL 'https://raw.githubusercontent.com/sdcorejs/sdcorejs-angular/826844e82aa5abc293628a296779f5a636a5b99b/sdcorejs-angular-22.3.16.tgz' -o $file
if ($LASTEXITCODE -or (Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash -ne '1e83a74ed2e2611e75be5c7babc17653a24d1f6c8f8be3fdf75c30889e60888c') { throw 'Unexpected tarball' }
```

Đối chiếu [công bố Core](https://github.com/sdcorejs/sdcorejs-angular/issues/239#issuecomment-8114597162) và [manifest](https://github.com/sdcorejs/sdcorejs-angular/blob/826844e82aa5abc293628a296779f5a636a5b99b/package-proof.json) trước khi cài. Mã dưới đây kiểm lại Git blob, SHA-256, SHA-512, nguồn host, manifest và lock. Tệp đính kèm đã ẩn địa chỉ liên hệ công khai trong trường `deprecated` của glob 7.2.3. Phục hồi duy nhất trường đó từ lock gốc của Blueprint trong **bản sao mới** để lấy lại đúng dãy byte đã chạy. Lần đo đã tạo lock từ [stable](https://github.com/sdcorejs/sdcorejs-blueprint/blob/787702f934d0b1f08cc6e12197283f33df9e95b6/stable/install/package-lock.json) bằng [lệnh cài cục bộ](logs/default-lock.txt). Dùng lock đã ghim dưới đây giúp tái lập kể cả khi registry thay đổi.

```powershell
@'
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const {createHash} = require('node:crypto')
const [evidence,mode] = process.argv.slice(2)
assert.ok(['default','initializer'].includes(mode))
const read = file => fs.readFileSync(file, 'utf8')
const proof = JSON.parse(read(path.join(evidence,mode,'install.json')))
const sha = text => createHash('sha256').update(text).digest('hex')
const blob = data => createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex')
const tgz = fs.readFileSync(proof.proof.filename)
assert.equal(sha(tgz),'1e83a74ed2e2611e75be5c7babc17653a24d1f6c8f8be3fdf75c30889e60888c')
assert.equal(blob(tgz),'03a0fb79b114a117cb095a25fe9c8f7db214ad68')
assert.equal('sha512-'+createHash('sha512').update(tgz).digest('base64'),proof.proof.integrity)
const manifest = read(path.join(evidence,mode,'package.json'))
const lock = read(path.join(evidence,mode,'package-lock.json'))
assert.equal(sha(manifest),proof.package)
assert.equal(sha(lock),'81ae263ca3222167db4d50673f1f140ebafd8d20aa0d4386d61453271cf08680')
const base = read('package-lock.json')
assert.equal(sha(base),JSON.parse(read(path.join(evidence,'before.json'))).baseline.lock)
const field = 'node_modules/glob'
const original = JSON.parse(base).packages[field]
assert.equal(original.version,'7.2.3')
const restored = lock.replace(JSON.parse(lock).packages[field].deprecated,original.deprecated)
assert.equal(sha(restored),proof.lock)
assert.equal(sha(read('src/main.ts')),proof.main)
console.log(mode,sha(tgz),sha(restored))
fs.writeFileSync('package.json',manifest)
fs.writeFileSync('package-lock.json',restored)
'@ | node - "$evidence" "$mode"
if ($LASTEXITCODE) { throw 'Package, lock or host mismatch' }
npm ci --include=optional --engine-strict --strict-peer-deps
if ($LASTEXITCODE) { throw 'Install failed' }
npm ls --all
if ($LASTEXITCODE) { throw 'Dependency error' }
npm exec -- playwright install chromium
Pop-Location
```

## Hai lượt riêng

Chạy từng lệnh và ghi mã thoát. Ở lượt đầu `check` dừng khi biên dịch unit, chạy riêng `build` để xác nhận AOT cũng lỗi. Chỉ chuyển sang thử bản vá sau khi đã lưu [bốn lỗi quickSearch](compatibility.json) của mỗi lệnh. Nếu khác kết quả, kiểm lại nguồn và dependency trước khi so sánh.

```powershell
npm --prefix $consumer run check
npm --prefix $consumer run build
```

Trong cùng bản sao, áp dụng phần chuyển đổi API cho Product. Lệnh `check` vẫn trả 1 do bộ E2E gốc. Giữ nguyên [kiểm tra bundle](https://github.com/sdcorejs/sdcorejs-blueprint/blob/fb4acb5f0fda9b73e03186b7992714c802ee1880/validation/angular-consumer/scripts/check-bundle.mjs), bộ E2E, locator và timeout. Cần thấy `PASS: module` và 89 ca được thực thi trước khi chạy kiểm tra bổ sung. Thư mục `probe-results` tách khỏi kết quả gốc.

```powershell
git apply --check "$evidence/candidate-only.patch"
if ($LASTEXITCODE) { throw 'Unexpected Product source' }
git apply "$evidence/candidate-only.patch"
if ($LASTEXITCODE) { throw 'Patch failed' }
npm --prefix $consumer run check
Push-Location $consumer
New-Item -ItemType Directory -Path probe | Out-Null
Copy-Item -LiteralPath "$evidence/catalog.spec.ts" -Destination probe
Copy-Item -LiteralPath "$evidence/candidate.config.ts" -Destination .
$env:CANDIDATE_HOST = $mode
npm run test:e2e -- --config=candidate.config.ts
Pop-Location
```

## Liên ứng dụng

Dùng đúng `dist` Angular vừa kiểm. Cài Chromium cho từng consumer nếu máy mới. Chờ server của từng lệnh thoát trước khi chuyển bước. Lần đo giữ nguyên cấu hình [Playwright](https://github.com/sdcorejs/sdcorejs-blueprint/blob/fb4acb5f0fda9b73e03186b7992714c802ee1880/validation/nestjs-consumer/playwright.config.mjs). Next và Nest dùng cùng mã nguồn ở hai bản sao. Chạy thêm các kiểm tra chung một lần trong bản có initializer.

```powershell
foreach ($part in @('nextjs-consumer','nestjs-consumer')) {
    npm ci --prefix "validation/$part" --include=optional --prefer-offline
    if ($LASTEXITCODE) { throw 'Install failed' }
    $action = if ($mode -eq 'initializer') { 'check' } else { 'build' }
    npm --prefix "validation/$part" run $action
    if ($LASTEXITCODE) { throw 'Build or check failed' }
}
npm --prefix validation/nestjs-consumer run test:e2e
if ($mode -eq 'initializer') {
    node validation/nestjs-consumer/preflight.mjs validation/nestjs-consumer
    npm ci --prefix validation/angular-foundation --include=optional --prefer-offline
    npm --prefix validation/angular-foundation run check
    npm ci --prefix site --include=optional --prefer-offline
    npm --prefix site run check:sync
    npm --prefix site run check
}
Set-Location -LiteralPath $evidence
```

[Preflight](https://github.com/sdcorejs/sdcorejs-blueprint/blob/fb4acb5f0fda9b73e03186b7992714c802ee1880/validation/nestjs-consumer/preflight.mjs) nhận thư mục API rồi tới từng đường dẫn client tương đối từ API. Lần [smoke](preflight.json) dùng consumer Nest, danh sách client rỗng. Với client thực, chạy `node validation/nestjs-consumer/preflight.mjs "$apiDirectory" @requiredClientFiles` từ gốc Blueprint.

**Hoàn tác** bằng cách ngừng dùng và loại bỏ đúng hai bản sao thử sau khi lưu kết quả. Không đưa tarball, patch, cấu hình kiểm bổ sung hoặc lock của hai bản này vào dự án. [Baseline và stable](https://github.com/sdcorejs/sdcorejs-blueprint/blob/787702f934d0b1f08cc6e12197283f33df9e95b6/rerun.md) có quy trình riêng.
