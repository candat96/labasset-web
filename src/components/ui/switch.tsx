import * as React from 'react'
import { Switch as AntSwitch, type SwitchProps as AntSwitchProps } from 'antd'

type SwitchProps = Omit<AntSwitchProps, 'size' | 'onChange' | 'checked' | 'defaultChecked'> & {
  checked?: boolean
  defaultChecked?: boolean
  onCheckedChange?: (checked: boolean) => void
  size?: 'sm' | 'default'
  name?: string
  required?: boolean
  'aria-describedby'?: string
  'aria-invalid'?: boolean | 'true' | 'false'
  ref?: React.Ref<HTMLButtonElement>
}

/** Công tắc = antd Switch, giữ API `checked` / `onCheckedChange` của Radix. */
function Switch({ size = 'default', onCheckedChange, ...props }: SwitchProps) {
  return (
    <AntSwitch
      data-slot="switch"
      size={size === 'sm' ? 'small' : 'default'}
      onChange={(checked) => onCheckedChange?.(checked)}
      {...props}
    />
  )
}

export { Switch }
