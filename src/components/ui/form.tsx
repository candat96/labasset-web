import * as React from 'react'
import { cn } from '@/lib/utils'
import { Slot } from 'radix-ui'
import {
  Controller,
  FormProvider,
  useFormContext,
  useFormState,
  type ControllerProps,
  type FieldPath,
  type FieldValues,
} from 'react-hook-form'

/**
 * Form trên react-hook-form (logic giữ nguyên bản shadcn), giao diện theo Ant Design
 * Form: nhãn đậm 600 kèm dấu sao đỏ, lỗi chữ đỏ 14px ngay dưới ô, ô lỗi
 * viền đỏ (`aria-invalid` → quy tắc trong mục `.ui-form` của app/theme/global.css;
 * ô antd tự đọc `aria-invalid` để bật `status="error"`).
 */
const Form = FormProvider

type FormFieldContextValue<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
> = {
  name: TName
}

const FormFieldContext = React.createContext<FormFieldContextValue>({} as FormFieldContextValue)

const FormField = <
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
>({
  ...props
}: ControllerProps<TFieldValues, TName>) => {
  return (
    <FormFieldContext.Provider value={{ name: props.name }}>
      <Controller {...props} />
    </FormFieldContext.Provider>
  )
}

const useFormField = () => {
  const fieldContext = React.useContext(FormFieldContext)
  const itemContext = React.useContext(FormItemContext)
  const { getFieldState } = useFormContext()
  const formState = useFormState({ name: fieldContext.name })
  const fieldState = getFieldState(fieldContext.name, formState)

  if (!fieldContext) {
    throw new Error('useFormField should be used within <FormField>')
  }

  const { id } = itemContext

  return {
    id,
    name: fieldContext.name,
    formItemId: `${id}-form-item`,
    formDescriptionId: `${id}-form-item-description`,
    formMessageId: `${id}-form-item-message`,
    ...fieldState,
  }
}

type FormItemContextValue = {
  id: string
}

const FormItemContext = React.createContext<FormItemContextValue>({} as FormItemContextValue)

function FormItem({ className, ...props }: React.ComponentProps<'div'>) {
  const id = React.useId()

  return (
    <FormItemContext.Provider value={{ id }}>
      <div data-slot="form-item" className={cn('ui-form-item', className)} {...props} />
    </FormItemContext.Provider>
  )
}

/**
 * Nhãn ô nhập. `required` thêm dấu sao đỏ kèm nhãn đọc màn hình "bắt buộc" —
 * dấu sao một mình là thông tin chỉ người nhìn thấy mới nhận được.
 */
function FormLabel({
  className,
  required,
  children,
  ...props
}: React.ComponentProps<'label'> & { required?: boolean }) {
  const { error, formItemId } = useFormField()

  return (
    <label
      data-slot="form-label"
      data-error={!!error}
      className={cn('ui-form-label', className)}
      htmlFor={formItemId}
      {...props}
    >
      {children}
      {/* Dấu sao đứng SAU nhãn (khác antd) để chữ nhãn vẫn đứng đầu — nhiều chỗ tìm ô theo
          nhãn bắt đầu bằng tên trường. */}
      {required && (
        <span className="ui-form-required" aria-hidden>
          *
        </span>
      )}
      {required && <span className="sr-only"> (bắt buộc)</span>}
    </label>
  )
}

function FormControl({ ...props }: React.ComponentProps<typeof Slot.Root>) {
  const { error, formItemId, formDescriptionId, formMessageId } = useFormField()

  return (
    <Slot.Root
      data-slot="form-control"
      id={formItemId}
      aria-describedby={!error ? `${formDescriptionId}` : `${formDescriptionId} ${formMessageId}`}
      aria-invalid={!!error}
      {...props}
    />
  )
}

function FormDescription({ className, ...props }: React.ComponentProps<'p'>) {
  const { formDescriptionId } = useFormField()

  return (
    <p
      data-slot="form-description"
      id={formDescriptionId}
      className={cn('ui-form-extra', className)}
      {...props}
    />
  )
}

function FormMessage({ className, ...props }: React.ComponentProps<'p'>) {
  const { error, formMessageId } = useFormField()
  const body = error ? String(error?.message ?? '') : props.children

  if (!body) {
    return null
  }

  return (
    <p
      data-slot="form-message"
      id={formMessageId}
      className={cn('ui-form-explain', className)}
      {...props}
    >
      {body}
    </p>
  )
}

export {
  useFormField,
  Form,
  FormItem,
  FormLabel,
  FormControl,
  FormDescription,
  FormMessage,
  FormField,
}
