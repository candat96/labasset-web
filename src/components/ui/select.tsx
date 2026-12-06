import * as React from 'react'
import { Select as AntSelect } from 'antd'
import { popupMotion, useInputOnlyAria } from '@/components/select-search'
import { cn } from '@/lib/utils'

/**
 * Ô chọn dựng trên Ant Design `Select`, giữ nguyên API dạng ghép của shadcn/Radix
 * (`Select` › `SelectTrigger` › `SelectValue` + `SelectContent` › `SelectItem`) để
 * hơn ba chục màn hình không phải viết lại.
 *
 * Cách hoạt động: `Select` duyệt cây con (qua fragment, mảng, `SelectContent`,
 * `SelectGroup`, cả `FormControl` bọc ngoài trigger) để gom `SelectItem` thành
 * `options` của antd và lấy `placeholder` từ `SelectValue`. `SelectTrigger` là nơi
 * thật sự vẽ ô antd — nên `FormControl` (Slot) vẫn gắn được id / aria-* vào nó.
 * `SelectContent`, `SelectItem`… chỉ là "khai báo", tự chúng không vẽ gì.
 *
 * Giá trị giữ nguyên như cũ (kể cả giá trị canh gác kiểu `__all__`); KHÔNG tự thêm
 * nút xoá — đổi hành vi đó là việc của từng màn hình.
 */

type ItemOption = {
  value: string
  label: React.ReactNode
  disabled?: boolean
  title?: string
}
type GroupOption = {
  key: string
  label: React.ReactNode
  title?: string
  options: ItemOption[]
}
type AnyOption = ItemOption | GroupOption

interface SelectContextValue {
  value?: string
  onValueChange: (value: string) => void
  disabled?: boolean
  open?: boolean
  onOpenChange?: (open: boolean) => void
  options: AnyOption[]
  /** value → nhãn, để hiện giá trị đã chọn cả khi danh sách đang đóng. */
  labels: Map<string, React.ReactNode>
  optionCount: number
  placeholder?: React.ReactNode
}

const SelectContext = React.createContext<SelectContextValue | null>(null)

/** Chữ thuần của nhãn (để làm `title` khi rê chuột). */
function textOf(node: React.ReactNode): string {
  if (node == null || typeof node === 'boolean') return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(textOf).join('')
  if (React.isValidElement(node)) {
    return textOf((node.props as { children?: React.ReactNode }).children)
  }
  return ''
}

interface Collected {
  options: AnyOption[]
  count: number
  placeholder?: React.ReactNode
}

function collect(children: React.ReactNode, into: Collected, target: AnyOption[]) {
  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child)) return
    const props = child.props as Record<string, unknown> & { children?: React.ReactNode }
    if (child.type === SelectItem) {
      const p = props as unknown as SelectItemProps
      const title = textOf(p.children)
      target.push({
        value: p.value,
        label: p.children,
        disabled: p.disabled,
        title: title || undefined,
      })
      into.count += 1
      return
    }
    if (child.type === SelectGroup) {
      const group: GroupOption = {
        key: `group-${target.length}`,
        label: null,
        options: [],
      }
      React.Children.forEach(props.children, (c) => {
        if (React.isValidElement(c) && c.type === SelectLabel) {
          group.label = (c.props as { children?: React.ReactNode }).children
          group.title = textOf(group.label) || undefined
        }
      })
      collect(props.children, into, group.options)
      target.push(group)
      return
    }
    if (child.type === SelectValue) {
      const p = props as SelectValueProps
      if (p.placeholder !== undefined) into.placeholder = p.placeholder
      return
    }
    if (child.type === SelectLabel || child.type === SelectSeparator) return
    if (props.children !== undefined) collect(props.children, into, target)
  })
}

interface SelectProps {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  disabled?: boolean
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  /** Giữ để tương thích API cũ; antd không dựng `<select>` ẩn cho form HTML. */
  name?: string
  required?: boolean
  dir?: 'ltr' | 'rtl'
  children?: React.ReactNode
}

function Select({
  value,
  defaultValue,
  onValueChange,
  disabled,
  open,
  defaultOpen,
  onOpenChange,
  children,
}: SelectProps) {
  const [inner, setInner] = React.useState(defaultValue)
  const [innerOpen, setInnerOpen] = React.useState(defaultOpen)
  const controlled = value !== undefined
  const collected = React.useMemo(() => {
    const into: Collected = { options: [], count: 0 }
    collect(children, into, into.options)
    const labels = new Map<string, React.ReactNode>()
    const add = (list: AnyOption[]) =>
      list.forEach((o) => ('options' in o ? add(o.options) : labels.set(o.value, o.label)))
    add(into.options)
    return { ...into, labels }
  }, [children])

  const ctx: SelectContextValue = {
    value: controlled ? value : inner,
    onValueChange: (next) => {
      if (!controlled) setInner(next)
      onValueChange?.(next)
    },
    disabled,
    open: open ?? (defaultOpen !== undefined ? innerOpen : undefined),
    onOpenChange: (next) => {
      setInnerOpen(next)
      onOpenChange?.(next)
    },
    options: collected.options,
    labels: collected.labels,
    optionCount: collected.count,
    placeholder: collected.placeholder,
  }
  return <SelectContext.Provider value={ctx}>{children}</SelectContext.Provider>
}

function SelectGroup(props: { children?: React.ReactNode; className?: string }) {
  void props
  return null
}

interface SelectValueProps {
  placeholder?: React.ReactNode
  className?: string
  children?: React.ReactNode
}
function SelectValue(props: SelectValueProps) {
  void props
  return null
}

type SelectTriggerProps = Omit<
  React.HTMLAttributes<HTMLElement>,
  'onChange' | 'defaultValue' | 'placeholder' | 'color'
> & {
  size?: 'sm' | 'default'
  disabled?: boolean
  /** Bỏ qua: luôn là ô antd. */
  asChild?: boolean
}

/** Danh sách trên 100 dòng mới bật cuộn ảo — danh sách ngắn để tất cả dòng có role=option. */
const VIRTUAL_THRESHOLD = 100

function SelectTrigger({ className, style, id, disabled, ...rest }: SelectTriggerProps) {
  const ctx = React.useContext(SelectContext)
  const ariaRef = useInputOnlyAria()
  if (!ctx) throw new Error('SelectTrigger phải nằm trong <Select>')
  // Chỉ chuyển tiếp aria-* / data-* (id, nhãn, mô tả, trạng thái lỗi của FormControl).
  const attrs: Record<string, unknown> = {}
  for (const [key, val] of Object.entries(rest)) {
    if (key.startsWith('aria-') || key.startsWith('data-')) attrs[key] = val
  }
  const invalid = rest['aria-invalid'] === true || rest['aria-invalid'] === 'true'
  return (
    <AntSelect<string>
      {...attrs}
      {...popupMotion}
      ref={ariaRef}
      id={id}
      data-slot="select-trigger"
      className={cn('ui-select', className)}
      style={style}
      // null (không phải undefined) để antd luôn ở chế độ có kiểm soát và hiện placeholder
      value={ctx.value === '' || ctx.value === undefined ? null : ctx.value}
      onChange={(next) => ctx.onValueChange(next)}
      options={ctx.options}
      placeholder={ctx.placeholder}
      disabled={ctx.disabled || disabled}
      open={ctx.open}
      onOpenChange={ctx.onOpenChange}
      status={invalid ? 'error' : undefined}
      virtual={ctx.optionCount > VIRTUAL_THRESHOLD}
      // Giá trị chưa có trong danh sách (đang tải…) thì để trống như Radix, không hiện mã thô
      labelRender={(item) => ctx.labels.get(String(item.value)) ?? ''}
    />
  )
}

function SelectContent(props: {
  children?: React.ReactNode
  className?: string
  position?: 'item-aligned' | 'popper'
  align?: 'start' | 'center' | 'end'
  side?: 'top' | 'right' | 'bottom' | 'left'
  sideOffset?: number
}) {
  void props
  return null
}

function SelectLabel(props: { children?: React.ReactNode; className?: string }) {
  void props
  return null
}

interface SelectItemProps {
  value: string
  disabled?: boolean
  children?: React.ReactNode
  className?: string
  textValue?: string
}
function SelectItem(props: SelectItemProps) {
  void props
  return null
}

function SelectSeparator(props: { className?: string }) {
  void props
  return null
}

/** Không còn dùng (antd tự cuộn); giữ export cho tương thích. */
function SelectScrollUpButton(props: { className?: string }) {
  void props
  return null
}
function SelectScrollDownButton(props: { className?: string }) {
  void props
  return null
}

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
}
