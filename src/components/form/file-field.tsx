import { useId, useRef, useState } from 'react'
import {
  CameraOutlined,
  FileImageOutlined,
  FileOutlined,
  FilePdfOutlined,
  InboxOutlined,
  PictureOutlined,
  VideoCameraOutlined,
} from '@ant-design/icons'
import { Button } from 'antd'
import { cn } from '@/lib/utils'
import { uploadFile } from '@/api/files'
import { messageFor } from '@/api/errors'
/** Tệp vừa chọn, giữ lại để hiện tên/dung lượng/định dạng sau khi tải xong. */
type PickedFile = { name: string; size: number; type: string }

/** Biểu tượng theo loại tệp: nhìn một cái biết ngay ảnh, video hay tài liệu. */
function iconFor(type: string) {
  if (type.startsWith('image/')) return FileImageOutlined
  if (type.startsWith('video/')) return VideoCameraOutlined
  if (type === 'application/pdf') return FilePdfOutlined
  return FileOutlined
}

/** Dung lượng đọc được: 1,2 MB thay vì 1258291. */
function humanSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB']
  let value = bytes / 1024
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit += 1
  }
  return `${value.toFixed(1).replace('.', ',')} ${units[unit]}`
}

export function FileField({
  label,
  value,
  onChange,
  accept,
  disabled,
  capture,
  compact = false,
  hideLabel = false,
  className,
}: {
  label: string
  value: string | null
  onChange: (id: string | null) => void
  accept?: string
  disabled?: boolean
  capture?: 'environment' | 'user'
  compact?: boolean
  /** Ẩn nhãn (vẫn đọc được bằng trình đọc màn hình) khi phía trên đã có tiêu đề trùng tên. */
  hideLabel?: boolean
  /** Lớp bố cục của nơi dùng, thường là khoảng cách với ô phía trên. */
  className?: string
}) {
  const id = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [picked, setPicked] = useState<PickedFile | null>(null)
  return (
    <div className={cn('space-y-2', className)}>
      {compact ? (
        <Button
          size="small"
          icon={capture ? <CameraOutlined aria-hidden /> : <PictureOutlined aria-hidden />}
          loading={busy}
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
        >
          {busy ? 'Đang tải ảnh…' : label}
        </Button>
      ) : (
        <label htmlFor={id} className={hideLabel ? 'sr-only' : 'ui-form-label'}>
          {label}
        </label>
      )}
      {/* Vùng chọn tệp tự vẽ theo dáng antd Upload.Dragger: ô `input type=file` của
          trình duyệt luôn hiện "Choose file / No file chosen" bằng tiếng Anh. */}
      {!compact && (
        <button
          type="button"
          disabled={disabled || busy}
          onClick={() => inputRef.current?.click()}
          className="ui-upload-drag"
        >
          <InboxOutlined className="ui-upload-drag__icon" aria-hidden />
          <span className="text-sm font-semibold">Chọn tệp</span>
          <span className="text-muted-foreground text-xs">
            {busy ? 'Đang tải lên…' : 'Chưa chọn tệp nào'}
          </span>
        </button>
      )}
      <input
        ref={inputRef}
        className="hidden"
        aria-label={label}
        id={id}
        type="file"
        accept={accept}
        capture={capture}
        disabled={disabled || busy}
        onChange={async (e) => {
          const input = e.currentTarget
          const file = input.files?.[0]
          if (!file) return
          setBusy(true)
          setError('')
          try {
            onChange(await uploadFile(file))
            setPicked({ name: file.name, size: file.size, type: file.type })
          } catch (err) {
            setError(messageFor(err))
          } finally {
            setBusy(false)
            input.value = ''
          }
        }}
      />
      {busy && <p role="status">Đang tải tệp…</p>}
      {error && (
        <p role="alert" className="ui-form-explain m-0">
          {error}
        </p>
      )}
      {value && (
        <div className="ui-upload-item">
          {(() => {
            const Icon = iconFor(picked?.type ?? '')
            return <Icon className="text-muted-foreground shrink-0" aria-hidden />
          })()}
          <span className="min-w-0 flex-1 truncate text-sm">{picked?.name ?? 'Đã tải tệp'}</span>
          {picked && (
            <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
              {humanSize(picked.size)}
              {picked.name.includes('.') && ` · ${picked.name.split('.').pop()?.toUpperCase()}`}
            </span>
          )}
          <Button
            type="text"
            size="small"
            danger
            disabled={disabled || busy}
            onClick={() => {
              onChange(null)
              setPicked(null)
            }}
          >
            Bỏ tệp
          </Button>
        </div>
      )}
    </div>
  )
}
