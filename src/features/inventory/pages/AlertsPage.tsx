import { alertSeverityLabels, enumLabel } from '@/lib/enum-labels'
import { useMemo } from 'react'
import { Link } from 'react-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { toast } from '@/lib/toast'
import { DataTable, useServerTable } from '@/components/data-table'
import { FilterPreset } from '@/components/filter-bar'
import { FilterPanel, FilterPanelField } from '@/components/page/FilterPanel'
import { PageHeader } from '@/components/page/PageHeader'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { StatusBadge } from '@/components/status-badge'
import { alertTypeMap } from '@/lib/status-maps'
import { formatDateTime } from '@/lib/format/date'
import { useCan } from '@/app/guards/useCan'
import { STAFF } from '@/routes/roles'
import { messageFor } from '@/api/errors'
import { useWarehouseNames } from '@/api/lookups'
import { listAlerts, resolveAlert } from '../api'
import { useTranslation } from 'react-i18next'

type AlertRow = {
  id: string
  type: string
  message?: string
  supplyId?: string
  supplyName?: string | null
  warehouseId?: string | null
  warehouseName?: string | null
  lotNo?: string | null
  /** API hiện trả `level`; `severity` giữ cho dữ liệu cũ. */
  level?: string | null
  severity?: string | null
  createdAt?: string
  resolvedAt?: string | null
}

export function Component() {
  const { t } = useTranslation('inventory')

  const canWrite = useCan(STAFF)
  const qc = useQueryClient()
  const table = useServerTable({ filterKeys: ['type', 'resolved', 'warehouseId'] })
  const resolved = table.params.filters.resolved === 'true'
  const list = useQuery({
    queryKey: ['stock', 'alerts', table.params],
    queryFn: () =>
      listAlerts({
        page: table.params.page,
        limit: table.params.limit,
        type: table.params.filters.type,
        warehouseId: table.params.filters.warehouseId,
        resolved,
      }),
    placeholderData: (p) => p,
  })
  const warehouseNames = useWarehouseNames()
  const rows = (list.data as { items?: AlertRow[] } | undefined)?.items
  // API chỉ trả id vật tư/lô (tên đã nằm trong thông điệp) → chỉ hiện cột khi có dữ liệu,
  // tránh hai cột trống suốt bảng.
  const hasSupplyNames = !!rows?.some((r) => r.supplyName)
  const hasLotNos = !!rows?.some((r) => r.lotNo)
  const columns = useMemo<ColumnDef<AlertRow>[]>(
    () => [
      {
        accessorKey: 'type',
        header: t('type'),
        cell: ({ row }) => <StatusBadge value={row.original.type} map={alertTypeMap} />,
      },
      ...(hasSupplyNames
        ? [
            {
              accessorKey: 'supplyName',
              header: t('supply'),
              cell: ({ row }) => row.original.supplyName ?? '—',
            } satisfies ColumnDef<AlertRow>,
          ]
        : []),
      {
        id: 'warehouseName',
        header: t('warehouse'),
        cell: ({ row }) =>
          row.original.warehouseName ??
          (row.original.warehouseId ? warehouseNames.get(row.original.warehouseId) : undefined) ??
          '—',
      },
      ...(hasLotNos
        ? [
            {
              accessorKey: 'lotNo',
              header: t('lot'),
              cell: ({ row }) => row.original.lotNo ?? '—',
            } satisfies ColumnDef<AlertRow>,
          ]
        : []),
      {
        id: 'severity',
        header: t('severity'),
        cell: ({ row }) =>
          enumLabel(alertSeverityLabels, row.original.level ?? row.original.severity ?? undefined),
      },
      {
        accessorKey: 'message',
        header: t('message'),
        meta: { label: t('message'), className: 'min-w-[320px] whitespace-normal' },
        cell: ({ row }) =>
          row.original.supplyId ? (
            <Link
              className="text-foreground hover:text-primary"
              to={`/supplies/${row.original.supplyId}`}
            >
              {row.original.message ?? '—'}
            </Link>
          ) : (
            (row.original.message ?? '—')
          ),
      },
      {
        accessorKey: 'createdAt',
        header: t('createdAt'),
        meta: { label: t('createdAt'), className: 'whitespace-nowrap' },
        cell: ({ getValue }) => formatDateTime(getValue<string | undefined>()),
      },
      {
        id: 'resolve',
        header: '',
        enableHiding: false,
        cell: ({ row }) =>
          canWrite && row.original.type === 'stale' && !row.original.resolvedAt ? (
            <Button
              size="sm"
              onClick={async () => {
                try {
                  await resolveAlert(row.original.id)
                  toast.success(t('resolved'))
                  void qc.invalidateQueries({ queryKey: ['stock', 'alerts'] })
                } catch (error) {
                  toast.error(messageFor(error))
                }
              }}
            >
              {t('resolveAlert')}
            </Button>
          ) : null,
      },
    ],
    [canWrite, qc, t, warehouseNames, hasSupplyNames, hasLotNos],
  )
  const activeFilters = [
    ...(table.params.filters.type
      ? [
          {
            key: 'type',
            label: alertTypeMap[table.params.filters.type]?.label ?? table.params.filters.type,
            onRemove: () => table.setFilter('type', undefined),
          },
        ]
      : []),
    ...(resolved
      ? [
          {
            key: 'resolved',
            label: t('resolved'),
            onRemove: () => table.setFilter('resolved', undefined),
          },
        ]
      : []),
  ]
  return (
    <>
      <PageHeader title={t('alertsTitle')} description={t('alertsHint')} />
      <FilterPanel
        storageKey="stock-alerts"
        onReset={table.reset}
        activeFilters={activeFilters}
        fields={
          <FilterPanelField label={t('type')}>
            <Select
              value={table.params.filters.type ?? '__all__'}
              onValueChange={(value) =>
                table.setFilter('type', value === '__all__' ? undefined : value)
              }
            >
              <SelectTrigger aria-label={t('type')} className="w-full">
                <SelectValue placeholder={t('type')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">{t('common:all')}</SelectItem>
                {Object.entries(alertTypeMap).map(([value, entry]) => (
                  <SelectItem key={value} value={value}>
                    {entry.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FilterPanelField>
        }
        toolbar={
          <div className="flex flex-wrap items-center gap-2">
            <FilterPreset active={!resolved} onClick={() => table.setFilter('resolved', undefined)}>
              {t('openAlerts')}
            </FilterPreset>
            <FilterPreset active={resolved} onClick={() => table.setFilter('resolved', 'true')}>
              {t('resolved')}
            </FilterPreset>
          </div>
        }
      >
        <DataTable
          tableId="stock-alerts"
          columns={columns}
          data={rows}
          total={(list.data as { total?: number } | undefined)?.total ?? 0}
          params={table.params}
          onPageChange={table.setPage}
          onLimitChange={table.setLimit}
          isLoading={list.isPending}
          error={list.error}
          onRetry={() => void list.refetch()}
          getRowId={(row) => row.id}
        />
      </FilterPanel>
    </>
  )
}
