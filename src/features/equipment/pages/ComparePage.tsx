import { Link, useSearchParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { AsyncSelect } from '@/components/form/async-select'
import { PageHeader } from '@/components/page/PageHeader'
import { SectionCard } from '@/components/page/SectionCard'
import { ErrorState } from '@/components/page/ErrorState'
import { compareEquipment, listEquipment, resolveEquipmentOption } from '../api'
import { equipmentKeys } from '../hooks'
import type { EquipmentDetail } from '../types'
import { GitCompareArrows } from 'lucide-react'
import { EmptyState } from '@/components/page/EmptyState'
import { StatusBadge } from '@/components/status-badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { equipmentStatusMap } from '@/lib/status-maps'
import { formatDate } from '@/lib/format/date'
import { formatVnd } from '@/lib/format/money'
import { cn } from '@/lib/utils'

/** Các trường backend đưa vào `diff` (xem `generalFields` + specs/network/counts của API). */
const GENERAL_FIELDS = [
  'code',
  'name',
  'assetCode',
  'model',
  'serial',
  'countryOfOrigin',
  'purchaseContractNo',
  'decisionNo',
  'circulationNo',
  'location',
  'manufactureYear',
  'receivedAt',
  'commissionedAt',
  'warrantyUntil',
  'originalValue',
  'manufacturerId',
  'supplierId',
  'fundingSourceId',
  'groupId',
  'departmentId',
  'deptContactUserId',
  'staffInChargeUserId',
  'status',
  'statusNote',
  'testTypes',
  'throughputPerHour',
  'notes',
] as const

const BASE_FIELDS = [
  ...GENERAL_FIELDS,
  'specs.voltage',
  'specs.power',
  'specs.dimensions',
  'specs.weight',
  'specs.env.temp',
  'specs.env.humidity',
  'specs.env.ups',
  'specs.env.water',
  'specs.env.gas',
  'network.ip',
  'network.mac',
  'network.lisNote',
  'network.hostPcName',
  'network.hostPcSpec',
  'network.port',
  'network.protocol',
  'network.lisConnected',
  'network.diagramFileId',
  'counts.accessories',
  'counts.components',
  'counts.software',
] as const

function valueAt(row: unknown, path: string): string {
  const value = path
    .split('.')
    .reduce<unknown>(
      (acc, part) =>
        acc && typeof acc === 'object' ? (acc as Record<string, unknown>)[part] : undefined,
      row,
    )
  if (value == null || value === '') return '—'
  if (Array.isArray(value)) return value.length ? value.join(', ') : '—'
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

/** Trường id → đường dẫn tên hiển thị trên bản ghi chi tiết (thay vì UUID thô). */
const NAME_PATH: Record<string, string> = {
  manufacturerId: 'manufacturer.name',
  supplierId: 'supplier.name',
  fundingSourceId: 'fundingSource.name',
  groupId: 'group.name',
  departmentId: 'department.name',
  deptContactUserId: 'deptContact.fullName',
  staffInChargeUserId: 'staffInCharge.fullName',
}
const LABEL_KEY: Record<string, string> = {
  manufacturerId: 'fields.manufacturer',
  supplierId: 'fields.supplier',
  fundingSourceId: 'fields.fundingSource',
  groupId: 'fields.group',
  departmentId: 'fields.department',
  deptContactUserId: 'fields.deptContact',
  staffInChargeUserId: 'fields.staffInCharge',
  'specs.env.temp': 'fields.envTemp',
  'specs.env.humidity': 'fields.envHumidity',
  'specs.env.ups': 'fields.envUps',
  'specs.env.water': 'fields.envWater',
  'specs.env.gas': 'fields.envGas',
  'network.diagramFileId': 'network.diagram',
  'counts.accessories': 'info.accessories',
  'counts.components': 'compare.components',
  'counts.software': 'compare.software',
}
/** Nhãn mặc định cho đường dẫn chưa có khoá dịch riêng. */
const DEFAULT_LABEL: Record<string, string> = {
  'counts.components': 'Linh kiện',
  'counts.software': 'Phần mềm',
}
const DATE_FIELDS = new Set(['receivedAt', 'commissionedAt', 'warrantyUntil'])

export function Component() {
  const { t } = useTranslation('equipment')
  const [sp, setSp] = useSearchParams()
  const ids = (sp.get('ids') ?? '').split(',').filter(Boolean)
  const a = ids[0] ?? ''
  const b = ids[1] ?? ''
  const compare = useQuery({
    queryKey: equipmentKeys.compare(a, b),
    queryFn: () => compareEquipment(`${a},${b}`),
    enabled: ids.length === 2,
  })
  const setId = (index: 0 | 1, id: string | null) => {
    const next = [...ids]
    next[index] = id ?? ''
    setSp({ ids: next.filter(Boolean).join(',') })
  }
  const load = async (q: string) => {
    const page = await listEquipment({ q, page: 1, limit: 20 })
    return page.items.map((row) => ({ id: row.id, code: row.code, name: row.name }))
  }
  const compareOptions = (compare.data?.items ?? []).map((item: EquipmentDetail) => ({
    id: item.id,
    code: item.code,
    name: item.name,
  }))
  const diff = compare.data?.diff ?? []
  const extraFields = diff.filter((path) => !(BASE_FIELDS as readonly string[]).includes(path))
  const fields = [...BASE_FIELDS, ...extraFields]
  const labelFor = (path: string) => {
    const key =
      LABEL_KEY[path] ??
      (path.startsWith('specs.')
        ? `fields.${path.slice(6)}`
        : path.startsWith('network.')
          ? path
          : `fields.${path}`)
    return t(key, { defaultValue: DEFAULT_LABEL[path] ?? path })
  }
  const display = (item: EquipmentDetail, path: string) => {
    if (path === 'status') {
      const status = valueAt(item, path)
      return status === '—' ? status : <StatusBadge value={status} map={equipmentStatusMap} />
    }
    const raw = valueAt(item, NAME_PATH[path] ?? path)
    if (raw === '—') return raw
    if (DATE_FIELDS.has(path)) return formatDate(raw) || raw
    if (path === 'originalValue') return formatVnd(raw) || raw
    if (raw === 'true') return t('common:yes')
    if (raw === 'false') return t('common:no', { defaultValue: 'Không' })
    return raw
  }
  return (
    <>
      <PageHeader
        title={t('compare.title')}
        description={t('compare.hint', {
          defaultValue: 'Chọn hai máy để so sánh thông số cạnh nhau.',
        })}
      />
      <SectionCard className="mb-3" bodyClassName="grid gap-4 sm:grid-cols-2">
        <AsyncSelect
          label={t('compare.machine', { index: 1 })}
          queryKey="eq-a"
          loadOptions={load}
          value={a || null}
          onChange={(value) => setId(0, typeof value === 'string' ? value : null)}
          selectedOptions={compareOptions}
          resolveOption={resolveEquipmentOption}
          clearable
        />
        <AsyncSelect
          label={t('compare.machine', { index: 2 })}
          queryKey="eq-b"
          loadOptions={load}
          value={b || null}
          onChange={(value) => setId(1, typeof value === 'string' ? value : null)}
          selectedOptions={compareOptions}
          resolveOption={resolveEquipmentOption}
          clearable
        />
      </SectionCard>
      {ids.length !== 2 && (
        <SectionCard>
          <EmptyState icon={GitCompareArrows} title={t('actions.selectTwo')} />
        </SectionCard>
      )}
      {compare.isPending && ids.length === 2 && <p role="status">{t('compare.loading')}</p>}
      {compare.error && <ErrorState error={compare.error} onRetry={() => void compare.refetch()} />}
      {compare.data && (
        // Bảng so sánh cạnh nhau: một hàng mỗi thông số, hàng khác nhau tô vàng nhạt.
        <SectionCard flush bodyClassName="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[220px] min-w-[160px] pl-5">
                  {t('compare.field', { defaultValue: 'Thông số' })}
                </TableHead>
                {compare.data.items.map((item) => (
                  <TableHead key={item.id} className="min-w-[200px]">
                    <Link
                      to={`/equipment/${item.id}`}
                      className="text-primary hover:text-primary/80 font-semibold"
                    >
                      {item.code} · {item.name}
                    </Link>
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {fields.map((path) => (
                <TableRow
                  key={path}
                  data-diff={diff.includes(path) || undefined}
                  className={cn(diff.includes(path) && 'bg-warning/15')}
                >
                  <TableCell className="text-muted-foreground pl-5 text-[13px]">
                    {labelFor(path)}
                  </TableCell>
                  {compare.data.items.map((item) => (
                    <TableCell key={item.id} className="font-medium break-words">
                      {display(item, path)}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </SectionCard>
      )}
    </>
  )
}
