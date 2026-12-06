import * as React from 'react'
import { Alert as AntAlert, type AlertProps as AntAlertProps } from 'antd'
import { cn } from '@/lib/utils'

type Variant = 'default' | 'destructive' | 'warning' | 'info' | 'success'

const TYPE: Record<Variant, NonNullable<AntAlertProps['type']>> = {
  default: 'info',
  destructive: 'error',
  warning: 'warning',
  info: 'info',
  success: 'success',
}

function AlertTitle({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="alert-title" className={cn('font-semibold', className)} {...props} />
}

function AlertDescription({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="alert-description"
      className={cn('[&_p]:leading-relaxed', className)}
      {...props}
    />
  )
}

/**
 * Thông báo = antd Alert. Con được gom lại: `AlertTitle` → message, `AlertDescription`
 * → description (chỉ có mô tả thì mô tả thành message), phần tử đứng trước chúng
 * (icon lucide) → icon. Không truyền icon thì dùng icon mặc định của antd theo loại.
 */
function Alert({
  className,
  variant,
  children,
  role: _role,
  title: _title,
  ...props
}: Omit<React.ComponentProps<'div'>, 'children'> & {
  variant?: Variant | null
  children?: React.ReactNode
}) {
  let title: React.ReactNode
  let description: React.ReactNode
  let icon: React.ReactNode
  const extra: React.ReactNode[] = []
  // toArray: bỏ null/false và gán key để các phần còn lại render thành mảng không cảnh báo.
  React.Children.toArray(children).forEach((child) => {
    if (React.isValidElement<React.ComponentProps<'div'>>(child) && child.type === AlertTitle) {
      title = <div className={child.props.className}>{child.props.children}</div>
    } else if (
      React.isValidElement<React.ComponentProps<'div'>>(child) &&
      child.type === AlertDescription
    ) {
      description = (
        <div key="description" className={child.props.className}>
          {child.props.children}
        </div>
      )
    } else if (
      React.isValidElement(child) &&
      // icon: svg hoặc component icon (lucide là forwardRef object), đứng trước mọi nội dung
      (child.type === 'svg' || typeof child.type === 'object') &&
      icon === undefined &&
      title === undefined &&
      description === undefined &&
      extra.length === 0
    ) {
      icon = child
    } else {
      extra.push(child)
    }
  })

  // Có tiêu đề: tiêu đề = message, mô tả + phần còn lại = description.
  // Chỉ có mô tả: mô tả = message (một dòng gọn), phần còn lại = description.
  const detail: React.ReactNode[] = title
    ? [description, ...extra].filter((n) => n !== undefined)
    : description !== undefined
      ? extra
      : []
  const message = title ?? description ?? extra
  return (
    <AntAlert
      data-slot="alert"
      type={TYPE[variant ?? 'default']}
      showIcon
      icon={icon}
      message={message}
      description={detail.length ? <>{detail}</> : undefined}
      className={cn('ui-alert w-full', className)}
      {...(props as Omit<AntAlertProps, 'type' | 'message' | 'description'>)}
    />
  )
}

export { Alert, AlertTitle, AlertDescription }
