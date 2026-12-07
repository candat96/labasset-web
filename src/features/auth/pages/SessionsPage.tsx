import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LogOut } from 'lucide-react'
import { Table, Tooltip, type TableColumnsType } from 'antd'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/page/PageHeader'
import { ConfirmDialog } from '@/components/page/ConfirmDialog'
import { EmptyState } from '@/components/page/EmptyState'
import { ErrorState } from '@/components/page/ErrorState'
import { formatDateTime, formatRelative } from '@/lib/format/date'
import { useLogoutAll, useRevokeSession, useSessions } from '../hooks'

type Session = NonNullable<ReturnType<typeof useSessions>['data']>[number]

/** Tên thiết bị dễ đọc từ chuỗi User-Agent ("Edge · Windows"); không nhận ra thì trả nguyên chuỗi. */
function deviceName(ua: string) {
  const browser = /Edg\//.test(ua)
    ? 'Edge'
    : /OPR\//.test(ua)
      ? 'Opera'
      : /Firefox\//.test(ua)
        ? 'Firefox'
        : /Chrome\//.test(ua)
          ? 'Chrome'
          : /Safari\//.test(ua)
            ? 'Safari'
            : null
  const os = /Windows/.test(ua)
    ? 'Windows'
    : /Android/.test(ua)
      ? 'Android'
      : /iPhone|iPad|iPod/.test(ua)
        ? 'iOS'
        : /Mac OS X/.test(ua)
          ? 'macOS'
          : /Linux/.test(ua)
            ? 'Linux'
            : null
  return browser ? [browser, os].filter(Boolean).join(' · ') : ua
}

export function Component() {
  const { t } = useTranslation('auth')
  const { t: tc } = useTranslation()
  const sessions = useSessions()
  const revoke = useRevokeSession()
  const logoutAll = useLogoutAll()
  const [target, setTarget] = useState<string | null>(null)
  const [confirmAll, setConfirmAll] = useState(false)

  const columns: TableColumnsType<Session> = [
    {
      key: 'device',
      title: t('sessions.device'),
      width: 260,
      render: (_, s) =>
        s.deviceInfo ? (
          <Tooltip title={s.deviceInfo}>
            <span className="font-medium">{deviceName(s.deviceInfo)}</span>
          </Tooltip>
        ) : (
          <span className="text-muted-foreground">{t('sessions.unknownDevice')}</span>
        ),
    },
    { key: 'ip', title: t('sessions.ip'), render: (_, s) => s.ip ?? '—' },
    {
      key: 'createdAt',
      title: t('sessions.createdAt'),
      className: 'tabular-nums',
      render: (_, s) => formatDateTime(s.createdAt),
    },
    {
      key: 'lastUsedAt',
      title: t('sessions.lastUsedAt'),
      render: (_, s) => (s.lastUsedAt ? formatRelative(s.lastUsedAt) : '—'),
    },
    {
      key: 'expiresAt',
      title: t('sessions.expiresAt'),
      className: 'tabular-nums',
      render: (_, s) => formatDateTime(s.expiresAt),
    },
    {
      key: 'actions',
      title: '',
      align: 'right',
      width: 1,
      render: (_, s) => (
        <Button
          variant="ghost"
          size="sm"
          className="text-destructive"
          onClick={() => setTarget(s.id)}
        >
          {t('sessions.revoke')}
        </Button>
      ),
    },
  ]

  return (
    <>
      <PageHeader
        title={t('sessions.title')}
        description={t('sessions.desc')}
        actions={
          <Button variant="destructive" onClick={() => setConfirmAll(true)}>
            <LogOut aria-hidden /> {t('sessions.revokeAll')}
          </Button>
        }
      />
      <div className="bg-card shadow-card overflow-hidden rounded-md">
        {sessions.isError ? (
          <ErrorState error={sessions.error} onRetry={() => void sessions.refetch()} />
        ) : (
          <Table<Session>
            size="middle"
            rowKey="id"
            columns={columns}
            dataSource={sessions.data ?? []}
            loading={sessions.isPending}
            pagination={false}
            scroll={{ x: 'max-content' }}
            locale={{
              emptyText: sessions.isPending ? (
                <div className="h-24" aria-busy />
              ) : (
                <EmptyState title={t('sessions.empty')} />
              ),
            }}
          />
        )}
      </div>
      <ConfirmDialog
        open={target !== null}
        onOpenChange={(o) => !o && setTarget(null)}
        title={t('sessions.revokeTitle')}
        description={t('sessions.revokeDesc')}
        confirmLabel={t('sessions.revoke')}
        destructive
        loading={revoke.isPending}
        onConfirm={() => {
          if (target) revoke.mutate(target, { onSettled: () => setTarget(null) })
        }}
      />
      <ConfirmDialog
        open={confirmAll}
        onOpenChange={setConfirmAll}
        title={t('sessions.revokeAllTitle')}
        description={t('sessions.revokeAllDesc')}
        confirmLabel={tc('actions.confirm')}
        destructive
        loading={logoutAll.isPending}
        onConfirm={() => logoutAll.mutate()}
      />
    </>
  )
}
