import { DetailSkeleton } from '@/components/page/DetailSkeleton'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from '@/lib/toast'
import { PageHeader } from '@/components/page/PageHeader'
import { SectionCard } from '@/components/page/SectionCard'
import { FormFooter } from '@/components/page/FormFooter'
import { ErrorState } from '@/components/page/ErrorState'
import { Form } from '@/components/ui/form'
import { TextField, NumberField, SelectField, SwitchField } from '@/components/form/fields'
import { DateField } from '@/components/form/date-field'
import { MoneyField } from '@/components/form/money-field'
import { AsyncSelectField } from '../components/async-select-field'
import { AttachmentsPanel } from '@/components/attachments-panel'
import {
  resolveCatalogItem,
  resolveDepartment,
  resolveRoom,
  resolveUser,
  departmentOptions,
  roomOptions,
} from '@/api/references'
import { RoomFormDialog } from '@/components/room-form-dialog'
import { Button } from '@/components/ui/button'
import { Plus } from 'lucide-react'
import { useCan } from '@/app/guards/useCan'
import { STAFF } from '@/routes/roles'
import type { ReferenceOption } from '@/components/form/async-select'
import { applyServerErrors, isApiError, messageFor } from '@/api/errors'
import {
  catalogOptions,
  createEquipment,
  emptyToNull,
  updateEquipment,
  userOptions,
  diffUpdate,
} from '../api'
import { useEquipment, useInvalidateEquipment } from '../hooks'
import { equipmentCreateSchema, equipmentSchema, type EquipmentForm } from '../schema'
import { EQUIPMENT_CRITICALITIES, isEquipmentCriticality, type CreateEquipment } from '../types'

const empty: EquipmentForm = {
  code: '',
  name: '',
  model: '',
  serial: '',
  assetCode: '',
  manufacturerId: null,
  supplierId: null,
  countryOfOrigin: '',
  manufactureYear: '',
  purchasedAt: '',
  receivedAt: '',
  commissionedAt: '',
  fundingSourceId: null,
  originalValue: '',
  warrantyUntil: '',
  purchaseContractNo: '',
  decisionNo: '',
  circulationNo: '',
  riskClass: '',
  inspectionRequired: false,
  usefulLifeYears: '',
  accumulatedDepreciation: '',
  criticality: '',
  groupId: null,
  departmentId: null,
  roomId: null,
  location: '',
  deptContactUserId: null,
  staffInChargeUserId: null,
  testTypes: '',
  throughputPerHour: '',
  notes: '',
  specs: {
    voltage: '',
    power: '',
    dimensions: '',
    weight: '',
    env: { temp: '', humidity: '', ups: '', water: '', gas: '' },
  },
}

function fromDetail(data: NonNullable<ReturnType<typeof useEquipment>['data']>): EquipmentForm {
  return {
    code: data.code,
    name: data.name,
    model: data.model ?? '',
    serial: data.serial ?? '',
    assetCode: data.assetCode ?? '',
    manufacturerId: data.manufacturerId,
    supplierId: data.supplierId,
    countryOfOrigin: data.countryOfOrigin ?? '',
    manufactureYear: data.manufactureYear ?? '',
    purchasedAt: data.purchasedAt ?? '',
    receivedAt: data.receivedAt ?? '',
    commissionedAt: data.commissionedAt ?? '',
    fundingSourceId: data.fundingSourceId,
    originalValue: data.originalValue ?? '',
    warrantyUntil: data.warrantyUntil ?? '',
    purchaseContractNo: data.purchaseContractNo ?? '',
    decisionNo: data.decisionNo ?? '',
    circulationNo: data.circulationNo ?? '',
    riskClass: data.riskClass ?? '',
    inspectionRequired: data.inspectionRequired ?? false,
    usefulLifeYears: data.usefulLifeYears ?? '',
    accumulatedDepreciation: data.accumulatedDepreciation ?? '',
    criticality: isEquipmentCriticality(data.criticality) ? data.criticality : '',
    groupId: data.groupId,
    departmentId: data.departmentId,
    roomId: data.roomId,
    location: data.location ?? '',
    deptContactUserId: data.deptContactUserId,
    staffInChargeUserId: data.staffInChargeUserId,
    testTypes: data.testTypes.join(', '),
    throughputPerHour: data.throughputPerHour ?? '',
    notes: data.notes ?? '',
    specs: {
      voltage: data.specs?.voltage ?? '',
      power: data.specs?.power ?? '',
      dimensions: data.specs?.dimensions ?? '',
      weight: data.specs?.weight ?? '',
      env: {
        temp: data.specs?.env?.temp ?? '',
        humidity: data.specs?.env?.humidity ?? '',
        ups: data.specs?.env?.ups ?? '',
        water: data.specs?.env?.water ?? '',
        gas: data.specs?.env?.gas ?? '',
      },
    },
  }
}

/** `includeIdentity=false` khi PATCH: `UpdateEquipmentDto` không nhận `code`/`departmentId`. */
function toBody(values: EquipmentForm, includeIdentity = true): CreateEquipment {
  const body: Record<string, unknown> = {
    name: values.name,
    model: values.model,
    serial: values.serial,
    assetCode: values.assetCode,
    manufacturerId: values.manufacturerId,
    supplierId: values.supplierId,
    countryOfOrigin: values.countryOfOrigin,
    manufactureYear: values.manufactureYear === '' ? null : values.manufactureYear,
    purchasedAt: values.purchasedAt,
    receivedAt: values.receivedAt,
    commissionedAt: values.commissionedAt,
    fundingSourceId: values.fundingSourceId,
    originalValue: values.originalValue,
    warrantyUntil: values.warrantyUntil,
    purchaseContractNo: values.purchaseContractNo,
    decisionNo: values.decisionNo,
    circulationNo: values.circulationNo,
    riskClass: values.riskClass || null,
    inspectionRequired: values.inspectionRequired,
    usefulLifeYears: values.usefulLifeYears === '' ? null : values.usefulLifeYears,
    accumulatedDepreciation: values.accumulatedDepreciation,
    criticality: values.criticality,
    groupId: values.groupId,
    roomId: values.roomId,
    location: values.location,
    deptContactUserId: values.deptContactUserId,
    staffInChargeUserId: values.staffInChargeUserId,
    testTypes: values.testTypes
      ? values.testTypes
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean)
      : [],
    throughputPerHour: values.throughputPerHour === '' ? null : values.throughputPerHour,
    notes: values.notes,
    specs: emptyToNull({
      voltage: values.specs.voltage,
      power: values.specs.power,
      dimensions: values.specs.dimensions,
      weight: values.specs.weight,
      env: emptyToNull({ ...values.specs.env }),
    }),
  }
  if (includeIdentity) {
    body.code = values.code || undefined
    body.departmentId = values.departmentId
  }
  return emptyToNull(body) as CreateEquipment
}

const catalogOption = (
  row?: { id: string; code: string; name: string } | null,
): ReferenceOption[] => (row ? [row] : [])
const userOption = (
  row?: { id: string; username: string; fullName: string } | null,
): ReferenceOption[] => (row ? [{ id: row.id, code: row.username, name: row.fullName }] : [])

export function Component() {
  const { t } = useTranslation('equipment')
  const { id = '' } = useParams()
  const editing = Boolean(id)
  const navigate = useNavigate()
  const detail = useEquipment(id)
  const invalidate = useInvalidateEquipment(editing ? id : undefined)
  const canQuickRoom = useCan(STAFF)
  const form = useForm<EquipmentForm>({
    resolver: zodResolver(editing ? equipmentSchema : equipmentCreateSchema),
    defaultValues: empty,
    mode: 'onBlur',
  })
  useEffect(() => {
    if (detail.data) form.reset(fromDetail(detail.data))
  }, [detail.data, form])
  // Phòng phụ thuộc Khoa/Phòng ban: đổi khoa (chỉ có khi tạo mới) → xoá phòng đã chọn.
  const departmentId = form.watch('departmentId')
  useEffect(() => {
    if (!editing && form.getValues('roomId')) form.setValue('roomId', null, { shouldDirty: true })
  }, [departmentId, editing, form])
  const [roomDialog, setRoomDialog] = useState(false)
  if (editing && detail.isPending) return <DetailSkeleton label={t('loading')} />
  if (editing && detail.error)
    return <ErrorState error={detail.error} onRetry={() => void detail.refetch()} />
  const company = detail.data
  const submit = async (values: EquipmentForm) => {
    try {
      if (editing) {
        const before = toBody(fromDetail(detail.data!), false)
        const patch = diffUpdate(before, toBody(values, false))
        if (Object.keys(patch).length) await updateEquipment(id, patch)
        invalidate()
        toast.success(t('toasts.saved'))
        navigate(`/equipment/${id}`)
      } else {
        const created = await createEquipment(toBody(values))
        invalidate()
        toast.success(t('toasts.createdWithCode', { code: created.code }))
        navigate(`/equipment/${created.id}`)
      }
    } catch (error) {
      if (isApiError(error) && error.code === 'EQUIPMENT_CODE_TAKEN')
        form.setError('code', { type: 'server', message: messageFor(error) })
      else if (isApiError(error) && error.code === 'EQUIPMENT_SERIAL_TAKEN')
        form.setError('serial', { type: 'server', message: messageFor(error) })
      else if (isApiError(error) && error.code === 'ROOM_DEPARTMENT_MISMATCH')
        form.setError('roomId', { type: 'server', message: messageFor(error) })
      else if (!applyServerErrors(form, error)) toast.error(messageFor(error))
    }
  }
  return (
    <>
      <PageHeader
        eyebrow={t('title', { defaultValue: 'Hồ sơ thiết bị' })}
        title={editing ? t('editTitle') : t('create')}
        description={t('formHint', {
          defaultValue: 'Nhập thông tin chung, thông số kỹ thuật; các trường có * là bắt buộc.',
        })}
      />
      <Form {...form}>
        <form className="space-y-5" noValidate onSubmit={form.handleSubmit(submit)}>
          {/* Chia nhóm theo các khối của trang chi tiết (chung · vị trí & phụ trách ·
              mua sắm & bảo hành · thông số) thay vì một khối dài ~35 ô. */}
          <SectionCard title={t('sections.general')}>
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              <TextField
                control={form.control}
                name="code"
                label={t('fields.equipmentCode')}
                description={editing ? t('fields.codeLocked') : t('fields.codeHint')}
                disabled={editing}
                transform={(value) => value.toUpperCase()}
              />
              <TextField control={form.control} name="name" label={t('fields.name')} required />
              <TextField control={form.control} name="model" label={t('fields.model')} />
              <TextField control={form.control} name="serial" label={t('fields.serial')} />
              <TextField control={form.control} name="assetCode" label={t('fields.assetCode')} />
              <AsyncSelectField
                control={form.control}
                name="manufacturerId"
                label={t('fields.manufacturer')}
                queryKey="manufacturers"
                loadOptions={(q) => catalogOptions('manufacturers', q)}
                selectedOptions={catalogOption(company?.manufacturer)}
                resolveOption={(value) => resolveCatalogItem('manufacturers', value)}
                clearable
              />
              <AsyncSelectField
                control={form.control}
                name="groupId"
                label={t('fields.groupEquipment')}
                queryKey="equipment-groups"
                loadOptions={(q) => catalogOptions('equipment-groups', q)}
                selectedOptions={catalogOption(company?.group)}
                resolveOption={(value) => resolveCatalogItem('equipment-groups', value)}
                clearable
              />
              <SelectField
                control={form.control}
                name="criticality"
                label={t('fields.criticality')}
                placeholder={t('criticality.unset')}
                emptyLabel={t('criticality.unset')}
                options={EQUIPMENT_CRITICALITIES.map((value) => ({
                  value,
                  label: t(`criticality.${value}`),
                }))}
              />
              <TextField
                control={form.control}
                name="countryOfOrigin"
                label={t('fields.countryOfOrigin')}
              />
              <NumberField
                control={form.control}
                name="manufactureYear"
                label={t('fields.manufactureYear')}
                min={1900}
              />
              <TextField
                control={form.control}
                name="testTypes"
                label={t('fields.testTypes')}
                description={t('fields.testTypesHint')}
              />
              <NumberField
                control={form.control}
                name="throughputPerHour"
                label={t('fields.throughputPerHour')}
                min={0}
              />
              <div className="col-span-full">
                <TextField control={form.control} name="notes" label={t('fields.notes')} />
              </div>
            </div>
          </SectionCard>
          <SectionCard title={t('sections.location', { defaultValue: 'Vị trí & phụ trách' })}>
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {!editing && (
                <AsyncSelectField
                  control={form.control}
                  name="departmentId"
                  label={t('fields.department')}
                  queryKey="departments"
                  loadOptions={departmentOptions}
                  selectedOptions={catalogOption(company?.department)}
                  resolveOption={resolveDepartment}
                  clearable
                  required
                />
              )}
              <div className="flex items-end gap-2">
                <div className="min-w-0 flex-1">
                  <AsyncSelectField
                    control={form.control}
                    name="roomId"
                    label={t('fields.room')}
                    queryKey={`rooms:${departmentId ?? ''}`}
                    loadOptions={(q) => roomOptions(q, departmentId)}
                    selectedOptions={catalogOption(company?.room)}
                    resolveOption={resolveRoom}
                    disabled={!departmentId}
                    clearable
                    required
                  />
                </div>
                {canQuickRoom && (
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label={t('fields.roomAdd')}
                    title={t('fields.roomAdd')}
                    disabled={!departmentId}
                    onClick={() => setRoomDialog(true)}
                  >
                    <Plus />
                  </Button>
                )}
              </div>
              <TextField control={form.control} name="location" label={t('fields.location')} />
              <AsyncSelectField
                control={form.control}
                name="deptContactUserId"
                label={t('fields.deptContact')}
                queryKey="dept-users"
                loadOptions={(q) => userOptions(q)}
                selectedOptions={userOption(company?.deptContact)}
                resolveOption={resolveUser}
                clearable
              />
              <AsyncSelectField
                control={form.control}
                name="staffInChargeUserId"
                label={t('fields.staffInCharge')}
                queryKey="staff"
                loadOptions={(q) => userOptions(q)}
                selectedOptions={userOption(company?.staffInCharge)}
                resolveOption={resolveUser}
                clearable
              />
            </div>
          </SectionCard>
          <SectionCard title={t('overview.purchase', { defaultValue: 'Mua sắm & bảo hành' })}>
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              <AsyncSelectField
                control={form.control}
                name="supplierId"
                label={t('fields.supplier')}
                queryKey="suppliers"
                loadOptions={(q) => catalogOptions('suppliers', q)}
                selectedOptions={catalogOption(company?.supplier)}
                resolveOption={(value) => resolveCatalogItem('suppliers', value)}
                clearable
              />
              <AsyncSelectField
                control={form.control}
                name="fundingSourceId"
                label={t('fields.fundingSource')}
                queryKey="funding-sources"
                loadOptions={(q) => catalogOptions('funding-sources', q)}
                selectedOptions={catalogOption(company?.fundingSource)}
                clearable
              />
              <MoneyField
                control={form.control}
                name="originalValue"
                label={t('fields.originalValue')}
              />
              <DateField
                control={form.control}
                name="purchasedAt"
                label={t('fields.purchasedAt')}
              />
              <DateField control={form.control} name="receivedAt" label={t('fields.receivedAt')} />
              <DateField
                control={form.control}
                name="commissionedAt"
                label={t('fields.commissionedAt')}
              />
              <DateField
                control={form.control}
                name="warrantyUntil"
                label={t('fields.warrantyUntil')}
              />
              <TextField
                control={form.control}
                name="purchaseContractNo"
                label={t('fields.purchaseContractNo')}
              />
              <TextField control={form.control} name="decisionNo" label={t('fields.decisionNo')} />
              <TextField
                control={form.control}
                name="circulationNo"
                label={t('fields.circulationNo')}
              />
              <SelectField
                control={form.control}
                name="riskClass"
                label={t('fields.riskClass')}
                placeholder={t('riskClass.unset')}
                emptyLabel={t('riskClass.unset')}
                options={(['A', 'B', 'C', 'D'] as const).map((value) => ({
                  value,
                  label: t(`riskClass.${value}`),
                }))}
              />
              <SwitchField
                control={form.control}
                name="inspectionRequired"
                label={t('fields.inspectionRequired')}
                description={t('fields.inspectionRequiredHint')}
              />
              <NumberField
                control={form.control}
                name="usefulLifeYears"
                label={t('fields.usefulLifeYears')}
                description={t('fields.usefulLifeYearsHint')}
              />
              <MoneyField
                control={form.control}
                name="accumulatedDepreciation"
                label={t('fields.accumulatedDepreciation')}
              />
            </div>
          </SectionCard>
          <SectionCard title={t('sections.specs')}>
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {/* Thông số có đơn vị ghi ngay trong gợi ý: người nhập biết điền
                  220 V hay 220, 50 kg hay 50 (bảng lỗi 2026-10-07, mục #15). */}
              <TextField
                control={form.control}
                name="specs.voltage"
                label={t('fields.voltage')}
                description="Ví dụ: 220 V / 50 Hz"
              />
              <TextField
                control={form.control}
                name="specs.power"
                label={t('fields.power')}
                description="Ví dụ: 1500 W"
              />
              <TextField
                control={form.control}
                name="specs.dimensions"
                label={t('fields.dimensions')}
                description="Dài × rộng × cao (mm)"
              />
              <TextField
                control={form.control}
                name="specs.weight"
                label={t('fields.weight')}
                description="Ví dụ: 75 kg"
              />
              <TextField
                control={form.control}
                name="specs.env.temp"
                label={t('fields.envTemp')}
                description="Ví dụ: 18–26 °C"
              />
              <TextField
                control={form.control}
                name="specs.env.humidity"
                label={t('fields.envHumidity')}
                description="Ví dụ: 40–70 %"
              />
              <TextField control={form.control} name="specs.env.ups" label={t('fields.envUps')} />
              <TextField
                control={form.control}
                name="specs.env.water"
                label={t('fields.envWater')}
              />
              <TextField control={form.control} name="specs.env.gas" label={t('fields.envGas')} />
            </div>
          </SectionCard>
          {editing && (
            <SectionCard title={t('sections.photo')}>
              <div>
                <AttachmentsPanel
                  entityType="equipment"
                  entityId={id}
                  kinds={[{ value: 'photo', label: t('sections.photoKind') }]}
                />
              </div>
            </SectionCard>
          )}
          <FormFooter onCancel={() => navigate(-1)} submitting={form.formState.isSubmitting} />
        </form>
      </Form>
      <RoomFormDialog
        open={roomDialog}
        onOpenChange={setRoomDialog}
        departmentId={departmentId ?? null}
        departmentName={company?.department?.name}
        onCreated={(room) =>
          form.setValue('roomId', room.id, { shouldDirty: true, shouldValidate: true })
        }
      />
    </>
  )
}
