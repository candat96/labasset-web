import type { AriaAttributes } from 'react'
import { CloseCircleFilled } from '@ant-design/icons'
import { DatePicker as AntDatePicker } from 'antd'
import dayjs, { type Dayjs } from 'dayjs'
import { popupMotion } from '@/components/select-search'
import { cn } from '@/lib/utils'

/** Định dạng hiển thị chung của mọi ô ngày. */
export const DATE_FORMAT = 'DD/MM/YYYY'
export const DATETIME_FORMAT = 'DD/MM/YYYY HH:mm'

/** Chuỗi ISO (`YYYY-MM-DD` hoặc ISO đầy đủ) → dayjs; rỗng/không hợp lệ → null. */
export const fromIso = (value?: string | null): Dayjs | null => {
  if (!value) return null
  const date = dayjs(value)
  return date.isValid() ? date : null
}
/** dayjs → `YYYY-MM-DD` (ngày lịch theo giờ máy, không lệch múi giờ). */
export const toIso = (date?: Dayjs | null) => (date ? date.format('YYYY-MM-DD') : undefined)

type PassThrough = Pick<AriaAttributes, 'aria-invalid' | 'aria-describedby'> & { id?: string }

const isInvalid = (v: AriaAttributes['aria-invalid']) => v === true || v === 'true'

/**
 * Ô chọn một ngày (antd DatePicker). Giá trị vào/ra giữ hợp đồng cũ: chuỗi
 * `YYYY-MM-DD`, xoá → `undefined`. Bấm tiêu đề tháng/năm trên lịch để nhảy nhanh
 * sang bảng chọn tháng, năm — nhập ngày sản xuất máy mua từ 2008 không phải bấm
 * mũi tên hàng trăm lần (bảng lỗi 2026-10-07, #15). Gõ tay được theo `dd/mm/yyyy`.
 */
export function DatePicker({
  value,
  onChange,
  placeholder = 'dd/MM/yyyy',
  disabled,
  clearable = true,
  ariaLabel,
  className,
  id,
  'aria-invalid': ariaInvalid,
  'aria-describedby': ariaDescribedBy,
}: {
  value?: string | null
  onChange: (value?: string) => void
  placeholder?: string
  disabled?: boolean
  clearable?: boolean
  ariaLabel?: string
  className?: string
} & PassThrough) {
  return (
    <AntDatePicker
      {...popupMotion}
      id={id}
      aria-label={ariaLabel}
      aria-invalid={ariaInvalid}
      aria-describedby={ariaDescribedBy}
      status={isInvalid(ariaInvalid) ? 'error' : undefined}
      className={cn('ui-picker w-full', className)}
      value={fromIso(value)}
      onChange={(date) => onChange(toIso(date))}
      format={DATE_FORMAT}
      placeholder={placeholder}
      disabled={disabled}
      allowClear={
        clearable ? { clearIcon: <CloseCircleFilled role="button" aria-label="Xoá ngày" /> } : false
      }
    />
  )
}

/** Khoảng ngày (antd RangePicker). Vào/ra `{ from, to }` dạng `YYYY-MM-DD`; xoá → `{}`. */
export function DateRangePicker({
  from,
  to,
  onChange,
  placeholder = 'Chọn khoảng ngày',
  ariaLabel,
  className,
  disabled,
}: {
  from?: string
  to?: string
  onChange: (range: { from?: string; to?: string }) => void
  /** Một chuỗi (dùng làm gợi ý chung) hoặc cặp [từ ngày, đến ngày]. */
  placeholder?: string | [string, string]
  ariaLabel?: string
  className?: string
  disabled?: boolean
}) {
  const placeholders: [string, string] = Array.isArray(placeholder)
    ? placeholder
    : placeholder === 'Chọn khoảng ngày'
      ? ['Từ ngày', 'Đến ngày']
      : [placeholder, placeholder]
  return (
    <AntDatePicker.RangePicker
      {...popupMotion}
      aria-label={ariaLabel}
      className={cn('ui-picker w-full', className)}
      value={from || to ? [fromIso(from), fromIso(to)] : null}
      onChange={(dates) => {
        if (!dates) return onChange({})
        onChange({ from: toIso(dates[0]), to: toIso(dates[1]) })
      }}
      allowEmpty={[true, true]}
      format={DATE_FORMAT}
      placeholder={placeholders}
      disabled={disabled}
      allowClear={{ clearIcon: <CloseCircleFilled role="button" aria-label="Xoá khoảng ngày" /> }}
    />
  )
}
