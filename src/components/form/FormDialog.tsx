import { useEffect, useId, useRef, type ReactNode } from 'react'
import type { FieldValues, UseFormReturn } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Button, Modal } from 'antd'
import { ArrowLeftOutlined } from '@ant-design/icons'
import { Form } from '@/components/ui/form'
import { NO_MOTION_IN_TEST, focusFirstField } from '@/components/ui/dialog'
import { FormRootError } from './FormRootError'
import { cn } from '@/lib/utils'

const WIDTH = { md: 720, lg: 1024, xl: 1280 } as const

/**
 * Modal antd chứa form react-hook-form; dùng cho form ≤ 8 field.
 * Cả khung Modal được bọc trong <form> (modalRender) nên nút "Lưu" ở chân Modal là nút submit thật.
 */
export function FormDialog<T extends FieldValues, O extends FieldValues = T>({
  open,
  onOpenChange,
  title,
  description,
  form,
  onSubmit,
  submitting,
  submitLabel,
  width = 'md',
  children,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  form: UseFormReturn<T, unknown, O>
  onSubmit: (values: O) => void | Promise<unknown>
  submitting?: boolean
  submitLabel?: string
  /** md: 2 cột khi ≥ 4 trường (720px); lg: 2–3 cột (1024px); xl: gần full (1280px). */
  width?: 'md' | 'lg' | 'xl'
  children: ReactNode
}) {
  const { t } = useTranslation()
  const close = () => onOpenChange(false)
  const titleId = useId()
  const formRef = useRef<HTMLFormElement>(null)
  // Mở xong thì con trỏ vào trường đầu tiên
  useEffect(() => {
    if (!open) return
    const timer = window.setTimeout(() => focusFirstField(formRef.current), 30)
    return () => window.clearTimeout(timer)
  }, [open])
  return (
    <Form {...form}>
      <Modal
        {...NO_MOTION_IN_TEST}
        open={open}
        onCancel={close}
        width={WIDTH[width]}
        destroyOnHidden
        maskClosable={!submitting}
        title={
          // Tiêu đề popup luôn kèm nút quay lại bên trái, giống nhau ở mọi popup cùng loại
          // (bảng lỗi 2026-10-07, mục #26).
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center gap-1">
              <Button
                type="text"
                size="small"
                icon={<ArrowLeftOutlined aria-hidden />}
                aria-label="Quay lại"
                data-testid="dialog-back"
                className="-ml-1.5"
                onClick={close}
              />
              <h2
                id={titleId}
                className="m-0 text-base leading-snug font-semibold"
                // Tên hộp thoại chỉ là tiêu đề (antd trỏ aria-labelledby vào cả khối có nút + mô tả)
                ref={(el) => {
                  el?.closest('[role="dialog"]')?.setAttribute('aria-labelledby', titleId)
                }}
              >
                {title}
              </h2>
            </div>
            {description && (
              <p className="text-muted-foreground m-0 text-sm font-normal">{description}</p>
            )}
          </div>
        }
        modalRender={(node) => (
          <form ref={formRef} onSubmit={form.handleSubmit((v) => void onSubmit(v))} noValidate>
            {node}
          </form>
        )}
        footer={
          <div className="lab-modal-footer flex flex-wrap items-center justify-end gap-2">
            <Button onClick={close}>{t('actions.cancel')}</Button>
            <Button type="primary" htmlType="submit" loading={submitting}>
              {submitLabel ?? t('actions.save')}
            </Button>
          </div>
        }
      >
        <div
          className={cn(
            // Lưới: textarea/khối con luôn chiếm cả hàng.
            'grid gap-x-5 gap-y-4 [&>[data-slot=form-item]:has(textarea)]:col-span-full [&>[data-slot=form-item]:has([data-slot=table])]:col-span-full',
            width === 'md' && '[&:has(>:nth-child(4))]:sm:grid-cols-2',
            width === 'lg' && 'sm:grid-cols-2 xl:grid-cols-3',
            width === 'xl' && 'sm:grid-cols-2 xl:grid-cols-4',
          )}
        >
          {children}
          {form.formState.errors.root && (
            <div className="sm:col-span-full">
              <FormRootError form={form as unknown as UseFormReturn<T>} />
            </div>
          )}
        </div>
      </Modal>
    </Form>
  )
}
