import * as React from 'react'
import { cn } from '@/lib/utils'

/**
 * Khối xương chờ tải: dải sáng chạy như `Skeleton active` của antd (global.css, `.ui-skeleton`).
 * Kích thước lấy từ className ở chỗ gọi (h-7 w-48, size-10…).
 */
function Skeleton({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div data-slot="skeleton" className={cn('ui-skeleton rounded-sm', className)} {...props} />
  )
}

export { Skeleton }
