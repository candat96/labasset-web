import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ColumnDef } from '@tanstack/react-table'
import { renderWithProviders } from '@/test/utils'
import { DataTable } from './DataTable'
import type { ServerTableParams } from './useServerTable'

type Row = { id: string; code: string; name: string }
const columns: ColumnDef<Row>[] = [
  { accessorKey: 'code', header: 'Mã', meta: { label: 'Mã' } },
  { accessorKey: 'name', header: 'Tên', meta: { label: 'Tên' } },
]
const params: ServerTableParams = { page: 1, limit: 20, q: '', filters: {} }
const base = {
  tableId: 't',
  columns,
  params,
  onPageChange: vi.fn(),
  onLimitChange: vi.fn(),
}

it('shows a loading spinner over the table while loading', () => {
  const { container } = renderWithProviders(
    <DataTable {...base} data={undefined} total={0} isLoading />,
  )
  // antd Table `loading`: lớp Spin phủ bảng, báo bận cho trình đọc màn hình
  expect(container.querySelector('.ant-spin-spinning[aria-busy="true"]')).toBeInTheDocument()
  expect(screen.queryByText('Chưa có dữ liệu')).not.toBeInTheDocument()
})

it('shows error with retry', async () => {
  const onRetry = vi.fn()
  renderWithProviders(
    <DataTable
      {...base}
      data={undefined}
      total={0}
      isLoading={false}
      error={new Error('boom')}
      onRetry={onRetry}
    />,
  )
  expect(screen.getByText('boom')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Thử lại' }))
  expect(onRetry).toHaveBeenCalled()
})

it('shows empty state', () => {
  renderWithProviders(<DataTable {...base} data={[]} total={0} isLoading={false} />)
  expect(screen.getByText('Chưa có dữ liệu')).toBeInTheDocument()
})

it('renders rows and pagination text', () => {
  renderWithProviders(
    <DataTable
      {...base}
      data={[
        { id: '1', code: 'A', name: 'Khoa A' },
        { id: '2', code: 'B', name: 'Khoa B' },
      ]}
      total={42}
      isLoading={false}
    />,
  )
  expect(screen.getByText('Khoa A')).toBeInTheDocument()
  expect(screen.getByText('Hiển thị 1–20 / 42')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Trang trước' })).toBeDisabled()
  expect(screen.getByRole('button', { name: 'Trang sau' })).toBeEnabled()
})

it('hides a column via toggle and persists', async () => {
  renderWithProviders(
    <DataTable
      {...base}
      data={[{ id: '1', code: 'A', name: 'Khoa A' }]}
      total={1}
      isLoading={false}
    />,
  )
  expect(screen.getByRole('columnheader', { name: 'Tên' })).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Cột' }))
  await userEvent.click(await screen.findByRole('checkbox', { name: 'Tên' }))
  expect(screen.queryByRole('columnheader', { name: 'Tên' })).not.toBeInTheDocument()
  expect(JSON.parse(localStorage.getItem('labasset.table.t') ?? '{}')).toEqual({ name: false })
})

it('labels columns from header when meta.label is missing and omits non-hideable columns', async () => {
  const cols: ColumnDef<Row>[] = [
    { accessorKey: 'code', header: 'Mã' },
    { accessorKey: 'name', header: 'Tên' },
    { id: 'select', header: '', enableHiding: false, cell: () => null },
  ]
  renderWithProviders(
    <DataTable
      {...base}
      columns={cols}
      data={[{ id: '1', code: 'A', name: 'Khoa A' }]}
      total={1}
      isLoading={false}
    />,
  )
  await userEvent.click(screen.getByRole('button', { name: 'Cột' }))
  expect(await screen.findByRole('checkbox', { name: 'Mã' })).toBeInTheDocument()
  expect(screen.getByRole('checkbox', { name: 'Tên' })).toBeInTheDocument()
  expect(screen.queryByRole('checkbox', { name: 'select' })).not.toBeInTheDocument()
})

it('sortable header is a named button and maps clicks to onSortChange', async () => {
  const onSortChange = vi.fn()
  renderWithProviders(
    <DataTable
      {...base}
      onSortChange={onSortChange}
      data={[{ id: '1', code: 'A', name: 'Khoa A' }]}
      total={1}
      isLoading={false}
    />,
  )
  await userEvent.click(screen.getByRole('button', { name: 'Sắp xếp: Mã' }))
  expect(onSortChange).toHaveBeenLastCalledWith('code', 'asc')
})

it('row click passes the original row', async () => {
  const onRowClick = vi.fn()
  renderWithProviders(
    <DataTable
      {...base}
      onRowClick={onRowClick}
      data={[{ id: '1', code: 'A', name: 'Khoa A' }]}
      total={1}
      isLoading={false}
    />,
  )
  await userEvent.click(screen.getByText('Khoa A'))
  expect(onRowClick).toHaveBeenCalledWith({ id: '1', code: 'A', name: 'Khoa A' })
})

it('ignores stored visibility for non-hideable columns', () => {
  localStorage.setItem('labasset.table.t', JSON.stringify({ select: false }))
  const cols: ColumnDef<Row>[] = [
    { accessorKey: 'code', header: 'Mã' },
    {
      id: 'select',
      header: '',
      enableHiding: false,
      cell: () => <input type="checkbox" aria-label="Chọn dòng" />,
    },
  ]
  renderWithProviders(
    <DataTable
      {...base}
      columns={cols}
      data={[{ id: '1', code: 'A', name: 'Khoa A' }]}
      total={1}
      isLoading={false}
    />,
  )
  expect(screen.getByRole('checkbox', { name: 'Chọn dòng' })).toBeInTheDocument()
})
