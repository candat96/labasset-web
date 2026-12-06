import * as React from 'react'
import { Tag, theme, type TagProps } from 'antd'
import { cva, type VariantProps } from 'class-variance-authority'
import { Slot } from 'radix-ui'
import { cn } from '@/lib/utils'

/** Class Tailwind tương đương — chỉ dùng cho `asChild` (phần tử con tự vẽ, không bọc Tag). */
const badgeVariants = cva(
  'inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-sm border border-transparent px-2 py-0.5 text-xs font-medium whitespace-nowrap transition-[color,box-shadow] focus-visible:ring-2 focus-visible:ring-ring/50 [&>svg]:pointer-events-none [&>svg]:size-3',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground [a&]:hover:bg-primary-hover',
        secondary: 'bg-secondary text-secondary-foreground [a&]:hover:bg-secondary/90',
        destructive: 'bg-destructive text-destructive-foreground [a&]:hover:bg-destructive/90',
        outline:
          'border-border text-foreground hover:border-primary hover:text-primary [a&]:hover:bg-accent',
        ghost: '[a&]:hover:bg-accent [a&]:hover:text-accent-foreground',
        link: 'text-primary underline-offset-4 [a&]:hover:underline',
        success: 'bg-success-bg text-success-fg',
        warning: 'bg-warning-bg text-warning-fg',
        danger: 'bg-destructive-bg text-destructive-fg',
        info: 'bg-info-bg text-info-fg',
        neutral: 'bg-neutral-bg text-neutral-fg',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
)

type Variant = NonNullable<VariantProps<typeof badgeVariants>['variant']>
type Token = ReturnType<typeof theme.useToken>['token']

/** Màu preset của antd Tag (nền nhạt + chữ đậm cùng tông, lấy từ token theme). */
const PRESET: Partial<Record<Variant, TagProps['color']>> = {
  success: 'success',
  warning: 'warning',
  danger: 'error',
  info: 'processing',
}

/** Variant không có preset → màu/nền từ token. */
function lookFor(variant: Variant, token: Token): Pick<TagProps, 'color' | 'bordered' | 'style'> {
  if (PRESET[variant]) return { color: PRESET[variant], bordered: false }
  switch (variant) {
    case 'default':
      return { color: token.colorPrimary, bordered: false }
    case 'destructive':
      return { color: token.colorError, bordered: false }
    case 'secondary':
      return {
        bordered: false,
        style: { background: token.colorPrimaryBg, color: token.colorPrimaryHover },
      }
    case 'outline':
      return { bordered: true, style: { background: 'transparent' } }
    case 'ghost':
      return { bordered: false, style: { background: 'transparent' } }
    case 'link':
      return { bordered: false, style: { background: 'transparent', color: token.colorLink } }
    default:
      // neutral: nền xám mặc định của Tag (Tag.defaultBg trong tokens.ts)
      return { bordered: false }
  }
}

function dotColor(variant: Variant, token: Token): string {
  switch (variant) {
    case 'success':
      return token.colorSuccess
    case 'warning':
      return token.colorWarning
    case 'danger':
    case 'destructive':
      return token.colorError
    case 'info':
      return token.colorInfo
    case 'default':
      return 'currentColor'
    default:
      return token.colorTextSecondary
  }
}

/** Nhãn trạng thái = antd Tag. `dot` thêm chấm tròn 6px cùng tông; `asChild` mặc class lên phần tử con. */
function Badge({
  className,
  variant,
  dot = false,
  asChild = false,
  children,
  style,
  ...props
}: React.ComponentProps<'span'> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean; dot?: boolean }) {
  const { token } = theme.useToken()
  const v: Variant = variant ?? 'default'

  if (asChild) {
    return (
      <Slot.Root
        data-slot="badge"
        data-variant={v}
        className={cn(badgeVariants({ variant: v }), className)}
        style={style}
        {...props}
      >
        {children}
      </Slot.Root>
    )
  }

  const look = lookFor(v, token)
  return (
    <Tag
      data-slot="badge"
      data-variant={v}
      color={look.color}
      bordered={look.bordered}
      className={cn('ui-badge', className)}
      style={{ ...look.style, ...style }}
      {...(props as Omit<TagProps, 'color'>)}
    >
      {dot && (
        <span
          aria-hidden
          className="size-1.5 shrink-0 rounded-full"
          style={{ background: dotColor(v, token), opacity: v === 'default' ? 0.8 : undefined }}
        />
      )}
      {children}
    </Tag>
  )
}

export { Badge, badgeVariants }
export type BadgeProps = React.ComponentProps<typeof Badge>
