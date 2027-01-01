# Material UI

Host cấp Props và module ./item-link theo framework. Mảng items là dữ liệu của trang hiện tại, statusText là nhãn đã dịch.

## Desktop

<!-- example: examples/product-list/material-ui/desktop.tsx -->
~~~tsx
import {
  Table, TableBody, TableHead, TableRow, TableCell,
} from '@mui/material'
import { ItemLink } from './item-link'

export function ProductTable({ items }: Props) {
  return <Table>
    <TableHead><TableRow>
      {['Mã', 'Tên', 'Trạng thái'].map(label =>
        <TableCell key={label}>{label}</TableCell>
      )}
    </TableRow></TableHead>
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

<!-- example: examples/product-list/material-ui/mobile.tsx -->
~~~tsx
import { Card } from '@mui/material'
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
