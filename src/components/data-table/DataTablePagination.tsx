import { Grid, Pagination, Tag } from 'antd'
import { useTranslation } from 'react-i18next'
import { formatNumber } from '@/lib/format/number'
import { pagerItemRender } from './pager-items'

export const PAGE_SIZES = [20, 50, 100]

/**
 * Chân bảng: "Hiển thị x–y / N" + số dòng đang chọn bên trái, antd Pagination
 * (chọn số dòng mỗi trang) bên phải. Đổi số dòng chỉ gọi `onLimitChange`
 * (useServerTable tự về trang 1).
 */
export function DataTablePagination({
  page,
  limit,
  total,
  selectedCount = 0,
  onPageChange,
  onLimitChange,
}: {
  page: number
  limit: number
  total: number
  /** Số dòng đang chọn (badge khi > 0). */
  selectedCount?: number
  onPageChange: (page: number) => void
  onLimitChange: (limit: number) => void
}) {
  const { t } = useTranslation()
  // Điện thoại (xs < 576px): bỏ ô chọn số dòng, ít số trang hơn để thanh phân trang không xuống dòng.
  const narrow = Grid.useBreakpoint().xs === true
  const from = total === 0 ? 0 : (page - 1) * limit + 1
  const to = Math.min(page * limit, total)
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-(--c-border) px-4 py-2.5 text-[13px]">
      <div className="text-muted-foreground flex items-center gap-2">
        <span>
          {t('table.showing', {
            from: formatNumber(from),
            to: formatNumber(to),
            total: formatNumber(total),
          })}
        </span>
        {selectedCount > 0 && (
          <Tag color="processing" bordered={false} data-testid="table-selected-count">
            {t('table.selected', { count: selectedCount })}
          </Tag>
        )}
      </div>
      <Pagination
        current={page}
        pageSize={limit}
        total={total}
        showSizeChanger={!narrow}
        showLessItems={narrow}
        size={narrow ? 'small' : 'default'}
        pageSizeOptions={PAGE_SIZES}
        onChange={(nextPage, nextSize) => {
          if (nextSize !== limit) onLimitChange(nextSize)
          else onPageChange(nextPage)
        }}
        itemRender={pagerItemRender({
          prev: t('table.prev'),
          next: t('table.next'),
          current: page,
        })}
      />
    </div>
  )
}
