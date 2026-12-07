import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Markdown } from '../components/MessageBubble'
import { PageHeader } from '@/components/page/PageHeader'
import { SectionCard } from '@/components/page/SectionCard'
import { EmptyState } from '@/components/page/EmptyState'
import { ErrorState } from '@/components/page/ErrorState'
import { Skeleton } from '@/components/ui/skeleton'
import { CalendarRange } from 'lucide-react'
import { DatePicker } from '@/components/date-picker'
import { Label } from '@/components/ui/label'
import { getWeeklyDigest } from '../api'
import { isApiError } from '@/api/errors'

function startOfIsoWeek(date = new Date()) {
  const copy = new Date(date)
  const day = copy.getDay() || 7
  copy.setDate(copy.getDate() - day + 1)
  return copy.toISOString().slice(0, 10)
}

export function Component() {
  const { t } = useTranslation('assistant')
  const [weekStart, setWeekStart] = useState(startOfIsoWeek())
  const digest = useQuery({
    queryKey: ['ai-digest', weekStart],
    queryFn: () => getWeeklyDigest(weekStart),
  })
  const stats = useMemo(() => digest.data?.stats ?? {}, [digest.data])
  return (
    <>
      <PageHeader title={t('digest')} />
      <SectionCard>
        <div className="mb-4 max-w-xs space-y-1">
          <Label htmlFor="week-start">{t('weekStart')}</Label>
          <DatePicker
            ariaLabel={t('weekStart')}
            value={weekStart}
            onChange={(value) => value && setWeekStart(value)}
          />
        </div>
        {digest.isPending && (
          <div role="status" aria-label={t('digestLoading')} className="space-y-2">
            <Skeleton className="h-16" />
            <Skeleton className="h-40" />
          </div>
        )}
        {digest.error &&
          (isApiError(digest.error) && digest.error.code === 'AI_DIGEST_NOT_FOUND' ? (
            // Chưa có tóm tắt cho tuần đã chọn là trạng thái rỗng, không phải lỗi.
            <div className="border-divider rounded-md border border-dashed">
              <EmptyState icon={CalendarRange} title={t('digestEmpty')} />
            </div>
          ) : (
            <div role="alert">
              <ErrorState error={digest.error} onRetry={() => void digest.refetch()} />
            </div>
          ))}
        {digest.data && (
          <>
            <ul className="m-0 mb-4 grid list-none gap-2 p-0 text-sm sm:grid-cols-2 lg:grid-cols-5">
              {Object.entries(stats).map(([key, value]) => (
                <li key={key} className="bg-surface-2 rounded-md p-3">
                  <div className="text-muted-foreground">{key}</div>
                  <div className="text-[18px] font-semibold tabular-nums">{String(value)}</div>
                </li>
              ))}
            </ul>
            {digest.data.content ? (
              <Markdown content={digest.data.content} className="bg-surface-2 rounded-md p-4" />
            ) : (
              <p className="text-muted-foreground text-sm">{t('notConfigured')}</p>
            )}
          </>
        )}
      </SectionCard>
    </>
  )
}
