import * as React from 'react'
import { Tabs as AntTabs, type TabsProps as AntTabsProps } from 'antd'
import { cn } from '@/lib/utils'


/*
 * Tabs giữ API kiểu Radix (Tabs / TabsList / TabsTrigger / TabsContent) nhưng thanh tab là antd Tabs:
 * - Tabs giữ giá trị đang chọn (điều khiển `value`/`onValueChange` hoặc tự giữ `defaultValue`) trong context.
 * - TabsList dựng antd Tabs CHỈ làm thanh tab (items lấy từ TabsTrigger con; ô nội dung antd bị ẩn).
 * - TabsContent tự vẽ tại chỗ của nó khi đang chọn ⇒ bố cục tự do của trang (nội dung lồng trong div,
 *   thanh tab dọc bên trái…) giữ nguyên. Tab không chọn bị tháo khỏi DOM như Radix; `forceMount` thì
 *   vẫn vẽ với data-state="inactive" để trang tự ẩn bằng class.
 * - Vai trò ARIA: tab (antd) ↔ tabpanel (TabsContent) nối bằng aria-controls / aria-labelledby.
 */

type TabsContextValue = {
  value: string
  setValue: (value: string) => void
  orientation: 'horizontal' | 'vertical'
  baseId: string
}
const TabsContext = React.createContext<TabsContextValue | null>(null)

function useTabsContext() {
  const ctx = React.useContext(TabsContext)
  if (!ctx) throw new Error('Thành phần Tabs phải nằm trong <Tabs>')
  return ctx
}

/** id an toàn cho DOM (useId có dấu ":"; giá trị tab có thể có khoảng trắng). */
const safe = (value: string) => value.replace(/[^\w-]/g, '_')

function Tabs({
  value,
  defaultValue,
  onValueChange,
  orientation = 'horizontal',
  className,
  children,
  dir: _dir,
  activationMode: _activationMode,
  ...props
}: Omit<React.ComponentProps<'div'>, 'defaultValue' | 'dir'> & {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  orientation?: 'horizontal' | 'vertical'
  dir?: 'ltr' | 'rtl'
  activationMode?: 'automatic' | 'manual'
}) {
  // Dùng chung cơ chế điều khiển/tự giữ như Dialog nhưng với chuỗi
  const [inner, setInner] = React.useState(defaultValue ?? '')
  const current = value !== undefined ? value : inner
  const onChangeRef = React.useRef(onValueChange)
  React.useEffect(() => {
    onChangeRef.current = onValueChange
  })
  const controlled = value !== undefined
  const setValue = React.useCallback(
    (next: string) => {
      if (!controlled) setInner(next)
      onChangeRef.current?.(next)
    },
    [controlled],
  )
  const baseId = `tabs${safe(React.useId())}`
  const ctx = React.useMemo(
    () => ({ value: current, setValue, orientation, baseId }),
    [current, setValue, orientation, baseId],
  )
  return (
    <TabsContext.Provider value={ctx}>
      <div
        data-slot="tabs"
        data-orientation={orientation}
        className={cn('flex gap-3', orientation === 'horizontal' && 'flex-col', className)}
        {...props}
      >
        {children}
      </div>
    </TabsContext.Provider>
  )
}

type TriggerProps = Omit<React.ComponentProps<'button'>, 'value'> & {
  value: string
  asChild?: boolean
}

/** Gom TabsTrigger trong cây con (qua Fragment / mảng / thẻ bọc). */
function collectTriggers(children: React.ReactNode, out: React.ReactElement<TriggerProps>[] = []) {
  React.Children.forEach(children, (child) => {
    if (!React.isValidElement<{ children?: React.ReactNode }>(child)) return
    if (child.type === TabsTrigger) out.push(child as React.ReactElement<TriggerProps>)
    else collectTriggers(child.props.children, out)
  })
  return out
}

// Chỉ giữ class bố trí (lề, dính, rộng) của TabsList — giao diện tab do antd + global.css lo
const LAYOUT_CLASS = /^(?:[a-z0-9]+:)*-?(?:m[trblxy]?-|sticky$|top-|self-|w-full$|max-w-|order-)/

function TabsList({
  className,
  children,
  variant: _variant,
  loop: _loop,
  'aria-label': ariaLabel,
  ...props
}: React.ComponentProps<'div'> & {
  variant?: 'default' | 'line' | null
  loop?: boolean
}) {
  const { value, setValue, orientation, baseId } = useTabsContext()
  const wrapRef = React.useRef<HTMLDivElement>(null)
  const triggers = collectTriggers(children)
  const items: AntTabsProps['items'] = triggers.map((trigger) => ({
    key: trigger.props.value,
    disabled: trigger.props.disabled,
    label: (
      <span
        className="inline-flex items-center gap-1.5 [&_svg]:shrink-0"
        data-slot="tabs-trigger"
        data-state={trigger.props.value === value ? 'active' : 'inactive'}
      >
        {trigger.props.children}
      </span>
    ),
    // Ô nội dung của antd không dùng (TabsContent tự vẽ) — ẩn hẳn
    style: { display: 'none' },
  }))

  // antd không nhận aria-label cho tablist và trỏ aria-controls vào ô nội dung ẩn của nó:
  // sửa lại để trỏ vào TabsContent thật.
  React.useLayoutEffect(() => {
    const root = wrapRef.current
    if (!root) return
    const list = root.querySelector('[role="tablist"]')
    if (list && ariaLabel) list.setAttribute('aria-label', ariaLabel)
    const prefix = `${baseId}-tab-`
    root.querySelectorAll<HTMLElement>('[role="tab"]').forEach((tab) => {
      if (!tab.id.startsWith(prefix)) return
      const key = tab.id.slice(prefix.length)
      tab.setAttribute('aria-controls', `${baseId}-content-${safe(key)}`)
      tab.setAttribute('data-state', tab.getAttribute('aria-selected') === 'true' ? 'active' : 'inactive')
    })
  })

  const layout = (className ?? '')
    .split(/\s+/)
    .filter((token) => LAYOUT_CLASS.test(token))
    .join(' ')

  return (
    <div ref={wrapRef} data-slot="tabs-list" className={cn('lab-tabs-list min-w-0', layout)} {...props}>
        <AntTabs

          id={baseId}
          activeKey={value}
          onChange={setValue}
          items={items}
          tabPosition={orientation === 'vertical' ? 'left' : 'top'}
          destroyOnHidden
          animated={false}
          tabBarStyle={{ marginBottom: 0 }}
        />
    </div>
  )
}

/** Chỉ đánh dấu một tab — TabsList đọc props của nó. */
function TabsTrigger(_props: TriggerProps) {
  return null
}

function TabsContent({
  value,
  forceMount,
  className,
  children,
  ...props
}: Omit<React.ComponentProps<'div'>, 'value'> & { value: string; forceMount?: true }) {
  const ctx = useTabsContext()
  const active = ctx.value === value
  if (!active && !forceMount) return null
  return (
    <div
      role="tabpanel"
      data-slot="tabs-content"
      data-state={active ? 'active' : 'inactive'}
      data-orientation={ctx.orientation}
      id={`${ctx.baseId}-content-${safe(value)}`}
      aria-labelledby={`${ctx.baseId}-tab-${value}`}
      tabIndex={0}
      className={cn('min-w-0 flex-1 outline-none', className)}
      {...props}
    >
      {children}
    </div>
  )
}

/** Giữ export cũ (một số chỗ có thể dùng để tạo class) — không còn tác dụng với antd. */
function tabsListVariants(_opts?: { variant?: 'default' | 'line' | null }) {
  return ''
}

export { Tabs, TabsList, TabsTrigger, TabsContent, tabsListVariants }
