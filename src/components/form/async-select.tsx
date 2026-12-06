import { useId, useMemo, useState, type ReactNode } from 'react'
import { CloseCircleFilled, CloseOutlined } from '@ant-design/icons'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Button, Select, Spin, Tag } from 'antd'
import { useInFilterField } from '@/components/filter-field-context'
import { popupMotion, useInputOnlyAria } from '@/components/select-search'
import { useDebounce } from '@/lib/use-debounce'
import { messageFor } from '@/api/errors'
import { cn } from '@/lib/utils'

export interface ReferenceOption {
  id: string
  code: string
  name: string
}
export interface AsyncSelectProps {
  label: string
  queryKey: string
  loadOptions: (q: string) => Promise<ReferenceOption[]>
  value: string | string[] | null
  onChange: (value: string | string[] | null) => void
  multiple?: boolean
  clearable?: boolean
  disabled?: boolean
  selectedOptions?: ReferenceOption[]
  resolveOption?: (id: string) => Promise<ReferenceOption | null>
  placeholder?: string
  showLabel?: boolean
  className?: string
  /** Hiện dấu sao đỏ ở nhãn, cùng quy ước với `FormLabel`. */
  required?: boolean
}

const optionLabel = (option: ReferenceOption) =>
  option.code ? `${option.code} — ${option.name}` : option.name

/**
 * Ô chọn tra cứu phía server (antd Select `showSearch`, không lọc tại chỗ): gõ tới
 * đâu chờ 300ms rồi gọi `loadOptions(q)`; chỉ tải khi danh sách đang mở. Giá trị
 * đã chọn mà danh sách hiện tại không có thì tra lại bằng `resolveOption` để vẫn
 * hiện được tên. Giá trị vào/ra giữ nguyên: id (hoặc mảng id khi `multiple`), bỏ
 * chọn → `null` / mảng rỗng.
 */
export function AsyncSelect({
  label,
  queryKey,
  loadOptions,
  value,
  onChange,
  multiple,
  clearable,
  disabled,
  selectedOptions = [],
  resolveOption,
  placeholder,
  showLabel,
  className,
  required,
}: AsyncSelectProps) {
  const ariaRef = useInputOnlyAria()
  const id = useId()
  const inFilterField = useInFilterField()
  const visibleLabel = showLabel ?? !inFilterField
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [chosen, setChosen] = useState<ReferenceOption[]>([])
  const search = useDebounce(q)
  const ids = useMemo(() => (Array.isArray(value) ? value : value ? [value] : []), [value])
  const query = useQuery({
    queryKey: ['reference', queryKey, search],
    queryFn: () => loadOptions(search),
    enabled: open && !disabled,
    // Giữ kết quả cũ trong lúc tra từ khoá mới: không có nó thì mỗi lần gõ danh sách rỗng
    // đi một nhịp (dòng đang trỏ chuột biến mất ngay dưới tay người dùng) rồi mới hiện lại.
    placeholderData: keepPreviousData,
  })
  const known = useMemo(
    () => new Map([...selectedOptions, ...chosen, ...(query.data ?? [])].map((o) => [o.id, o])),
    [chosen, query.data, selectedOptions],
  )
  const missing = ids.filter((key) => !known.has(key))
  const resolved = useQuery({
    queryKey: ['reference', queryKey, 'resolve', missing.join(',')],
    enabled: missing.length > 0 && !disabled,
    queryFn: async () => {
      const found: ReferenceOption[] = []
      const fallback = resolveOption ? null : await loadOptions('')
      for (const key of missing) {
        const option = resolveOption
          ? await resolveOption(key)
          : (fallback?.find((item) => item.id === key) ?? null)
        if (option) found.push(option)
      }
      return found
    },
  })
  const all = new Map([...known.values(), ...(resolved.data ?? [])].map((o) => [o.id, o]))

  const options = (query.data ?? []).map((option) => ({
    value: option.id,
    title: optionLabel(option),
    label: (
      <>
        <span className="sr-only">{optionLabel(option)}</span>
        <span className="flex min-w-0 flex-col leading-5 whitespace-normal" aria-hidden>
          <span className="text-[13.5px] font-medium">{option.name}</span>
          {option.code && (
            <span className="text-muted-foreground font-mono text-[12px]">{option.code}</span>
          )}
        </span>
      </>
    ),
  }))

  /** Nhãn hiện trong ô cho một id đã chọn. */
  const display = (key: string): ReactNode => {
    const option = all.get(key)
    if (!option) return <span className="text-muted-foreground">Đang tải giá trị…</span>
    return (
      <span title={optionLabel(option)}>
        <span className="sr-only">{optionLabel(option)}</span>
        <span aria-hidden>{option.name}</span>
      </span>
    )
  }

  let notFound: ReactNode = 'Không có kết quả'
  if (query.isPending) {
    notFound = (
      <div className="flex items-center justify-center gap-2 py-4" role="status">
        <Spin size="small" /> Đang tải…
      </div>
    )
  } else if (query.error) {
    notFound = (
      <div className="text-destructive p-2 text-sm" role="alert">
        {messageFor(query.error)}{' '}
        <Button type="link" size="small" onClick={() => void query.refetch()}>
          Thử lại
        </Button>
      </div>
    )
  }

  const remember = (picked: string[]) => {
    const fresh = (query.data ?? []).filter((o) => picked.includes(o.id))
    if (fresh.length)
      setChosen((prev) => [...prev.filter((o) => !fresh.some((f) => f.id === o.id)), ...fresh])
  }

  const first = ids[0] ? all.get(ids[0]) : undefined
  const clearLabel = first ? `Bỏ ${optionLabel(first)}` : 'Bỏ chọn'

  return (
    <div className={cn('space-y-1.5', className)}>
      {visibleLabel && (
        <label htmlFor={id} className="ui-form-label">
          {label}
          {required && (
            <span className="ui-form-required" aria-hidden>
              *
            </span>
          )}
          {required && <span className="sr-only"> (bắt buộc)</span>}
        </label>
      )}
      <Select<string | string[]>
        id={id}
        {...popupMotion}
        ref={ariaRef}
        aria-label={label}
        className="ui-select w-full"
        mode={multiple ? 'multiple' : undefined}
        value={multiple ? ids : (ids[0] ?? null)}
        placeholder={placeholder ?? label}
        disabled={disabled}
        showSearch
        filterOption={false}
        searchValue={q}
        onSearch={setQ}
        autoClearSearchValue
        onOpenChange={(next) => {
          setOpen(next)
          if (!next) setQ('')
        }}
        options={options}
        notFoundContent={notFound}
        loading={open && query.isFetching}
        virtual={false}
        popupMatchSelectWidth={false}
        styles={{ popup: { root: { minWidth: 'min(26rem, 92vw)', maxWidth: 'min(92vw, 40rem)' } } }}
        allowClear={
          clearable && !multiple
            ? { clearIcon: <CloseCircleFilled role="button" aria-label={clearLabel} /> }
            : false
        }
        labelRender={(item) => display(String(item.value))}
        tagRender={({ value: tagValue, onClose }) => {
          const key = String(tagValue)
          const option = all.get(key)
          return (
            <Tag
              closable
              onClose={onClose}
              onMouseDown={(event) => {
                event.preventDefault()
                event.stopPropagation()
              }}
              closeIcon={
                <CloseOutlined
                  role="button"
                  aria-label={`Bỏ ${option ? optionLabel(option) : key}`}
                />
              }
              style={{ marginInlineEnd: 4 }}
            >
              {display(key)}
            </Tag>
          )
        }}
        onChange={(next) => {
          if (multiple) {
            const list = Array.isArray(next) ? next : []
            remember(list)
            onChange(list)
            return
          }
          const single = typeof next === 'string' ? next : null
          if (single) remember([single])
          onChange(single)
          setQ('')
        }}
      />
    </div>
  )
}
