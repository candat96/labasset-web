import type { ReactNode } from 'react'
import { Link, useHref, useLinkClickHandler } from 'react-router'
import { Button, Dropdown, type ButtonProps, type MenuProps } from 'antd'
import { MoreOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { NO_MOTION_IN_TEST } from '@/components/ui/dialog'

export interface ActionItem {
  key: string
  label: ReactNode
  onClick?: () => void
  /** Link nội bộ (render <a> điều hướng bằng router). */
  to?: string
  variant?: 'primary' | 'outline' | 'destructive'
  disabled?: boolean
  icon?: ReactNode
  /** Ngăn cách trong menu "Thêm" (đặt trước mục này). */
  separator?: boolean
}

/** Biểu tượng lucide trong nút/menu antd: cỡ 16px nếu nơi gọi chưa đặt cỡ. */
export function antIcon(icon: ReactNode) {
  if (!icon) return undefined
  return (
    <span className="inline-flex items-center [&>svg:not([class*='size-'])]:size-4" aria-hidden>
      {icon}
    </span>
  )
}

/**
 * Nút antd là liên kết nội bộ: có `href` thật (ctrl/giữa-chuột mở tab mới được) nhưng bấm thường
 * thì điều hướng bằng router, không tải lại trang.
 */
export function LinkButton({ to, onClick, ...props }: Omit<ButtonProps, 'href'> & { to: string }) {
  const href = useHref(to)
  const handleClick = useLinkClickHandler<HTMLElement>(to)
  return (
    <Button
      {...props}
      href={href}
      onClick={(event) => {
        onClick?.(event)
        if (!event.defaultPrevented && !props.disabled) handleClick(event as never)
      }}
    />
  )
}

/** Mục menu antd từ danh sách thao tác (dùng chung với RowActions). */
export function actionMenuItems(
  list: {
    key: string
    label: ReactNode
    icon?: ReactNode
    to?: string
    disabled?: boolean
    separator?: boolean
    variant?: string
  }[],
): NonNullable<MenuProps['items']> {
  return list.flatMap((item) => {
    const entry = {
      key: item.key,
      icon: antIcon(item.icon),
      label: item.to ? <Link to={item.to}>{item.label}</Link> : item.label,
      danger: item.variant === 'destructive',
      disabled: item.disabled,
    }
    return item.separator ? [{ type: 'divider' as const, key: `${item.key}-sep` }, entry] : [entry]
  })
}

/**
 * Nút hành động của trang chi tiết: tối đa `max` nút hiện (mục đầu = primary,
 * còn lại nút thường), phần dư gom vào menu "Thêm" (Dropdown antd). Truyền `items` theo thứ tự
 * quan trọng; mục falsy bị bỏ qua nên có thể viết `cond && {...}`.
 */
export function ActionMenu({
  items,
  max = 3,
  moreLabel,
}: {
  items: (ActionItem | false | null | undefined)[]
  max?: number
  moreLabel?: string
}) {
  const { t } = useTranslation()
  const label = moreLabel ?? t('actions.moreMenu', { defaultValue: 'Thêm' })
  const list = items.filter((item): item is ActionItem => !!item)
  if (list.length === 0) return null
  const inline = list.slice(0, max)
  const more = list.slice(max)
  return (
    <>
      {inline.map((item, index) => {
        const primary = item.variant === 'primary' || (index === 0 && !item.variant)
        const props: ButtonProps = {
          type: primary ? 'primary' : 'default',
          danger: item.variant === 'destructive',
          disabled: item.disabled,
          icon: antIcon(item.icon),
        }
        if (item.to)
          return (
            <LinkButton key={item.key} to={item.to} {...props}>
              {item.label}
            </LinkButton>
          )
        return (
          <Button key={item.key} {...props} onClick={item.onClick}>
            {item.label}
          </Button>
        )
      })}
      {more.length > 0 && (
        <Dropdown
          {...NO_MOTION_IN_TEST}
          trigger={['click']}
          placement="bottomRight"
          menu={{
            items: actionMenuItems(more),
            onClick: ({ key }) => more.find((item) => item.key === key)?.onClick?.(),
          }}
        >
          <Button aria-label={label} icon={<MoreOutlined aria-hidden />}>
            {label}
          </Button>
        </Dropdown>
      )}
    </>
  )
}
