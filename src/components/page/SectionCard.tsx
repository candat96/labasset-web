import type { ReactNode } from 'react'
import { Card, theme } from 'antd'
import { cn } from '@/lib/utils'

/**
 * Khối nội dung chuẩn của trang = antd Card: tiêu đề (+ mô tả) ở phần head, `actions` ở `extra`,
 * `footer` tuỳ chọn ngăn cách bằng viền trên. Thân thẻ padding 24 (`flush` = sát mép cho bảng/danh sách);
 * `bodyClassName` gộp vào thân nên `pt-0`, `space-y-4`… ở chỗ gọi vẫn có tác dụng.
 */
export function SectionCard({
  title,
  description,
  actions,
  children,
  footer,
  className,
  bodyClassName,
  flush = false,
}: {
  title?: ReactNode
  description?: ReactNode
  actions?: ReactNode
  children: ReactNode
  footer?: ReactNode
  className?: string
  bodyClassName?: string
  /** Nội dung sát mép (bảng/danh sách) — bỏ padding thân. */
  flush?: boolean
}) {
  const { token } = theme.useToken()
  const hasHead = !!(title || actions)
  return (
    <Card
      variant="outlined"
      className={cn('ui-section-card', className)}
      title={
        hasHead ? (
          <div className="min-w-0 py-3">
            {title && <h2 className="m-0 text-[16px] leading-6 font-bold">{title}</h2>}
            {description && (
              <p
                className="m-0 mt-0.5 text-[14px] leading-5 font-normal whitespace-normal"
                style={{ color: token.colorTextSecondary }}
              >
                {description}
              </p>
            )}
          </div>
        ) : undefined
      }
      extra={actions ? <div className="flex items-center gap-2">{actions}</div> : undefined}
      styles={{ body: { padding: 0 }, title: { whiteSpace: 'normal' } }}
    >
      <div className={cn(!flush && 'p-6', bodyClassName)}>{children}</div>
      {footer && (
        <footer
          className="px-6 py-3"
          style={{ borderTop: `1px solid ${token.colorBorderSecondary}` }}
        >
          {footer}
        </footer>
      )}
    </Card>
  )
}
