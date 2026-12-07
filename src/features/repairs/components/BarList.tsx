import { useTranslation } from 'react-i18next'
import { BarChart3 } from 'lucide-react'
import { EmptyState } from '@/components/page/EmptyState'

/**
 * Danh sách thanh ngang: nhãn + giá trị trên một dòng, thanh tỉ lệ chạy hết bề ngang
 * bên dưới. (Trước đây dùng SVG giữ tỉ lệ khung nên thanh co lại ~100px ở giữa thẻ.)
 */
export function BarList({
  items,
  ariaLabel,
}: {
  items: { label: string; value: number; hint?: string }[]
  ariaLabel: string
}) {
  const { t } = useTranslation()
  const max = Math.max(...items.map((item) => item.value), 1)
  if (items.length === 0) return <EmptyState icon={BarChart3} title={t('table.empty')} />
  return (
    <ul aria-label={ariaLabel} className="m-0 list-none space-y-3.5 p-0">
      {items.map((item) => (
        <li key={item.label} className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-3 text-[13px]">
            <span className="min-w-0 truncate font-medium" title={item.label}>
              {item.label}
            </span>
            <span className="text-muted-foreground shrink-0 font-medium tabular-nums">
              {item.hint ?? item.value}
            </span>
          </div>
          <div className="bg-muted h-2 w-full overflow-hidden rounded-full" aria-hidden>
            <div
              className="bg-primary h-full rounded-full"
              style={{ width: `${Math.max((item.value / max) * 100, item.value > 0 ? 2 : 0)}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  )
}
