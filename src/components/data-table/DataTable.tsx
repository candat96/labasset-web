import { isValidElement, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
  type Row,
  type SortingState,
  type VisibilityState,
} from '@tanstack/react-table'
import { Table as AntTable, type TableColumnsType, type TableProps } from 'antd'
import { useTranslation } from 'react-i18next'
import { EmptyState } from '@/components/page/EmptyState'
import { ErrorState } from '@/components/page/ErrorState'
import { cn } from '@/lib/utils'
import { FilterBar } from '@/components/filter-bar'
import { ColumnToggle } from './ColumnToggle'
import { columnLabel } from './column-label'
import { DataTablePagination } from './DataTablePagination'
import type { ServerTableParams } from './useServerTable'

export interface DataTableProps<T> {
  /** Khoá lưu cột ẩn/hiện trong localStorage */
  tableId: string
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  columns: ColumnDef<T, any>[]
  data: T[] | undefined
  total: number
  params: ServerTableParams
  onPageChange: (page: number) => void
  onLimitChange: (limit: number) => void
  onSortChange?: (sort?: string, order?: 'asc' | 'desc') => void
  isLoading: boolean
  error?: unknown
  onRetry?: () => void
  toolbarLeft?: ReactNode
  toolbarRight?: ReactNode
  emptyTitle?: string
  emptyDescription?: string
  emptyAction?: ReactNode
  /** Số dòng đang chọn — hiện badge cạnh phân trang khi > 0. */
  selectedCount?: number
  getRowId?: (row: T) => string
  onRowClick?: (row: T) => void
  /**
   * Trạng thái ẩn/hiện mặc định cho cột chưa có lựa chọn trong localStorage.
   * Lựa chọn đã lưu của người dùng luôn thắng giá trị mặc định này.
   */
  initialVisibility?: VisibilityState
}

const storageKey = (id: string) => `labasset.table.${id}`

function readVisibility(id: string): VisibilityState | null {
  try {
    const raw = localStorage.getItem(storageKey(id))
    return raw ? (JSON.parse(raw) as VisibilityState) : null
  } catch {
    return null
  }
}

/** Bỏ trạng thái ẩn cũ của cột không cho ẩn (nếu không sẽ kẹt ẩn vĩnh viễn). */
function withoutLocked<T>(
  visibility: VisibilityState,
  columns: ColumnDef<T, unknown>[],
): VisibilityState {
  const next = { ...visibility }
  for (const column of columns) {
    if (column.enableHiding !== false) continue
    const key =
      column.id ??
      ('accessorKey' in column && typeof column.accessorKey === 'string'
        ? column.accessorKey
        : undefined)
    if (key) delete next[key]
  }
  return next
}

/**
 * Bảng dữ liệu phía server. TanStack Table vẫn là "bộ máy" trạng thái (cột, ẩn/hiện,
 * sắp xếp, ô) nên mọi `ColumnDef` ở nơi dùng giữ nguyên; phần vẽ là antd `Table`:
 * cột antd dựng từ các cột lá đang hiện, tiêu đề/ô vẽ bằng `flexRender` của TanStack.
 * Sắp xếp: antd `sortOrder` lấy từ `params.sort/order`, bấm tiêu đề → `onSortChange`.
 */
export function DataTable<T>({
  tableId,
  columns,
  data,
  total,
  params,
  onPageChange,
  onLimitChange,
  onSortChange,
  isLoading,
  error,
  onRetry,
  toolbarLeft,
  toolbarRight,
  emptyTitle,
  emptyDescription,
  emptyAction,
  selectedCount,
  getRowId,
  onRowClick,
  initialVisibility,
}: DataTableProps<T>) {
  const { t } = useTranslation()
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(() =>
    withoutLocked({ ...initialVisibility, ...(readVisibility(tableId) ?? {}) }, columns),
  )
  useEffect(() => {
    try {
      localStorage.setItem(storageKey(tableId), JSON.stringify(columnVisibility))
    } catch {
      /* bỏ qua */
    }
  }, [tableId, columnVisibility])

  const sorting = useMemo<SortingState>(
    () => (params.sort ? [{ id: params.sort, desc: params.order === 'desc' }] : []),
    [params.sort, params.order],
  )

  const table = useReactTable({
    data: data ?? [],
    columns,
    state: { columnVisibility, sorting },
    onColumnVisibilityChange: setColumnVisibility,
    onSortingChange: (updater) => {
      const next = typeof updater === 'function' ? updater(sorting) : updater
      const s = next[0]
      onSortChange?.(s?.id, s ? (s.desc ? 'desc' : 'asc') : undefined)
    },
    manualPagination: true,
    manualSorting: true,
    enableSorting: !!onSortChange,
    rowCount: total,
    getRowId,
    getCoreRowModel: getCoreRowModel(),
  })

  const hasFilterBar = isValidElement(toolbarLeft) && toolbarLeft.type === FilterBar
  const leafHeaders = table.getHeaderGroups().at(-1)?.headers ?? []

  const antColumns: TableColumnsType<Row<T>> = leafHeaders.map((h) => {
    const column = h.column
    const meta = column.columnDef.meta
    const canSort = column.getCanSort()
    const dir = column.getIsSorted()
    const header = h.isPlaceholder ? null : flexRender(column.columnDef.header, h.getContext())
    return {
      key: column.id,
      align: meta?.align,
      width: meta?.width,
      ellipsis: meta?.ellipsis ? { showTitle: true } : undefined,
      fixed: meta?.fixed,
      className: cn(meta?.align === 'right' && 'tabular-nums', meta?.className),
      sorter: canSort,
      sortOrder: canSort
        ? dir === 'asc'
          ? 'ascend'
          : dir === 'desc'
            ? 'descend'
            : null
        : undefined,
      sortDirections: ['ascend', 'descend'],
      showSorterTooltip: false,
      // Tiêu đề sắp xếp được là một nút có tên "Sắp xếp: <cột>" cho bàn phím / đọc màn
      // hình; bấm nút thì sự kiện nổi lên ô tiêu đề và antd đổi chiều sắp xếp.
      title: canSort ? (
        <button
          type="button"
          className="cursor-pointer border-0 bg-transparent p-0 font-[inherit] text-inherit"
          aria-label={`${t('table.sort')}: ${columnLabel(column)}`}
        >
          {header}
        </button>
      ) : (
        header
      ),
      render: (_: unknown, row: Row<T>) => {
        const cell = row.getVisibleCells().find((c) => c.column.id === column.id)
        return cell ? flexRender(cell.column.columnDef.cell, cell.getContext()) : null
      },
    }
  })

  const onChange: TableProps<Row<T>>['onChange'] = (_pagination, _filters, sorter, extra) => {
    if (extra.action !== 'sort' || !onSortChange) return
    const s = Array.isArray(sorter) ? sorter[0] : sorter
    const id = s?.order ? String(s.columnKey ?? '') : ''
    if (!id) onSortChange(undefined, undefined)
    else onSortChange(id, s?.order === 'descend' ? 'desc' : 'asc')
  }

  const rows = error ? [] : table.getRowModel().rows
  let emptyText: ReactNode
  if (isLoading) emptyText = <div className="h-40" aria-hidden />
  else if (error) emptyText = <ErrorState error={error} onRetry={onRetry} />
  else
    emptyText = (
      <EmptyState
        title={emptyTitle ?? t('table.empty')}
        description={emptyDescription}
        action={emptyAction}
      />
    )

  return (
    <div className="bg-card shadow-card overflow-hidden rounded-md" data-slot="data-table">
      {/* Màn dùng FilterPanel đặt bộ lọc ở ngoài bảng, khi đó thanh này chỉ còn nút
          "Cột" — thu gọn lại thay vì để một dải trắng rỗng cao bằng hàng lọc. */}
      <div
        className={cn(
          // Màn hẹp: bộ lọc chiếm trọn một hàng, nút bên phải xuống hàng dưới (không bóp ô lọc).
          'bg-card flex flex-wrap items-end justify-between gap-3 border-b border-(--c-border) px-4',
          toolbarLeft ? 'py-3' : 'py-2',
        )}
      >
        <div className="max-sm:basis-full min-w-0 flex-1">
          {toolbarLeft && (hasFilterBar ? toolbarLeft : <FilterBar>{toolbarLeft}</FilterBar>)}
        </div>
        <div className="ml-auto flex shrink-0 flex-wrap items-center gap-2">
          {toolbarRight}
          <ColumnToggle table={table} />
        </div>
      </div>
      <AntTable<Row<T>>
        size="middle"
        columns={antColumns}
        dataSource={rows}
        rowKey={(row) => row.id}
        loading={isLoading}
        pagination={false}
        scroll={{ x: 'max-content' }}
        locale={{ emptyText }}
        onChange={onChange}
        rowClassName={onRowClick ? 'row-clickable' : undefined}
        onRow={onRowClick ? (row) => ({ onClick: () => onRowClick(row.original) }) : undefined}
      />
      {!error && (
        <DataTablePagination
          page={params.page}
          limit={params.limit}
          total={total}
          selectedCount={selectedCount}
          onPageChange={onPageChange}
          onLimitChange={onLimitChange}
        />
      )}
    </div>
  )
}
