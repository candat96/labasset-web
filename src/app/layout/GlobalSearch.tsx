import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { api, unwrap } from '@/api/client'
import { useDebounce } from '@/lib/use-debounce'
import { useTranslation } from 'react-i18next'
import { SearchOutlined } from '@ant-design/icons'
import { Button, Empty, Input, Modal, Spin, Tooltip, Typography, type InputRef } from 'antd'

type SearchRow = { id: string; code: string; title: string; subtitle: string; link: string }
const groups = [
  { key: 'equipment', title: 'Thiết bị' },
  { key: 'supplies', title: 'Vật tư' },
  { key: 'repairs', title: 'Sửa chữa' },
  { key: 'requests', title: 'Phiếu yêu cầu' },
  { key: 'faults', title: 'Thư viện lỗi' },
] as const

export function GlobalSearch() {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [cursor, setCursor] = useState(0)
  const inputRef = useRef<InputRef>(null)
  const search = useDebounce(q.trim())
  const navigate = useNavigate()
  const results = useQuery({
    queryKey: ['global-search', search],
    enabled: open && search.length >= 2,
    queryFn: async () => {
      const data = await unwrap(
        api.GET('/v1/search', { params: { query: { q: search, limit: 5 } } }),
      )
      return groups.map((group) => ({ ...group, items: data[group.key] as SearchRow[] }))
    },
  })
  const flat = results.data?.flatMap((g) => g.items) ?? []

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen((o) => !o)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  useEffect(() => setCursor(0), [search])

  const go = (row: SearchRow) => {
    setOpen(false)
    navigate(row.link)
  }

  let index = -1
  return (
    <>
      <Tooltip title={`${t('search.placeholder')} · Ctrl K`}>
        <Button
          type="text"
          shape="circle"
          icon={<SearchOutlined style={{ fontSize: 18 }} />}
          aria-label={`${t('actions.search')} (⌘K)`}
          onClick={() => setOpen(true)}
        />
      </Tooltip>
      <Modal
        open={open}
        onCancel={() => setOpen(false)}
        title={t('actions.search')}
        footer={null}
        width={640}
        destroyOnHidden
        afterOpenChange={(o) => o && inputRef.current?.focus()}
      >
        <Input
          ref={inputRef}
          size="large"
          allowClear
          prefix={<SearchOutlined />}
          placeholder={t('search.hint')}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              setCursor((c) => Math.min(c + 1, Math.max(flat.length - 1, 0)))
            } else if (e.key === 'ArrowUp') {
              e.preventDefault()
              setCursor((c) => Math.max(c - 1, 0))
            } else if (e.key === 'Enter' && flat[cursor]) go(flat[cursor])
          }}
        />
        <div role="listbox" style={{ marginTop: 12, minHeight: 80 }}>
          {search.length < 2 ? (
            <Typography.Text type="secondary">Nhập ít nhất 2 ký tự</Typography.Text>
          ) : results.isPending ? (
            <div role="status" style={{ padding: 16, textAlign: 'center' }}>
              <Spin size="small" /> Đang tìm…
            </div>
          ) : !flat.length ? (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Không tìm thấy kết quả" />
          ) : (
            results.data?.map((group) =>
              group.items.length ? (
                <div key={group.key} style={{ marginBottom: 8 }}>
                  <Typography.Text type="secondary" style={{ fontSize: 12, fontWeight: 600 }}>
                    {group.title}
                  </Typography.Text>
                  {group.items.map((row) => {
                    index += 1
                    const i = index
                    return (
                      <div
                        key={row.id}
                        role="option"
                        aria-selected={i === cursor}
                        className={i === cursor ? 'search-row search-row--active' : 'search-row'}
                        onMouseEnter={() => setCursor(i)}
                        onClick={() => go(row)}
                      >
                        <span>
                          {row.code} — {row.title}
                        </span>
                        <Typography.Text
                          type="secondary"
                          style={{ fontSize: 12, marginLeft: 'auto' }}
                        >
                          {row.subtitle}
                        </Typography.Text>
                      </div>
                    )
                  })}
                </div>
              ) : null,
            )
          )}
        </div>
      </Modal>
    </>
  )
}
