import * as React from 'react'
import { Input as AntInput, type InputRef } from 'antd'
import { cn } from '@/lib/utils'

/** Gán DOM node vào ref (callback hoặc object) — để react-hook-form gọi được focus()/select(). */
export function assignRef<T>(ref: React.Ref<T> | undefined, node: T | null) {
  if (typeof ref === 'function') ref(node)
  else if (ref) (ref as React.RefObject<T | null>).current = node
}

export function isInvalid(value: React.AriaAttributes['aria-invalid']) {
  return value === true || value === 'true' || value === 'grammar' || value === 'spelling'
}

/** Ô nhập = antd Input; `ref` trỏ tới thẻ <input> thật. type="file" giữ ô native (antd không có). */
function Input({
  className,
  type,
  ref,
  size,
  'aria-invalid': ariaInvalid,
  ...props
}: React.ComponentProps<'input'>) {
  const setRef = React.useCallback((node: InputRef | null) => assignRef(ref, node?.input ?? null), [ref])

  if (type === 'file' || type === 'hidden') {
    return (
      <input
        ref={ref}
        type={type}
        size={size}
        aria-invalid={ariaInvalid}
        data-slot="input"
        className={cn(
          'w-full min-w-0 rounded-md border border-input bg-card px-3 py-1.5 text-sm file:mr-3 file:border-0 file:bg-transparent file:text-sm file:font-semibold disabled:cursor-not-allowed disabled:opacity-50',
          className,
        )}
        {...props}
      />
    )
  }

  return (
    <AntInput
      ref={setRef}
      type={type}
      htmlSize={size}
      aria-invalid={ariaInvalid}
      status={isInvalid(ariaInvalid) ? 'error' : undefined}
      data-slot="input"
      className={className}
      {...props}
    />
  )
}

export { Input }
