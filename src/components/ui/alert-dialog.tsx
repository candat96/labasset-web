import * as React from 'react'
import { Button as AntButton, type ButtonProps } from 'antd'
import { cn } from '@/lib/utils'
import { ModalShell, pickDomAttrs, useOpenState, withClick } from './dialog'

/*
 * AlertDialog (hộp xác nhận) dựng trên antd Modal, giữ API compound kiểu Radix.
 * Khác Dialog thường: hẹp (416 như Modal.confirm của antd), nằm giữa màn hình, role="alertdialog",
 * bấm ra ngoài KHÔNG đóng. AlertDialogAction/Cancel là Button antd (primary / default);
 * Action tự đóng hộp sau onClick trừ khi gọi `event.preventDefault()` (giống Radix).
 */

type AlertDialogContextValue = { open: boolean; setOpen: (open: boolean) => void }
const AlertDialogContext = React.createContext<AlertDialogContextValue | null>(null)

function useAlertDialogContext() {
  const ctx = React.useContext(AlertDialogContext)
  if (!ctx) throw new Error('Thành phần AlertDialog phải nằm trong <AlertDialog>')
  return ctx
}

function AlertDialog({
  open,
  defaultOpen,
  onOpenChange,
  children,
}: {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  children?: React.ReactNode
}) {
  const [value, setOpen] = useOpenState(open, defaultOpen, onOpenChange)
  const ctx = React.useMemo(() => ({ open: value, setOpen }), [value, setOpen])
  return <AlertDialogContext.Provider value={ctx}>{children}</AlertDialogContext.Provider>
}

function AlertDialogTrigger({
  asChild,
  children,
  ...props
}: React.ComponentProps<'button'> & { asChild?: boolean }) {
  const { setOpen } = useAlertDialogContext()
  if (asChild) return withClick(children, () => setOpen(true))
  return (
    <button
      type="button"
      data-slot="alert-dialog-trigger"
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

/** Không còn dùng (antd tự portal) — giữ để import cũ không gãy. */
function AlertDialogPortal({ children }: { children?: React.ReactNode }) {
  return <>{children}</>
}

/** Không còn dùng (antd tự vẽ lớp phủ) — giữ để import cũ không gãy. */
function AlertDialogOverlay(_props: React.ComponentProps<'div'>) {
  return null
}

function AlertDialogContent({
  className,
  size = 'default',
  children,
  style,
  onOpenAutoFocus: _a,
  onCloseAutoFocus: _b,
  onEscapeKeyDown: _c,
  ...props
}: Omit<React.ComponentProps<'div'>, 'title'> & {
  size?: 'default' | 'sm'
  onOpenAutoFocus?: (event: Event) => void
  onCloseAutoFocus?: (event: Event) => void
  onEscapeKeyDown?: (event: KeyboardEvent) => void
}) {
  const { open, setOpen } = useAlertDialogContext()
  return (
    <ModalShell
      open={open}
      onClose={() => setOpen(false)}
      className={className}
      style={style}
      role="alertdialog"
      centered
      showCloseButton={false}
      maskClosable={false}
      defaultWidth={size === 'sm' ? 340 : 416}
      domAttrs={{ 'data-size': size, ...pickDomAttrs(props) }}
      headerTypes={[AlertDialogHeader, AlertDialogTitle]}
      footerTypes={[AlertDialogFooter]}
    >
      {children}
    </ModalShell>
  )
}

function AlertDialogHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div data-slot="alert-dialog-header" className={cn('flex flex-col gap-1', className)} {...props} />
  )
}

function AlertDialogFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="alert-dialog-footer"
      className={cn('lab-modal-footer flex flex-wrap items-center justify-end gap-2', className)}
      {...props}
    />
  )
}

function AlertDialogTitle({ className, id, ...props }: React.ComponentProps<'h2'>) {
  const autoId = React.useId()
  return (
    <h2
      data-slot="alert-dialog-title"
      id={id ?? `${autoId}-title`}
      ref={(el) => {
        const dialog = el?.closest('[role="dialog"],[role="alertdialog"]')
        if (el && dialog) dialog.setAttribute('aria-labelledby', el.id)
      }}
      className={cn('m-0 text-base leading-snug font-semibold', className)}
      {...props}
    />
  )
}

function AlertDialogDescription({ className, id, ...props }: React.ComponentProps<'p'>) {
  const autoId = React.useId()
  return (
    <p
      data-slot="alert-dialog-description"
      id={id ?? `${autoId}-desc`}
      ref={(el) => {
        const dialog = el?.closest('[role="dialog"],[role="alertdialog"]')
        if (el && dialog) dialog.setAttribute('aria-describedby', el.id)
      }}
      className={cn('text-muted-foreground m-0 text-sm font-normal', className)}
      {...props}
    />
  )
}

function AlertDialogMedia({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="alert-dialog-media"
      className={cn(
        'bg-muted mb-2 inline-flex size-12 items-center justify-center rounded-md',
        className,
      )}
      {...props}
    />
  )
}

type ActionButtonProps = Omit<ButtonProps, 'variant' | 'size'> & {
  /** Biến thể kiểu shadcn: `destructive` → nút đỏ (danger). */
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link'
  size?: 'default' | 'sm' | 'lg' | 'xs' | 'icon' | 'icon-sm' | 'icon-xs' | 'icon-lg'
  asChild?: boolean
}

/** Nút đồng ý: primary; `variant="destructive"` hoặc class `bg-destructive` → nút đỏ. */
function AlertDialogAction({
  className,
  variant = 'default',
  size,
  asChild: _asChild,
  onClick,
  danger,
  ...props
}: ActionButtonProps) {
  const { setOpen } = useAlertDialogContext()
  const destructive = danger || variant === 'destructive' || /\bbg-destructive\b/.test(className ?? '')
  return (
    <AntButton
      data-slot="alert-dialog-action"
      type={variant === 'outline' || variant === 'secondary' ? 'default' : 'primary'}
      danger={destructive}
      size={size === 'sm' || size === 'xs' ? 'small' : size === 'lg' ? 'large' : undefined}
      // Màu đỏ do antd lo — bỏ class màu cũ của shadcn để không đè token
      className={destructive ? undefined : className}
      onClick={(event) => {
        onClick?.(event)
        if (!event.defaultPrevented) setOpen(false)
      }}
      {...props}
    />
  )
}

/** Nút huỷ: Button antd mặc định, bấm là đóng hộp. */
function AlertDialogCancel({
  className,
  variant: _variant,
  size,
  asChild: _asChild,
  onClick,
  ...props
}: ActionButtonProps) {
  const { setOpen } = useAlertDialogContext()
  return (
    <AntButton
      data-slot="alert-dialog-cancel"
      size={size === 'sm' || size === 'xs' ? 'small' : size === 'lg' ? 'large' : undefined}
      className={className}
      onClick={(event) => {
        onClick?.(event)
        if (!event.defaultPrevented) setOpen(false)
      }}
      {...props}
    />
  )
}

export {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogOverlay,
  AlertDialogPortal,
  AlertDialogTitle,
  AlertDialogTrigger,
}
