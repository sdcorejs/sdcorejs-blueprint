# shadcn/ui React

Host cấp Props và module ./item-link theo framework. Mảng items là dữ liệu của trang hiện tại, statusText là nhãn đã dịch.

## Desktop

<!-- example: examples/product-list/shadcn-ui/desktop.tsx -->
~~~tsx
import {
  Table, TableBody, TableHeader, TableHead, TableRow, TableCell,
} from '@/components/ui/table'
import { ItemLink } from './item-link'

export function ProductTable({ items }: Props) {
  return <Table>
    <TableHeader><TableRow>
      {['Mã', 'Tên', 'Trạng thái'].map(label =>
        <TableHead key={label}>{label}</TableHead>
      )}
    </TableRow></TableHeader>
    <TableBody>
      {items.map(item => <TableRow key={item.id}>
        <TableCell>
          <ItemLink href={'/products/' + item.id}>{item.code}</ItemLink>
        </TableCell>
        <TableCell>{item.name}</TableCell>
        <TableCell>{item.statusText}</TableCell>
      </TableRow>)}
    </TableBody>
  </Table>
}
~~~

## Mobile

<!-- example: examples/product-list/shadcn-ui/mobile.tsx -->
~~~tsx
import { Card } from '@/components/ui/card'
import { ItemLink } from './item-link'

export function ProductCards({ items }: Props) {
  return <ul>
    {items.map(item => (
      <li key={item.id}>
        <ItemLink href={'/products/' + item.id}>
          <Card>
            <strong>{item.name}</strong>
            <div>{item.code} · {item.statusText}</div>
          </Card>
        </ItemLink>
      </li>
    ))}
  </ul>
}
~~~
