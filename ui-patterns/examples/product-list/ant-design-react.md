# Ant Design React

Host cấp Props và module ./item-link theo framework. Mảng items là dữ liệu của trang hiện tại, statusText là nhãn đã dịch.

## Desktop

<!-- example: examples/product-list/ant-design-react/desktop.tsx -->
~~~tsx
import { Table } from 'antd'
import { ItemLink } from './item-link'

export function ProductTable({ items }: Props) {
  return <Table rowKey="id" dataSource={items} pagination={false}
    columns={[
      { title: 'Mã', key: 'code', render: (_, item) => (
        <ItemLink href={'/products/' + item.id}>
          {item.code}
        </ItemLink>
      ) },
      { title: 'Tên', dataIndex: 'name' },
      { title: 'Trạng thái', dataIndex: 'statusText' },
    ]}
  />
}
~~~

## Mobile

<!-- example: examples/product-list/ant-design-react/mobile.tsx -->
~~~tsx
import { Card } from 'antd'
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
