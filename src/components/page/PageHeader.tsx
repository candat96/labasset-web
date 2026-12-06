import type { ReactNode } from 'react'
import { Flex, Typography } from 'antd'
import { ArrowLeft } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { Button } from '@/components/ui/button'
import { findMenuItem } from '@/routes/menu'
import { cn } from '@/lib/utils'

/**
 * Tiêu đề trang kiểu clinic-web (`.page-title` 22/700): nút quay lại, eyebrow, badge cạnh
 * title, dòng mô tả hoặc `meta` (chip icon + text), nút hành động bên phải.
 */
export function PageHeader({
  title,
  description,
  actions,
  badge,
  meta,
  eyebrow,
  back,
  className,
}: {
  title: string
  description?: string
  actions?: ReactNode
  badge?: ReactNode
  /** Hàng chip ngữ cảnh dưới title (khoa · người · ngày…). */
  meta?: ReactNode
  /** Nhãn nhỏ phía trên title (ví dụ "Phiếu yêu cầu"). */
  eyebrow?: string
  /**
   * Nút quay lại. Để trống thì trang cấp 2 (đường dẫn sâu hơn mục menu khớp)
   * tự có nút về trang danh sách; truyền đường dẫn để đổi đích, `false` để tắt.
   */
  back?: string | false
  className?: string
}) {
  const { pathname } = useLocation()
  const found = findMenuItem(pathname)
  const backTo =
    back === false
      ? undefined
      : (back ?? (found && pathname !== found.item.path ? found.item.path : undefined))
  return (
    <div
      className={cn('mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2', className)}
    >
      <div className="flex min-w-0 items-start gap-2">
        {backTo && (
          <Button asChild variant="ghost" size="icon-sm" className="shrink-0">
            <Link to={backTo} aria-label="Quay lại" data-testid="page-back">
              <ArrowLeft aria-hidden />
            </Link>
          </Button>
        )}
        <div className="min-w-0">
          {eyebrow && (
            <Typography.Text
              type="secondary"
              className="mb-0.5 block text-[12px] font-semibold tracking-[0.06em] uppercase"
            >
              {eyebrow}
            </Typography.Text>
          )}
          <Flex wrap align="center" gap="6px 12px">
            <h1 className="page-title">{title}</h1>
            {badge}
          </Flex>
          {description && (
            <Typography.Paragraph
              type="secondary"
              className="mt-0.5 max-w-2xl text-[13px]"
              style={{ marginBottom: 0 }}
            >
              {description}
            </Typography.Paragraph>
          )}
          {meta && (
            <div className="text-muted-foreground mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px]">
              {meta}
            </div>
          )}
        </div>
      </div>
      {actions && (
        // max-w-full: màn hẹp thì nhóm nút tự xuống hàng thay vì tràn ngang khỏi trang.
        <Flex wrap align="center" gap={8} className="max-w-full shrink-0">
          {actions}
        </Flex>
      )}
    </div>
  )
}

/** Một mục meta: icon 14 + text. */
export function PageMeta({ icon, children }: { icon?: ReactNode; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 [&_svg]:size-3.5 [&_svg]:shrink-0 [&_svg]:opacity-70">
      {icon}
      <span className="truncate">{children}</span>
    </span>
  )
}
