import * as React from 'react'
import { Divider } from 'antd'
import { cn } from '@/lib/utils'

/** Đường kẻ = antd Divider; mặc định không margin (Tailwind `my-*`/`mx-*` ở chỗ gọi thì giữ). */
function Separator({
  className,
  orientation = 'horizontal',
  decorative = true,
  style,
  ...props
}: Omit<React.ComponentProps<'div'>, 'children'> & {
  orientation?: 'horizontal' | 'vertical'
  decorative?: boolean
}) {
  const hasMargin = /(^|\s)-?m[xytblrse]?-/.test(className ?? '')
  return (
    <Divider
      data-slot="separator"
      type={orientation}
      role={decorative ? 'none' : 'separator'}
      aria-orientation={decorative ? undefined : orientation}
      className={cn(orientation === 'vertical' && 'h-full', className)}
      style={{ ...(hasMargin ? null : { margin: 0 }), ...style }}
      {...props}
    />
  )
}

export { Separator }
