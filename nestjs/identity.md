# Phiên và phân quyền

## Nguồn danh tính

Trình duyệt gửi cookie HttpOnly tới host. Next.js hoặc gateway Angular chuyển credential tới Nest qua Bearer. Backend tra hash của mã phiên, thời hạn, tenant, vai trò và tài khoản. Trong hệ thống thật cấp mã ngẫu nhiên đủ dài sau khi đăng nhập, xoay mã và scope khi thay đổi quyền. Nếu dùng OIDC, xác minh chữ ký, issuer, audience và hạn dùng trước khi ánh xạ thành viên của tenant.

Không lấy vai trò hay tenant từ body hoặc header tự khai. Scope là mã công khai giúp nhận ra tab cũ, không thay thế credential. Mỗi phiên có tối đa một vai trò Sales. Quyền đọc và ghi Product độc lập với Sales. `GET /permissions` trả danh sách quyền Angular và scope qua header. `GET /session` trả scope cùng hai cờ read và write cho Next.js. Mẫu gộp tạo, sửa, xóa và đánh dấu yêu thích vào quyền ghi. Với phân quyền chi tiết, tách từng hành động ở cả policy và API. Khi quyền thay đổi, thu hồi phiên hoặc cấp scope mới. Với quyền theo chi nhánh, thêm điều kiện chi nhánh vào kiểm tra thành viên và câu truy vấn, kể cả lịch sử.

## Guard và request context

Guard chung áp dụng cho mọi endpoint của ví dụ. Chỉ sau khi tìm thấy phiên mới gọi `ContextService.setIdentity`. Trích đúng phần đã xác minh cho các module khác. Mỗi HTTP request có context riêng. Job chạy ngoài HTTP phải có danh tính hệ thống và phạm vi công việc tường minh.

Phiên là nguồn duy nhất cho cả `GET /permissions` và `VerifiedPermissionGuard`. Guard toàn cục kiểm token trước. Guard Product đối chiếu `@HasPermission` sau đó, trước khi controller xử lý DTO. Dùng ID do middleware gắn lên response để nối log HTTP với audit. Bỏ qua các header tự khai quyền, tenant và request ID.

<!-- example: src/modules/identity/features/session/session.module.ts -->
```ts
import { createHash } from 'node:crypto';
import {
  ConflictException, Controller, Delete, ForbiddenException, Get, HttpCode, Injectable, Module, Res,
  UnauthorizedException, type CanActivate, type ExecutionContext,
} from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ContextService } from '@sdcorejs/nestjs';
import type { Request, Response } from 'express';
import { DataSource, type EntityManager } from 'typeorm';

export type Actor = Readonly<{
  tenant: string; actor: string; role: 'author' | 'approver' | null; scope: string;
  read: boolean; write: boolean;
}>;

function productPermissions({ read, write }: Actor) {
  const grants = write ? ['LIST', 'DETAIL', 'CREATE', 'UPDATE', 'DELETE'] : read ? ['LIST', 'DETAIL'] : [];
  return grants.map(action => 'MDM_PRODUCT_C_' + action);
}

@Injectable()
export class Identity {
  constructor(private readonly context: ContextService, private readonly db: DataSource) {}

  async authenticate(request: Request, requestId: string) {
    const token = /^Bearer ([\w.-]{1,256})$/.exec(request.headers.authorization ?? '')?.[1];
    if (!token) throw new UnauthorizedException();
    const hash = createHash('sha256').update(token).digest('hex');
    const [actor] = await this.db.query<Actor[]>(`
      SELECT tenant, actor, role, scope, product_read AS read, product_write AS write FROM app_sessions
      WHERE token_hash=$1 AND expires_at > clock_timestamp()`, [hash]);
    if (!actor) throw new UnauthorizedException();
    const scope = request.get('X-View-Scope');
    if ((request.method === 'PUT' || scope !== undefined) && scope !== actor.scope) {
      throw new ConflictException('STALE_VIEW');
    }
    this.context.setIdentity({
      userId: actor.actor, tenant: actor.tenant, roles: actor.role ? [actor.role] : [],
      permissions: productPermissions(actor),
    }, 'verified-principal', Object.freeze(actor));
    this.context.set('requestId', requestId);
  }

  current(): Actor {
    const actor = this.context.user as Actor | undefined;
    if (!actor || this.context.tenant !== actor.tenant || this.context.userId !== actor.actor) {
      throw new UnauthorizedException();
    }
    return actor;
  }

  forSales() {
    const user = this.current();
    if (!user.role) throw new ForbiddenException();
    return { ...user, role: user.role };
  }

  async lockSession(tx: EntityManager, user: Actor) {
    const rows = await tx.query(`SELECT 1 FROM app_sessions
      WHERE scope=$1 AND tenant=$2 AND actor=$3 AND role IS NOT DISTINCT FROM $4
      AND product_read=$5 AND product_write=$6
      AND expires_at > clock_timestamp() FOR SHARE`, [user.scope, user.tenant, user.actor, user.role, user.read, user.write]);
    if (!rows.length) throw new UnauthorizedException();
  }

  async revoke() {
    const { scope, tenant } = this.current();
    await this.db.query('DELETE FROM app_sessions WHERE scope=$1 AND tenant=$2', [scope, tenant]);
  }
}

@Injectable()
class SessionGuard implements CanActivate {
  constructor(private readonly identity: Identity) {}
  async canActivate(context: ExecutionContext) {
    const http = context.switchToHttp();
    const req = http.getRequest<Request>();
    const response = http.getResponse<Response>();
    const requestId = response.getHeader('X-Request-ID');
    if (typeof requestId !== 'string') throw new Error('Missing server request ID');
    await this.identity.authenticate(req, requestId);
    if (req.get('X-Include-View') === '1') {
      const { scope, write } = this.identity.current();
      response.set({ 'X-View-Scope': scope, 'X-Can-Write': write ? '1' : '0' });
    }
    return true;
  }
}

@Controller('session')
class SessionController {
  constructor(private readonly identity: Identity) {}
  @Get() read() {
    const { scope, read, write } = this.identity.current();
    return { scope, read, write };
  }
  @Delete() @HttpCode(204) logout() { return this.identity.revoke(); }
}

@Controller('permissions')
class PermissionsController {
  constructor(private readonly identity: Identity) {}

  @Get()
  list(@Res({ passthrough: true }) res: Response) {
    const actor = this.identity.current();
    res.setHeader('X-View-Scope', actor.scope);
    return productPermissions(actor);
  }
}

@Module({
  controllers: [SessionController, PermissionsController],
  providers: [Identity, { provide: APP_GUARD, useClass: SessionGuard }],
  exports: [Identity],
})
export class IdentityModule {}
```

## Quyền trên đơn hàng

Người lập đọc và chỉnh bản nháp của mình. Người duyệt cùng tenant chỉ đọc đơn đã gửi hoặc đã duyệt. Người lập không được duyệt đơn của chính mình kể cả khi đổi vai trò. Yêu cầu không có quyền xem bản ghi nhận 404 cho cả chi tiết và lịch sử. Sai quyền thao tác trên bản ghi đã thấy nhận 403.

Kiểm tra phiên khi vào request và kiểm tra lại trong giao dịch sau khi chờ khóa đơn. Thu hồi phiên trước khi lấy khóa phiên sẽ chặn lần ghi. Khi khóa chia sẻ đã cấp, thao tác thu hồi chờ giao dịch kết thúc. Không cam kết hủy một giao dịch đã commit.

## Nghiệm thu

- [ ] Hai tenant trùng mã đơn vẫn đọc đúng dữ liệu khi gọi đồng thời.
- [ ] Từ chối phiên cũ, phiên đã thu hồi và hành động tự duyệt.
- [ ] Từ chối truy cập Sales khi phiên chỉ có quyền Product và ngược lại.
- [ ] Kiểm cả quyền xem lịch sử và quyền ghi ngay trong transaction.
