import { useEffect, type ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { App as AntApp, ConfigProvider } from 'antd'
import { StyleProvider } from '@ant-design/cssinjs'
import viVN from 'antd/locale/vi_VN'
import dayjs from 'dayjs'
import 'dayjs/locale/vi'
import { TooltipProvider } from '@/components/ui/tooltip'
import { theme } from './theme/tokens'
import { bindToast } from '@/lib/toast'
import { isApiError } from '@/api/errors'

dayjs.locale('vi')

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Không retry lỗi 4xx (quyền, dữ liệu) — chỉ retry lỗi mạng/5xx.
      retry: (count, e) => !(isApiError(e) && e.status < 500) && count < 2,
      refetchOnWindowFocus: false,
    },
    mutations: { retry: 0 },
  },
})

/** Gắn instance `message` có theme của <App> antd cho `toast` (gọi được ngoài component). */
function ToastBinder() {
  const { message } = AntApp.useApp()
  useEffect(() => {
    bindToast(message)
    return () => bindToast(null)
  }, [message])
  return null
}

/** ConfigProvider + App của Ant Design với theme dùng chung clinic-web. */
export function AntdProvider({ children }: { children: ReactNode }) {
  return (
    // `layer`: style antd vào @layer antd (thứ tự khai ở đầu index.css) để Tailwind đè được.
    // Test (jsdom) không hiểu @layer → mất cả quy tắc ẩn popup đã đóng, nên tắt khi test.
    <StyleProvider layer={import.meta.env.MODE !== 'test'}>
      <ConfigProvider
        locale={viVN}
        theme={theme}
        // Danh sách thả xuống rộng theo nội dung (tối thiểu bằng ô) — không cắt chữ
        popupMatchSelectWidth={false}
        pagination={{ showSizeChanger: true }}
      >
        <AntApp message={{ maxCount: 3, top: 72 }}>
          <ToastBinder />
          {children}
        </AntApp>
      </ConfigProvider>
    </StyleProvider>
  )
}

export function Providers({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <AntdProvider>
        <TooltipProvider>{children}</TooltipProvider>
      </AntdProvider>
    </QueryClientProvider>
  )
}
