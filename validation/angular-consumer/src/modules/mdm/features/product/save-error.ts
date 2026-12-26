import { HttpErrorResponse } from '@angular/common/http';

/** Only a 4xx proves the server refused the write. A timeout, lost connection or 5xx can hide a stored one. */
function saveErrorMessage(error: unknown): string {
  return error instanceof HttpErrorResponse && error.status >= 400 && error.status < 500
    ? 'Không thể lưu. Dữ liệu đã nhập được giữ lại.'
    : 'Chưa xác nhận được kết quả lưu. Dữ liệu đã nhập được giữ lại. Bấm Lưu để gửi lại.';
}

// The codes nestjs/product.md publishes for a rejected create. Each one needs a different next step.
const createConflicts = new Map<unknown, string>([
  ['INTENT', 'Lần tạo trước đã ghi dữ liệu khác. Kiểm tra danh sách trước khi tạo mới.'],
  ['CODE', 'Mã sản phẩm đã được dùng hoặc bắt đầu bằng AUTO-. Nhập mã khác rồi bấm Lưu.'],
  ['STALE_VIEW', 'Phiên đã thay đổi nên chưa lưu. Sao chép nội dung cần giữ rồi tải lại trang.'],
]);

export function createErrorMessage(error: unknown): string {
  if (!(error instanceof HttpErrorResponse) || error.status !== 409) return saveErrorMessage(error);
  // A proxy or a newer API can answer without a known code.
  return createConflicts.get(error.error?.code)
    ?? 'Chưa tạo được sản phẩm. Đổi mã nếu mã đã dùng, kiểm tra danh sách nếu lần trước chưa rõ kết quả, hoặc tải lại trang nếu phiên đã đổi.';
}

// Every 409 on update has the same way out, so the form needs no code. A newer version answers 412.
export function updateErrorMessage(error: unknown): string {
  return error instanceof HttpErrorResponse && error.status === 409
    ? 'Chưa lưu được vì phiên hoặc sản phẩm đã thay đổi. Sao chép nội dung cần giữ rồi tải lại trang.'
    : saveErrorMessage(error);
}
