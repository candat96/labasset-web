import { useEffect, useState, type ReactNode } from 'react'
import { CloseOutlined, FilterOutlined, MenuFoldOutlined } from '@ant-design/icons'
import { Button } from 'antd'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'

/** Mặc định mở khi màn ≥ 1600 (§UX quyết định 4). */
export function defaultPanelOpen(width = typeof window === 'undefined' ? 1600 : window.innerWidth) {
  return width >= 1600
}

function readStored(key: string) {
  try {
    const raw = localStorage.getItem(key)
    return raw === null ? null : raw === '1'
  } catch {
    return null
  }
}

/**
 * Bố cục danh sách lớn: panel lọc dọc trái 240 thu được + vùng bảng bên phải.
 *
 * Theo §UX quyết định 4: nhớ trạng thái mở/thu theo `storageKey`, mặc định thu khi màn < 1600,
 * và khi panel thu thì các bộ lọc đang áp hiện thành chip gỡ được ngay trên bảng kèm "Xoá lọc".
 * Ô tìm kiếm và chip lọc nhanh truyền qua `toolbar` nên luôn thấy, không nằm trong panel.
 */
export function FilterPanel({
  storageKey,
  fields,
  activeFilters,
  onReset,
  onApply,
  toolbar,
  children,
  className,
}: {
  /** Khoá ghi nhớ trạng thái, ví dụ `equipment`. */
  storageKey: string
  /** Các trường lọc xếp dọc trong panel. */
  fields: ReactNode
  /** Bộ lọc đang áp — hiện thành chip khi panel thu. */
  activeFilters?: Array<{ key: string; label: string; onRemove: () => void }>
  onReset?: () => void
  onApply?: () => void
  /** Ô tìm kiếm + chip lọc nhanh, luôn hiện cạnh nút thu/mở panel. */
  toolbar?: ReactNode
  children: ReactNode
  className?: string
}) {
  const { t } = useTranslation('common')
  const key = `filter-panel:${storageKey}`
  const [open, setOpen] = useState(() => readStored(key) ?? defaultPanelOpen())
  useEffect(() => {
    try {
      localStorage.setItem(key, open ? '1' : '0')
    } catch {
      /* chế độ riêng tư chặn localStorage — bỏ qua */
    }
  }, [key, open])

  const chips = activeFilters ?? []
  return (
    <div className={cn('flex min-w-0 gap-3', className)} data-slot="filter-panel-layout">
      {open && (
        <aside
          data-testid="filter-panel"
          aria-label={t('filters', { defaultValue: 'Bộ lọc' })}
          className="surface sticky top-[84px] hidden max-h-[calc(100dvh-100px)] w-60 shrink-0 flex-col p-0! lg:flex"
        >
          <header className="flex items-center justify-between border-b border-(--c-border) px-4 py-2.5">
            <h2 className="m-0 text-[14px] font-bold">
              {t('filters', { defaultValue: 'Bộ lọc' })}
            </h2>
            <Button
              type="text"
              size="small"
              icon={<MenuFoldOutlined aria-hidden />}
              aria-label={t('collapseFilters', { defaultValue: 'Thu bộ lọc' })}
              onClick={() => setOpen(false)}
            />
          </header>
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-3">{fields}</div>
          {(onReset || onApply) && (
            <footer className="flex gap-2 border-t border-(--c-border) px-4 py-3">
              {onReset && (
                <Button className="flex-1" onClick={onReset}>
                  {t('resetFilters', { defaultValue: 'Cài đặt lại' })}
                </Button>
              )}
              {onApply && (
                <Button type="primary" className="flex-1" onClick={onApply}>
                  {t('applyFilters', { defaultValue: 'Áp dụng' })}
                </Button>
              )}
            </footer>
          )}
        </aside>
      )}

      <div className="min-w-0 flex-1 space-y-2">
        <div className="surface flex flex-wrap items-center gap-2 px-4! py-3!">
          {!open && (
            <Button
              data-testid="filter-panel-open"
              icon={<FilterOutlined aria-hidden />}
              onClick={() => setOpen(true)}
            >
              {t('filters', { defaultValue: 'Bộ lọc' })}
              {chips.length > 0 && (
                <span className="ml-0.5 rounded-full bg-(--c-brand) px-1.5 text-[12px] leading-[18px] text-(--c-card) tabular-nums">
                  {chips.length}
                </span>
              )}
            </Button>
          )}
          {toolbar}
        </div>

        {/*
         * Chip bộ lọc đang áp hiện ở MỌI trạng thái của panel, không chỉ khi
         * panel thu: panel mở thì giá trị nằm rải trong các ô, người dùng vẫn
         * cần một chỗ gỡ nhanh từng điều kiện (bảng lỗi 2026-10-07, mục #25).
         */}
        {chips.length > 0 && (
          <div
            className="surface flex flex-wrap items-center gap-1.5 px-4! py-2.5!"
            data-testid="filter-panel-active-chips"
          >
            {chips.map((filter) => (
              <button
                key={filter.key}
                type="button"
                className="filter-chip"
                aria-label={`Bỏ lọc: ${filter.label}`}
                onClick={filter.onRemove}
              >
                {filter.label}
                <CloseOutlined style={{ fontSize: 11 }} aria-hidden />
              </button>
            ))}
            {onReset && (
              <Button type="link" size="small" onClick={onReset}>
                {t('clearFilters')}
              </Button>
            )}
          </div>
        )}

        {children}
      </div>
    </div>
  )
}

/** Một trường lọc trong panel: nhãn trên ô, ô antd rộng hết panel. */
export function FilterPanelField({
  label,
  children,
  className,
}: {
  label: string
  children: ReactNode
  className?: string
}) {
  return (
    <div className={cn('filter-field min-w-0 space-y-2', className)} data-filter-label={label}>
      <span className="ui-form-label block">{label}</span>
      <div>{children}</div>
    </div>
  )
}
