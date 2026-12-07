import { Link } from 'react-router'
import { useQueries } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { ChevronRight, FolderOpen } from 'lucide-react'
import { PageHeader } from '@/components/page/PageHeader'
import { SectionCard } from '@/components/page/SectionCard'
import { listCatalog } from '../api'
import { catalogSlugs } from '../types'

export function Component() {
  const { t } = useTranslation('catalogs')
  const counts = useQueries({
    queries: catalogSlugs.map((slug) => ({
      queryKey: ['catalogs', slug, 'count'],
      queryFn: async () => {
        const result = await listCatalog(slug, { page: 1, limit: 1 })
        return Array.isArray(result) ? result.length : result.total
      },
      staleTime: 60_000,
    })),
  })
  return (
    <>
      <PageHeader title={t('index')} description={t('indexDesc')} />
      <SectionCard>
        <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3">
          {catalogSlugs.map((slug, index) => (
            <li key={slug}>
              <Link
                className="group border-divider hover:border-primary flex items-center gap-3 rounded-md border bg-card p-4 transition-colors"
                to={`/admin/catalogs/${slug}`}
              >
                <span className="bg-primary-soft text-primary flex size-9 shrink-0 items-center justify-center rounded-md">
                  <FolderOpen className="size-4" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="text-foreground group-hover:text-primary m-0 truncate text-[14.5px] font-semibold">
                    {t(`titles.${slug}`)}
                  </h2>
                  <p className="text-muted-foreground m-0 mt-0.5 text-[13px]">
                    {t('count', { total: counts[index]?.data ?? '—' })}
                  </p>
                </div>
                <ChevronRight
                  className="text-muted-foreground group-hover:text-primary size-4 shrink-0"
                  aria-hidden
                />
              </Link>
            </li>
          ))}
        </ul>
      </SectionCard>
    </>
  )
}
