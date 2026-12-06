import * as React from 'react'
import { Avatar as AntAvatar } from 'antd'
import { cn } from '@/lib/utils'

const SIZE = { sm: 24, default: 32, lg: 40 } as const

/** Ảnh đại diện (chỉ mang dữ liệu; `Avatar` đọc src/alt rồi đưa cho antd Avatar). */
function AvatarImage(_props: { src?: string; alt?: string; className?: string }) {
  return null
}

/** Chữ/icon thay thế khi chưa có ảnh hoặc ảnh lỗi. */
function AvatarFallback({ className, ...props }: React.ComponentProps<'span'>) {
  return <span data-slot="avatar-fallback" className={className} {...props} />
}

/**
 * Avatar = antd Avatar. Ghép từ các con `AvatarImage` (src) + `AvatarFallback` (chữ tắt):
 * antd tự hiện chữ tắt khi ảnh tải lỗi.
 */
function Avatar({
  className,
  size = 'default',
  children,
  ...props
}: Omit<React.ComponentProps<typeof AntAvatar>, 'children' | 'size' | 'src' | 'alt'> & {
  size?: 'default' | 'sm' | 'lg'
  children?: React.ReactNode
}) {
  let src: string | undefined
  let alt: string | undefined
  const rest: React.ReactNode[] = []
  React.Children.forEach(children, (child) => {
    if (React.isValidElement<{ src?: string; alt?: string }>(child) && child.type === AvatarImage) {
      src = child.props.src
      alt = child.props.alt
    } else rest.push(child)
  })
  return (
    <AntAvatar
      data-slot="avatar"
      data-size={size}
      size={SIZE[size]}
      src={src}
      alt={alt}
      className={cn('shrink-0', className)}
      {...props}
    >
      {rest}
    </AntAvatar>
  )
}

function AvatarBadge({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span
      data-slot="avatar-badge"
      className={cn(
        'bg-primary text-primary-foreground ring-background absolute right-0 bottom-0 z-10 inline-flex size-2.5 items-center justify-center rounded-full ring-2 select-none [&>svg]:size-2',
        className,
      )}
      {...props}
    />
  )
}

function AvatarGroup({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="avatar-group"
      className={cn(
        'flex -space-x-2 *:data-[slot=avatar]:ring-2 *:data-[slot=avatar]:ring-[var(--c-card)]',
        className,
      )}
      {...props}
    />
  )
}

function AvatarGroupCount({
  className,
  children,
  ...props
}: Omit<React.ComponentProps<typeof AntAvatar>, 'size'>) {
  return (
    <AntAvatar data-slot="avatar-group-count" size={32} className={className} {...props}>
      {children}
    </AntAvatar>
  )
}

export { Avatar, AvatarImage, AvatarFallback, AvatarBadge, AvatarGroup, AvatarGroupCount }
