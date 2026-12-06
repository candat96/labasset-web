import { useTranslation } from 'react-i18next'
import { Link, useLocation, useMatches } from 'react-router'
import { Breadcrumb } from 'antd'
import type { BreadcrumbItemType } from 'antd/es/breadcrumb/Breadcrumb'
import { findMenuItem } from '@/routes/menu'

export interface CrumbHandle {
  crumb?: string | ((data: unknown) => string)
}

export function Breadcrumbs() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const matches = useMatches()
  const found = findMenuItem(pathname)

  const crumbs: { label: string; to?: string }[] = []
  if (found) {
    if (found.group) crumbs.push({ label: t(found.group.labelKey) })
    const isLeaf = pathname === found.item.path
    crumbs.push({ label: t(found.item.labelKey), to: isLeaf ? undefined : found.item.path })
  }
  // Trang chi tiết có thể khai `handle.crumb` để thêm mức cuối.
  for (const m of matches) {
    const h = m.handle as CrumbHandle | undefined
    if (!h?.crumb) continue
    const label = typeof h.crumb === 'function' ? h.crumb(m.data) : h.crumb
    if (label && crumbs[crumbs.length - 1]?.label !== label) crumbs.push({ label })
  }

  const home = t('breadcrumb.home')
  const items: BreadcrumbItemType[] = [
    {
      title:
        pathname === '/' ? <span aria-current="page">{home}</span> : <Link to="/">{home}</Link>,
    },
  ]
  if (pathname !== '/')
    crumbs.forEach((c, i) => {
      const last = i === crumbs.length - 1
      items.push({
        title: last ? (
          <span aria-current="page" className="app-crumb-current">
            {c.label}
          </span>
        ) : c.to ? (
          <Link to={c.to}>{c.label}</Link>
        ) : (
          c.label
        ),
      })
    })

  return <Breadcrumb items={items} />
}
