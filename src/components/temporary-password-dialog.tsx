import { useState } from 'react'
import { Button } from 'antd'
import { toast } from '@/lib/toast'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog'

/** Hiện mật khẩu tạm một lần (sau khi tạo người dùng / đặt lại mật khẩu). */
export function TemporaryPasswordDialog({
  password,
  onClose,
}: {
  password: string | null
  onClose: () => void
}) {
  const [copied, setCopied] = useState(false)
  return (
    <Dialog
      open={!!password}
      onOpenChange={(open) => {
        if (!open) {
          setCopied(false)
          onClose()
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Mật khẩu tạm</DialogTitle>
          <DialogDescription>
            Chỉ hiển thị một lần. Lưu lại và chuyển riêng cho người dùng.
          </DialogDescription>
        </DialogHeader>
        <code className="bg-muted border-divider rounded-md border p-3 font-mono text-base break-all select-all">
          {password}
        </code>
        <Button
          type="primary"
          block
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(password ?? '')
              setCopied(true)
            } catch {
              toast.error('Không sao chép được. Hãy chọn và sao chép mật khẩu.')
            }
          }}
        >
          {copied ? 'Đã sao chép' : 'Sao chép'}
        </Button>
        <Button
          block
          onClick={() => {
            setCopied(false)
            onClose()
          }}
        >
          Đã lưu, đóng
        </Button>
      </DialogContent>
    </Dialog>
  )
}
