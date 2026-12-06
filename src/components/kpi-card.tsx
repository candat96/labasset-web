import type { ReactNode } from 'react'
import { Card, Statistic, Tag, theme, type TagProps } from 'antd'
import { ArrowUpRight, TrendingDown, TrendingUp, Minus } from 'lucide-react'
import { cn } from '@/lib/utils'

export type KpiTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral'

type Token = ReturnType<typeof theme.useToken>['token']

/** Màu theo tone lấy từ token antd: nền nhạt (chip icon) + màu đậm (chữ, thanh nhấn). */
function toneColors(tone: KpiTone, token: Token): { bg: string; fg: string } {
  switch (tone) {
    case 'success':
      return { bg: token.colorSuccessBg, fg: token.colorSuccess }
    case 'warning':
      return { bg: token.colorWarningBg, fg: token.colorWarning }
    case 'danger':
      return { bg: token.colorErrorBg, fg: token.colorError }
    case 'info':
      return { bg: token.colorInfoBg, fg: token.colorInfo }
    default:
      return { bg: token.colorFillAlter, fg: token.colorTextSecondary }
  }
}

const TREND_TAG: Record<KpiTone, TagProps['color']> = {
  success: 'success',
  warning: 'warning',
  danger: 'error',
  info: 'processing',
  neutral: undefined,
}

/**
 * Thẻ KPI = antd Card + Statistic: chip icon màu trạng thái, số 24/700, nhãn 13 phụ,
 * Tag xu hướng, thanh nhấn màu bên trái; 0 → neutral. Bọc trong <Link> → hover nổi + mũi tên.
 */
export function KpiCard({
  title,
  value,
  description,
  icon,
  tone = 'neutral',
  trend,
  className,
}: {
  title: string
  value: ReactNode
  description?: string
  icon?: ReactNode
  tone?: KpiTone
  /** Phần trăm thay đổi; 0 hoặc undefined = không hiển thị hướng. */
  trend?: number
  className?: string
}) {
  const { token } = theme.useToken()
  const effectiveTone: KpiTone = value === 0 || value === '0' ? 'neutral' : tone
  const showTrend = trend !== undefined && trend !== 0
  const trendTone: KpiTone = showTrend ? effectiveTone : 'neutral'
  const TrendIcon = !showTrend ? Minus : trend > 0 ? TrendingUp : TrendingDown
  const colors = toneColors(effectiveTone, token)

  return (
    <Card
      size="small"
      variant="outlined"
      className={cn(
        'group/kpi relative h-full overflow-hidden transition-[box-shadow,transform] duration-200 hover:-translate-y-px hover:shadow-md',
        className,
      )}
      styles={{ body: { padding: '16px 16px 16px 20px', height: '100%' } }}
      data-testid="kpi-card"
      data-tone={effectiveTone}
    >
      <span
        aria-hidden
        className="absolute inset-y-3 left-0 w-1 rounded-r-full"
        style={{ background: effectiveTone === 'neutral' ? token.colorBorder : colors.fg }}
      />
      <div className="flex items-start justify-between gap-3">
        {icon ? (
          <div
            data-testid="kpi-icon"
            className="flex size-10 shrink-0 items-center justify-center rounded-md [&_svg]:size-5"
            style={{ background: colors.bg, color: colors.fg }}
          >
            {icon}
          </div>
        ) : (
          <span />
        )}
        <ArrowUpRight
          aria-hidden
          className="size-4 opacity-0 transition-opacity group-hover/kpi:opacity-100"
          style={{ color: token.colorTextTertiary }}
        />
      </div>
      <Statistic
        className="mt-3"
        value={typeof value === 'number' || typeof value === 'string' ? value : undefined}
        // Hiện nguyên giá trị trang truyền vào (đã định dạng sẵn), không để Statistic tự thêm dấu phân cách.
        formatter={() => value}
        valueStyle={{
          fontSize: 24,
          lineHeight: '32px',
          fontWeight: 700,
          letterSpacing: '-0.02em',
          fontVariantNumeric: 'tabular-nums',
        }}
      />
      <h2
        className="mt-0.5 mb-0 text-[13px] leading-5 font-medium"
        style={{ color: token.colorTextSecondary }}
      >
        {title}
      </h2>
      {(description || trend !== undefined) && (
        <div className="mt-2 flex items-center gap-2">
          {trend !== undefined && (
            <Tag
              data-testid="kpi-trend"
              data-tone={trendTone}
              color={TREND_TAG[trendTone]}
              bordered={false}
              className="ui-badge tabular-nums"
            >
              <TrendIcon aria-hidden />
              {trend > 0 ? '+' : ''}
              {trend}%
            </Tag>
          )}
          {description && (
            <p className="m-0 text-xs" style={{ color: token.colorTextTertiary }}>
              {description}
            </p>
          )}
        </div>
      )}
    </Card>
  )
}
