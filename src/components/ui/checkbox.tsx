import * as React from 'react'
import { Checkbox as AntCheckbox, type CheckboxProps as AntCheckboxProps } from 'antd'

type CheckedState = boolean | 'indeterminate'

type CheckboxProps = Omit<
  AntCheckboxProps,
  'checked' | 'defaultChecked' | 'onChange' | 'indeterminate' | 'value'
> & {
  /** `"indeterminate"` = chọn một phần (giữ API Radix cũ). */
  checked?: CheckedState
  defaultChecked?: CheckedState
  onCheckedChange?: (checked: boolean) => void
  value?: string
  ref?: React.Ref<React.ComponentRef<typeof AntCheckbox>>
}

/** Ô chọn = antd Checkbox, giữ API `checked` / `onCheckedChange` của Radix. */
function Checkbox({ checked, defaultChecked, onCheckedChange, ...props }: CheckboxProps) {
  return (
    <AntCheckbox
      data-slot="checkbox"
      checked={checked === undefined ? undefined : checked === true}
      defaultChecked={defaultChecked === undefined ? undefined : defaultChecked === true}
      indeterminate={checked === 'indeterminate'}
      onChange={(e) => onCheckedChange?.(e.target.checked)}
      {...props}
    />
  )
}

export { Checkbox }
export type { CheckedState }
