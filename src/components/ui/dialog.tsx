import * as React from 'react'
import { Button as AntButton, Modal } from 'antd'
import { cn } from '@/lib/utils'

/*
 * Dialog dựng trên antd Modal nhưng giữ API compound kiểu Radix/shadcn để ~230 trang không phải sửa:
 *   <Dialog open onOpenChange> <DialogContent className="sm:max-w-2xl">
 *     <DialogHeader><DialogTitle/><DialogDescription/></DialogHeader> …thân… <DialogFooter/>
 *   </DialogContent></Dialog>
 * - DialogHeader / DialogFooter là con TRỰC TIẾP của DialogContent được đưa vào ô `title` / `footer`
 *   của Modal (đúng bố cục antd: tiêu đề – thân cuộn – chân nút). Phần còn lại vào thân.
 * - Bề rộng lấy từ class `max-w-*` (kể cả `sm:max-w-*`, `max-w-[…]`), mặc định 520 như antd.
 * - DialogTitle/DialogDescription tự gắn aria-labelledby / aria-describedby vào khung role="dialog"
 *   gần nhất ⇒ `getByRole('dialog', { name: 'Tiêu đề' })` vẫn đúng tên, không lẫn mô tả.
 * - Đóng thì huỷ nội dung (destroyOnHidden) giống Radix tháo DOM khi đóng.
 */

// ============================ Tiện ích dùng chung (sheet/popover/alert-dialog) ============================

const IS_TEST = import.meta.env.MODE === 'test'

/*
 * jsdom không phát `transitionend` nên hiệu ứng mở/đóng của antd chạy dở (Modal vừa mở còn opacity 0,
 * đóng rồi vẫn nằm trong DOM tới hạn chờ). Khi chạy test thì tắt hiệu ứng qua prop; chạy thật giữ nguyên.
 * (Tắt qua ConfigProvider theme.token.motion không ăn trong vitest vì rc-motion bị nạp hai bản.)
 */
/** Prop tắt hiệu ứng cho Modal / Popover / Dropdown khi chạy test. */
export const NO_MOTION_IN_TEST: { transitionName?: string; maskTransitionName?: string } = IS_TEST
  ? { transitionName: '', maskTransitionName: '' }
  : {}
/** Prop tắt hiệu ứng cho Drawer khi chạy test. */
export const NO_DRAWER_MOTION_IN_TEST: { motion?: object; maskMotion?: object } = IS_TEST
  ? { motion: {}, maskMotion: {} }
  : {}

/** Trạng thái mở kiểu Radix: có `open` thì điều khiển từ ngoài, không thì tự giữ (`defaultOpen`). */
export function useOpenState(
  open: boolean | undefined,
  defaultOpen: boolean | undefined,
  onOpenChange: ((open: boolean) => void) | undefined,
) {
  const [inner, setInner] = React.useState(!!defaultOpen)
  const controlled = open !== undefined
  const value = controlled ? !!open : inner
  const onChangeRef = React.useRef(onOpenChange)
  React.useEffect(() => {
    onChangeRef.current = onOpenChange
  })
  const setOpen = React.useCallback(
    (next: boolean) => {
      if (!controlled) setInner(next)
      onChangeRef.current?.(next)
    },
    [controlled],
  )
  return [value, setOpen] as const
}

/** Bề rộng tương ứng các bậc `max-w-*` của Tailwind, làm tròn theo cỡ quen dùng của antd. */
const TW_WIDTH: Record<string, number> = {
  xs: 320,
  sm: 400,
  md: 460,
  lg: 520,
  xl: 600,
  '2xl': 720,
  '3xl': 800,
  '4xl': 960,
  '5xl': 1040,
  '6xl': 1160,
  '7xl': 1280,
}
const BREAKPOINT_RANK: Record<string, number> = { '': 0, sm: 1, md: 2, lg: 3, xl: 4, '2xl': 5 }
const WIDTH_TOKEN = /^(?:(sm|md|lg|xl|2xl):)?(max-w|w|min-w)-(.+?)!?$/

function widthValue(raw: string): number | string | undefined {
  if (raw in TW_WIDTH) return TW_WIDTH[raw]
  if (raw === 'full') return '100%'
  if (raw === 'screen') return '100vw'
  if (raw === 'none' || raw === 'auto') return undefined
  const arbitrary = /^\[(.+)\]$/.exec(raw)
  if (arbitrary?.[1]) return arbitrary[1].replace(/_/g, ' ')
  const fraction = /^(\d+)\/(\d+)$/.exec(raw)
  if (fraction) return `${(Number(fraction[1]) / Number(fraction[2])) * 100}%`
  return undefined
}

/**
 * Tách class bề rộng (`max-w-*`, `w-*`, `min-w-*`, có thể kèm tiền tố breakpoint) khỏi className.
 * Ưu tiên `max-w` ở breakpoint lớn nhất (màn máy tính), sau đó tới `w-[…]`.
 * Trả `rest` là các class còn lại để gắn vào thân.
 */
export function splitWidthClass(className: string | undefined) {
  let best: { rank: number; kind: number; value: number | string } | undefined
  const rest: string[] = []
  for (const token of (className ?? '').split(/\s+/).filter(Boolean)) {
    const match = WIDTH_TOKEN.exec(token)
    if (!match) {
      rest.push(token)
      continue
    }
    const [, bp = '', prop, raw = ''] = match
    if (prop === 'min-w') continue
    const value = widthValue(raw)
    if (value === undefined) continue
    const rank = BREAKPOINT_RANK[bp] ?? 0
    const kind = prop === 'max-w' ? 1 : 0
    if (!best || rank > best.rank || (rank === best.rank && kind > best.kind))
      best = { rank, kind, value }
  }
  return { width: best?.value, rest: rest.join(' ') }
}

/** Gắn id tiêu đề/mô tả vào khung role="dialog" (Modal/Drawer antd không nhận aria-* từ ngoài). */
function linkToDialog(attr: 'aria-labelledby' | 'aria-describedby') {
  return (el: HTMLElement | null) => {
    const dialog = el?.closest('[role="dialog"],[role="alertdialog"]')
    if (el && dialog) dialog.setAttribute(attr, el.id)
  }
}

type SlotElement = React.ReactElement<{ children?: React.ReactNode; className?: string }>

/** Duyệt con trực tiếp (bỏ qua Fragment) và tách các phần tử thuộc loại `types`. */
export function partitionChildren<K extends string>(
  children: React.ReactNode,
  pick: Record<K, readonly React.ElementType[]>,
): { slots: Record<K, SlotElement[]>; rest: React.ReactNode[] } {
  const keys = Object.keys(pick) as K[]
  const slots = Object.fromEntries(keys.map((k) => [k, []])) as unknown as Record<
    K,
    SlotElement[]
  >
  const rest: React.ReactNode[] = []
  const walk = (nodes: React.ReactNode) => {
    React.Children.forEach(nodes, (child) => {
      if (React.isValidElement<{ children?: React.ReactNode }>(child)) {
        if (child.type === React.Fragment) return walk(child.props.children)
        for (const slot of keys) {
          if (pick[slot].includes(child.type as React.ElementType)) {
            slots[slot].push(child as SlotElement)
            return
          }
        }
      }
      if (child !== null && child !== undefined && typeof child !== 'boolean') rest.push(child)
    })
  }
  walk(children)
  return { slots, rest }
}

/** Lấy các thuộc tính data-* / aria-* / id để gắn lên phần tử bọc nội dung. */
export function pickDomAttrs(props: Record<string, unknown>) {
  const out: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith('data-') || key.startsWith('aria-') || key === 'id') out[key] = value
  }
  return out
}

/** Gộp onClick của phần tử con (asChild) với hành động mở/đóng. */
export function withClick(child: React.ReactNode, action: () => void, extra?: object) {
  if (!React.isValidElement<{ onClick?: (event: React.MouseEvent) => void }>(child)) return child
  const original = child.props.onClick
  return React.cloneElement(child, {
    ...extra,
    onClick: (event: React.MouseEvent) => {
      original?.(event)
      if (!event.defaultPrevented) action()
    },
  })
}

/** Con trỏ vào ô nhập đầu tiên của nội dung vừa mở (giống Radix tự focus). */
export function focusFirstField(root: HTMLElement | null) {
  const active = document.activeElement
  if (!root || (active && root.contains(active) && active.matches('input,textarea,select'))) return
  root
    ?.querySelector<HTMLElement>(
      'input:not([type=hidden]):not([disabled]):not([readonly]), textarea:not([disabled]):not([readonly]), select:not([disabled])',
    )
    ?.focus()
}

// ============================ Dialog ============================

type DialogContextValue = { open: boolean; setOpen: (open: boolean) => void }
const DialogContext = React.createContext<DialogContextValue | null>(null)

function useDialogContext() {
  const ctx = React.useContext(DialogContext)
  if (!ctx) throw new Error('Thành phần Dialog phải nằm trong <Dialog>')
  return ctx
}

function Dialog({
  open,
  defaultOpen,
  onOpenChange,
  children,
}: {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  /** Giữ cho tương thích API Radix — Modal antd luôn là modal. */
  modal?: boolean
  children?: React.ReactNode
}) {
  const [value, setOpen] = useOpenState(open, defaultOpen, onOpenChange)
  const ctx = React.useMemo(() => ({ open: value, setOpen }), [value, setOpen])
  return <DialogContext.Provider value={ctx}>{children}</DialogContext.Provider>
}

function DialogTrigger({
  asChild,
  children,
  ...props
}: React.ComponentProps<'button'> & { asChild?: boolean }) {
  const { setOpen } = useDialogContext()
  if (asChild) return withClick(children, () => setOpen(true))
  return (
    <button
      type="button"
      data-slot="dialog-trigger"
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

function DialogClose({
  asChild,
  children,
  ...props
}: React.ComponentProps<'button'> & { asChild?: boolean }) {
  const { setOpen } = useDialogContext()
  if (asChild) return withClick(children, () => setOpen(false))
  return (
    <button
      type="button"
      data-slot="dialog-close"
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

/** Không còn dùng (antd tự portal) — giữ để import cũ không gãy. */
function DialogPortal({ children }: { children?: React.ReactNode }) {
  return <>{children}</>
}

/** Không còn dùng (antd tự vẽ lớp phủ) — giữ để import cũ không gãy. */
function DialogOverlay(_props: React.ComponentProps<'div'>) {
  return null
}

type DialogContentProps = Omit<React.ComponentProps<'div'>, 'title'> & {
  showCloseButton?: boolean
  /** Các prop sự kiện của Radix — nhận để không lỗi kiểu, antd tự xử lý. */
  onOpenAutoFocus?: (event: Event) => void
  onCloseAutoFocus?: (event: Event) => void
  onEscapeKeyDown?: (event: KeyboardEvent) => void
  onPointerDownOutside?: (event: Event) => void
  onInteractOutside?: (event: Event) => void
  forceMount?: true
}

/** Phần lõi dùng chung cho DialogContent và AlertDialogContent. */
function ModalShell({
  open,
  onClose,
  className,
  children,
  style,
  showCloseButton = true,
  role,
  defaultWidth = 520,
  centered,
  maskClosable = true,
  domAttrs,
  headerTypes = [DialogHeader, DialogTitle],
  footerTypes = [DialogFooter],
}: {
  open: boolean
  onClose: () => void
  className?: string
  children?: React.ReactNode
  style?: React.CSSProperties
  showCloseButton?: boolean
  role?: 'alertdialog'
  defaultWidth?: number | string
  centered?: boolean
  maskClosable?: boolean
  domAttrs?: Record<string, unknown>
  /** Loại phần tử con được đưa vào ô tiêu đề / chân của Modal. */
  headerTypes?: readonly React.ElementType[]
  footerTypes?: readonly React.ElementType[]
}) {
  const { width, rest } = splitWidthClass(className)
  const { slots, rest: body } = partitionChildren(children, {
    header: headerTypes,
    footer: footerTypes,
  })
  const bodyRef = React.useRef<HTMLDivElement>(null)
  // Mở xong thì con trỏ vào ô nhập đầu tiên (rc-dialog chỉ focus khung, không focus ô)
  React.useEffect(() => {
    if (!open) return
    const timer = window.setTimeout(() => focusFirstField(bodyRef.current), 30)
    return () => window.clearTimeout(timer)
  }, [open])
  const header = slots.header.length ? <>{slots.header}</> : null
  const footer = slots.footer.length ? <>{slots.footer}</> : null
  return (
    <Modal
      {...NO_MOTION_IN_TEST}
      open={open}
      onCancel={onClose}
      title={header}
      footer={footer}
      width={width ?? defaultWidth}
      closable={showCloseButton}
      maskClosable={maskClosable}
      destroyOnHidden
      className={cn('lab-dialog', role && 'lab-alert-dialog')}
      // Hộp xác nhận nằm giữa màn hình (global.css neo modal thường ở cạnh trên)
      wrapProps={centered ? { style: { alignItems: 'center' } } : undefined}
      style={centered ? { margin: '24px auto' } : undefined}
      classNames={{ body: cn('flex flex-col gap-4', rest) }}
      styles={style ? { body: style } : undefined}
      modalRender={(node) => (
        <div
          ref={(el) => {
            bodyRef.current = el
            if (el && role) el.closest('[role="dialog"]')?.setAttribute('role', role)
          }}
          data-slot={role ? 'alert-dialog-content' : 'dialog-content'}
          {...domAttrs}
        >
          {node}
        </div>
      )}
    >
      {body}
    </Modal>
  )
}

function DialogContent({
  className,
  children,
  showCloseButton = true,
  style,
  // Bỏ các prop riêng của Radix
  onOpenAutoFocus: _a,
  onCloseAutoFocus: _b,
  onEscapeKeyDown: _c,
  onPointerDownOutside: _d,
  onInteractOutside: _e,
  forceMount: _f,
  ...props
}: DialogContentProps) {
  const { open, setOpen } = useDialogContext()
  return (
    <ModalShell
      open={open}
      onClose={() => setOpen(false)}
      className={className}
      style={style}
      showCloseButton={showCloseButton}
      domAttrs={pickDomAttrs(props)}
    >
      {children}
    </ModalShell>
  )
}

function DialogHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="dialog-header" className={cn('flex flex-col gap-1', className)} {...props} />
}

function DialogFooter({
  className,
  showCloseButton = false,
  children,
  ...props
}: React.ComponentProps<'div'> & { showCloseButton?: boolean }) {
  const ctx = React.useContext(DialogContext)
  return (
    <div
      data-slot="dialog-footer"
      className={cn('lab-modal-footer flex flex-wrap items-center justify-end gap-2', className)}
      {...props}
    >
      {children}
      {showCloseButton && <AntButton onClick={() => ctx?.setOpen(false)}>Đóng</AntButton>}
    </div>
  )
}

function DialogTitle({ className, id, ...props }: React.ComponentProps<'h2'>) {
  const autoId = React.useId()
  return (
    <h2
      data-slot="dialog-title"
      id={id ?? `${autoId}-title`}
      ref={linkToDialog('aria-labelledby')}
      className={cn('m-0 text-base leading-snug font-semibold', className)}
      {...props}
    />
  )
}

function DialogDescription({ className, id, ...props }: React.ComponentProps<'p'>) {
  const autoId = React.useId()
  return (
    <p
      data-slot="dialog-description"
      id={id ?? `${autoId}-desc`}
      ref={linkToDialog('aria-describedby')}
      className={cn('text-muted-foreground m-0 text-sm font-normal', className)}
      {...props}
    />
  )
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
  DialogContext,
  ModalShell,
}
