# Next.js

Dùng App Router. Cung cấp ItemLink bằng next/link. Đặt phần có sự kiện trong Client Component và kiểm tra quyền ghi trên máy chủ.

| Vai trò | Component |
| --- | --- |
| link | next/link |

<!-- example: nextjs/item-link.tsx -->
~~~tsx
import Link from 'next/link'
import type { ReactNode } from 'react'

type Props = { href: string; children: ReactNode }

export function ItemLink({ href, children }: Props) {
  return <Link href={href}>{children}</Link>
}
~~~
