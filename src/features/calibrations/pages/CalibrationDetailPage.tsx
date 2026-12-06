import { Link, useParams } from 'react-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from '@/lib/toast'
import { PageHeader, PageMeta } from '@/components/page/PageHeader'
import { SectionCard } from '@/components/page/SectionCard'
import { ActionMenu } from '@/components/page/ActionMenu'
import { DataList } from '@/components/page/DataList'
import { DetailSkeleton } from '@/components/page/DetailSkeleton'
import { AuditTrail } from '@/components/audit-trail'
import { DocumentSigningCard } from '@/features/signing/components/SignedDocumentsPanel'
import { DOC_DEFAULT_SLOTS } from '@/features/signing/api'
import { ErrorState } from '@/components/page/ErrorState'
import {
  Award,
  Ban,
  CalendarClock,
  CalendarDays,
  Microscope,
  Pencil,
  User,
  Wrench,
} from 'lucide-react'
import { StatusBadge } from '@/components/status-badge'
import { Timeline } from '@/components/timeline'
import { useConfirm } from '@/components/confirm-dialog'
import { calibrationResultMap, calibrationStatusMap, calibrationTypeMap } from '@/lib/status-maps'
import { formatDate, formatDateTime } from '@/lib/format/date'
import { formatVnd } from '@/lib/format/money'
import { useCan } from '@/app/guards/useCan'
import { ADM, STAFF } from '@/routes/roles'
import { FormDialog } from '@/components/form/FormDialog'
import { DateField } from '@/components/form/date-field'
import { DatetimeField } from '@/components/form/datetime-field'
import { FileField } from '@/components/form/file-field'
import { FileLink } from '@/components/file-link'
import { MoneyField } from '@/components/form/money-field'
import { NumberField, SelectField, TextField } from '@/components/form/fields'
import { AsyncSelect } from '@/components/form/async-select'
import { FormField, FormItem, FormMessage } from '@/components/ui/form'
import { apiBody } from '@/api/client'
import { applyServerErrors, messageFor } from '@/api/errors'
import { decimalString } from '@/lib/validation/decimal'
import { catalogOptions, staffUserOptions } from '@/api/references'
import {
  calibrationHistory,
  cancelCalibration,
  completeCalibration,
  getCalibration,
  updateCalibration,
} from '../api'
import { useTranslation } from 'react-i18next'

const completeSchema = z.object({
  performedAt: z.string().min(1),
  result: z.enum(['pass', 'fail', 'conditional']),
  certificateNo: z.string(),
  certificateFileId: z.string().nullable(),
  cost: decimalString({ maxScale: 0, min: '0' }),
  findings: z.string(),
  earthResistance: z.union([z.literal(''), z.number().min(0)]),
  leakageCurrent: z.union([z.literal(''), z.number().min(0)]),
  insulationResistance: z.union([z.literal(''), z.number().min(0)]),
  nextDueAt: z.string(),
})
type CompleteForm = z.infer<typeof completeSchema>
const editSchema = z.object({
  type: z.enum(['inspection', 'calibration', 'electrical_safety']),
  scheduledAt: z.string(),
  agencyId: z.string().nullable(),
  performedByUserId: z.string().nullable(),
  cycleMonths: z.number().int().min(1),
  certificateNo: z.string(),
  certificateFileId: z.string().nullable(),
  cost: decimalString({ maxScale: 0, min: '0' }),
  findings: z.string(),
  earthResistance: z.union([z.literal(''), z.number().min(0)]),
  leakageCurrent: z.union([z.literal(''), z.number().min(0)]),
  insulationResistance: z.union([z.literal(''), z.number().min(0)]),
  nextDueAt: z.string(),
})
type EditForm = z.infer<typeof editSchema>

/** Số đo an toàn điện kèm đơn vị, dùng chung cho phần xem chi tiết. */
function formatMeasurement(measurement?: { value?: number; unit?: string } | null): string | null {
  if (!measurement || measurement.value === undefined) return null
  return `${measurement.value} ${measurement.unit ?? ''}`.trim()
}

export function Component() {
  const { t } = useTranslation('calibrations')

  const { id = '' } = useParams()
  const detail = useQuery({
    queryKey: ['calibrations', id],
    queryFn: () => getCalibration(id),
    enabled: !!id,
  })
  const isStaff = useCan(STAFF)
  const isAdm = useCan(ADM)
  const qc = useQueryClient()
  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: ['calibrations'] })
  }
  const { confirm, dialog } = useConfirm()
  const [completeOpen, setCompleteOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const form = useForm<CompleteForm>({
    resolver: zodResolver(completeSchema),
    defaultValues: {
      performedAt: new Date().toISOString(),
      result: 'pass',
      certificateNo: '',
      certificateFileId: null,
      cost: '',
      findings: '',
      earthResistance: '',
      leakageCurrent: '',
      insulationResistance: '',
      nextDueAt: '',
    },
  })
  const editForm = useForm<EditForm>({ resolver: zodResolver(editSchema) })
  useEffect(() => {
    const row = detail.data
    if (!row) return
    editForm.reset({
      type: row.type,
      scheduledAt: row.scheduledAt ?? '',
      agencyId: row.agencyId,
      performedByUserId: row.performedByUserId,
      cycleMonths: row.cycleMonths,
      certificateNo: row.certificateNo ?? '',
      certificateFileId: row.certificateFileId,
      cost: row.cost,
      findings: row.findings ?? '',
      earthResistance: row.electricalSafety?.earthResistance?.value ?? '',
      leakageCurrent: row.electricalSafety?.leakageCurrent?.value ?? '',
      insulationResistance: row.electricalSafety?.insulationResistance?.value ?? '',
      nextDueAt: row.nextDueAt ?? '',
    })
  }, [detail.data, editForm])
  const history = useQuery({
    queryKey: ['calibrations', 'history', detail.data?.equipmentId],
    queryFn: () => calibrationHistory(detail.data!.equipmentId),
    enabled: !!detail.data?.equipmentId,
  })
  if (detail.isPending) return <DetailSkeleton label={t('loading')} />
  if (detail.error) return <ErrorState error={detail.error} onRetry={() => void detail.refetch()} />
  const row = detail.data
  return (
    <>
      {dialog}
      <PageHeader
        eyebrow={t('title')}
        title={row.code}
        badge={
          <div className="flex gap-1">
            <StatusBadge value={row.status} map={calibrationStatusMap} />
            <StatusBadge value={row.type} map={calibrationTypeMap} />
            {row.result && <StatusBadge value={row.result} map={calibrationResultMap} />}
          </div>
        }
        meta={
          <>
            <PageMeta icon={<Microscope />}>
              <Link className="text-primary" to={`/equipment/${row.equipmentId}`}>
                {row.equipment?.code} – {row.equipment?.name}
              </Link>
            </PageMeta>
            {row.scheduledAt && (
              <PageMeta icon={<CalendarClock />}>
                {t('schedule')}: {formatDateTime(row.scheduledAt)}
              </PageMeta>
            )}
            {row.performerName && <PageMeta icon={<User />}>{row.performerName}</PageMeta>}
            {row.nextDueAt && (
              <PageMeta icon={<CalendarDays />}>
                {t('nextDue')}: {formatDate(row.nextDueAt)}
              </PageMeta>
            )}
            {row.repairTicketId && (
              <PageMeta icon={<Wrench />}>
                <Link className="text-primary" to={`/repairs/${row.repairTicketId}`}>
                  {t('repairTicket')}
                </Link>
              </PageMeta>
            )}
          </>
        }
        actions={
          <ActionMenu
            items={[
              isStaff &&
                row.status === 'scheduled' && {
                  key: 'complete',
                  label: t('complete'),
                  variant: 'primary' as const,
                  onClick: () => setCompleteOpen(true),
                },
              isStaff && {
                key: 'edit',
                label: t('edit'),
                icon: <Pencil />,
                onClick: () => setEditOpen(true),
              },
              isAdm &&
                row.status === 'scheduled' && {
                  key: 'cancel',
                  label: t('cancel'),
                  variant: 'destructive' as const,
                  icon: <Ban />,
                  onClick: () => {
                    void (async () => {
                      if (
                        (await confirm({ title: t('cancelConfirm'), destructive: true })) === false
                      )
                        return
                      await cancelCalibration(id)
                      toast.success(t('cancelled'))
                      invalidate()
                    })()
                  },
                },
            ]}
          />
        }
      />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-5">
          <SectionCard title={t('info')}>
            <DataList
              columns={2}
              items={[
                {
                  label: t('equipment'),
                  value: (
                    <Link className="text-primary" to={`/equipment/${row.equipmentId}`}>
                      {row.equipment?.code} – {row.equipment?.name}
                    </Link>
                  ),
                },
                {
                  label: t('type'),
                  value: <StatusBadge value={row.type} map={calibrationTypeMap} />,
                },
                { label: t('schedule'), value: formatDateTime(row.scheduledAt) || null },
                { label: t('performedAt'), value: formatDateTime(row.performedAt) || null },
                { label: t('performedBy'), value: row.performerName },
                { label: t('cycleMonths'), value: row.cycleMonths },
                {
                  label: t('result'),
                  value: row.result ? (
                    <StatusBadge value={row.result} map={calibrationResultMap} />
                  ) : null,
                },
                { label: t('nextDue'), value: formatDate(row.nextDueAt) || null },
                { label: t('certificateNo'), value: row.certificateNo },
                { label: t('cost'), value: formatVnd(row.cost) || null },
                {
                  label: t('certificate'),
                  value: row.certificateFileId ? (
                    <FileLink fileId={row.certificateFileId} label={t('viewCertificate')} />
                  ) : null,
                },
                ...(row.type === 'electrical_safety'
                  ? [
                      {
                        label: t('earthResistance'),
                        value: formatMeasurement(row.electricalSafety?.earthResistance),
                      },
                      {
                        label: t('leakageCurrent'),
                        value: formatMeasurement(row.electricalSafety?.leakageCurrent),
                      },
                      {
                        label: t('insulationResistance'),
                        value: formatMeasurement(row.electricalSafety?.insulationResistance),
                      },
                    ]
                  : [{ label: t('findings'), value: row.findings, full: true }]),
                ...(row.repairTicketId
                  ? [
                      {
                        label: t('repairTicket'),
                        value: (
                          <Link className="text-primary" to={`/repairs/${row.repairTicketId}`}>
                            {row.repairTicketId}
                          </Link>
                        ),
                      },
                    ]
                  : []),
              ]}
            />
          </SectionCard>
          <SectionCard title={t('audit')}>
            <AuditTrail entityType="calibration" entityId={id} />
          </SectionCard>
          <DocumentSigningCard
            docType="calibration.result"
            id={id}
            slots={DOC_DEFAULT_SLOTS['calibration.result']}
          />
        </div>
        <div className="space-y-5">
          <SectionCard title={t('equipmentHistory')} description={t('equipmentHistoryHint')}>
            <Timeline
              events={(history.data ?? []).map((item) => ({
                at: item.performedAt ?? item.scheduledAt ?? item.createdAt,
                title: item.code,
                summary: item.result
                  ? (calibrationResultMap[item.result]?.label ?? item.result)
                  : (calibrationStatusMap[item.status]?.label ?? item.status),
                tone:
                  item.result === 'pass'
                    ? ('success' as const)
                    : item.result === 'fail'
                      ? ('danger' as const)
                      : item.result === 'conditional'
                        ? ('warning' as const)
                        : item.id === row.id
                          ? ('primary' as const)
                          : ('muted' as const),
                icon: item.result ? <Award /> : undefined,
              }))}
            />
          </SectionCard>
        </div>
      </div>
      <FormDialog
        open={completeOpen}
        onOpenChange={setCompleteOpen}
        title={t('complete')}
        form={form}
        onSubmit={async (values) => {
          try {
            const safety = row.type === 'electrical_safety'
            const measurement = (value: number | '') => (value === '' ? undefined : value)
            await completeCalibration(
              id,
              apiBody({
                performedAt: values.performedAt,
                result: values.result,
                certificateNo: values.certificateNo || undefined,
                certificateFileId: values.certificateFileId ?? undefined,
                cost: values.cost || undefined,
                findings: safety ? undefined : values.findings || undefined,
                earthResistance: safety ? measurement(values.earthResistance) : undefined,
                leakageCurrent: safety ? measurement(values.leakageCurrent) : undefined,
                insulationResistance: safety ? measurement(values.insulationResistance) : undefined,
                nextDueAt: values.nextDueAt || undefined,
              }),
            )
            toast.success(t('completed'))
            setCompleteOpen(false)
            invalidate()
          } catch (error) {
            if (!applyServerErrors(form, error)) toast.error(messageFor(error))
          }
        }}
      >
        <DatetimeField control={form.control} name="performedAt" label={t('performedAt')} />
        <SelectField
          control={form.control}
          name="result"
          label={t('result')}
          options={[
            { value: 'pass', label: t('pass') },
            { value: 'fail', label: t('fail') },
            { value: 'conditional', label: t('conditional') },
          ]}
        />
        <TextField control={form.control} name="certificateNo" label={t('certificateNo')} />
        <FormField
          control={form.control}
          name="certificateFileId"
          render={({ field }) => (
            <FormItem>
              <FileField label={t('certificate')} value={field.value} onChange={field.onChange} />
              <FormMessage />
            </FormItem>
          )}
        />
        <MoneyField control={form.control} name="cost" label={t('cost')} />
        {row.type === 'electrical_safety' ? (
          <>
            <NumberField
              control={form.control}
              name="earthResistance"
              label={t('earthResistance')}
              min={0}
              step={0.01}
            />
            <NumberField
              control={form.control}
              name="leakageCurrent"
              label={t('leakageCurrent')}
              min={0}
              step={0.01}
            />
            <NumberField
              control={form.control}
              name="insulationResistance"
              label={t('insulationResistance')}
              min={0}
              step={0.01}
            />
          </>
        ) : (
          <TextField control={form.control} name="findings" label={t('findings')} />
        )}
        <DateField control={form.control} name="nextDueAt" label={t('nextDue')} />
      </FormDialog>
      <FormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        title={t('edit')}
        form={editForm}
        onSubmit={async (values) => {
          try {
            const safety = values.type === 'electrical_safety'
            const measurement = (value: number | '') => (value === '' ? null : value)
            await updateCalibration(
              id,
              apiBody({
                type: values.type,
                scheduledAt: values.scheduledAt || undefined,
                agencyId: values.agencyId,
                performedByUserId: isAdm ? values.performedByUserId : undefined,
                cycleMonths: values.cycleMonths,
                certificateNo: values.certificateNo || null,
                certificateFileId: values.certificateFileId,
                cost: values.cost || undefined,
                findings: safety ? undefined : values.findings || null,
                earthResistance: safety ? measurement(values.earthResistance) : undefined,
                leakageCurrent: safety ? measurement(values.leakageCurrent) : undefined,
                insulationResistance: safety ? measurement(values.insulationResistance) : undefined,
                nextDueAt: values.nextDueAt || undefined,
              }),
            )
            toast.success(t('saved'))
            setEditOpen(false)
            invalidate()
          } catch (error) {
            if (!applyServerErrors(editForm, error)) toast.error(messageFor(error))
          }
        }}
      >
        <SelectField
          control={editForm.control}
          name="type"
          label={t('type')}
          options={[
            { value: 'inspection', label: t('typeInspection') },
            { value: 'calibration', label: t('typeCalibration') },
            { value: 'electrical_safety', label: t('typeElectricalSafety') },
          ]}
        />
        <DatetimeField control={editForm.control} name="scheduledAt" label={t('schedule')} />
        <FormField
          control={editForm.control}
          name="agencyId"
          render={({ field }) => (
            <FormItem>
              <AsyncSelect
                label={t('agency')}
                queryKey="calibration-agencies"
                loadOptions={(q) => catalogOptions('calibration-agencies', q)}
                value={field.value}
                onChange={field.onChange}
                clearable
              />
              <FormMessage />
            </FormItem>
          )}
        />
        {isAdm && (
          <FormField
            control={editForm.control}
            name="performedByUserId"
            render={({ field }) => (
              <FormItem>
                <AsyncSelect
                  label={t('performedBy')}
                  queryKey="staff-users"
                  loadOptions={staffUserOptions}
                  value={field.value}
                  onChange={field.onChange}
                  clearable
                />
                <FormMessage />
              </FormItem>
            )}
          />
        )}
        <NumberField
          control={editForm.control}
          name="cycleMonths"
          label={t('cycleMonths')}
          min={1}
        />
        <TextField control={editForm.control} name="certificateNo" label={t('certificateNo')} />
        <FormField
          control={editForm.control}
          name="certificateFileId"
          render={({ field }) => (
            <FormItem>
              <FileField label={t('certificate')} value={field.value} onChange={field.onChange} />
              <FormMessage />
            </FormItem>
          )}
        />
        <MoneyField control={editForm.control} name="cost" label={t('cost')} />
        {editForm.watch('type') === 'electrical_safety' ? (
          <>
            <NumberField
              control={editForm.control}
              name="earthResistance"
              label={t('earthResistance')}
              min={0}
              step={0.01}
            />
            <NumberField
              control={editForm.control}
              name="leakageCurrent"
              label={t('leakageCurrent')}
              min={0}
              step={0.01}
            />
            <NumberField
              control={editForm.control}
              name="insulationResistance"
              label={t('insulationResistance')}
              min={0}
              step={0.01}
            />
          </>
        ) : (
          <TextField control={editForm.control} name="findings" label={t('findings')} />
        )}
        <DateField control={editForm.control} name="nextDueAt" label={t('nextDue')} />
      </FormDialog>
    </>
  )
}
