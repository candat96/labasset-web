import { useEffect } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useFieldArray, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from '@/lib/toast'
import { Plus, Trash2 } from 'lucide-react'
import { PageHeader } from '@/components/page/PageHeader'
import { SectionCard } from '@/components/page/SectionCard'
import { Button } from '@/components/ui/button'
import { Form } from '@/components/ui/form'
import { TextField, SelectField } from '@/components/form/fields'
import { DateField } from '@/components/form/date-field'
import { QtyField } from '@/components/form/qty-field'
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { Textarea } from '@/components/ui/textarea'
import { AsyncSelect } from '@/components/form/async-select'
import { applyServerErrors, messageFor } from '@/api/errors'
import { apiBody } from '@/api/client'
import { departmentOptions, equipmentOptions, supplyOptions } from '@/api/references'
import { useCan } from '@/app/guards/useCan'
import { STAFF } from '@/routes/roles'
import { decimalString } from '@/lib/validation/decimal'
import { createRequest, getRequest, submitRequest, updateRequest } from '../api'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import type { components } from '@/api/schema'

const schema = z
  .object({
    type: z.enum(['supply', 'repair']),
    departmentId: z.string().nullable(),
    equipmentId: z.string().nullable(),
    priority: z.enum(['normal', 'urgent']),
    reason: z.string(),
    neededBy: z.string(),
    items: z.array(
      z
        .object({
          supplyId: z.string(),
          // Cho phép 0 ở dòng chưa chọn vật tư; ràng buộc > 0 kiểm ở superRefine dưới.
          qtyRequested: decimalString({ maxScale: 3, min: '0' }),
          note: z.string(),
        })
        .superRefine((item, ctx) => {
          if (item.supplyId && !(Number(item.qtyRequested) > 0)) {
            ctx.addIssue({ code: 'custom', path: ['qtyRequested'], message: 'Bắt buộc' })
          }
        }),
    ),
  })
  .superRefine((value, ctx) => {
    if (value.type === 'repair') {
      if (!value.equipmentId)
        ctx.addIssue({ code: 'custom', path: ['equipmentId'], message: 'Bắt buộc' })
      if (!value.reason.trim())
        ctx.addIssue({ code: 'custom', path: ['reason'], message: 'Bắt buộc' })
    }
    if (value.type === 'supply' && !value.items.some((item) => item.supplyId)) {
      ctx.addIssue({ code: 'custom', path: ['items'], message: 'Cần ít nhất một vật tư' })
    }
  })
type FormValues = z.infer<typeof schema>

export function Component() {
  const { t } = useTranslation('requests')
  const { t: tc } = useTranslation()

  const canPickDept = useCan(STAFF)
  const navigate = useNavigate()
  const { id = '' } = useParams()
  const editing = !!id
  const qc = useQueryClient()
  const detail = useQuery({
    queryKey: ['requests', id],
    queryFn: () => getRequest(id),
    enabled: editing,
  })
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      type: 'supply',
      departmentId: null,
      equipmentId: null,
      priority: 'normal',
      reason: '',
      neededBy: '',
      items: [{ supplyId: '', qtyRequested: '0', note: '' }],
    },
  })
  const items = useFieldArray({ control: form.control, name: 'items' })
  /**
   * Đổi loại phiếu là bắt đầu một phiếu khác, nên xoá các ô chỉ thuộc loại cũ.
   * Giữ lại thì nội dung tab vật tư chảy sang tab sửa chữa và người dùng thấy
   * hai phiếu giống nhau (bảng lỗi 2026-10-07, mục #14). Khoa, mức độ và hạn
   * là thông tin chung nên giữ.
   */
  const switchType = (next: 'supply' | 'repair') => {
    if (form.getValues('type') === next) return
    form.setValue('type', next)
    form.setValue('reason', '')
    form.setValue('equipmentId', null)
    form.setValue('items', next === 'supply' ? [{ supplyId: '', qtyRequested: '0', note: '' }] : [])
    form.clearErrors()
  }
  useEffect(() => {
    if (!detail.data) return
    form.reset({
      type: detail.data.type,
      departmentId: detail.data.departmentId,
      equipmentId: detail.data.equipmentId,
      priority: detail.data.priority,
      reason: detail.data.reason ?? '',
      neededBy: detail.data.neededBy ?? '',
      items: detail.data.items.map((item) => ({
        supplyId: item.supplyId,
        qtyRequested: item.qtyRequested,
        note: item.note ?? '',
      })),
    })
  }, [detail.data, form])
  const type = form.watch('type')
  const save = async (values: FormValues, send: boolean) => {
    try {
      const body = apiBody<components['schemas']['CreateRequestDto']>({
        type: values.type,
        departmentId: canPickDept ? (values.departmentId ?? undefined) : undefined,
        equipmentId: values.equipmentId ?? undefined,
        priority: values.priority,
        reason: values.reason || undefined,
        neededBy: values.neededBy || undefined,
        items:
          values.type === 'supply'
            ? values.items
                .filter((item) => item.supplyId)
                .map((item) => ({
                  supplyId: item.supplyId,
                  qtyRequested: item.qtyRequested,
                  note: item.note || undefined,
                }))
            : undefined,
      })
      // TODO(api): swagger hiện bị trùng tên `UpdateRequestDto` (requests ↔ demand)
      // nên type này sai — endpoint thật PATCH /v1/requests/:id vẫn nhận body đầy đủ.
      const saved = editing
        ? await updateRequest(id, body as unknown as components['schemas']['UpdateRequestDto'])
        : await createRequest(body)
      if (send) await submitRequest(editing ? id : saved.id)
      toast.success(send ? t('submitted') : t('draftSaved'))
      void qc.invalidateQueries({ queryKey: ['requests'] })
      navigate(`/requests/${editing ? id : saved.id}`)
    } catch (error) {
      if (!applyServerErrors(form, error)) toast.error(messageFor(error))
    }
  }
  return (
    <>
      <PageHeader
        eyebrow={t('title')}
        title={editing ? t('editTitle') : t('createTitle')}
        description={t('formHint')}
      />
      <Form {...form}>
        <form className="space-y-5" noValidate>
          <SectionCard title={t('info')}>
            <div
              className={cn(
                'grid gap-4 md:grid-cols-2',
                canPickDept ? 'xl:grid-cols-4' : 'xl:grid-cols-3',
              )}
            >
              <div className="col-span-full grid grid-cols-2 gap-3 md:max-w-md">
                <Button
                  type="button"
                  variant={type === 'supply' ? 'default' : 'outline'}
                  onClick={() => switchType('supply')}
                >
                  {t('typeSupply')}
                </Button>
                <Button
                  type="button"
                  variant={type === 'repair' ? 'default' : 'outline'}
                  onClick={() => switchType('repair')}
                >
                  {t('typeRepair')}
                </Button>
              </div>
              {canPickDept && (
                <FormField
                  control={form.control}
                  name="departmentId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel required>{t('department')}</FormLabel>
                      <AsyncSelect
                        label={t('department')}
                        showLabel={false}
                        queryKey="departments"
                        loadOptions={departmentOptions}
                        value={field.value}
                        onChange={field.onChange}
                        clearable
                      />
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
              <FormField
                control={form.control}
                name="equipmentId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel required={type === 'repair'}>{t('equipment')}</FormLabel>
                    <AsyncSelect
                      label={t('equipment')}
                      showLabel={false}
                      queryKey="equipment"
                      loadOptions={equipmentOptions}
                      value={field.value}
                      onChange={field.onChange}
                      clearable
                    />
                    <FormMessage />
                  </FormItem>
                )}
              />
              <SelectField
                control={form.control}
                name="priority"
                label={t('level')}
                required
                options={[
                  { value: 'normal', label: t('normal') },
                  { value: 'urgent', label: t('urgent') },
                ]}
              />
              <DateField control={form.control} name="neededBy" label={t('deadline')} />
              <FormField
                control={form.control}
                name="reason"
                render={({ field }) => (
                  <FormItem className="col-span-full">
                    <FormLabel required={type === 'repair'}>{t('reason')}</FormLabel>
                    <FormControl>
                      <Textarea {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </SectionCard>
          {type === 'supply' && (
            <SectionCard
              title={t('items')}
              description={t('lineCount', { n: items.fields.length })}
              actions={
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => items.append({ supplyId: '', qtyRequested: '0', note: '' })}
                >
                  <Plus className="size-4" />
                  {t('addLine')}
                </Button>
              }
              bodyClassName="space-y-3"
            >
              {items.fields.map((field, index) => (
                <div
                  key={field.id}
                  className="border-divider grid gap-3 rounded-md border p-4 md:grid-cols-3"
                >
                  <FormField
                    control={form.control}
                    name={`items.${index}.supplyId`}
                    render={({ field: f }) => (
                      <FormItem>
                        <FormLabel required>{t('supply')}</FormLabel>
                        <AsyncSelect
                          label={t('supply')}
                          showLabel={false}
                          queryKey="supplies"
                          loadOptions={supplyOptions}
                          value={f.value || null}
                          onChange={(v) => f.onChange(typeof v === 'string' ? v : '')}
                        />
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <QtyField
                    control={form.control}
                    name={`items.${index}.qtyRequested`}
                    label={t('quantity')}
                    placeholder={t('qtyPlaceholder')}
                    required
                  />
                  <TextField
                    control={form.control}
                    name={`items.${index}.note`}
                    label={t('notes')}
                  />
                  <div className="md:col-span-3 flex justify-end">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="text-destructive"
                      aria-label={`${t('removeLine')} ${index + 1}`}
                      onClick={() => items.remove(index)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>
              ))}
              {items.fields.length === 0 && (
                <p className="text-muted-foreground text-[13px]">{t('noLines')}</p>
              )}
            </SectionCard>
          )}
          <div className="bg-background/90 border-divider sticky bottom-0 z-10 -mx-1 mt-6 flex items-center justify-end gap-2 border-t px-1 py-3 backdrop-blur">
            <Button type="button" variant="outline" onClick={() => navigate(-1)}>
              {tc('actions.cancel')}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={form.handleSubmit((v) => save(v, false))}
            >
              {t('saveDraft')}
            </Button>
            <Button type="button" onClick={form.handleSubmit((v) => save(v, true))}>
              {t('saveAndSubmit')}
            </Button>
          </div>
        </form>
      </Form>
    </>
  )
}
