import * as React from 'react'
import { Input, type GetRef } from 'antd'
import { assignRef, isInvalid } from './input'

type TextAreaRef = GetRef<typeof Input.TextArea>

/**
 * Ô nhập nhiều dòng = antd Input.TextArea. Không truyền `rows` thì tự giãn theo nội dung
 * (tối thiểu 3 dòng) như `field-sizing: content` trước đây. `ref` trỏ tới thẻ <textarea>.
 */
function Textarea({
  className,
  ref,
  rows,
  'aria-invalid': ariaInvalid,
  ...props
}: React.ComponentProps<'textarea'>) {
  const setRef = React.useCallback(
    (node: TextAreaRef | null) => assignRef(ref, node?.resizableTextArea?.textArea ?? null),
    [ref],
  )
  return (
    <Input.TextArea
      ref={setRef}
      rows={rows}
      autoSize={rows ? undefined : { minRows: 3, maxRows: 16 }}
      aria-invalid={ariaInvalid}
      status={isInvalid(ariaInvalid) ? 'error' : undefined}
      data-slot="textarea"
      className={className}
      {...props}
    />
  )
}

export { Textarea }
