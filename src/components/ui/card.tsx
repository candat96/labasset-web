import * as React from 'react'
import { Card as AntCard } from 'antd'
import { cn } from '@/lib/utils'

/**
 * Thẻ = antd Card (viền mảnh, bo góc theo theme). Thân thẻ không padding và kế thừa `gap`
 * của thẻ (global.css, mục "ui/*") nên CardHeader / CardContent / CardFooter xếp như cũ
 * và class Tailwind ở chỗ gọi (gap-5, py-7…) vẫn có tác dụng.
 */
function Card({ className, children, title: _title, ...props }: React.ComponentProps<'div'>) {
  return (
    <AntCard
      data-slot="card"
      variant="outlined"
      className={cn('ui-card flex flex-col gap-6 py-6', className)}
      styles={{ body: { padding: 0 } }}
      {...props}
    >
      {children}
    </AntCard>
  )
}

function CardHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-header"
      className={cn(
        '@container/card-header grid auto-rows-min grid-rows-[auto_auto] items-start gap-1.5 px-6 has-data-[slot=card-action]:grid-cols-[1fr_auto] [.border-b]:pb-6',
        className,
      )}
      {...props}
    />
  )
}

/** Tiêu đề 16/700 như `.ant-card-head-title`. */
function CardTitle({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-title"
      className={cn('text-foreground text-base leading-snug font-bold', className)}
      {...props}
    />
  )
}

function CardDescription({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-description"
      className={cn('text-muted-foreground text-sm', className)}
      {...props}
    />
  )
}

function CardAction({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-action"
      className={cn('col-start-2 row-span-2 row-start-1 self-start justify-self-end', className)}
      {...props}
    />
  )
}

function CardContent({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="card-content" className={cn('px-6', className)} {...props} />
}

function CardFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-footer"
      className={cn('flex items-center px-6 [.border-t]:pt-6', className)}
      {...props}
    />
  )
}

export { Card, CardHeader, CardFooter, CardTitle, CardAction, CardDescription, CardContent }
