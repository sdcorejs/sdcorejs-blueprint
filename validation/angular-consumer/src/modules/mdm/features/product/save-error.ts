import { HttpErrorResponse } from '@angular/common/http';

/** Only a 4xx proves the server refused the write. A timeout, lost connection or 5xx can hide a stored one. */
export function saveErrorMessage(error: unknown): string {
  return error instanceof HttpErrorResponse && error.status >= 400 && error.status < 500
    ? 'Không thể lưu. Dữ liệu đã nhập được giữ lại.'
    : 'Chưa xác nhận được kết quả lưu. Dữ liệu đã nhập được giữ lại. Bấm Lưu để gửi lại.';
}
