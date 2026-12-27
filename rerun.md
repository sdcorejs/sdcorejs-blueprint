# Chạy lại và quay lui

Dùng Git, PowerShell 7 và Node 24.19.0 theo [tệp phiên bản](https://github.com/sdcorejs/sdcorejs-blueprint/blob/6f57a67f4a9ed0b9477f52a814c79bb3d86c3b23/validation/angular-consumer/.node-version). Các lệnh bên dưới dùng npm 11.20.0. Thư mục đích phải mới. Dùng môi trường thử với PostgreSQL nhúng và các cổng rảnh 4317, 4321, 4322, 4330. Chạy tuần tự hai bộ. Các lệnh chạy trên Linux CI có trong [Angular](https://github.com/sdcorejs/sdcorejs-blueprint/blob/6f57a67f4a9ed0b9477f52a814c79bb3d86c3b23/.github/workflows/angular-consumer.yml), [NestJS](https://github.com/sdcorejs/sdcorejs-blueprint/blob/6f57a67f4a9ed0b9477f52a814c79bb3d86c3b23/.github/workflows/nestjs.yml) và [React/Next](https://github.com/sdcorejs/sdcorejs-blueprint/blob/6f57a67f4a9ed0b9477f52a814c79bb3d86c3b23/.github/workflows/react-nextjs.yml).

## Baseline và stable npm

```powershell
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
git clone https://github.com/sdcorejs/sdcorejs-blueprint.git bp-check
Set-Location bp-check
git switch --detach 6f57a67f4a9ed0b9477f52a814c79bb3d86c3b23
$src = (Get-Location).Path
$stable = Join-Path (Split-Path $src) 'bp-stable'
$env:CI = 'true'
$env:NG_CLI_ANALYTICS = 'false'
$env:NEXT_TELEMETRY_DISABLED = '1'
node --version
npm --version
npm ci --prefix validation/angular-matrix --include=optional
npm --prefix validation/angular-matrix test
npm ci --prefix validation/angular-consumer --include=optional
node --test validation/angular-consumer/scripts/check-bundle.test.mjs
npm --prefix validation/angular-matrix run stable -- "$stable"
function Invoke-BlueprintValidation([string]$root, [string]$port) {
  Push-Location $root
  try {
    $env:PORT = $port
    foreach ($dir in 'validation/angular-foundation','validation/nextjs-consumer','validation/nestjs-consumer','site') {
      npm ci --prefix $dir --include=optional
    }
    Push-Location validation/angular-consumer
    try { npx playwright install chromium } finally { Pop-Location }
    npm --prefix validation/angular-foundation run check
    npm --prefix validation/angular-consumer run check
    npm --prefix validation/nextjs-consumer run check
    npm --prefix validation/nestjs-consumer run check
    npm --prefix validation/nestjs-consumer run test:e2e
    npm --prefix site run check:sync
    npm --prefix site run check
  } finally { Pop-Location }
}
Invoke-BlueprintValidation $src 24731
Invoke-BlueprintValidation $stable 24733
```

Registry có thể đổi. Để tái lập chính xác, lấy [manifest](stable/install/package.json) và [lock](stable/install/package-lock.json) ở cùng commit bằng chứng. Trong một bản sao mới, kiểm SHA-256 theo [danh sách](SHA256SUMS.txt), khôi phục đúng byte gốc của lock theo cách dưới đây. Dùng manifest và lock đã khôi phục trong thư mục `validation/angular-consumer` rồi chạy `npm ci --prefix validation/angular-consumer --include=optional --engine-strict --strict-peer-deps`. Không chép dist hoặc node_modules từ bộ khác. Khi cần so sánh, thử lại mỗi bộ trong bản sao mới.

### Xác minh lock được chia sẻ

Bản đính kèm đã bỏ địa chỉ liên hệ trong trường deprecated của glob 7.2.3. Không đổi tên gói, phiên bản, resolved, integrity hoặc cây phụ thuộc. [SHA-256 gốc và bản đính kèm](lock-checksums.json) tách hai loại. Để lấy lại chính xác lock đã dùng, mở gốc bằng chứng trong PowerShell. Biến `$src` trỏ về checkout Blueprint có baseline gốc. Ví dụ sau ghi vào một thư mục mới, đối chiếu digest trước và sau khi phục hồi trường metadata từ baseline.

```powershell
$evidence = (Get-Location).Path
$target = (New-Item -ItemType Directory -Path (Join-Path (Split-Path $evidence) 'verified-stable-lock')).FullName
@'
const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')
const assert = require('node:assert/strict')
const [evidence, src, target, suite] = process.argv.slice(2)
const read = file => fs.readFileSync(file, 'utf8')
const sha = text => crypto.createHash('sha256').update(text).digest('hex')
const expected = JSON.parse(read(path.join(evidence, 'lock-checksums.json')))[suite]
const file = path.join(evidence, suite, 'install', 'package-lock.json')
const clean = read(file)
assert.equal(sha(clean), expected.published)
const ref = JSON.parse(read(path.join(src, 'validation/angular-consumer/package-lock.json')))
const field = 'node_modules/glob'
const base = ref.packages[field]
assert.equal(base.version, '7.2.3')
const restored = clean.replace(JSON.parse(clean).packages[field].deprecated, base.deprecated)
assert.equal(sha(restored), expected.original)
fs.writeFileSync(path.join(target, 'package-lock.json'), restored, { flag: 'wx' })
console.log(suite, sha(restored))
'@ | node - "$evidence" "$src" "$target" stable
```

## Tái hiện Product trước sửa

Trong bản sao dùng một lần tại SHA của PR, lấy riêng `validation/angular-consumer/src/modules/mdm/features/product/pages/update/update.component.ts` từ `b78ae149071b4f0581f4323bc76bc20dd791fa2c` bằng `git restore --source=b78ae149071b4f0581f4323bc76bc20dd791fa2c -- <đường-dẫn>`. Giữ các test mới. Cài như baseline, chạy `npm --prefix validation/angular-consumer test`, build cả Angular và Next.js bằng `npm --prefix <thư-mục> run build`. Chạy từng lệnh bên dưới độc lập. Trước sửa, cả hai nhánh đều để lại nút thử lại. Sau sửa, trạng thái phiên yêu cầu sao chép và tải lại.

```powershell
npm --prefix validation/angular-consumer run test:e2e -- -g 'comparison GET 409'
npm --prefix validation/nestjs-consumer run test:e2e -- -g 'Product 101 (get409|retry409)'
```

## Host mặc định và đối chứng Core

Trong bản sao dùng một lần của mỗi bộ, giữ nguyên manifest, lock và test. Dùng [main.ts cũ](https://github.com/sdcorejs/sdcorejs-blueprint/blob/b78ae149071b4f0581f4323bc76bc20dd791fa2c/validation/angular-consumer/src/main.ts) làm host mặc định. Để tách lỗi của bộ kiểm cũ, dùng AOT và chạy Playwright độc lập. Lưu thư mục test-results riêng trước khi thử host thứ hai.

```powershell
# $copy là thư mục thử mới đã có đúng dependencies
Push-Location (Join-Path $copy 'validation/angular-consumer')
try {
  git -C "$src" show 'b78ae149071b4f0581f4323bc76bc20dd791fa2c:validation/angular-consumer/src/main.ts' |
    Set-Content -LiteralPath src/main.ts -Encoding utf8NoBOM
  npm run prepare:source
  npx ng build --configuration production --stats-json
  npm run test:e2e -- -g 'cold Product'
} finally { Pop-Location }
```

Trên host [có kiểm API](https://github.com/sdcorejs/sdcorejs-blueprint/blob/6f57a67f4a9ed0b9477f52a814c79bb3d86c3b23/validation/angular-consumer/src/main.ts), dùng `npm --prefix validation/angular-consumer run check` trên cùng lock. Xem [ảnh và DOM](list.md) và [ca kiểm](https://github.com/sdcorejs/sdcorejs-blueprint/blob/6f57a67f4a9ed0b9477f52a814c79bb3d86c3b23/validation/angular-consumer/src/modules/mdm/features/product/e2e/specs/responsive.e2e-spec.ts). Không thay locator theo role bằng CSS.

## Thử thêm tarball Core khi có

Theo dõi [Core #239](https://github.com/sdcorejs/sdcorejs-angular/issues/239). Chỉ sử dụng gói v22 do chủ repo liên kết rõ với commit và run của sdcorejs/sdcorejs-angular. Đối chiếu tác giả, repo, SHA nguồn và checksum đã công bố trước khi cài. Không suy ra nguồn hay checksum kỳ vọng từ chính tệp vừa nhận. Thay biến bằng dữ liệu công bố, dùng bản sao mới ngoài hai thư mục chính.

```powershell
gh issue view 239 -R sdcorejs/sdcorejs-angular --comments
gh run view $runId -R sdcorejs/sdcorejs-angular --json headSha,url,conclusion
# Đối chiếu run với nguồn công bố rồi tải artifact được chỉ định
gh run download $runId -R sdcorejs/sdcorejs-angular -n $artifactName -D "$artifactDir"
$tgz = (Resolve-Path -LiteralPath (Join-Path $artifactDir $relativeTarball)).Path
if ($expectedSha256 -notmatch '^[0-9a-fA-F]{64}$' -or (Get-FileHash -LiteralPath $tgz -Algorithm SHA256).Hash -ne $expectedSha256) { throw 'SHA-256 mismatch' }
$pkg = tar -xOf "$tgz" package/package.json | ConvertFrom-Json
if ($pkg.name -ne '@sdcorejs/angular' -or $pkg.version -notmatch '^22\.') { throw 'Wrong package' }
$candidate = Join-Path (Split-Path $src) 'bp-candidate'
git clone --no-local "$src" "$candidate"
git -C "$candidate" switch --detach 6f57a67f4a9ed0b9477f52a814c79bb3d86c3b23
$consumer = Join-Path $candidate 'validation/angular-consumer'
Copy-Item -LiteralPath "$stable/validation/angular-consumer/package.json","$stable/validation/angular-consumer/package-lock.json" -Destination $consumer
npm --prefix "$consumer" install --package-lock-only --ignore-scripts --save-exact --engine-strict --include=optional "$tgz"
npm --prefix "$consumer" ci --strict-peer-deps --engine-strict --include=optional
npm --prefix "$consumer" ls --depth=0
Invoke-BlueprintValidation $candidate 24734
```

Kiểm lock của candidate chỉ thay Core và các thay đổi phụ thuộc bắt buộc. Ghi lại mọi chênh lệch. Lưu kết quả kiểm host có initializer trước. Sau đó đặt `$copy = $candidate` và chạy riêng lệnh host mặc định ở trên với cùng tarball. Báo riêng từng lượt, kiểm cả hai tên, focus, bộ lọc và lịch sử trên hai kích thước. Giữ artifact và đường dẫn cục bộ ngoài manifest/lock của baseline và stable.

## Đối chiếu Agent

Từ gốc Blueprint, Node 24 với các dependency đã cài. Tham số sau thư mục API là các tệp client cần kiểm, tính tương đối từ API. [Preflight hiện hành](https://github.com/sdcorejs/sdcorejs-blueprint/blob/6f57a67f4a9ed0b9477f52a814c79bb3d86c3b23/validation/nestjs-consumer/preflight.mjs) được giữ nguyên. [Kết quả fixture](logs/preflight.json) không chứng nhận dự án do Agent sinh.

```powershell
npm ci --prefix validation/nestjs-consumer --include=optional
npm ci --prefix "$apiDirectory" --include=optional
node validation/nestjs-consumer/preflight.mjs "$apiDirectory" @requiredClientFiles
# Đối chứng fixture Blueprint
node validation/nestjs-consumer/preflight.mjs validation/nestjs-consumer
```

## Quay lui

PR còn mở. Muốn dừng thử, đóng các tiến trình kiểm thử và bỏ các bản sao tạm. Không có migration hay thay đổi thư viện cần hoàn tác. Nếu từng commit được áp dụng nguyên vẹn, tạo nhánh hoàn tác từ nhánh đã nhận thay đổi và chạy lần lượt theo thứ tự ngược.

```powershell
git switch -c revert/blueprint-23-24
git revert --no-edit 6f57a67f4a9ed0b9477f52a814c79bb3d86c3b23 efdee5303e72989ae6841cdfe5f0bcfd27286834 3f736714f3bc62db88cf33834d89f7b83ef8cb80 5e14ca53e066c6c3c9c53bf1fa5d6ac0de4a0f95
```

Nếu tích hợp bằng squash, chỉ revert commit squash tương ứng. Kiểm lại bảy lệnh trên bộ khóa và mở PR hoàn tác theo quy trình repo.
