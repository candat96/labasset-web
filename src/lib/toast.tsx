import type { ReactNode } from 'react'
import { message as staticMessage } from 'antd'
import type { MessageInstance } from 'antd/es/message/interface'

/**
 * Thông báo nổi dùng Ant Design `message` (đồng bộ clinic-web). Giữ API kiểu sonner
 * (`toast.success(text)`, `toast.error(text, { description })`) để các màn không phải đổi.
 * `AntdStaticHolder` (trong <App> của antd) gắn instance có theme; chưa gắn thì dùng bản tĩnh.
 */
let api: MessageInstance | null = null
export function bindToast(instance: MessageInstance | null) {
  api = instance
}

type Opts = { description?: ReactNode; duration?: number; id?: string | number }
type Kind = 'success' | 'error' | 'info' | 'warning'

function show(kind: Kind, content: ReactNode, opts?: Opts) {
  const m = api ?? staticMessage
  const body = opts?.description ? (
    <span>
      {content}
      <br />
      <span style={{ opacity: 0.8 }}>{opts.description}</span>
    </span>
  ) : (
    content
  )
  void m.open({
    type: kind,
    content: body,
    // sonner tính mili giây, antd tính giây
    duration: opts?.duration !== undefined ? opts.duration / 1000 : kind === 'error' ? 5 : 3,
    key: opts?.id,
  })
  return opts?.id ?? 0
}

type ToastFn = ((content: ReactNode, opts?: Opts) => string | number) & {
  success: (content: ReactNode, opts?: Opts) => string | number
  error: (content: ReactNode, opts?: Opts) => string | number
  info: (content: ReactNode, opts?: Opts) => string | number
  warning: (content: ReactNode, opts?: Opts) => string | number
  message: (content: ReactNode, opts?: Opts) => string | number
  dismiss: (id?: string | number) => void
}

export const toast: ToastFn = Object.assign((c: ReactNode, o?: Opts) => show('info', c, o), {
  success: (c: ReactNode, o?: Opts) => show('success', c, o),
  error: (c: ReactNode, o?: Opts) => show('error', c, o),
  info: (c: ReactNode, o?: Opts) => show('info', c, o),
  warning: (c: ReactNode, o?: Opts) => show('warning', c, o),
  message: (c: ReactNode, o?: Opts) => show('info', c, o),
  dismiss: (id?: string | number) => (api ?? staticMessage).destroy(id),
})
