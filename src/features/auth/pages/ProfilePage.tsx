import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { KeyRound, MonitorSmartphone } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/page/PageHeader'
import { SectionCard } from '@/components/page/SectionCard'
import { DataList } from '@/components/page/DataList'
import { StatusBadge } from '@/components/page/StatusBadge'
import { useAuthStore } from '@/stores/auth.store'

export function Component() {
  const { t } = useTranslation('auth')
  const user = useAuthStore((s) => s.user)
  if (!user) return null
  return (
    <>
      <PageHeader
        title={t('profile.title')}
        actions={
          <>
            <Button variant="outline" asChild>
              <Link to="/sessions">
                <MonitorSmartphone aria-hidden /> {t('sessions.title')}
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link to="/change-password">
                <KeyRound aria-hidden /> {t('change.title')}
              </Link>
            </Button>
          </>
        }
      />
      <SectionCard className="max-w-3xl">
        <DataList
          columns={2}
          items={[
            { label: t('profile.username'), value: user.username },
            { label: t('profile.fullName'), value: user.fullName },
            { label: t('profile.email'), value: user.email },
            { label: t('profile.phone'), value: user.phone },
            {
              label: t('profile.roles'),
              value: (
                <span className="inline-flex flex-wrap gap-1.5">
                  {user.roles.map((r) => (
                    <Badge key={r} variant="secondary">
                      {t(`roles.${r}`, { defaultValue: r })}
                    </Badge>
                  ))}
                </span>
              ),
            },
            {
              label: t('profile.otp'),
              value: (
                <StatusBadge
                  status={user.otpEnabled ? 'success' : 'muted'}
                  label={user.otpEnabled ? t('profile.otpOn') : t('profile.otpOff')}
                />
              ),
            },
          ]}
        />
      </SectionCard>
    </>
  )
}
