# Hợp đồng HTTP cho Sales

## Dữ liệu vào

Dùng một schema runtime cho từng loại lệnh. Zod phù hợp khi muốn suy kiểu TypeScript từ schema. Với dự án đang dùng class-validator, áp dụng ValidationPipe và kiểm tra DTO lồng nhau, whitelist và forbidNonWhitelisted. Không nhận tổng tiền, người lập hoặc quyền từ client.

Một đơn có 1–500 mã khác nhau, giá nguyên VND, chiết khấu nguyên từ 0 đến 30 phần trăm. Mẫu nhận văn bản .txt tối đa 4 KiB UTF-8 trong JSON giới hạn 96 KiB. Với tệp lớn, dùng kho tệp riêng, phân quyền theo tenant và chỉ tham chiếu mã tệp đã xác minh.

<!-- example: src/modules/sales/features/order/order.command.ts -->
```ts
import { z } from 'zod';

const id = z.string().regex(/^[1-9]\d{0,8}$/);
const line = z.strictObject({
  id, price: z.int().min(1).max(10_000_000),
  quantity: z.int().min(1).max(10_000), discount: z.int().min(0).max(30),
});
const attachment = z.strictObject({
  name: z.string().regex(/^[\w .-]{1,80}\.txt$/i),
  text: z.string().refine(s => !!s.trim() && !s.includes('\0') && s.isWellFormed() && Buffer.byteLength(s) <= 4096),
});
const order = z.strictObject({
  customerId: id,
  lines: z.array(line).min(1).max(500)
    .refine(rows => new Set(rows.map(row => row.id)).size === rows.length),
  attachment: attachment.nullable(),
});
const version = z.int().min(0).max(2_147_483_646);
export const command = z.discriminatedUnion('command', [
  z.strictObject({ command: z.enum(['save', 'submit']), version, order }),
  z.strictObject({ command: z.literal('approve'), version }),
  z.strictObject({ command: z.literal('reject'), version }),
]);
export type Command = z.infer<typeof command>;
export type Draft = z.infer<typeof order>;
export type Snapshot = Draft & { total: number };
```

## Controller và phản hồi

Hợp đồng tương thích với [Next.js](../react/nextjs/sales.md) và [Angular](../angular/order-editor.md). GET `/sales/directory` trả danh mục giới hạn cho form, kèm `hasMore` để biết khách hàng hoặc mặt hàng có bị cắt không. Khi mở đơn đã lưu, thêm `?order=<uuid>` để danh mục luôn có khách hàng và các mặt hàng của đơn đó. GET `/sales/:id` đọc đơn, GET `/sales/:id/history` đọc các lần chuyển trạng thái. PUT `/sales/:id` nhận version, command và order khi lập. Với approve và reject, chỉ gửi version và command. Bắt buộc có X-View-Scope khi PUT. SalesModule ghép controller, policy, repository và use case. Controller chỉ chuyển dữ liệu đã kiểm tra đến query hoặc lệnh ghi. Bảo vệ origin và CSRF tại biên nhận cookie.

<!-- example: src/modules/sales/features/order/order.controller.ts -->
```ts
import {
  Body, Controller, Get, Param, ParseUUIDPipe, Put, Query, Res,
  UnprocessableEntityException, UnsupportedMediaTypeException, Headers,
} from '@nestjs/common';
import type { Response } from 'express';
import { command } from './order.command';
import { OrderQueryService } from './order-query.service';
import { ChangeOrder } from './change-order.use-case';

@Controller('sales')
export class SalesController {
  constructor(private readonly queries: OrderQueryService, private readonly changeOrder: ChangeOrder) {}

  @Get('directory')
  directory(@Query('order', new ParseUUIDPipe({ optional: true })) order?: string) {
    return this.queries.directory(order?.toLowerCase());
  }

  @Get(':id')
  read(@Param('id', ParseUUIDPipe) id: string) {
    return this.queries.read(id.toLowerCase());
  }

  @Get(':id/history')
  history(@Param('id', ParseUUIDPipe) id: string) {
    return this.queries.history(id.toLowerCase());
  }

  @Put(':id')
  change(@Param('id', ParseUUIDPipe) id: string, @Body() body: unknown,
    @Headers('content-type') type: string | undefined, @Res({ passthrough: true }) res: Response) {
    if (type?.split(';')[0].trim().toLowerCase() !== 'application/json') {
      throw new UnsupportedMediaTypeException();
    }
    const parsed = command.safeParse(body);
    if (!parsed.success) throw new UnprocessableEntityException('INVALID_COMMAND');
    return this.changeOrder.execute(id.toLowerCase(), parsed.data, String(res.getHeader('X-Request-ID')));
  }
}
```

<!-- example: src/modules/sales/features/order/order.module.ts -->
```ts
import { Module } from '@nestjs/common';
import { IdentityModule } from '../../../identity';
import { InventoryModule } from '../../../inventory';
import { MdmModule } from '../../../mdm';
import { OutboxModule } from '../../../../infrastructure/outbox/outbox.module';
import { SalesController } from './order.controller';
import { OrderRepository } from './order.repository';
import { OrderPolicy } from './order.policy';
import { OrderQueryService } from './order-query.service';
import { ChangeOrder } from './change-order.use-case';

@Module({
  imports: [IdentityModule, MdmModule, InventoryModule, OutboxModule],
  controllers: [SalesController],
  providers: [OrderQueryService, ChangeOrder, OrderRepository, OrderPolicy],
})
export class SalesModule {}
```

## Mã lỗi và cách phục hồi

| HTTP | Phản hồi phía client |
| --- | --- |
| 400, 413, 415, 422 | Sửa ID, kích thước, kiểu nội dung, giá hoặc dữ liệu đầu vào |
| 401 | Mở lại phiên, dọn dữ liệu riêng của phiên cũ |
| 403, 404 | Dừng thao tác hoặc quay lại danh sách có quyền |
| 409 | Theo `code` nếu endpoint đã công bố. Nếu không, kiểm tra phiên, trạng thái và số tồn rồi quyết định lại |
| 412 | Giữ draft, đọc phiên bản mới, yêu cầu người dùng đối chiếu |
| 503 kèm mã BUSY | API chưa ghi gì. Người dùng gửi lại nguyên lệnh sau thời gian trong Retry-After |
| Timeout hoặc 5xx khác | Chưa biết đã commit chưa. Đọc lại hoặc gửi nguyên lệnh cùng ID và phiên bản |

API trả 503 với mã `BUSY` khi không lấy được kết nối, hết thời gian chờ khóa hoặc gặp deadlock. Cả ba xảy ra trước khi commit nên giao dịch không để lại thay đổi. Mất kết nối giữa chừng vẫn trả 500, vì lệnh commit có thể đã tới PostgreSQL. Câu lệnh vượt `statement_timeout` cũng trả 500 để không che một truy vấn chậm. Quy ước này chỉ đúng khi mỗi request ghi trong một giao dịch. Nếu một request commit nhiều lần, lỗi ở lần sau không còn nghĩa là chưa ghi gì.

Client không tự gửi lại lệnh ghi khi nhận 503, vì proxy đứng trước API cũng có thể trả mã này khi đã chuyển lệnh đi. Hai giao diện giữ nội dung đang nhập, báo chưa xác nhận và để người dùng gửi lại cùng ID, cùng phiên bản. Lỗi hết thời gian chờ của pool không có mã nên mẫu so theo thông báo của `pg`. Chạy lại bài kiểm tra cạn pool mỗi khi nâng `pg`.

Giữ HTTP status qua gateway. Log kỹ thuật dùng X-Request-ID do host tạo. Không đưa chi tiết lỗi SQL, credential hay nội dung tệp vào phản hồi. Client chỉ dựa vào status, DTO và `code` đã công bố.

Công bố `code` khi một status có nhiều nguyên nhân cần cách phục hồi khác nhau. Ghi bảng mã trong tài liệu của endpoint, như [tạo sản phẩm](product.md#tạo-sửa-và-xóa). Mã đã công bố thuộc hợp đồng API. Không đổi tên, bỏ hoặc dùng lại mã đó cho nghĩa khác khi client chưa chuyển đổi xong. Client xét status trước rồi mới đọc `code`, và luôn có một câu chung cho mã lạ hoặc phản hồi thiếu `code`, chẳng hạn khi proxy trả lỗi. Nhờ vậy API thêm được mã mới mà không làm hỏng client cũ.

Hiện mẫu chỉ công bố ba mã 409 khi tạo sản phẩm. Các mã khác, gồm cả `BUSY`, dùng để tra cứu. Client không rẽ nhánh theo các mã này.

Bộ lọc dưới đây chỉ xuất mã đã chọn và request ID. Lỗi không có trong hợp đồng nhận mã chung. Nguyên nhân của lỗi 5xx được ghi vào dòng log của chính request đó, để tra được từ request ID người dùng báo.

Chỉ ghi tên lỗi, mã lỗi, bảng, ràng buộc và vị trí trong mã nguồn. Không ghi thông báo gốc của driver, vì PostgreSQL có thể nhắc lại giá trị người dùng nhập. Áp dụng cùng giới hạn khi gửi lỗi sang dịch vụ giám sát. Không gửi tham số truy vấn, header hoặc nội dung request.

<!-- example: src/shared/diagnostics/failure.ts -->
```ts
type Details = { code?: string; table?: string; constraint?: string };

// No connection, a lock wait that ran out, or a deadlock: the transaction never committed.
const busyCodes = new Set(['ECONNREFUSED', '53300', '57P03', '55P03', '40P01']);
// pg-pool gives its own timeouts no code.
const poolTimeouts = new Set([
  'timeout exceeded when trying to connect', 'Connection terminated due to connection timeout',
]);

export function busy(error: unknown) {
  if (!(error instanceof Error)) return false;
  const { code } = error as Details;
  return code === undefined ? poolTimeouts.has(error.message) : busyCodes.has(code);
}

export function failure(error: unknown) {
  if (!(error instanceof Error)) return { name: typeof error };
  const { code, table, constraint } = error as Details;
  // A stack starts with the message, which can quote user input. Keep only the frames.
  const frames = (error.stack ?? '').replace(error.message, '').match(/^ +at .+:\d+:\d+\)?$/gm) ?? [];
  return { name: error.name, code, table, constraint, at: frames.slice(0, 5).map(line => line.trim()) };
}
```

<!-- example: src/shared/filters/api-errors.filter.ts -->
```ts
import { Catch, HttpException, type ArgumentsHost, type ExceptionFilter } from '@nestjs/common';
import type { Response } from 'express';
import { busy, failure } from '../diagnostics/failure';

@Catch()
export class ApiErrors implements ExceptionFilter {
  catch(error: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    const retry = busy(error);
    const status = error instanceof HttpException ? error.getStatus()
      : (error as { type?: string } | null)?.type === 'entity.too.large' ? 413 : retry ? 503 : 500;
    if (status >= 500) response.locals.failure = failure(error instanceof HttpException ? error.cause ?? error : error);
    if (response.headersSent) return response.end();
    if (retry) response.setHeader('Retry-After', '3');
    const known = ['NOT_READY', 'PRICE', 'CUSTOMER', 'STATE', 'INSUFFICIENT_STOCK', 'STALE_VIEW', 'INVALID_COMMAND', 'CODE', 'INTENT', 'IN_STOCK', 'IF_MATCH_REQUIRED'];
    const code = error instanceof HttpException && known.includes(error.message)
      ? error.message : retry ? 'BUSY' : status >= 500 ? 'INTERNAL' : 'REQUEST_REJECTED';
    response.status(status).json({ code, requestId: response.getHeader('X-Request-ID') });
  }
}
```

## Nghiệm thu

- [ ] Từ chối trường thừa, kiểu dữ liệu sai, SKU trùng và lệnh duyệt có payload.
- [ ] Kiểm status, request ID, private no-store và DTO nhận được ở client.
- [ ] Giới hạn kích thước ở cả gateway và API.
- [ ] Giữ khóa kho và làm cạn pool. Cả hai trả 503 với mã BUSY, dữ liệu không đổi, gửi lại nguyên lệnh thì thành công.
- [ ] Gây lỗi SQL, tra request ID trong log ra mã lỗi và vị trí. Log không chứa giá trị người dùng nhập.
