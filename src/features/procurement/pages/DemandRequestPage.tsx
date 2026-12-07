import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import Big from 'big.js'
import { toast } from '@/lib/toast'
import {
  CalendarClock,
  CalendarRange,
  Coins,
  Download,
  Link2,
  Plus,
  Recycle,
  Save,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react'
import { PageHeader, PageMeta } from '@/components/page/PageHeader'
import { SectionCard } from '@/components/page/SectionCard'
import { DocumentSigningCard } from '@/features/signing/components/SignedDocumentsPanel'
import { DOC_DEFAULT_SLOTS } from '@/features/signing/api'
import { DetailSkeleton } from '@/components/page/DetailSkeleton'
import { ErrorState } from '@/components/page/ErrorState'
import { StatusBadge } from '@/components/status-badge'
import { ActionMenu } from '@/components/page/ActionMenu'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { FormDialog } from '@/components/form/FormDialog'
import { AsyncSelect } from '@/components/form/async-select'
import { useConfirm } from '@/components/confirm-dialog'
import { messageFor } from '@/api/errors'
import { formatVnd } from '@/lib/format/money'
import { formatDate } from '@/lib/format/date'
import {
  demandItemTypeLabels,
  demandPeriodKindLabels,
  demandPriorityLabels,
  enumLabel,
} from '@/lib/enum-labels'
import { demandPeriodStatusMap, demandRequestStatusMap } from '@/lib/status-maps'
import { useCan } from '@/app/guards/useCan'
import { ADM, HEADS, STAFF } from '@/routes/roles'
import { supplyOptions, equipmentOptions } from '@/api/references'
import { useAuthStore } from '@/stores/auth.store'
import { trimDecimal } from '@/lib/format/number'
import * as api from '../api'
import type { DemandItemType, DemandLine, DemandPeriod, DemandRequest } from '../paths'
import { useTranslation } from 'react-i18next'

type LinePatch = Parameters<typeof api.updateDemandLine>[1]

/** Chia đều tổng vào `n` khoảng; phần dư dồn khoảng cuối (chuỗi Decimal). */
export function splitEvenly(total: string, n: number): string[] {
  try {
    const big = new Big(String(total || '0'))
    if (big.lte(0) || n <= 0) return Array.from({ length: n }, () => '0')
    const base = big.div(n).round(3, Big.roundDown)
    const rest = big.minus(base.mul(n))
    const cells = Array.from({ length: n }, () => base.toString())
    if (rest.gt(0)) cells[n - 1] = base.plus(rest).toString()
    return cells
  } catch {
    return Array.from({ length: n }, () => '0')
  }
}

/** Σ chuỗi Decimal bằng Big.js — không dùng parseFloat (sai số). */
export function sumQty(cells: string[]): string {
  try {
    return cells.reduce((s, c) => s.plus(new Big(String(c || '0'))), new Big(0)).toFixed()
  } catch {
    return '0'
  }
}

/** Giữ tên cũ cho các chỗ đang import; luật cắt số 0 nằm ở `lib/format/number`. */
export const trimZeroTail = trimDecimal

/** Ô số lượng theo bucket — commit khi blur/Enter, ô trống → 0. */
function BucketCell({
  value,
  disabled,
  onCommit,
  ariaLabel,
  wide,
}: {
  value: string
  disabled?: boolean
  onCommit: (value: string) => void
  ariaLabel: string
  wide?: boolean
}) {
  const [draft, setDraft] = useState<string | null>(null)
  const shown = draft ?? (value === '0' ? '' : trimZeroTail(value))
  return (
    <Input
      aria-label={ariaLabel}
      className={
        wide
          ? 'h-9 w-28 text-right tabular-nums'
          : 'h-7 w-11 px-1 text-center text-[12px] tabular-nums'
      }
      inputMode="decimal"
      value={shown}
      disabled={disabled}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        const next = (draft ?? '').trim()
        setDraft(null)
        onCommit(next === '' ? '0' : next)
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
      }}
    />
  )
}

function TypeSelect({
  value,
  disabled,
  onChange,
}: {
  value: DemandItemType
  disabled?: boolean
  onChange: (value: DemandItemType) => void
}) {
  const { t } = useTranslation('procurement')
  return (
    <Select value={value} disabled={disabled} onValueChange={(v) => onChange(v as DemandItemType)}>
      <SelectTrigger aria-label={t('itemType')} className="w-40">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {Object.entries(demandItemTypeLabels).map(([key, label]) => (
          <SelectItem key={key} value={key}>
            {label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

/** Giá trị bốn ô đánh giá công nghệ (chuỗi hiển thị) — C4/IMM-02. */
interface EquipmentPlanValue {
  techScore: string
  replacesEquipmentId: string | null
  expectedLifeYears: string
  lifecycleCostEst: string
}

/** Chuỗi nhập → payload API; ô trống = bỏ khai (null), không đoán giá trị. */
function equipmentPlanPatch(value: EquipmentPlanValue) {
  const numberOrNull = (raw: string) => (raw.trim() === '' ? null : Number(raw))
  return {
    techScore: numberOrNull(value.techScore),
    replacesEquipmentId: value.replacesEquipmentId,
    expectedLifeYears: numberOrNull(value.expectedLifeYears),
    lifecycleCostEst: value.lifecycleCostEst.trim() === '' ? null : value.lifecycleCostEst.trim(),
  }
}

/** Bốn ô chỉ hiện với hạng mục thiết bị: điểm công nghệ, máy bị thay thế, vòng đời, chi phí. */
function EquipmentPlanFields({
  prefix,
  disabled,
  value,
  onChange,
}: {
  prefix: string
  disabled?: boolean
  value: EquipmentPlanValue
  onChange: (next: Partial<EquipmentPlanValue>) => void
}) {
  const { t } = useTranslation('procurement')
  return (
    <div className="w-56 space-y-1 rounded-md border border-border bg-card p-2">
      <p className="text-subtle flex items-center gap-1 text-[11px] font-medium">
        <Recycle className="size-3" />
        {t('replacementPlan', { defaultValue: 'Kế hoạch thay thế' })}
      </p>
      <Input
        aria-label={`${prefix} điểm công nghệ`}
        type="number"
        min={0}
        max={10}
        step={0.01}
        className="w-full"
        placeholder={t('techScore', { defaultValue: 'Điểm công nghệ (0–10)' })}
        value={value.techScore}
        disabled={disabled}
        onChange={(e) => onChange({ techScore: e.target.value })}
      />
      <AsyncSelect
        label={t('replacesEquipment', { defaultValue: 'Máy bị thay thế' })}
        queryKey="equipment"
        loadOptions={equipmentOptions}
        value={value.replacesEquipmentId}
        showLabel={false}
        clearable
        disabled={disabled}
        onChange={(v) => onChange({ replacesEquipmentId: typeof v === 'string' ? v : null })}
      />
      <Input
        aria-label={`${prefix} vòng đời`}
        type="number"
        min={1}
        max={50}
        className="w-full"
        placeholder={t('expectedLifeYears', { defaultValue: 'Vòng đời dự kiến (năm)' })}
        value={value.expectedLifeYears}
        disabled={disabled}
        onChange={(e) => onChange({ expectedLifeYears: e.target.value })}
      />
      <Input
        aria-label={`${prefix} chi phí vòng đời`}
        className="w-full"
        inputMode="numeric"
        placeholder={t('lifecycleCostEst', { defaultValue: 'Chi phí vòng đời ước tính' })}
        value={value.lifecycleCostEst}
        disabled={disabled}
        onChange={(e) => onChange({ lifecycleCostEst: e.target.value })}
      />
    </div>
  )
}

/** Chip "Gợi ý: 1.200 (tiêu hao 12T 1.100 · tồn 150 · còn 41 ngày)" — bấm để áp. */
function SuggestChip({ line, onClick }: { line: DemandLine; onClick: () => void }) {
  const { t } = useTranslation('procurement')
  const s = line.suggestion
  if (!s) return null
  const parts: string[] = []
  if (s.basis)
    parts.push(enumLabel({ consumption: 'tiêu hao', min_stock: 'tồn tối thiểu' }, s.basis))
  if (s.consumption12m != null) parts.push(`12T ${s.consumption12m}`)
  if (s.onHand != null) parts.push(`tồn ${s.onHand}`)
  if (s.runwayDays != null) parts.push(`còn ${s.runwayDays} ngày`)
  return (
    <button
      type="button"
      onClick={onClick}
      className="ring-primary/20 bg-primary/5 hover:bg-primary/10 max-w-56 truncate rounded-full px-2 py-0.5 text-left text-[12px] text-primary ring-1"
      title={`${t('suggestedQtyHint', { defaultValue: 'Gợi ý' })}: ${line.suggestedQty} (${parts.join(' · ')})`}
    >
      <Sparkles className="mr-1 inline size-3 align-[-1px]" />
      {line.suggestedQty}
      <span className="text-subtle ml-1">({parts.join(' · ')})</span>
    </button>
  )
}

function LineRow({
  line,
  buckets,
  editable,
  staffEditable,
  periodKind,
  departmentId,
  onDataChanged,
  onStage,
}: {
  line: DemandLine
  buckets: number
  editable: boolean
  staffEditable: boolean
  periodKind: 'annual' | 'quarterly' | 'adhoc'
  departmentId: string
  onDataChanged: () => void
  onStage: (lineId: string, body: LinePatch) => void
}) {
  const { t } = useTranslation('procurement')
  const qc = useQueryClient()
  const [itemType, setItemType] = useState<DemandItemType>(line.itemType)
  const [supplyId, setSupplyId] = useState<string | null>(line.supplyId ?? null)
  const [itemName, setItemName] = useState(line.itemName)
  const [spec, setSpec] = useState(line.spec ?? '')
  const [reason, setReason] = useState(line.reason ?? '')
  const [priority, setPriority] = useState(line.priority)
  const [unitPriceEst, setUnitPriceEst] = useState(trimZeroTail(line.unitPriceEst))
  const [plan, setPlan] = useState<EquipmentPlanValue>({
    techScore: line.techScore ? trimZeroTail(line.techScore) : '',
    replacesEquipmentId: line.replacesEquipmentId ?? null,
    expectedLifeYears: line.expectedLifeYears != null ? String(line.expectedLifeYears) : '',
    lifecycleCostEst: line.lifecycleCostEst ? trimZeroTail(line.lifecycleCostEst) : '',
  })
  const zeros = useMemo(() => Array.from({ length: buckets }, () => '0'), [buckets])
  const [qty, setQty] = useState<string[]>(
    line.qtyByBucket.length === buckets ? line.qtyByBucket : zeros,
  )

  const qtySum = sumQty(qty)
  const amount = useMemo(() => {
    try {
      return new Big(unitPriceEst || '0').mul(new Big(qtySum || '0')).toFixed()
    } catch {
      return '0'
    }
  }, [unitPriceEst, qtySum])

  const invalidate = () => void qc.invalidateQueries({ queryKey: ['demand-request'] })

  /* Không gọi API từng ô — gom thay đổi, cha lưu một lần khi bấm "Lưu". */
  const patch = async (body: LinePatch) => {
    onStage(line.id, body)
  }

  /* Khi chọn vật tư: tự điền đơn giá ước (lastUnitPrice) + áp gợi ý số lượng. */
  const chooseSupply = async (id: string | null) => {
    setSupplyId(id)
    if (!id) return
    try {
      const res = await api.suggestDemandLine({
        supplyId: id,
        periodKind,
        departmentId,
      })
      const suggestion = res.suggestion as DemandLine['suggestion'] | undefined
      if (suggestion?.lastUnitPrice) setUnitPriceEst(suggestion.lastUnitPrice)
      if (res.suggestedQty != null && res.suggestedQty !== '0') {
        const cells = splitEvenly(res.suggestedQty, buckets)
        setQty(cells)
        onStage(line.id, {
          supplyId: id,
          qtyByBucket: cells,
          ...(suggestion?.lastUnitPrice ? { unitPriceEst: suggestion.lastUnitPrice } : {}),
        })
      } else {
        onStage(line.id, { supplyId: id })
      }
    } catch {
      /* gợi ý lỗi không chặn việc chọn vật tư */
      onStage(line.id, { supplyId: id })
    }
  }

  const remove = async () => {
    try {
      await api.deleteDemandLine(line.id)
      toast.success(t('updated'))
      invalidate()
      onDataChanged()
    } catch (error) {
      toast.error(messageFor(error))
    }
  }

  return (
    <TableRow>
      <TableCell className="sticky left-0 bg-card">
        {editable ? (
          <div className="min-w-56 space-y-1">
            <TypeSelect
              value={itemType}
              onChange={(v) => {
                setItemType(v)
                void patch({ itemType: v })
              }}
            />
            {itemType === 'supply' || itemType === 'component' ? (
              <div className="min-w-56">
                <AsyncSelect
                  label={t('itemName')}
                  queryKey="supplies"
                  loadOptions={supplyOptions}
                  value={supplyId}
                  showLabel={false}
                  onChange={(v) => void chooseSupply(typeof v === 'string' ? v : null)}
                />
              </div>
            ) : (
              <div className="space-y-1">
                <Input
                  aria-label={`${line.itemName || 'dòng'} tên`}
                  className="w-56"
                  value={itemName}
                  placeholder={t('itemNamePlaceholder')}
                  onChange={(e) => setItemName(e.target.value)}
                  onBlur={() => itemName !== line.itemName && void patch({ itemName })}
                />
                <Input
                  aria-label={`${line.itemName || 'dòng'} thông số`}
                  className="w-56"
                  value={spec}
                  placeholder={t('spec')}
                  onChange={(e) => setSpec(e.target.value)}
                  onBlur={() => spec !== (line.spec ?? '') && void patch({ spec })}
                />
              </div>
            )}
            {itemType === 'equipment' && (
              <EquipmentPlanFields
                prefix={line.itemName || 'dòng'}
                disabled={!editable}
                value={plan}
                onChange={(next) => {
                  const merged = { ...plan, ...next }
                  setPlan(merged)
                  void patch(equipmentPlanPatch(merged))
                }}
              />
            )}
          </div>
        ) : (
          <div>
            {line.itemName}
            {line.spec && <p className="text-subtle text-[12px]">{line.spec}</p>}
          </div>
        )}
      </TableCell>
      <TableCell className="text-subtle text-[12.5px]">{line.unit ?? '—'}</TableCell>
      <TableCell className="text-right">
        <BucketCell
          ariaLabel={`${line.itemName || 'dòng'} số lượng`}
          value={qtySum}
          disabled={!editable}
          wide
          onCommit={(next) => {
            const cells = splitEvenly(next || '0', buckets)
            setQty(cells)
            void patch({ qtyByBucket: cells })
          }}
        />
      </TableCell>
      <TableCell className="text-right">
        <Input
          aria-label={`${line.itemName || 'dòng'} đơn giá ước`}
          className="w-28 text-right tabular-nums"
          inputMode="decimal"
          value={unitPriceEst}
          disabled={!editable}
          onChange={(e) => setUnitPriceEst(e.target.value)}
          onBlur={() => {
            if (unitPriceEst !== line.unitPriceEst) void patch({ unitPriceEst })
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
          }}
        />
      </TableCell>
      <TableCell className="text-right tabular-nums">{formatVnd(amount)}</TableCell>
      <TableCell>
        <Input
          aria-label={`${line.itemName || 'dòng'} lý do`}
          className="w-40"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          onBlur={() => reason !== (line.reason ?? '') && void patch({ reason })}
        />
      </TableCell>
      <TableCell>
        <Select
          value={priority}
          disabled={!editable}
          onValueChange={(v) => {
            const next = v as DemandLine['priority']
            setPriority(next)
            void patch({ priority: next })
          }}
        >
          <SelectTrigger aria-label={`${line.itemName || 'dòng'} ưu tiên`} className="w-28">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(demandPriorityLabels).map(([key, label]) => (
              <SelectItem key={key} value={key}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </TableCell>
      <TableCell>
        {line.suggestion && line.suggestedQty != null && (
          <SuggestChip
            line={line}
            onClick={() => {
              setQty(splitEvenly(String(line.suggestedQty), buckets))
              void patch({ qtyByBucket: splitEvenly(String(line.suggestedQty), buckets) })
            }}
          />
        )}
      </TableCell>
      {staffEditable && (
        <TableCell>
          <ApproveCells line={line} onCommitted={onDataChanged} />
        </TableCell>
      )}
      <TableCell>
        <Button size="icon-sm" variant="ghost" onClick={() => void remove()}>
          <Trash2 />
          <span className="sr-only">{t('deleteLineConfirm')}</span>
        </Button>
      </TableCell>
    </TableRow>
  )
}

/** VT/ADM chỉnh SL duyệt + ghi chú từng dòng khi phiếu submitted+ (T2: accept {lines}). */
function ApproveCells({ line, onCommitted }: { line: DemandLine; onCommitted: () => void }) {
  const { t } = useTranslation('procurement')
  const [qtyApproved, setQtyApproved] = useState(
    trimZeroTail(line.qtyApproved ?? line.qtyRequested),
  )
  const [note, setNote] = useState(line.approverNote ?? '')
  const commit = async (next: { qtyApproved?: string; approverNote?: string }) => {
    try {
      await api.acceptDemandRequest(line.requestId, [
        {
          id: line.id,
          qtyApproved: next.qtyApproved ?? line.qtyApproved ?? line.qtyRequested,
          ...(next.approverNote != null ? { approverNote: next.approverNote } : {}),
        },
      ])
      toast.success(t('updated'))
      onCommitted()
    } catch (error) {
      toast.error(messageFor(error))
    }
  }
  return (
    <div className="flex gap-1">
      <Input
        aria-label={`${line.itemName || 'dòng'} SL duyệt`}
        className="h-7 w-20 text-right text-[12px] tabular-nums"
        inputMode="decimal"
        value={qtyApproved}
        onChange={(e) => setQtyApproved(e.target.value)}
        onBlur={() =>
          qtyApproved !== (line.qtyApproved ?? line.qtyRequested) && commit({ qtyApproved })
        }
      />
      <Input
        aria-label={`${line.itemName || 'dòng'} ghi chú duyệt`}
        className="h-7 w-32 text-[12px]"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        onBlur={() => note !== (line.approverNote ?? '') && commit({ approverNote: note })}
      />
    </div>
  )
}

/** Dòng mới (chưa có trên backend): chỉ POST khi đã đủ dữ liệu hợp lệ. */
interface PendingLine {
  key: number
  itemType: DemandItemType
  supplyId: string | null
  itemName: string
  spec: string
  unitPriceEst: string
  reason: string
  priority: DemandLine['priority']
  qty: string[]
  techScore: string
  replacesEquipmentId: string | null
  expectedLifeYears: string
  lifecycleCostEst: string
}

function PendingLineRow({
  pending,
  requestId,
  buckets,
  onChange,
  onCreated,
  onDiscard,
}: {
  pending: PendingLine
  requestId: string
  buckets: number
  onChange: (next: PendingLine) => void
  onCreated: () => void
  onDiscard: () => void
}) {
  const { t } = useTranslation('procurement')
  const set = (patch: Partial<PendingLine>) => onChange({ ...pending, ...patch })
  const qtySum = sumQty(pending.qty)
  const amount = useMemo(() => {
    try {
      return new Big(pending.unitPriceEst || '0').mul(new Big(qtySum || '0')).toFixed()
    } catch {
      return '0'
    }
  }, [pending.unitPriceEst, qtySum])

  const create = async (body: Parameters<typeof api.addDemandLine>[1]) => {
    try {
      await api.addDemandLine(requestId, body)
      toast.success(t('added', { defaultValue: 'Đã thêm dòng' }))
      onCreated()
    } catch (error) {
      toast.error(messageFor(error))
    }
  }

  /* supply/component: chọn vật tư là đủ điều kiện → tạo dòng (backend tự điền tên/ĐVT). */
  const chooseSupply = (id: string | null) => {
    set({ supplyId: id })
    if (!id) return
    void create({
      itemType: pending.itemType,
      supplyId: id,
      qtyByBucket: pending.qty,
      unitPriceEst: pending.unitPriceEst || '0',
      ...(pending.reason.trim() ? { reason: pending.reason.trim() } : {}),
      priority: pending.priority,
    })
  }

  /* equipment/service: cần tên + thông số (spec) — tạo khi cả hai đã nhập. */
  const tryCreateManual = () => {
    if (pending.itemType === 'supply' || pending.itemType === 'component') return
    if (!pending.itemName.trim() || !pending.spec.trim()) return
    const plan = equipmentPlanPatch({
      techScore: pending.techScore,
      replacesEquipmentId: pending.replacesEquipmentId,
      expectedLifeYears: pending.expectedLifeYears,
      lifecycleCostEst: pending.lifecycleCostEst,
    })
    void create({
      itemType: pending.itemType,
      itemName: pending.itemName.trim(),
      spec: pending.spec.trim(),
      qtyByBucket: pending.qty,
      unitPriceEst: pending.unitPriceEst || '0',
      ...(pending.reason.trim() ? { reason: pending.reason.trim() } : {}),
      priority: pending.priority,
      ...(pending.itemType === 'equipment'
        ? {
            techScore: plan.techScore ?? undefined,
            replacesEquipmentId: plan.replacesEquipmentId ?? undefined,
            expectedLifeYears: plan.expectedLifeYears ?? undefined,
            lifecycleCostEst: plan.lifecycleCostEst ?? undefined,
          }
        : {}),
    })
  }

  return (
    <TableRow>
      <TableCell className="sticky left-0 bg-card">
        <div className="min-w-56 space-y-1">
          <TypeSelect
            value={pending.itemType}
            onChange={(v) => set({ itemType: v, supplyId: null })}
          />
          {pending.itemType === 'supply' || pending.itemType === 'component' ? (
            <AsyncSelect
              label={t('itemName')}
              queryKey="supplies"
              loadOptions={supplyOptions}
              value={pending.supplyId}
              showLabel={false}
              onChange={(v) => chooseSupply(typeof v === 'string' ? v : null)}
            />
          ) : (
            <div className="space-y-1">
              <Input
                aria-label={`${t('newLine', { defaultValue: 'dòng mới' })} tên`}
                className="w-56"
                value={pending.itemName}
                placeholder={t('itemNamePlaceholder')}
                onChange={(e) => set({ itemName: e.target.value })}
                onBlur={tryCreateManual}
              />
              <Input
                aria-label={`${t('newLine', { defaultValue: 'dòng mới' })} thông số`}
                className="w-56"
                value={pending.spec}
                placeholder={t('spec')}
                onChange={(e) => set({ spec: e.target.value })}
                onBlur={tryCreateManual}
              />
            </div>
          )}
          {pending.itemType === 'equipment' && (
            <EquipmentPlanFields
              prefix={t('newLine', { defaultValue: 'dòng mới' })}
              value={{
                techScore: pending.techScore,
                replacesEquipmentId: pending.replacesEquipmentId,
                expectedLifeYears: pending.expectedLifeYears,
                lifecycleCostEst: pending.lifecycleCostEst,
              }}
              onChange={(next) => set(next)}
            />
          )}
        </div>
      </TableCell>
      <TableCell className="text-subtle text-[12.5px]">—</TableCell>
      <TableCell className="text-right">
        <BucketCell
          ariaLabel={`${t('newLine', { defaultValue: 'dòng mới' })} số lượng`}
          value={qtySum}
          wide
          onCommit={(next) => set({ qty: splitEvenly(next || '0', buckets) })}
        />
      </TableCell>
      <TableCell className="text-right">
        <Input
          aria-label={`${t('newLine', { defaultValue: 'dòng mới' })} đơn giá ước`}
          className="w-28 text-right tabular-nums"
          inputMode="decimal"
          value={pending.unitPriceEst}
          onChange={(e) => set({ unitPriceEst: e.target.value })}
        />
      </TableCell>
      <TableCell className="text-right tabular-nums">{formatVnd(amount)}</TableCell>
      <TableCell>
        <Input
          aria-label={`${t('newLine', { defaultValue: 'dòng mới' })} lý do`}
          className="w-40"
          value={pending.reason}
          onChange={(e) => set({ reason: e.target.value })}
        />
      </TableCell>
      <TableCell>
        <Select
          value={pending.priority}
          onValueChange={(v) => set({ priority: v as DemandLine['priority'] })}
        >
          <SelectTrigger
            aria-label={`${t('newLine', { defaultValue: 'dòng mới' })} ưu tiên`}
            className="w-28"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(demandPriorityLabels).map(([key, label]) => (
              <SelectItem key={key} value={key}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </TableCell>
      <TableCell className="text-subtle text-[12px]">{t('pendingHint')}</TableCell>
      <TableCell>
        <Button size="icon-sm" variant="ghost" onClick={onDiscard}>
          <Trash2 />
          <span className="sr-only">{t('discardLine', { defaultValue: 'Bỏ dòng này' })}</span>
        </Button>
      </TableCell>
    </TableRow>
  )
}

function ImportExcelDialog({
  open,
  onOpenChange,
  requestId,
  onImported,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  requestId: string
  onImported: () => void
}) {
  const { t } = useTranslation('procurement')
  const [file, setFile] = useState<File | null>(null)
  const [errors, setErrors] = useState<{ row?: number; message?: string }[] | null>(null)
  const [imported, setImported] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  // FormDialog yêu cầu form — import chỉ có file input, không dùng RHF fields.
  const form = useForm()
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t('importExcel')}
      form={form}
      submitLabel={t('importExcel')}
      submitting={busy}
      onSubmit={async () => {
        if (!file) {
          setImported(null)
          setErrors(null)
          return
        }
        setBusy(true)
        try {
          const result = await api.importDemandLines(requestId, file)
          setImported(result.created)
          setErrors(result.errors ?? [])
          if ((result.errors ?? []).length === 0) {
            toast.success(t('importOk', { n: result.created }))
            onImported()
            onOpenChange(false)
          }
        } catch (error) {
          toast.error(messageFor(error))
        } finally {
          setBusy(false)
        }
      }}
    >
      <div className="space-y-3 sm:col-span-full">
        <input
          aria-label={t('importExcel')}
          type="file"
          accept=".xlsx"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => void api.downloadDemandTemplate()}
        >
          <Download /> {t('downloadTemplate')}
        </Button>
        {imported != null && errors && errors.length > 0 && (
          <div className="space-y-1">
            <p className="text-destructive text-[13px] font-medium">
              {t('importErr')}: {t('importOk', { n: imported })}
            </p>
            <table className="w-full text-[12.5px]">
              <thead>
                <tr className="text-left text-subtle">
                  <th className="pr-2">Dòng</th>
                  <th>Lỗi</th>
                </tr>
              </thead>
              <tbody>
                {errors.map((row, i) => (
                  <tr key={i} className="border-t">
                    <td className="pr-2 tabular-nums">{row.row ?? '—'}</td>
                    <td>{row.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </FormDialog>
  )
}

export function Component() {
  const { t } = useTranslation('procurement')
  const { id = '' } = useParams()
  const qc = useQueryClient()
  const isStaff = useCan(STAFF)
  const isHead = useCan(HEADS)
  const isAdm = useCan(ADM)
  const user = useAuthStore((s) => s.user)
  const { confirm, dialog } = useConfirm()
  const [importOpen, setImportOpen] = useState(false)
  const [drafts, setDrafts] = useState<Record<string, LinePatch>>({})
  const [saving, setSaving] = useState(false)
  useEffect(() => {
    const n = Object.keys(drafts).length
    if (!n) return
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault()
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [drafts])
  const [pendings, setPendings] = useState<PendingLine[]>([])

  const detail = useQuery({
    queryKey: ['demand-request', id],
    queryFn: () => api.getDemandRequest(id),
    enabled: !!id,
  })
  // Phiếu chi tiết (T2) chỉ kèm kỳ rút gọn (code/id/name/status) — cần buckets của kỳ
  // cho ô SL theo tháng nên fetch kỳ thật.
  const periodId = detail.data?.periodId
  const period = useQuery({
    queryKey: ['demand-period', periodId],
    queryFn: () => api.getPeriod(periodId!),
    enabled: !!periodId,
  })

  if (detail.isPending) return <DetailSkeleton label={t('loadingRequest')} />
  if (detail.error) return <ErrorState error={detail.error} onRetry={() => void detail.refetch()} />
  const row = detail.data as DemandRequest
  const per = period.data as DemandPeriod | undefined
  const buckets = per?.buckets ?? 12
  const lines = row.lines ?? []

  // Quản trị viện làm được việc của mọi vai trò, kể cả lập/gửi phiếu thay khoa.
  const ownDept = isAdm || (!!user?.departmentId && user.departmentId === row.departmentId)
  const canEditLines = ownDept && (row.status === 'draft' || row.status === 'returned')
  const canApproveLines = isStaff && ['submitted', 'dept_approved', 'accepted'].includes(row.status)
  const total = lines.reduce((sum, line) => sum.plus(new Big(line.amountEst || '0')), new Big(0))

  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: ['demand-request', id] })
    void qc.invalidateQueries({ queryKey: ['demand-my'] })
  }
  const dirtyCount = Object.keys(drafts).length
  const stage = (lineId: string, body: LinePatch) =>
    setDrafts((d) => ({ ...d, [lineId]: { ...d[lineId], ...body } }))
  /** Lưu mọi dòng đã sửa (một PATCH mỗi dòng, chạy song song). */
  const saveAll = async () => {
    if (!dirtyCount || saving) return
    setSaving(true)
    try {
      const results = await Promise.allSettled(
        Object.entries(drafts).map(([lineId, body]) => api.updateDemandLine(lineId, body)),
      )
      const failed = results.filter((r) => r.status === 'rejected')
      if (failed.length) {
        const first = failed[0] as PromiseRejectedResult
        toast.error(`${t('saveFailed', { defaultValue: 'Lưu lỗi' })}: ${messageFor(first.reason)}`)
        // giữ lại các dòng lỗi để sửa tiếp
        const keep: Record<string, LinePatch> = {}
        Object.entries(drafts).forEach(([lineId, body], i) => {
          if (results[i]?.status === 'rejected') keep[lineId] = body
        })
        setDrafts(keep)
      } else {
        setDrafts({})
        toast.success(t('saved', { defaultValue: 'Đã lưu' }))
      }
      invalidate()
    } finally {
      setSaving(false)
    }
  }
  const run = async (title: string, action: () => Promise<unknown>) => {
    if ((await confirm({ title })) === false) return
    try {
      if (dirtyCount) await saveAll()
      await action()
      toast.success(t('updated'))
      invalidate()
    } catch (error) {
      toast.error(messageFor(error))
    }
  }

  const addLine = () => {
    // Dòng mới là bản nháp cục bộ — chỉ POST lên backend khi chọn vật tư
    // (supply/component) hoặc nhập đủ tên + thông số (equipment/service),
    // vì API bắt buộc dữ liệu này (DEMAND_LINE_INVALID).
    setPendings((rows) => [
      ...rows,
      {
        key: Date.now() + rows.length,
        itemType: 'supply',
        supplyId: null,
        itemName: '',
        spec: '',
        unitPriceEst: '0',
        reason: '',
        priority: 'normal',
        qty: Array.from({ length: buckets }, () => '0'),
        techScore: '',
        replacesEquipmentId: null,
        expectedLifeYears: '',
        lifecycleCostEst: '',
      },
    ])
  }
  const suggestAll = async () => {
    try {
      await api.suggestAllLines(row.id)
      toast.success(t('suggestApplied'))
      invalidate()
    } catch (error) {
      toast.error(messageFor(error))
    }
  }

  const editableHeader = canEditLines
  const showStaffCells = canApproveLines

  return (
    <>
      {dialog}
      <PageHeader
        eyebrow={t('requestDetail')}
        title={row.department?.name ?? row.departmentId ?? '—'}
        badge={<StatusBadge value={row.status} map={demandRequestStatusMap} />}
        meta={
          <>
            {row.period && (
              <PageMeta icon={<Link2 size={14} />}>
                <Link
                  className="font-mono hover:underline"
                  to={`/procurement/demand/periods/${row.periodId}`}
                >
                  {row.period.code ?? '—'}
                </Link>
                {per?.name && <span className="ml-1.5">· {per.name}</span>}
              </PageMeta>
            )}
            {per && (
              <PageMeta icon={<CalendarRange size={14} />}>
                {enumLabel(demandPeriodKindLabels, per.kind)}{' '}
                {per.kind === 'quarterly' && per.quarter ? `Q${per.quarter}/` : ''}
                {per.year}
                <span className="ml-1.5">
                  <StatusBadge value={per.status} map={demandPeriodStatusMap} />
                </span>
              </PageMeta>
            )}
            {per?.submitDeadline && (
              <PageMeta icon={<CalendarClock size={14} />}>
                {t('deadline')}: {formatDate(per.submitDeadline)}
              </PageMeta>
            )}
            <PageMeta icon={<Coins size={14} />}>
              {t('totalMoney')}: {formatVnd(total.toFixed())}
            </PageMeta>
          </>
        }
        actions={
          <ActionMenu
            items={[
              canEditLines && {
                key: 'submit',
                label: t('submit'),
                variant: 'primary' as const,
                onClick: () => void run(t('submitConfirm'), () => api.submitDemandRequest(row.id)),
              },
              (isHead || isStaff) &&
                row.status === 'submitted' && {
                  key: 'deptApprove',
                  label: t('deptApprove'),
                  variant: 'primary' as const,
                  onClick: () =>
                    void run(t('deptApproveConfirm'), () => api.deptApproveDemandRequest(row.id)),
                },
              (isHead || isStaff) &&
                ['submitted', 'dept_approved'].includes(row.status) && {
                  key: 'return',
                  label: t('return'),
                  variant: 'destructive' as const,
                  onClick: async () => {
                    const reason = await confirm({
                      title: t('returnConfirm'),
                      requireReason: true,
                      destructive: true,
                    })
                    if (reason === false) return
                    try {
                      await api.returnDemandRequest(row.id, reason)
                      toast.success(t('updated'))
                      invalidate()
                    } catch (error) {
                      toast.error(messageFor(error))
                    }
                  },
                },
              isStaff &&
                row.status === 'dept_approved' && {
                  key: 'accept',
                  label: t('accept'),
                  variant: 'primary' as const,
                  onClick: () =>
                    void run(t('acceptConfirm'), () => api.acceptDemandRequest(row.id)),
                },
            ]}
          />
        }
      />
      <div className="space-y-5">
        {row.returnReason && (
          <Alert>
            <AlertTitle>{t('returnReason')}</AlertTitle>
            <AlertDescription>{row.returnReason}</AlertDescription>
          </Alert>
        )}
        {per?.notes && (
          <Alert>
            <AlertTitle>{t('periodNotes', { defaultValue: 'Ghi chú của kỳ' })}</AlertTitle>
            <AlertDescription className="whitespace-pre-line">{per.notes}</AlertDescription>
          </Alert>
        )}
        <SectionCard
          title={t('linesTab')}
          description={per?.name}
          flush
          footer={
            <div className="text-muted-foreground flex justify-end gap-3 text-sm">
              {t('totalMoney')}:
              <strong className="tabular-nums">{formatVnd(total.toFixed())}</strong>
            </div>
          }
          actions={
            canEditLines ? (
              <div className="flex flex-wrap items-center gap-2">
                {dirtyCount > 0 && (
                  <span className="text-warning text-[12.5px]">
                    {t('unsavedCount', {
                      n: dirtyCount,
                      defaultValue: '{{n}} dòng chưa lưu',
                    })}
                  </span>
                )}
                <Button
                  size="sm"
                  variant={dirtyCount ? 'default' : 'outline'}
                  disabled={!dirtyCount || saving}
                  onClick={() => void saveAll()}
                >
                  <Save /> {t('save', { defaultValue: 'Lưu' })}
                </Button>
                <Button size="sm" variant="outline" onClick={() => void addLine()}>
                  <Plus /> {t('addLine')}
                </Button>
                <Button size="sm" variant="outline" onClick={() => setImportOpen(true)}>
                  <Upload /> {t('importExcel')}
                </Button>
                <Button size="sm" variant="outline" onClick={() => void suggestAll()}>
                  <Sparkles /> {t('suggestAll')}
                </Button>
              </div>
            ) : undefined
          }
        >
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="sticky left-0 bg-card">
                    {t('itemType')} / {t('supplyName')}
                  </TableHead>
                  <TableHead>{t('unit')}</TableHead>
                  <TableHead className="text-right">{t('qty')}</TableHead>
                  <TableHead className="text-right">{t('unitPriceEst')}</TableHead>
                  <TableHead className="text-right">{t('amount')}</TableHead>
                  <TableHead>{t('reason')}</TableHead>
                  <TableHead>{t('priority')}</TableHead>
                  <TableHead>{t('suggest')}</TableHead>
                  {showStaffCells && (
                    <TableHead>
                      {t('qtyApproved')} / {t('approverNote')}
                    </TableHead>
                  )}
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {lines.map((line) => (
                  <LineRow
                    key={line.id}
                    line={line}
                    buckets={buckets}
                    editable={editableHeader}
                    staffEditable={showStaffCells}
                    periodKind={per?.kind ?? 'annual'}
                    departmentId={row.departmentId ?? ''}
                    onDataChanged={invalidate}
                    onStage={stage}
                  />
                ))}
                {pendings.map((pending) => (
                  <PendingLineRow
                    key={pending.key}
                    pending={pending}
                    requestId={row.id}
                    buckets={buckets}
                    onChange={(next) =>
                      setPendings((rows) => rows.map((p) => (p.key === next.key ? next : p)))
                    }
                    onCreated={() => {
                      setPendings((rows) => rows.filter((p) => p.key !== pending.key))
                      invalidate()
                    }}
                    onDiscard={() =>
                      setPendings((rows) => rows.filter((p) => p.key !== pending.key))
                    }
                  />
                ))}
                {lines.length === 0 && pendings.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={10}
                      className="text-muted-foreground py-8 text-center text-sm"
                    >
                      {t('noLines', { defaultValue: 'Chưa có dòng nào — bấm "Thêm dòng"' })}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </SectionCard>
        <DocumentSigningCard
          docType="demand.proposal"
          id={row.id}
          slots={DOC_DEFAULT_SLOTS['demand.proposal']}
        />
      </div>
      <ImportExcelDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        requestId={row.id}
        onImported={invalidate}
      />
    </>
  )
}
