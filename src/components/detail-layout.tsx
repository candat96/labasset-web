import type { ReactNode } from 'react'
import { useSearchParams } from 'react-router'
import { Card, Tabs, theme } from 'antd'
import { PageHeader } from '@/components/page/PageHeader'

/**
 * Bố cục màn chi tiết: PageHeader (eyebrow = loại đối tượng, title = tên, badge, meta,
 * actions) + cột phải "information" (antd Card dính khi cuộn) + antd Tabs bên trái
 * (tab đang mở lưu ở `?tab=`).
 */
export function DetailLayout({
  code,
  name,
  badge,
  actions,
  information,
  tabs,
  meta,
  eyebrow,
  asideWidth = 300,
  aliases,
}: {
  code: string
  name: string
  badge?: ReactNode
  actions?: ReactNode
  information: ReactNode
  tabs: { value: string; label: string; content: ReactNode; count?: number }[]
  meta?: ReactNode
  eyebrow?: string
  asideWidth?: number
  /** Giá trị `?tab=` cũ → tab mới (giữ link/bookmark khi gộp tab). */
  aliases?: Record<string, string>
}) {
  const { token } = theme.useToken()
  const [params, setParams] = useSearchParams()
  const requested = params.get('tab') ?? ''
  const resolved = aliases?.[requested] ?? requested
  const current = tabs.some((t) => t.value === resolved) ? resolved : tabs[0]?.value
  return (
    <>
      <PageHeader
        title={name}
        eyebrow={eyebrow ?? code}
        badge={badge}
        actions={actions}
        meta={meta}
      />
      <div
        className="grid gap-5"
        style={{ gridTemplateColumns: `minmax(0,1fr) ${asideWidth}px` } as never}
        data-detail-grid
      >
        <Tabs
          className="min-w-0"
          data-slot="detail-tabs"
          activeKey={current}
          onChange={(tab) =>
            setParams((prev) => {
              const next = new URLSearchParams(prev)
              next.set('tab', tab)
              return next
            })
          }
          items={tabs.map((t) => ({
            key: t.value,
            label: (
              <span className="inline-flex items-center gap-1.5">
                {t.label}
                {typeof t.count === 'number' && (
                  <span
                    className="rounded-full px-1.5 text-[12px] leading-4 font-semibold tabular-nums"
                    style={{ background: token.colorFillSecondary, color: 'inherit' }}
                  >
                    {t.count}
                  </span>
                )}
              </span>
            ),
            // Các thẻ trong một tab cách nhau rõ (bảng lỗi 2026-10-07, mục #17).
            children: <div className="space-y-5">{t.content}</div>,
          }))}
        />
        <Card
          variant="outlined"
          className="lg:sticky lg:top-[80px] lg:self-start"
          styles={{ body: { padding: 20 } }}
        >
          <aside>{information}</aside>
        </Card>
      </div>
      <style>{`@media (max-width: 1023px){[data-detail-grid]{grid-template-columns:minmax(0,1fr)!important}}`}</style>
    </>
  )
}
