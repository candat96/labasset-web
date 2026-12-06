import * as React from 'react'
import { Popover as AntPopover } from 'antd'
import type { TooltipRef } from 'antd/es/tooltip'
import { cn } from '@/lib/utils'
import { NO_MOTION_IN_TEST, partitionChildren, useOpenState } from './dialog'

/*
 * Popover dựng trên antd Popover (bấm để mở, không mũi tên), giữ API kiểu Radix:
 *   <Popover open onOpenChange><PopoverTrigger asChild>…</PopoverTrigger>
 *     <PopoverContent align="start" className="w-(--radix-popover-trigger-width) p-0">…</PopoverContent>
 *   </Popover>
 * - PopoverTrigger / PopoverContent phải là con trực tiếp của Popover (mọi chỗ gọi đều vậy).
 * - `side` + `align` → `placement` antd. Class `p-*` của nội dung → padding khung antd.
 * - Đặt sẵn biến CSS `--radix-popover-trigger-width` / `--radix-popover-content-available-height`
 *   để các class cũ (rộng bằng ô bấm, cao tối đa vừa màn hình) vẫn đúng.
 * - Mở thì con trỏ vào ô nhập/nút đầu tiên trong nội dung; Esc đóng và trả con trỏ về ô bấm.
 */

type Side = 'top' | 'right' | 'bottom' | 'left'
type Align = 'start' | 'center' | 'end'

const PLACEMENT: Record<Side, Record<Align, string>> = {
  bottom: { start: 'bottomLeft', center: 'bottom', end: 'bottomRight' },
  top: { start: 'topLeft', center: 'top', end: 'topRight' },
  left: { start: 'leftTop', center: 'left', end: 'leftBottom' },
  right: { start: 'rightTop', center: 'right', end: 'rightBottom' },
}

const FOCUSABLE =
  'input:not([disabled]):not([type=hidden]), textarea:not([disabled]), button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'

type PopoverContentProps = React.ComponentProps<'div'> & {
  align?: Align
  side?: Side
  sideOffset?: number
  alignOffset?: number
  avoidCollisions?: boolean
  collisionPadding?: number
  forceMount?: true
  onOpenAutoFocus?: (event: Event) => void
  onCloseAutoFocus?: (event: Event) => void
  onEscapeKeyDown?: (event: KeyboardEvent) => void
  onInteractOutside?: (event: Event) => void
  onPointerDownOutside?: (event: Event) => void
}

function Popover({
  open,
  defaultOpen,
  onOpenChange,
  children,
}: {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  modal?: boolean
  children?: React.ReactNode
}) {
  const [value, setOpen] = useOpenState(open, defaultOpen, onOpenChange)
  const popRef = React.useRef<TooltipRef>(null)
  const contentRef = React.useRef<HTMLDivElement>(null)
  const [geometry, setGeometry] = React.useState({ width: 0, available: 0 })

  // Đo ô bấm mỗi lần mở để nội dung rộng bằng ô / cao vừa khoảng trống còn lại
  React.useLayoutEffect(() => {
    if (!value) return
    const trigger = popRef.current?.nativeElement
    if (!trigger) return
    const rect = trigger.getBoundingClientRect()
    setGeometry({
      width: rect.width,
      available: Math.max(160, Math.max(window.innerHeight - rect.bottom, rect.top) - 16),
    })
  }, [value])

  // Mở: con trỏ vào phần tử tương tác đầu tiên (giống Radix) để gõ tìm ngay
  React.useEffect(() => {
    if (!value) return
    const timer = window.setTimeout(() => {
      const root = contentRef.current
      if (!root || root.contains(document.activeElement)) return
      const target =
        root.querySelector<HTMLElement>('[cmdk-input], input:not([type=hidden]), textarea') ??
        root.querySelector<HTMLElement>(FOCUSABLE) ??
        root
      target.focus({ preventScroll: true })
    }, 0)
    return () => window.clearTimeout(timer)
  }, [value])

  const { slots, rest } = partitionChildren(children, {
    trigger: [PopoverTrigger],
    content: [PopoverContent],
    anchor: [PopoverAnchor],
  })
  const triggerEl = slots.trigger[0] as
    | React.ReactElement<React.ComponentProps<'button'> & { asChild?: boolean }>
    | undefined
  const contentEl = slots.content[0] as React.ReactElement<PopoverContentProps> | undefined
  if (!triggerEl) return <>{rest}</>

  const {
    align = 'center',
    side = 'bottom',
    className,
    style,
    children: contentChildren,
    sideOffset: _so,
    alignOffset: _ao,
    avoidCollisions: _ac,
    collisionPadding: _cp,
    forceMount: _fm,
    onOpenAutoFocus: _oa,
    onCloseAutoFocus: _ca,
    onEscapeKeyDown,
    onInteractOutside: _io,
    onPointerDownOutside: _po,
    ...contentProps
  } = contentEl?.props ?? {}

  const close = () => {
    setOpen(false)
    popRef.current?.nativeElement?.focus?.()
  }

  // Padding khung antd theo class `p-*` (mặc định của antd 12px)
  const padMatch = /(?:^|\s)p-(\d+(?:\.5)?)(?=\s|$)/.exec(className ?? '')
  const padding = padMatch ? Number(padMatch[1]) * 4 : undefined
  const hasWidth = /(?:^|\s)(?:[a-z0-9]+:)*w-/.test(className ?? '')

  const { asChild, children: triggerChildren, ...triggerProps } = triggerEl.props
  const trigger = asChild ? (
    (triggerChildren as React.ReactElement)
  ) : (
    <button type="button" data-slot="popover-trigger" {...triggerProps}>
      {triggerChildren}
    </button>
  )

  return (
    <>
      <AntPopover

        {...NO_MOTION_IN_TEST}        ref={popRef}
        open={value}
        onOpenChange={setOpen}
        trigger="click"
        arrow={false}
        placement={PLACEMENT[side][align] as never}
        destroyOnHidden
        styles={{
          root: {
            ['--radix-popover-trigger-width' as string]: `${geometry.width}px`,
            ['--radix-popover-content-available-height' as string]: `${geometry.available}px`,
          },
          body: padding !== undefined ? { padding } : undefined,
        }}
        content={
          contentEl ? (
            <div
              ref={contentRef}
              tabIndex={-1}
              data-slot="popover-content"
              data-side={side}
              data-align={align}
              className={cn(!hasWidth && 'w-72', 'outline-none', className)}
              style={style}
              {...contentProps}
              onKeyDown={(event) => {
                contentProps.onKeyDown?.(event)
                if (event.key === 'Escape' && !event.defaultPrevented) {
                  onEscapeKeyDown?.(event.nativeEvent)
                  if (event.nativeEvent.defaultPrevented) return
                  event.stopPropagation()
                  close()
                }
              }}
            >
              {contentChildren}
            </div>
          ) : null
        }
      >
        {trigger}
      </AntPopover>
      {rest}
    </>
  )
}

/** Chỉ đánh dấu ô bấm — Popover đọc props của nó. */
function PopoverTrigger(_props: React.ComponentProps<'button'> & { asChild?: boolean }) {
  return null
}

/** Chỉ đánh dấu nội dung — Popover đọc props của nó và vẽ trong antd Popover. */
function PopoverContent(_props: PopoverContentProps) {
  return null
}

/** Radix dùng để neo vị trí khác ô bấm; antd neo theo ô bấm nên chỉ vẽ con. */
function PopoverAnchor({ children }: { children?: React.ReactNode; asChild?: boolean }) {
  return <>{children}</>
}

function PopoverHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div data-slot="popover-header" className={cn('flex flex-col gap-1 text-sm', className)} {...props} />
  )
}

function PopoverTitle({ className, ...props }: React.ComponentProps<'h2'>) {
  return <div data-slot="popover-title" className={cn('font-semibold', className)} {...props} />
}

function PopoverDescription({ className, ...props }: React.ComponentProps<'p'>) {
  return (
    <p data-slot="popover-description" className={cn('text-muted-foreground', className)} {...props} />
  )
}

export {
  Popover,
  PopoverTrigger,
  PopoverContent,
  PopoverAnchor,
  PopoverHeader,
  PopoverTitle,
  PopoverDescription,
}
