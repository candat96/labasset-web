import * as React from 'react'
import { Tooltip as AntTooltip, type TooltipProps as AntTooltipProps } from 'antd'

type Side = 'top' | 'right' | 'bottom' | 'left'
type Align = 'start' | 'center' | 'end'

/** Giữ chỗ cho API Radix cũ: antd Tooltip không cần Provider. */
function TooltipProvider({
  children,
}: {
  children?: React.ReactNode
  delayDuration?: number
  skipDelayDuration?: number
  disableHoverableContent?: boolean
}) {
  return <>{children}</>
}

type TooltipTriggerProps = React.ComponentProps<'button'> & { asChild?: boolean }

function triggerElement({
  asChild = false,
  children,
  ...props
}: TooltipTriggerProps): React.ReactElement {
  if (asChild && React.isValidElement<Record<string, unknown>>(children)) {
    return Object.keys(props).length ? React.cloneElement(children, props) : children
  }
  return (
    <button type="button" data-slot="tooltip-trigger" {...props}>
      {children}
    </button>
  )
}

/** Phần tử kích hoạt: `asChild` dùng chính phần tử con, không thì là một <button>. */
function TooltipTrigger(props: TooltipTriggerProps) {
  return triggerElement(props)
}

type TooltipContentProps = {
  children?: React.ReactNode
  className?: string
  side?: Side
  align?: Align
  sideOffset?: number
  hidden?: boolean
}

/** Nội dung bong bóng (chỉ mang dữ liệu; `Tooltip` đọc rồi đưa cho antd Tooltip). */
function TooltipContent(_props: TooltipContentProps) {
  return null
}

function placementOf(side: Side = 'top', align: Align = 'center'): AntTooltipProps['placement'] {
  if (align === 'center') return side
  const horizontal = side === 'top' || side === 'bottom'
  if (horizontal) return `${side}${align === 'start' ? 'Left' : 'Right'}`
  return `${side}${align === 'start' ? 'Top' : 'Bottom'}`
}

/**
 * Tooltip = antd Tooltip, giữ cách viết Radix:
 * `<Tooltip><TooltipTrigger asChild>…</TooltipTrigger><TooltipContent side>…</TooltipContent></Tooltip>`.
 * Tooltip quét con để lấy phần tử kích hoạt và nội dung.
 */
function Tooltip({
  children,
  open,
  defaultOpen,
  onOpenChange,
  delayDuration,
}: {
  children?: React.ReactNode
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  delayDuration?: number
}) {
  let trigger: React.ReactElement | null = null
  let content: TooltipContentProps | null = null
  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child)) return
    if (child.type === TooltipTrigger) {
      trigger = triggerElement(child.props as TooltipTriggerProps)
    } else if (child.type === TooltipContent) {
      content = child.props as TooltipContentProps
    }
  })
  const c = content as TooltipContentProps | null
  if (!trigger) return null
  return (
    <AntTooltip
      title={c?.hidden ? undefined : c?.children}
      placement={placementOf(c?.side, c?.align)}
      classNames={c?.className ? { body: c.className } : undefined}
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange}
      mouseEnterDelay={delayDuration !== undefined ? delayDuration / 1000 : undefined}
    >
      {trigger}
    </AntTooltip>
  )
}

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider }
