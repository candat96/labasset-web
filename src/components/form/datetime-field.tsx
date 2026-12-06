import type { FieldValues } from 'react-hook-form'
import { DatePicker } from 'antd'
import dayjs from 'dayjs'
import { FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form'
import { DATETIME_FORMAT } from '@/components/date-picker'
import { popupMotion } from '@/components/select-search'
import type { DecimalFieldProps } from './money-field'

/**
 * Ô ngày giờ (antd DatePicker có chọn giờ). Giá trị form giữ hợp đồng cũ: chuỗi ISO
 * đầy đủ (UTC, tròn phút như ô `datetime-local` trước đây), xoá → chuỗi rỗng.
 */
export function DatetimeField<T extends FieldValues>({
  control,
  name,
  label,
  disabled,
  required,
  placeholder,
}: DecimalFieldProps<T>) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const parsed = field.value ? dayjs(field.value as string) : null
        return (
          <FormItem>
            <FormLabel required={required}>{label}</FormLabel>
            <FormControl>
              <DatePicker
                {...popupMotion}
                showTime={{ format: 'HH:mm' }}
                // Chọn ngày/giờ là nhận luôn (như ô datetime-local cũ), không bắt bấm "Chọn"
                needConfirm={false}
                format={DATETIME_FORMAT}
                className="ui-picker w-full"
                aria-label={label}
                placeholder={placeholder ?? 'dd/mm/yyyy hh:mm'}
                status={fieldState.error ? 'error' : undefined}
                disabled={disabled}
                name={field.name}
                onBlur={field.onBlur}
                value={parsed?.isValid() ? parsed : null}
                onChange={(date) =>
                  field.onChange(date ? date.second(0).millisecond(0).toISOString() : '')
                }
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )
      }}
    />
  )
}
