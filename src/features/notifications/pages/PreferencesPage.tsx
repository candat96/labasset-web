import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/lib/toast'
import { PageHeader } from '@/components/page/PageHeader'
import { DetailSkeleton } from '@/components/page/DetailSkeleton'
import { ErrorState } from '@/components/page/ErrorState'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { messageFor } from '@/api/errors'
import { getPreferences, savePreferences } from '../api'
import { NOTIFICATION_TYPES } from '../types'

/** Nhóm loại thông báo theo phân hệ (tiền tố trước dấu chấm đầu tiên). */
const GROUPS: Record<string, string> = {
  repair: 'Sửa chữa',
  request: 'Phiếu yêu cầu',
  equipment: 'Thiết bị',
  stocktake: 'Kiểm kê',
  maintenance: 'Bảo dưỡng',
  calibration: 'Kiểm định',
  stock: 'Kho vật tư',
  fault: 'Danh mục lỗi',
}
const OTHER_GROUP = 'Khác'
const CHANNELS = ['push', 'inapp'] as const
const ROW_GRID =
  'grid grid-cols-[minmax(0,1fr)_88px_88px] items-center gap-x-3 sm:grid-cols-[minmax(0,1fr)_136px_136px]'

function groupOf(type: string) {
  return GROUPS[type.split('.')[0] ?? ''] ?? OTHER_GROUP
}

export function Component() {
  const { t } = useTranslation('notifications')
  const qc = useQueryClient()
  const list = useQuery({ queryKey: ['notifications', 'preferences'], queryFn: getPreferences })
  const [changes, setChanges] = useState<
    Record<string, { type: string; push: boolean; inapp: boolean }>
  >({})
  const mutation = useMutation({
    mutationFn: savePreferences,
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['notifications', 'preferences'] })
      setChanges({})
      toast.success(t('preferencesSaved'))
    },
    onError: (e) => toast.error(messageFor(e)),
  })
  const types = [
    ...new Set([...Object.keys(NOTIFICATION_TYPES), ...(list.data ?? []).map((p) => p.type)]),
  ]
  const groups = new Map<string, string[]>()
  for (const type of types) {
    const group = groupOf(type)
    groups.set(group, [...(groups.get(group) ?? []), type])
  }
  const dirty = Object.keys(changes).length > 0
  return (
    <>
      <PageHeader
        title={t('preferences')}
        description={t('preferencesHint', {
          defaultValue: 'Chọn loại thông báo nhận trong ứng dụng và đẩy tới thiết bị.',
        })}
      />
      {list.isPending ? (
        <div role="status" aria-label={t('loading')}>
          <DetailSkeleton />
        </div>
      ) : list.error ? (
        <div role="alert" className="bg-card shadow-card rounded-md">
          <ErrorState error={list.error} onRetry={() => void list.refetch()} />
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            mutation.mutate(Object.values(changes))
          }}
        >
          <div className="bg-card shadow-card overflow-hidden rounded-md">
            <div
              className={`${ROW_GRID} bg-surface-2 border-divider border-b px-4 py-2.5 text-[13px] font-semibold`}
            >
              <span>{t('filterType')}</span>
              <span className="text-center">{t('push')}</span>
              <span className="text-center">{t('inapp')}</span>
            </div>
            {[...groups].map(([group, groupTypes]) => (
              <section key={group} aria-label={group}>
                <h2 className="text-muted-foreground border-divider m-0 border-b px-4 pt-4 pb-1.5 text-[12px] font-semibold tracking-wide uppercase">
                  {group}
                </h2>
                <div className="divide-divider divide-y">
                  {groupTypes.map((type) => {
                    const row = changes[type] ??
                      list.data?.find((p) => p.type === type) ?? { type, push: true, inapp: true }
                    const label = NOTIFICATION_TYPES[type] ?? type
                    return (
                      <div className={`${ROW_GRID} px-4 py-2.5`} key={type}>
                        <span className="min-w-0 text-[14px]">{label}</span>
                        {CHANNELS.map((channel) => (
                          <div className="flex justify-center" key={channel}>
                            <Switch
                              id={`${type}-${channel}`}
                              aria-label={`${channel === 'push' ? t('push') : t('inapp')} — ${label}`}
                              checked={row[channel]}
                              disabled={mutation.isPending}
                              onCheckedChange={(value) =>
                                setChanges((prev) => ({
                                  ...prev,
                                  [type]: { ...row, [channel]: value },
                                }))
                              }
                            />
                          </div>
                        ))}
                      </div>
                    )
                  })}
                </div>
              </section>
            ))}
          </div>
          <div className="bg-background/90 border-divider sticky bottom-0 z-10 mt-4 flex items-center justify-end gap-2 border-t py-3 backdrop-blur">
            <Button
              type="submit"
              disabled={!dirty || mutation.isPending}
              loading={mutation.isPending}
            >
              {t('savePreferences')}
            </Button>
          </div>
        </form>
      )}
    </>
  )
}
