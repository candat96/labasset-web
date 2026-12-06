import * as React from 'react'
import { Dropdown, type MenuProps } from 'antd'
import { CheckOutlined } from '@ant-design/icons'
import { cn } from '@/lib/utils'
import { NO_MOTION_IN_TEST, partitionChildren, useOpenState } from './dialog'

/*
 * DropdownMenu dựng trên antd Dropdown (bấm để mở), giữ API compound kiểu Radix/shadcn.
 * DropdownMenu đọc DropdownMenuTrigger + DropdownMenuContent (con trực tiếp), rồi duyệt đệ quy con của
 * Content (qua Fragment / mảng / Group / thẻ bọc) để dựng `menu.items` của antd:
 *   Item → mục (biểu tượng lucide đứng đầu → `icon`, `variant="destructive"` → `danger`,
 *          `asChild` với <Link> → nhãn chính là Link nên ctrl/giữa-chuột mở tab mới vẫn được),
 *   Label → tiêu đề nhóm, Separator → divider, CheckboxItem/RadioItem → mục có dấu ✓
 *   (role menuitemcheckbox/menuitemradio + aria-checked), Sub/SubTrigger/SubContent → menu con,
 *   Shortcut (con cuối) → `extra`.
 * onSelect nhận Event có thể `preventDefault()` để giữ menu mở (giống Radix).
 */

type Side = 'top' | 'right' | 'bottom' | 'left'
type Align = 'start' | 'center' | 'end'
type MenuItem = NonNullable<MenuProps['items']>[number]

type ItemProps = {
  children?: React.ReactNode
  className?: string
  disabled?: boolean
  asChild?: boolean
  inset?: boolean
  variant?: 'default' | 'destructive'
  textValue?: string
  onSelect?: (event: Event) => void
  onClick?: (event: React.MouseEvent<HTMLElement> | React.KeyboardEvent<HTMLElement>) => void
}

type Handler = {
  onSelect?: (event: Event) => void
  onClick?: ItemProps['onClick']
  toggle?: () => void
  link?: boolean
}

type ContentProps = {
  children?: React.ReactNode
  className?: string
  align?: Align
  side?: Side
  sideOffset?: number
  alignOffset?: number
  loop?: boolean
  onCloseAutoFocus?: (event: Event) => void
  onEscapeKeyDown?: (event: KeyboardEvent) => void
  onInteractOutside?: (event: Event) => void
}

const PLACEMENT: Record<Side, Record<Align, string>> = {
  bottom: { start: 'bottomLeft', center: 'bottom', end: 'bottomRight' },
  top: { start: 'topLeft', center: 'top', end: 'topRight' },
  // antd Dropdown không có trái/phải — dùng dưới gần nhất
  left: { start: 'bottomLeft', center: 'bottomLeft', end: 'bottomLeft' },
  right: { start: 'bottomRight', center: 'bottomRight', end: 'bottomRight' },
}

/** Tách biểu tượng đầu, phím tắt cuối và nhãn từ con của một mục (kể cả khi asChild bọc Link). */
function splitItem(children: React.ReactNode, asChild?: boolean) {
  let content: React.ReactNode = children
  let wrap: ((label: React.ReactNode) => React.ReactNode) | null = null
  if (asChild && React.isValidElement<{ children?: React.ReactNode }>(children)) {
    const el = children
    content = el.props.children
    wrap = (label) => React.cloneElement(el, {}, label)
  }
  const parts = React.Children.toArray(content)
  let extra: React.ReactNode
  const last = parts[parts.length - 1]
  if (
    React.isValidElement<{ children?: React.ReactNode }>(last) &&
    last.type === DropdownMenuShortcut
  ) {
    extra = last.props.children
    parts.pop()
  }
  let icon: React.ReactNode
  const first = parts[0]
  if (
    parts.length > 1 &&
    React.isValidElement<{ className?: string }>(first) &&
    typeof first.type !== 'string' &&
    first.type !== React.Fragment
  ) {
    icon = React.cloneElement(first, { className: cn(first.props.className, 'size-4 shrink-0') })
    parts.shift()
  }
  const inner = parts.length === 1 ? parts[0] : <>{parts}</>
  return { icon, extra, label: wrap ? wrap(inner) : inner }
}

/** Dấu ✓ cho CheckboxItem/RadioItem (ẩn nhưng giữ chỗ khi chưa chọn để chữ thẳng hàng). */
function checkIcon(checked: boolean) {
  return <CheckOutlined style={{ visibility: checked ? 'visible' : 'hidden' }} aria-hidden />
}

type RadioCtx = { value?: string; onValueChange?: (value: string) => void }

function buildItems(
  children: React.ReactNode,
  handlers: Map<string, Handler>,
  prefix: string,
  radio?: RadioCtx,
): MenuItem[] {
  const out: MenuItem[] = []
  let index = 0
  React.Children.forEach(children, (child) => {
    const position = index++
    if (!React.isValidElement(child)) return
    const key = `${prefix}${child.key ?? position}`
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const p = child.props as any
    const type = child.type
    if (
      type === React.Fragment ||
      type === DropdownMenuGroup ||
      type === DropdownMenuPortal ||
      type === DropdownMenuContent
    ) {
      out.push(...buildItems(p.children, handlers, `${key}/`, radio))
    } else if (type === DropdownMenuRadioGroup) {
      out.push(
        ...buildItems(p.children, handlers, `${key}/`, {
          value: p.value,
          onValueChange: p.onValueChange,
        }),
      )
    } else if (type === DropdownMenuSeparator) {
      out.push({ type: 'divider', key })
    } else if (type === DropdownMenuLabel) {
      out.push({ type: 'group', key, label: p.children, children: [] })
    } else if (type === DropdownMenuItem) {
      const { icon, extra, label } = splitItem(p.children, p.asChild)
      handlers.set(key, { onSelect: p.onSelect, onClick: p.onClick, link: !!p.asChild })
      out.push({
        key,
        label,
        icon,
        extra,
        disabled: p.disabled,
        danger: p.variant === 'destructive',
        className: p.className,
      })
    } else if (type === DropdownMenuCheckboxItem) {
      const { extra, label } = splitItem(p.children)
      const checked = p.checked === true
      handlers.set(key, {
        onSelect: p.onSelect,
        onClick: p.onClick,
        toggle: () => p.onCheckedChange?.(!checked),
      })
      out.push({
        key,
        label,
        extra,
        icon: checkIcon(checked),
        disabled: p.disabled,
        className: p.className,
        role: 'menuitemcheckbox',
        'aria-checked': checked,
      } as MenuItem)
    } else if (type === DropdownMenuRadioItem) {
      const { extra, label } = splitItem(p.children)
      const checked = radio?.value === p.value
      handlers.set(key, {
        onSelect: p.onSelect,
        onClick: p.onClick,
        toggle: () => radio?.onValueChange?.(p.value),
      })
      out.push({
        key,
        label,
        extra,
        icon: checkIcon(checked),
        disabled: p.disabled,
        className: p.className,
        role: 'menuitemradio',
        'aria-checked': checked,
      } as MenuItem)
    } else if (type === DropdownMenuSub) {
      const { slots } = partitionChildren(p.children, {
        trigger: [DropdownMenuSubTrigger],
        content: [DropdownMenuSubContent],
      })
      const trigger = slots.trigger[0]?.props as ItemProps | undefined
      const content = slots.content[0]?.props as ContentProps | undefined
      const { icon, label } = splitItem(trigger?.children)
      out.push({
        key,
        label,
        icon,
        disabled: trigger?.disabled,
        children: buildItems(content?.children, handlers, `${key}/`, radio),
      })
    } else if (typeof type === 'string' && p.children !== undefined) {
      // Thẻ bọc (div/li…) quanh các mục: bỏ thẻ, lấy con
      out.push(...buildItems(p.children, handlers, `${key}/`, radio))
    }
  })
  return out
}

function DropdownMenu({
  open,
  defaultOpen,
  onOpenChange,
  children,
}: {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  modal?: boolean
  dir?: 'ltr' | 'rtl'
  children?: React.ReactNode
}) {
  const [value, setOpen] = useOpenState(open, defaultOpen, onOpenChange)
  const { slots, rest } = partitionChildren(children, {
    trigger: [DropdownMenuTrigger],
    content: [DropdownMenuContent],
  })
  const triggerEl = slots.trigger[0] as
    | React.ReactElement<React.ComponentProps<'button'> & { asChild?: boolean }>
    | undefined
  const contentEl = slots.content[0] as React.ReactElement<ContentProps> | undefined
  if (!triggerEl) return <>{rest}</>

  const handlers = new Map<string, Handler>()
  const items = buildItems(contentEl?.props.children, handlers, '')
  const { align = 'start', side = 'bottom', className } = contentEl?.props ?? {}

  const { asChild, children: triggerChildren, ...triggerProps } = triggerEl.props
  const trigger = asChild ? (
    (triggerChildren as React.ReactElement)
  ) : (
    <button type="button" data-slot="dropdown-menu-trigger" {...triggerProps}>
      {triggerChildren}
    </button>
  )

  const onMenuClick: MenuProps['onClick'] = ({ key, domEvent }) => {
    const handler = handlers.get(key)
    if (!handler) return
    const select = new Event('select', { cancelable: true })
    handler.onClick?.(domEvent)
    handler.toggle?.()
    handler.onSelect?.(select)
    // Chọn bằng phím Enter trên mục là Link: bấm hộ thẻ <a> để điều hướng
    if (handler.link && domEvent.type === 'keydown') {
      const target = domEvent.target as HTMLElement
      target.closest('li')?.querySelector<HTMLElement>('a[href]')?.click()
    }
    if (!select.defaultPrevented) setOpen(false)
  }

  return (
    <>
      <Dropdown

        {...NO_MOTION_IN_TEST}        open={value}
        onOpenChange={(next, info) => {
          // Đóng do bấm mục được xử lý trong onMenuClick (còn tôn trọng preventDefault)
          if (info.source === 'menu') return
          setOpen(next)
        }}
        trigger={['click']}
        placement={PLACEMENT[side][align] as never}
        destroyOnHidden
        autoFocus
        menu={{ items, onClick: onMenuClick, className, selectable: false }}
      >
        {trigger}
      </Dropdown>
      {rest}
    </>
  )
}

/** Chỉ đánh dấu — antd tự portal. */
function DropdownMenuPortal({ children }: { children?: React.ReactNode }) {
  return <>{children}</>
}

/** Chỉ đánh dấu ô bấm — DropdownMenu đọc props của nó. */
function DropdownMenuTrigger(_props: React.ComponentProps<'button'> & { asChild?: boolean }) {
  return null
}

/** Chỉ đánh dấu nội dung — DropdownMenu đọc con của nó để dựng menu antd. */
function DropdownMenuContent(_props: ContentProps) {
  return null
}

function DropdownMenuGroup(_props: { children?: React.ReactNode }) {
  return null
}

function DropdownMenuItem(_props: ItemProps) {
  return null
}

function DropdownMenuCheckboxItem(
  _props: Omit<ItemProps, 'variant' | 'asChild'> & {
    checked?: boolean | 'indeterminate'
    onCheckedChange?: (checked: boolean) => void
  },
) {
  return null
}

function DropdownMenuRadioGroup(_props: {
  children?: React.ReactNode
  value?: string
  onValueChange?: (value: string) => void
}) {
  return null
}

function DropdownMenuRadioItem(_props: Omit<ItemProps, 'variant' | 'asChild'> & { value: string }) {
  return null
}

function DropdownMenuLabel(_props: { children?: React.ReactNode; className?: string; inset?: boolean }) {
  return null
}

function DropdownMenuSeparator(_props: { className?: string }) {
  return null
}

function DropdownMenuShortcut({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span
      data-slot="dropdown-menu-shortcut"
      className={cn('text-muted-foreground ml-auto text-xs tracking-widest', className)}
      {...props}
    />
  )
}

function DropdownMenuSub(_props: {
  children?: React.ReactNode
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
}) {
  return null
}

function DropdownMenuSubTrigger(_props: Omit<ItemProps, 'variant' | 'asChild' | 'onSelect'>) {
  return null
}

function DropdownMenuSubContent(_props: ContentProps) {
  return null
}

export {
  DropdownMenu,
  DropdownMenuPortal,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
}
