import * as React from 'react'
import { Slot } from 'radix-ui'
import { cn } from '@/lib/utils'

/** Nhãn trường: thẻ <label> trần, kiểu giống nhãn Form antd (14px, đậm 600, màu chữ chính). */
function Label({
  className,
  asChild = false,
  ...props
}: React.ComponentProps<'label'> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : 'label'
  return (
    <Comp
      data-slot="label"
      className={cn(
        'text-foreground flex items-center gap-2 text-sm leading-snug font-semibold select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50',
        className,
      )}
      {...props}
    />
  )
}

export { Label }
