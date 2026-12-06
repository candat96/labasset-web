import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Alert } from 'antd'
import { X } from 'lucide-react'
import { api, unwrap } from '@/api/client'

/** Thông báo hệ thống đang hiệu lực = antd Alert dạng banner, đóng được (nhớ trong localStorage). */
export function AnnouncementBanner() {
  const [dismissed, setDismissed] = useState<string[]>(() => {
    try {
      const data: unknown = JSON.parse(
        localStorage.getItem('labasset.dismissedAnnouncements') ?? '[]',
      )
      return Array.isArray(data) ? data.filter((id): id is string => typeof id === 'string') : []
    } catch {
      return []
    }
  })
  const list = useQuery({
    queryKey: ['announcements', 'active'],
    queryFn: () => unwrap(api.GET('/v1/announcements/active')),
    refetchInterval: 60000,
  })
  return (
    <div>
      {list.data
        ?.filter((a) => !dismissed.includes(a.id))
        .map((a) => (
          <section role="status" key={a.id}>
            <Alert
              banner
              showIcon
              type={a.level === 'warning' ? 'warning' : 'info'}
              message={<h2 className="m-0 text-sm font-semibold">{a.title}</h2>}
              description={<p className="m-0 whitespace-pre-wrap">{a.body}</p>}
              closable={{
                'aria-label': `Đóng ${a.title}`,
                closeIcon: <X className="size-4" aria-hidden />,
              }}
              onClose={() => {
                const next = [...dismissed, a.id]
                setDismissed(next)
                try {
                  localStorage.setItem('labasset.dismissedAnnouncements', JSON.stringify(next))
                } catch {
                  // Trình duyệt chặn lưu trữ: chỉ ẩn trong phiên này.
                }
              }}
            />
          </section>
        ))}
    </div>
  )
}
