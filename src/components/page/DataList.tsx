import type { ReactNode } from 'react'
import { Descriptions, Typography } from 'antd'
import { cn } from '@/lib/utils'

export interface DataListItem {
  label: ReactNode
  value: ReactNode
  /** Chiếm cả hàng (mô tả dài). */
  full?: boolean
}

/** Số cột theo breakpoint: 1 cột trên điện thoại, đủ `columns` từ màn rộng. */
const COLUMN = {
  1: { xs: 1, sm: 1, md: 1, lg: 1, xl: 1, xxl: 1 },
  2: { xs: 1, sm: 2, md: 2, lg: 2, xl: 2, xxl: 2 },
  3: { xs: 1, sm: 2, md: 2, lg: 2, xl: 3, xxl: 3 },
} as const

/**
 * Danh sách nhãn/giá trị cho màn chi tiết = antd Descriptions (nhãn trên, giá trị dưới).
 * `columns` 1–3; giá trị rỗng hiện "—".
 */
export function DataList({
  items,
  columns = 2,
  className,
}: {
  items: DataListItem[]
  columns?: 1 | 2 | 3
  className?: string
}) {
  return (
    <Descriptions
      className={cn('ui-data-list', className)}
      layout="vertical"
      size="small"
      colon={false}
      column={COLUMN[columns]}
      items={items.map((item, i) => ({
        key: i,
        label: item.label,
        // Mục `full` luôn bắt đầu hàng mới: mục ngay trước nó cũng "filled" để khép hàng.
        span: item.full || items[i + 1]?.full ? 'filled' : 1,
        children:
          item.value === null || item.value === undefined || item.value === '' ? (
            <Typography.Text type="secondary">—</Typography.Text>
          ) : (
            <span className="font-medium break-words">{item.value}</span>
          ),
      }))}
    />
  )
}
