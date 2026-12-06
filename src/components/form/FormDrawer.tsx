import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import type { FieldValues, UseFormReturn } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Button, Drawer, Grid } from 'antd'
import { Form } from '@/components/ui/form'
import { NO_DRAWER_MOTION_IN_TEST } from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { FormRootError } from './FormRootError'
import { cn } from '@/lib/utils'

/**
 * Form lớn dạng Drawer antd trượt từ phải — dùng cho form > 8 trường (thiết bị, phiếu nhập/xuất,
 * dự trù, hợp đồng). API giống `FormDialog` để đổi chỗ dễ.
 *
 * Theo §UX quyết định 6: rộng 62% (720–1040), < lg toàn màn hình; con trỏ nhảy vào trường đầu;
 * thanh nút ở chân drawer; `Esc`/bấm ra ngoài khi đang sửa dở thì hỏi trước khi đóng; submit lỗi thì
 * hiện tóm tắt lỗi ở đầu drawer. Cả drawer bọc trong <form> nên nút "Lưu" ở chân là submit thật.
 */
export function FormDrawer<T extends FieldValues, O extends FieldValues = T>({
  open,
  onOpenChange,
  title,
  description,
  form,
  onSubmit,
  submitting,
  submitLabel,
  secondaryAction,
  children,
  className,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  form: UseFormReturn<T, unknown, O>
  onSubmit: (values: O) => void | Promise<unknown>
  submitting?: boolean
  submitLabel?: string
  /** Nút phụ bên trái Huỷ — ví dụ "Lưu nháp"; tự đặt `type="button"` và `onClick` riêng. */
  secondaryAction?: ReactNode
  children: ReactNode
  /** Class thêm cho thân drawer. */
  className?: string
}) {
  const { t } = useTranslation()
  const screens = Grid.useBreakpoint()
  const bodyRef = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const [confirming, setConfirming] = useState(false)
  const dirty = form.formState.isDirty

  // Con trỏ nhảy vào trường đầu khi mở.
  useEffect(() => {
    if (!open) return
    const timer = window.setTimeout(() => {
      bodyRef.current
        ?.querySelector<HTMLElement>(
          'input:not([type=hidden]):not([disabled]), textarea:not([disabled]), [data-slot=select-trigger]:not([disabled]), .ant-select:not(.ant-select-disabled) input',
        )
        ?.focus()
    }, 80)
    return () => window.clearTimeout(timer)
  }, [open])

  const requestClose = () => {
    if (dirty && !submitting) {
      setConfirming(true)
      return
    }
    onOpenChange(false)
  }

  return (
    <>
      <Form {...form}>
        <Drawer
          {...NO_DRAWER_MOTION_IN_TEST}
          open={open}
          onClose={requestClose}
          placement="right"
          width={screens.lg ? 'clamp(720px, 62vw, 1040px)' : '100%'}
          destroyOnHidden
          data-testid="form-drawer"
          aria-labelledby={titleId}
          title={
            <div className="flex flex-col gap-0.5">
              <h2 id={titleId} className="m-0 text-base leading-snug font-semibold">
                {title}
              </h2>
              {description && (
                <p className="text-muted-foreground m-0 text-sm font-normal">{description}</p>
              )}
            </div>
          }
          classNames={{ body: cn('flex flex-col gap-3', className) }}
          drawerRender={(node) => (
            <form
              className="h-full"
              onSubmit={form.handleSubmit((v) => void onSubmit(v))}
              noValidate
            >
              {node}
            </form>
          )}
          footer={
            <div className="lab-modal-footer flex flex-wrap items-center justify-end gap-2">
              {secondaryAction}
              <Button onClick={requestClose}>{t('actions.cancel')}</Button>
              <Button type="primary" htmlType="submit" loading={submitting}>
                {submitLabel ?? t('actions.save')}
              </Button>
            </div>
          }
        >
          <div ref={bodyRef} className="flex flex-col gap-3">
            <FormRootError form={form as unknown as UseFormReturn<T>} />
            {children}
          </div>
        </Drawer>
      </Form>

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent data-testid="form-drawer-confirm">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t('form.discardTitle', { defaultValue: 'Đóng mà không lưu?' })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t('form.discardBody', {
                defaultValue: 'Những thay đổi chưa lưu sẽ mất. Bạn có chắc muốn đóng?',
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('actions.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              danger
              onClick={() => {
                setConfirming(false)
                onOpenChange(false)
              }}
            >
              {t('form.discardConfirm', { defaultValue: 'Đóng, bỏ thay đổi' })}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
