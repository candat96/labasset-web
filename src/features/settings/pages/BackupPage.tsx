import { useTranslation } from 'react-i18next'
import { PageHeader } from '@/components/page/PageHeader'
import { DatabaseBackup } from 'lucide-react'
import { SectionCard } from '@/components/page/SectionCard'

export function Component() {
  const { t } = useTranslation('settings')
  return (
    <>
      <PageHeader title={t('backup.title')} description={t('backupHint')} />
      <SectionCard>
        {/* TODO(api): Tenant API chưa có endpoint backup/restore. Sao lưu do SYS vận hành. */}
        <div className="flex items-start gap-3">
          <span className="bg-primary-soft text-primary flex size-10 shrink-0 items-center justify-center rounded-md">
            <DatabaseBackup className="size-5" aria-hidden />
          </span>
          <p className="text-muted-foreground m-0 max-w-2xl pt-0.5 text-sm leading-6">
            {t('backup.description')}
          </p>
        </div>
      </SectionCard>
    </>
  )
}
