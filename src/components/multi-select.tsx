import { CloseOutlined } from '@ant-design/icons'
import { Select, Tag } from 'antd'
import { filterOptionVi, popupMotion, useInputOnlyAria } from '@/components/select-search'
import { cn } from '@/lib/utils'

export interface MultiSelectOption {
  value: string
  label: string
}

/**
 * Chọn nhiều giá trị (antd Select `mode="multiple"`), có ô tìm bỏ dấu tiếng Việt.
 * Mỗi giá trị đã chọn là một thẻ có nút "Bỏ chọn …" thật (bảng lỗi 2026-10-07, #25:
 * bấm X phải bỏ được ngay, không mở danh sách).
 */
export function MultiSelect({
  value,
  onChange,
  options,
  placeholder,
  ariaLabel,
  className,
  id,
}: {
  value: string[]
  onChange: (value: string[]) => void
  options: MultiSelectOption[]
  placeholder: string
  ariaLabel?: string
  className?: string
  id?: string
}) {
  const ariaRef = useInputOnlyAria()
  const labelOf = (v: string) => options.find((o) => o.value === v)?.label ?? v
  return (
    <Select<string[]>
      id={id}
      mode="multiple"
      {...popupMotion}
      ref={ariaRef}
      aria-label={ariaLabel ?? placeholder}
      className={cn('ui-select w-full', className)}
      value={value}
      onChange={(next) => onChange(next)}
      options={options}
      placeholder={placeholder}
      showSearch
      filterOption={filterOptionVi}
      // Hai thẻ đầu + "+N": ô lọc giữ một dòng. (Không dùng "responsive": cách đó đo
      // bằng ResizeObserver, môi trường thiếu đo đạc thì thẻ bị ẩn hết.)
      maxTagCount={2}
      maxTagPlaceholder={(rest) => `+${rest.length}`}
      virtual={options.length > 100}
      notFoundContent="Không có kết quả"
      tagRender={({ value: tagValue, closable, onClose }) => {
        const label = labelOf(String(tagValue))
        return (
          <Tag
            className="ui-select-tag"
            closable={closable}
            onClose={onClose}
            onMouseDown={(event) => {
              // Bấm vào thẻ không mở/đóng danh sách
              event.preventDefault()
              event.stopPropagation()
            }}
            closeIcon={<CloseOutlined role="button" aria-label={`Bỏ chọn ${label}`} />}
            style={{ marginInlineEnd: 4 }}
          >
            {label}
          </Tag>
        )
      }}
    />
  )
}
