import * as React from 'react'
import { Progress as AntProgress } from 'antd'
import { cn } from '@/lib/utils'

/**
 * `bg-<màu>` của Tailwind → biến màu theme tương ứng (`var(--color-<màu>)`) cho strokeColor,
 * để `indicatorClassName` cũ vẫn đổi được màu thanh.
 */
function strokeFrom(indicatorClassName?: string) {
  const match = indicatorClassName?.match(/(?:^|\s)bg-([a-z0-9-]+)(?:\s|$)/)
  return match ? `var(--color-${match[1]})` : undefined
}

/** Thanh tiến trình = antd Progress dạng line, không hiện số (điểm mảng / xếp hạng). */
function Progress({
  className,
  value,
  indicatorClassName,
  ...props
}: Omit<React.ComponentProps<'div'>, 'children'> & {
  value?: number | null
  indicatorClassName?: string
}) {
  const safe = typeof value === 'number' ? Math.max(0, Math.min(100, value)) : 0
  return (
    <AntProgress
      data-slot="progress"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={safe}
      percent={safe}
      showInfo={false}
      strokeColor={strokeFrom(indicatorClassName)}
      className={cn('ui-progress w-full', className)}
      {...props}
    />
  )
}

export { Progress }
