# React

Ứng dụng cung cấp ItemLink và giữ truy vấn ở component cha. Ví dụ dùng liên kết HTML, có thể thay bằng router của ứng dụng.

| Vai trò | Component |
| --- | --- |
| link | a[href] |

<!-- example: react/item-link.tsx -->
~~~tsx
import type { ReactNode } from 'react'

type Props = { href: string; children: ReactNode }

export function ItemLink({ href, children }: Props) {
  return <a href={href}>{children}</a>
}
~~~
