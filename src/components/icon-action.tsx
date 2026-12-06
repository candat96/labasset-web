import type { ComponentProps, ReactNode } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

/** Tông nút: Sửa = nền brand nhạt, Xoá = nền đỏ nhạt (antd `variant="filled"`). */
const tones = {
  edit: 'secondary',
  delete: 'destructive-soft',
} as const

function IconAction({
  label,
  tone,
  icon,
  ...props
}: ComponentProps<typeof Button> & {
  label: string
  tone: keyof typeof tones
  icon: ReactNode
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button type="button" size="icon-sm" variant={tones[tone]} {...props} aria-label={label}>
          {icon}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

export function EditIconButton(props: ComponentProps<typeof Button>) {
  const { t } = useTranslation()
  return <IconAction label={t('actions.edit')} tone="edit" icon={<Pencil />} {...props} />
}

export function DeleteIconButton(props: ComponentProps<typeof Button>) {
  const { t } = useTranslation()
  return <IconAction label={t('actions.delete')} tone="delete" icon={<Trash2 />} {...props} />
}
