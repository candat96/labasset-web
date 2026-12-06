import type { ReactNode } from 'react'
import { Timeline as AntTimeline, Typography, theme } from 'antd'
import { formatDateTime } from '@/lib/format/date'
import { cn } from '@/lib/utils'

export type TimelineTone = 'primary' | 'success' | 'warning' | 'danger' | 'muted'

export interface TimelineEvent {
  at: string
  title: string
  summary?: string | null
  by?: string | null
  tone?: TimelineTone
  icon?: ReactNode
}

/** Dòng thời gian = antd Timeline: chấm màu theo tone (token), mới nhất ở trên. */
export function Timeline({ events, className }: { events: TimelineEvent[]; className?: string }) {
  const { token } = theme.useToken()
  const color: Record<TimelineTone, string> = {
    primary: token.colorPrimary,
    success: token.colorSuccess,
    warning: token.colorWarning,
    danger: token.colorError,
    muted: token.colorTextTertiary,
  }

  if (events.length === 0) {
    return (
      <ol aria-label="Dòng thời gian" className={cn('m-0 list-none p-0', className)}>
        <li className="text-[13px]" style={{ color: token.colorTextSecondary }}>
          Chưa có sự kiện
        </li>
      </ol>
    )
  }

  const sorted = [...events].sort((a, b) => b.at.localeCompare(a.at))
  return (
    <AntTimeline
      aria-label="Dòng thời gian"
      className={cn('ui-timeline', className)}
      items={sorted.map((e, i) => {
        const tone = e.tone ?? (i === 0 ? 'primary' : 'muted')
        return {
          key: `${e.at}-${i}`,
          color: color[tone],
          dot: e.icon ? (
            <span
              aria-hidden
              className="flex size-4 items-center justify-center rounded-full [&_svg]:size-2.5"
              style={{ background: color[tone], color: token.colorWhite }}
            >
              {e.icon}
            </span>
          ) : undefined,
          children: (
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <Typography.Text strong className="text-[14px] leading-5">
                  {e.title}
                </Typography.Text>
                <Typography.Text type="secondary" className="text-[12px] tabular-nums">
                  <time dateTime={e.at}>{formatDateTime(e.at)}</time>
                </Typography.Text>
              </div>
              {e.by && (
                <Typography.Text type="secondary" className="block text-[12.5px]">
                  {e.by}
                </Typography.Text>
              )}
              {e.summary && (
                <p
                  className="mt-2 mb-0 rounded-md px-3 py-2 text-[13px] leading-5 whitespace-pre-wrap"
                  style={{ background: token.colorFillAlter }}
                >
                  {e.summary}
                </p>
              )}
            </div>
          ),
        }
      })}
    />
  )
}
