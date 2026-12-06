import * as React from 'react'
import { Drawer } from 'antd'
import { cn } from '@/lib/utils'
import {
  NO_DRAWER_MOTION_IN_TEST,
  focusFirstField,
  partitionChildren,
  pickDomAttrs,
  splitWidthClass,
  useOpenState,
  withClick,
} from './dialog'

/*
 * Sheet (ngăn kéo trượt cạnh màn hình) dựng trên antd Drawer, giữ API compound kiểu Radix.
 * - `side` → `placement`; bề rộng lấy từ class `max-w-*`/`w-*` (mặc định 400 ≈ sm:max-w-sm).
 * - SheetHeader / SheetFooter là con trực tiếp của SheetContent → ô `title` / `footer` của Drawer.
 * - SheetTitle tự gắn aria-labelledby vào khung role="dialog" của Drawer.
 */

type SheetContextValue = { open: boolean; setOpen: (open: boolean) => void }
const SheetContext = React.createContext<SheetContextValue | null>(null)

function useSheetContext() {
  const ctx = React.useContext(SheetContext)
  if (!ctx) throw new Error('Thành phần Sheet phải nằm trong <Sheet>')
  return ctx
}

function Sheet({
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
  const ctx = React.useMemo(() => ({ open: value, setOpen }), [value, setOpen])
  return <SheetContext.Provider value={ctx}>{children}</SheetContext.Provider>
}

function SheetTrigger({
  asChild,
  children,
  ...props
}: React.ComponentProps<'button'> & { asChild?: boolean }) {
  const { setOpen } = useSheetContext()
  if (asChild) return withClick(children, () => setOpen(true))
  return (
    <button
      type="button"
      data-slot="sheet-trigger"
      {...props}
      onClick={(event) => {
        props.onClick?.(event)
        if (!event.defaultPrevented) setOpen(true)
      }}
    >
      {children}
    </button>
  )
}

function SheetClose({
  asChild,
  children,
  ...props
}: React.ComponentProps<'button'> & { asChild?: boolean }) {
  const { setOpen } = useSheetContext()
  if (asChild) return withClick(children, () => setOpen(false))
  return (
    <button
      type="button"
      data-slot="sheet-close"
      {...props}
      onClick={(event) => {
        props.onClick?.(event)
        if (!event.defaultPrevented) setOpen(false)
      }}
    >
      {children}
    </button>
  )
}

function SheetContent({
  className,
  children,
  side = 'right',
  showCloseButton = true,
  style,
  onOpenAutoFocus: _a,
  onCloseAutoFocus: _b,
  onEscapeKeyDown: _c,
  onPointerDownOutside: _d,
  onInteractOutside: _e,
  ...props
}: Omit<React.ComponentProps<'div'>, 'title'> & {
  side?: 'top' | 'right' | 'bottom' | 'left'
  showCloseButton?: boolean
  onOpenAutoFocus?: (event: Event) => void
  onCloseAutoFocus?: (event: Event) => void
  onEscapeKeyDown?: (event: KeyboardEvent) => void
  onPointerDownOutside?: (event: Event) => void
  onInteractOutside?: (event: Event) => void
}) {
  const { open, setOpen } = useSheetContext()
  const { width, rest } = splitWidthClass(className)
  const { slots, rest: body } = partitionChildren(children, {
    header: [SheetHeader, SheetTitle],
    footer: [SheetFooter],
  })
  const bodyRef = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => {
    if (!open) return
    const timer = window.setTimeout(() => focusFirstField(bodyRef.current), 30)
    return () => window.clearTimeout(timer)
  }, [open])
  const horizontal = side === 'left' || side === 'right'
  return (
      <Drawer
{...NO_DRAWER_MOTION_IN_TEST}
        open={open}
        onClose={() => setOpen(false)}
        placement={side}
        width={horizontal ? (width ?? 400) : undefined}
        height={horizontal ? undefined : 'auto'}
        title={slots.header.length ? <>{slots.header}</> : null}
        footer={slots.footer.length ? <>{slots.footer}</> : null}
        closable={showCloseButton}
        destroyOnHidden
        classNames={{ body: cn('flex flex-col gap-4', rest) }}
        styles={style ? { body: style } : undefined}
        drawerRender={(node) => (
          <div ref={bodyRef} className="h-full" data-slot="sheet-content" {...pickDomAttrs(props)}>
            {node}
          </div>
        )}
      >
        {body}
      </Drawer>
  )
}

function SheetHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="sheet-header" className={cn('flex flex-col gap-1', className)} {...props} />
}

function SheetFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="sheet-footer"
      className={cn('lab-modal-footer flex flex-wrap items-center justify-end gap-2', className)}
      {...props}
    />
  )
}

function SheetTitle({ className, id, ...props }: React.ComponentProps<'h2'>) {
  const autoId = React.useId()
  return (
    <h2
      data-slot="sheet-title"
      id={id ?? `${autoId}-title`}
      ref={(el) => {
        const dialog = el?.closest('[role="dialog"]')
        if (el && dialog) dialog.setAttribute('aria-labelledby', el.id)
      }}
      className={cn('m-0 text-base leading-snug font-semibold', className)}
      {...props}
    />
  )
}

function SheetDescription({ className, id, ...props }: React.ComponentProps<'p'>) {
  const autoId = React.useId()
  return (
    <p
      data-slot="sheet-description"
      id={id ?? `${autoId}-desc`}
      ref={(el) => {
        const dialog = el?.closest('[role="dialog"]')
        if (el && dialog) dialog.setAttribute('aria-describedby', el.id)
      }}
      className={cn('text-muted-foreground m-0 text-sm font-normal', className)}
      {...props}
    />
  )
}

export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
}
