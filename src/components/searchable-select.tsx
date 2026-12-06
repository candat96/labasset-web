import { Select } from 'antd'
import { filterOptionVi, popupMotion, useInputOnlyAria } from '@/components/select-search'
import { cn } from '@/lib/utils'

export interface SelectOneOption {
  value: string
  label: string
}

/**
 * Ô chọn một giá trị có ô tìm kiếm ngay trong ô (antd Select `showSearch`, bỏ dấu).
 *
 * Dùng khi danh sách dài (loại thông báo, loại tài liệu…): cuộn tay qua vài
 * chục dòng là việc người dùng phải làm mỗi lần lọc (bảng lỗi 2026-10-07,
 * mục #4 nhóm thông báo). Danh sách ngắn thì `Select` thường vẫn gọn hơn.
 */
export function SearchableSelect({
  value,
  onChange,
  options,
  placeholder,
  searchPlaceholder,
  emptyLabel = 'Không có kết quả',
  ariaLabel,
  id,
  className,
}: {
  value?: string | null
  onChange: (value: string | undefined) => void
  options: SelectOneOption[]
  placeholder: string
  /** Giữ để tương thích: antd gõ tìm thẳng trong ô nên không có ô tìm riêng. */
  searchPlaceholder?: string
  emptyLabel?: string
  ariaLabel?: string
  id?: string
  className?: string
}) {
  const ariaRef = useInputOnlyAria()
  void searchPlaceholder
  return (
    <Select<string>
      id={id}
      {...popupMotion}
      ref={ariaRef}
      aria-label={ariaLabel ?? placeholder}
      className={cn('ui-select w-full', className)}
      value={value ?? null}
      // Chọn lại chính giá trị đang chọn là bỏ chọn — không phải mở menu lần nữa
      // đi tìm dòng "tất cả". onSelect bắt cả khi chọn lại (onChange thì không).
      onSelect={(next) => onChange(next === value ? undefined : next)}
      onClear={() => onChange(undefined)}
      allowClear
      options={options}
      labelRender={(item) => options.find((o) => o.value === item.value)?.label ?? ''}
      placeholder={placeholder}
      showSearch
      filterOption={filterOptionVi}
      virtual={options.length > 100}
      notFoundContent={emptyLabel}
    />
  )
}
