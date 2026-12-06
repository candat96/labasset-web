import * as React from 'react'
import { Button as AntButton, type ButtonProps as AntButtonProps } from 'antd'
import { cva, type VariantProps } from 'class-variance-authority'
import { Slot } from 'radix-ui'
import { useHref, useLinkClickHandler, type To } from 'react-router'
import { cn } from '@/lib/utils'

/**
 * Class Tailwind mô phỏng nút antd — chỉ dùng ở chỗ không vẽ được <Button> antd
 * (ô ngày của Calendar, nút trong AlertDialog, `asChild` bọc phần tử không phải link).
 */
const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-md text-sm font-semibold whitespace-nowrap transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary-hover',
        destructive: 'bg-destructive text-destructive-foreground hover:bg-destructive/90',
        'destructive-soft':
          'bg-destructive-bg text-destructive hover:bg-destructive/15 hover:text-destructive',
        outline: 'border border-input bg-card hover:border-primary hover:text-primary',
        secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
        ghost: 'hover:bg-muted hover:text-foreground',
        link: 'text-primary underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-9 px-4 py-2 has-[>svg]:px-3',
        xs: "h-6 gap-1 rounded-sm px-2 text-xs has-[>svg]:px-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: 'h-8 gap-1.5 rounded-sm px-3 has-[>svg]:px-2.5',
        lg: 'h-10 px-6 has-[>svg]:px-4',
        icon: 'size-9',
        'icon-xs': "size-6 rounded-sm [&_svg:not([class*='size-'])]:size-3",
        'icon-sm': 'size-8',
        'icon-lg': 'size-10',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

type Variant = NonNullable<VariantProps<typeof buttonVariants>['variant']>
type Size = NonNullable<VariantProps<typeof buttonVariants>['size']>

/** Variant cũ (shadcn) → kiểu nút antd. */
const LOOK: Record<Variant, Pick<AntButtonProps, 'type' | 'danger' | 'color' | 'variant'>> = {
  default: { type: 'primary' },
  destructive: { type: 'primary', danger: true },
  'destructive-soft': { color: 'danger', variant: 'filled' },
  outline: { type: 'default' },
  secondary: { color: 'primary', variant: 'filled' },
  ghost: { type: 'text' },
  link: { type: 'link' },
}

/** Kích thước cũ → size antd; chiều cao chính xác (24/32/40, nút vuông) nằm ở global.css theo data-size. */
const SIZE: Record<Size, AntButtonProps['size']> = {
  default: 'middle',
  xs: 'small',
  sm: 'small',
  lg: 'large',
  icon: 'middle',
  'icon-xs': 'small',
  'icon-sm': 'middle',
  'icon-lg': 'large',
}

type ButtonProps = Omit<React.ComponentProps<'button'>, 'color'> &
  VariantProps<typeof buttonVariants> & {
    /** Vẽ phần tử con (thường là `<Link to>` / `<a href>`) dưới dạng nút antd. */
    asChild?: boolean
    /** Trạng thái đang xử lý của antd (spinner + khoá bấm). */
    loading?: boolean
  }

/** Thuộc tính phần tử `<a>` antd Button nhận khi có `href`. */
type AnchorExtras = {
  href?: string
  target?: string
  rel?: string
  download?: unknown
}

type BaseProps = Omit<ButtonProps, 'asChild' | 'onClick'> &
  AnchorExtras & {
    onClick?: React.MouseEventHandler<HTMLElement>
  }

function BaseButton({
  className,
  variant,
  size,
  type,
  ref,
  children,
  ...rest
}: BaseProps) {
  const v: Variant = variant ?? 'default'
  const s: Size = size ?? 'default'
  return (
    <AntButton
      ref={ref as React.Ref<HTMLButtonElement | HTMLAnchorElement>}
      {...LOOK[v]}
      size={SIZE[s]}
      // Nút HTML mặc định là submit trong <form>; giữ nguyên ngữ nghĩa đó cho mọi chỗ gọi cũ.
      htmlType={type ?? 'submit'}
      data-slot="button"
      data-variant={v}
      data-size={s}
      className={cn('ui-btn', className)}
      {...(rest as Omit<AntButtonProps, 'type' | 'size'>)}
    >
      {children}
    </AntButton>
  )
}

type ChildProps = Record<string, unknown> & {
  children?: React.ReactNode
  className?: unknown
  style?: React.CSSProperties
  onClick?: React.MouseEventHandler<HTMLElement>
}

/** Gộp props của nút và của phần tử con (giống Slot: con ghi đè, className nối, onClick chạy cả hai). */
function mergeChild(props: Omit<ButtonProps, 'asChild'>, child: ChildProps) {
  const { children, className, style, onClick, ...childRest } = child
  return {
    ...props,
    ...childRest,
    className: cn(props.className, typeof className === 'string' ? className : undefined),
    style: { ...props.style, ...style },
    onClick: (e: React.MouseEvent<HTMLElement>) => {
      onClick?.(e)
      if (!e.defaultPrevented) props.onClick?.(e as React.MouseEvent<HTMLButtonElement>)
    },
    children,
  }
}

type RouterLinkProps = BaseProps & {
  to: To
  replace?: boolean
  state?: unknown
  relative?: 'route' | 'path'
  preventScrollReset?: boolean
  viewTransition?: boolean
  reloadDocument?: boolean
}

/** `<Button asChild><Link to>` → nút antd dạng `<a href>`; bấm thường thì điều hướng SPA. */
function RouterLinkButton({
  to,
  replace,
  state,
  relative,
  preventScrollReset,
  viewTransition,
  reloadDocument,
  target,
  onClick,
  ...rest
}: RouterLinkProps) {
  const href = useHref(to, { relative })
  const navigate = useLinkClickHandler<HTMLElement>(to, {
    replace,
    state,
    target: target as React.HTMLAttributeAnchorTarget | undefined,
    relative,
    preventScrollReset,
    viewTransition,
  })
  return (
    <BaseButton
      {...rest}
      href={href}
      target={target}
      onClick={(e) => {
        onClick?.(e)
        if (!e.defaultPrevented && !reloadDocument) navigate(e)
      }}
    />
  )
}

// Props riêng của <Link> react-router không được rơi xuống DOM.
const LINK_ONLY = ['discover', 'prefetch', 'caseSensitive', 'end'] as const

function Button({ asChild = false, ...props }: ButtonProps) {
  if (asChild && React.isValidElement(props.children)) {
    const child = props.children as React.ReactElement<ChildProps>
    const merged = mergeChild(props, child.props)
    if (child.props.to !== undefined) {
      const linkProps: Record<string, unknown> = { ...merged }
      for (const key of LINK_ONLY) delete linkProps[key]
      return <RouterLinkButton {...(linkProps as unknown as RouterLinkProps)} />
    }
    if (child.type === 'a' || typeof child.props.href === 'string') {
      return <BaseButton {...(merged as unknown as BaseProps)} />
    }
    // Phần tử khác (VD nút Radix): giữ nguyên phần tử con, chỉ mặc class giống nút antd.
    const { className, variant, size, loading: _loading, ...rest } = props
    return (
      <Slot.Root
        data-slot="button"
        data-variant={variant ?? 'default'}
        data-size={size ?? 'default'}
        className={cn(buttonVariants({ variant, size }), className)}
        {...rest}
      />
    )
  }
  return <BaseButton {...(props as BaseProps)} />
}

export { Button, buttonVariants }
export type { ButtonProps }
