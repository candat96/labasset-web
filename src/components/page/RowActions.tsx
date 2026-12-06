import type { ReactNode } from 'react'
import { Button, Dropdown } from 'antd'
import { MoreOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { NO_MOTION_IN_TEST } from '@/components/ui/dialog'
import { LinkButton, actionMenuItems, antIcon } from './ActionMenu'

export interface RowAction {
  key: string
  /** Nhãn đọc được: dùng cho tooltip/aria khi nút chỉ có biểu tượng. */
  label: string
  icon?: ReactNode
  onClick?: () => void
  to?: string
  variant?: 'default' | 'destructive'
  disabled?: boolean
  /** Ngăn cách trong menu "…" (đặt trước mục này). */
  separator?: boolean
}

/**
 * Cột thao tác của một dòng bảng: `max` thao tác đầu hiện thành nút biểu tượng (Button antd dạng
 * text), phần còn lại gom vào menu "…" (Dropdown antd).
 *
 * Bảng thường gắn `onRowClick` để mở chi tiết, nên mọi cú bấm ở đây phải chặn
 * nổi bọt — không chặn thì bấm "xoá" lại mở luôn trang chi tiết. (Menu antd vẽ qua portal nhưng sự
 * kiện React vẫn nổi qua cây component nên khối bọc ngoài chặn được cả cú bấm trong menu.)
 */
export function RowActions({
  items,
  max = 2,
}: {
  items: (RowAction | false | null | undefined)[]
  max?: number
}) {
  const { t } = useTranslation()
  const list = items.filter((item): item is RowAction => !!item)
  if (list.length === 0) return null
  const inline = list.slice(0, max)
  const more = list.slice(max)
  const stop = (event: { stopPropagation: () => void }) => event.stopPropagation()
  const moreLabel = t('actions.moreMenu', { defaultValue: 'Thêm' })

  return (
    <div className="flex items-center justify-end gap-0.5" onClick={stop} data-testid="row-actions">
      {inline.map((item) => {
        const common = {
          type: 'text' as const,
          size: 'small' as const,
          title: item.label,
          'aria-label': item.label,
          disabled: item.disabled,
          danger: item.variant === 'destructive',
          icon: antIcon(item.icon),
        }
        return item.to ? (
          <LinkButton key={item.key} to={item.to} {...common} />
        ) : (
          <Button key={item.key} {...common} onClick={item.onClick} />
        )
      })}
      {more.length > 0 && (
        <Dropdown
          {...NO_MOTION_IN_TEST}
          trigger={['click']}
          placement="bottomRight"
          menu={{
            items: actionMenuItems(more),
            onClick: ({ key, domEvent }) => {
              domEvent.stopPropagation()
              more.find((item) => item.key === key)?.onClick?.()
            },
          }}
        >
          <Button
            type="text"
            size="small"
            title={moreLabel}
            aria-label={moreLabel}
            icon={<MoreOutlined aria-hidden />}
          />
        </Dropdown>
      )}
    </div>
  )
}
