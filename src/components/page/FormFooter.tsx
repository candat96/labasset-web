import type { ReactNode } from 'react'
import { Flex } from 'antd'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

/**
 * Thanh nút dính đáy cho trang form: Huỷ (nút viền) + Lưu (nút chính antd, có spinner khi đang lưu)
 * căn phải, nền thẻ + viền trên. `extra` đặt bên trái (ví dụ nút "Lưu nháp").
 */
export function FormFooter({
  onCancel,
  submitting = false,
  saveLabel,
  cancelLabel,
  extra,
  className,
}: {
  onCancel: () => void
  submitting?: boolean
  saveLabel?: ReactNode
  cancelLabel?: ReactNode
  extra?: ReactNode
  className?: string
}) {
  const { t } = useTranslation()
  return (
    <div
      className={cn(
        'bg-card border-divider sticky bottom-0 z-10 -mx-1 mt-6 flex items-center justify-between gap-3 border-t px-1 py-3',
        className,
      )}
    >
      <Flex align="center" gap={8}>
        {extra}
      </Flex>
      {/* ml-auto: antd Flex rỗng (không có `extra`) không render → nhóm nút vẫn căn phải. */}
      <Flex align="center" gap={8} className="ml-auto">
        <Button type="button" variant="outline" onClick={onCancel}>
          {cancelLabel ?? t('actions.cancel')}
        </Button>
        <Button type="submit" disabled={submitting} loading={submitting}>
          {saveLabel ?? t('actions.save')}
        </Button>
      </Flex>
    </div>
  )
}
