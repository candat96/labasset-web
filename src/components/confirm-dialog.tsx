import { useCallback, useEffect, useRef, useState } from 'react'
import { Input } from 'antd'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from '@/components/ui/alert-dialog'

interface ConfirmOptions {
  title: string
  description?: string
  requireReason?: boolean
  destructive?: boolean
  confirmLabel?: string
}

/**
 * Xác nhận dạng promise: `const ok = await confirm({...})` → chuỗi lý do (rỗng nếu không bắt buộc)
 * khi đồng ý, `false` khi huỷ. Trang đặt `{dialog}` vào JSX. Giao diện: hộp confirm antd.
 */
export function useConfirm() {
  const [options, setOptions] = useState<ConfirmOptions | null>(null)
  const [reason, setReason] = useState('')
  const resolver = useRef<((result: string | false) => void) | null>(null)
  const finish = useCallback((result: string | false) => {
    resolver.current?.(result)
    resolver.current = null
    setOptions(null)
    setReason('')
  }, [])
  useEffect(
    () => () => {
      resolver.current?.(false)
    },
    [],
  )
  // Giữ nội dung lần hỏi gần nhất để chữ không biến mất trong lúc hộp đang mờ dần khi đóng
  const [lastOptions, setLastOptions] = useState<ConfirmOptions | null>(null)
  const shown = options ?? lastOptions
  const confirm = useCallback((next: ConfirmOptions) => {
    resolver.current?.(false)
    setReason('')
    setOptions(next)
    setLastOptions(next)
    return new Promise<string | false>((resolve) => {
      resolver.current = resolve
    })
  }, [])
  const dialog = (
    <AlertDialog
      open={!!options}
      onOpenChange={(open) => {
        if (!open) finish(false)
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{shown?.title}</AlertDialogTitle>
          <AlertDialogDescription>
            {shown?.description ?? 'Vui lòng xác nhận thao tác.'}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {shown?.requireReason && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="confirm-reason" className="text-sm font-semibold">
              Lý do (bắt buộc)
            </label>
            <Input.TextArea
              id="confirm-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
            />
          </div>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel onClick={() => finish(false)}>Huỷ</AlertDialogCancel>
          <AlertDialogAction
            danger={shown?.destructive}
            disabled={shown?.requireReason && !reason.trim()}
            onClick={() => finish(reason.trim())}
          >
            {shown?.confirmLabel ?? 'Xác nhận'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
  return { confirm, dialog }
}
