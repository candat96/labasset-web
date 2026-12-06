import * as React from 'react'
import { Radio } from 'antd'
import { cn } from '@/lib/utils'

interface RadioGroupContextValue {
  value?: string
  name?: string
  disabled?: boolean
  select: (value: string) => void
}

const RadioGroupContext = React.createContext<RadioGroupContextValue | null>(null)

type RadioGroupProps = Omit<React.ComponentProps<'div'>, 'defaultValue' | 'onChange' | 'dir'> & {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  name?: string
  disabled?: boolean
  required?: boolean
  orientation?: 'horizontal' | 'vertical'
}

/**
 * Nhóm lựa chọn: khung <div role="radiogroup"> giữ bố cục tự do (nhãn bọc quanh từng mục),
 * mỗi `RadioGroupItem` là một antd Radio đọc giá trị qua context.
 * (Không dùng Radio.Group vì nó đặt font-size: 0 làm mất chữ của nhãn bọc ngoài.)
 */
function RadioGroup({
  className,
  value,
  defaultValue,
  onValueChange,
  name,
  disabled,
  required,
  orientation,
  ...props
}: RadioGroupProps) {
  const [inner, setInner] = React.useState(defaultValue)
  const autoName = React.useId()
  const current = value ?? inner
  const ctx = React.useMemo<RadioGroupContextValue>(
    () => ({
      value: current,
      name: name ?? autoName,
      disabled,
      select: (next) => {
        setInner(next)
        onValueChange?.(next)
      },
    }),
    [current, name, autoName, disabled, onValueChange],
  )
  return (
    <RadioGroupContext.Provider value={ctx}>
      <div
        role="radiogroup"
        aria-required={required || undefined}
        aria-orientation={orientation}
        data-slot="radio-group"
        className={cn('grid gap-3', className)}
        {...props}
      />
    </RadioGroupContext.Provider>
  )
}

type RadioGroupItemProps = Omit<
  React.ComponentProps<typeof Radio>,
  'value' | 'checked' | 'onChange' | 'name'
> & {
  value: string
}

function RadioGroupItem({ value, disabled, ...props }: RadioGroupItemProps) {
  const ctx = React.useContext(RadioGroupContext)
  return (
    <Radio
      data-slot="radio-group-item"
      value={value}
      name={ctx?.name}
      checked={ctx?.value === value}
      disabled={disabled ?? ctx?.disabled}
      onChange={() => ctx?.select(value)}
      {...props}
    />
  )
}

export { RadioGroup, RadioGroupItem }
