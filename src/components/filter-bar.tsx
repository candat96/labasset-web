import type { ReactNode } from 'react'
import { CloseOutlined, DownOutlined } from '@ant-design/icons'
import { Button, Popover } from 'antd'
import { useTranslation } from 'react-i18next'
import { InFilterFieldContext } from '@/components/filter-field-context'
import { cn } from '@/lib/utils'

export { useInFilterField } from '@/components/filter-field-context'

/**
 * Thanh lọc phía trên bảng: lưới các ô lọc (Select / DatePicker / AsyncSelect antd
 * cùng cao), dưới là chip lọc nhanh, chip bộ lọc đang áp (bấm để gỡ) và "Xoá lọc".
 */
export function FilterBar({
  children,
  presets,
  actions,
  activeFilters,
  onClear,
  className,
}: {
  children: ReactNode
  presets?: ReactNode
  actions?: ReactNode
  activeFilters?: Array<{ key: string; label: string; onRemove: () => void }>
  onClear?: () => void
  className?: string
}) {
  const { t } = useTranslation('common')
  return (
    <div className={cn('col-span-full w-full space-y-2', className)} data-slot="filter-bar">
      <div
        className="grid grid-cols-2 items-start gap-x-4 gap-y-3 md:grid-cols-3 xl:grid-cols-5"
        data-slot="filter-grid"
      >
        {children}
      </div>
      {(presets || actions || activeFilters?.length || onClear) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {presets}
            {activeFilters?.map((filter) => (
              <button
                key={filter.key}
                type="button"
                onClick={filter.onRemove}
                className="filter-chip"
              >
                {filter.label}
                <CloseOutlined style={{ fontSize: 11 }} aria-hidden />
              </button>
            ))}
            {onClear && (
              <Button type="link" size="small" onClick={onClear}>
                {t('clearFilters')}
              </Button>
            )}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
    </div>
  )
}

export function FilterField({
  label,
  children,
  className,
}: {
  label: string
  children: ReactNode
  className?: string
}) {
  return (
    <InFilterFieldContext.Provider value={true}>
      <div
        // Mọi kiểu ô trong thanh lọc (Select, MultiSelect, AsyncSelect, DatePicker)
        // là ô antd cùng `controlHeight` và rộng hết ô lưới (mục `.filter-field`
        // trong global.css), nên nhãn trên cùng một hàng luôn thẳng nhau.
        className={cn('filter-field min-w-0 [&>div]:space-y-0', className)}
        data-filter-label={label}
      >
        <label className="flex min-w-0 flex-col items-stretch">
          <span data-slot="filter-title" className="filter-field-title">
            {label}
          </span>
          {children}
        </label>
      </div>
    </InFilterFieldContext.Provider>
  )
}

export function MoreFilters({ children }: { children: ReactNode }) {
  const { t } = useTranslation('common')
  return (
    <Popover
      trigger="click"
      placement="bottomLeft"
      arrow={false}
      content={<div className="grid w-80 gap-2">{children}</div>}
    >
      <Button
        data-slot="more-filters"
        className="w-full"
        style={{ justifyContent: 'space-between' }}
        icon={<DownOutlined aria-hidden />}
        iconPosition="end"
      >
        {t('moreFilters')}
      </Button>
    </Popover>
  )
}

export function FilterPreset({
  active,
  children,
  onClick,
}: {
  active?: boolean
  children: ReactNode
  onClick: () => void
}) {
  return (
    <Button
      size="small"
      shape="round"
      type={active ? 'primary' : 'default'}
      aria-pressed={active}
      onClick={onClick}
    >
      {children}
    </Button>
  )
}
