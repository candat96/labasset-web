import { DoubleLeftOutlined, DoubleRightOutlined } from '@ant-design/icons'
import { Button, Pagination } from 'antd'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import { pagerItemRender } from './pager-items'

/**
 * Dãy số trang `« ‹ 1 2 3 … 10 › »` theo §Chuẩn thành phần → Bảng dữ liệu.
 * Luôn hiện trang đầu và trang cuối; quanh trang hiện tại hiện tối đa hai trang mỗi bên.
 * (Hàm thuần, giữ để tính dải trang ở nơi khác; phần vẽ dùng antd Pagination.)
 */
export function pageWindow(page: number, pages: number, span = 2): (number | 'gap')[] {
  if (pages <= 1) return [1]
  const wanted = new Set<number>([1, pages, page])
  for (let i = 1; i <= span; i++) {
    if (page - i >= 1) wanted.add(page - i)
    if (page + i <= pages) wanted.add(page + i)
  }
  const sorted = [...wanted].sort((a, b) => a - b)
  const out: (number | 'gap')[] = []
  sorted.forEach((n, i) => {
    if (i > 0 && n - (sorted[i - 1] as number) > 1) out.push('gap')
    out.push(n)
  })
  return out
}

/** Thanh chuyển trang theo số trang (antd Pagination) kèm nút về trang đầu / trang cuối. */
export function TablePager({
  page,
  pages,
  onPageChange,
  className,
}: {
  page: number
  pages: number
  onPageChange: (page: number) => void
  className?: string
}) {
  const { t } = useTranslation()
  const go = (n: number) => onPageChange(Math.min(Math.max(1, n), pages))
  return (
    <nav
      aria-label={t('table.pagination', { defaultValue: 'Phân trang' })}
      data-testid="table-pager"
      className={cn('flex items-center gap-1', className)}
    >
      <Button
        type="text"
        size="small"
        icon={<DoubleLeftOutlined aria-hidden />}
        aria-label={t('table.first', { defaultValue: 'Trang đầu' })}
        disabled={page <= 1}
        onClick={() => go(1)}
      />
      <Pagination
        size="small"
        current={page}
        pageSize={1}
        total={Math.max(1, pages)}
        showSizeChanger={false}
        onChange={go}
        itemRender={pagerItemRender({
          prev: t('table.prev'),
          next: t('table.next'),
          current: page,
        })}
      />
      <Button
        type="text"
        size="small"
        icon={<DoubleRightOutlined aria-hidden />}
        aria-label={t('table.last', { defaultValue: 'Trang cuối' })}
        disabled={page >= pages}
        onClick={() => go(pages)}
      />
    </nav>
  )
}
