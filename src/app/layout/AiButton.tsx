import { useQuery } from '@tanstack/react-query'
import { useLocation, useNavigate } from 'react-router'
import { Button, Tooltip } from 'antd'
import { Sparkles } from 'lucide-react'
import { useCan } from '@/app/guards/useCan'
import { HEADS } from '@/routes/roles'
import { getStatus } from '@/features/assistant/api'

/** Nút mở Trợ lý AI trên header — chỉ hiện khi có quyền và AI đang bật. */
export function AiButton() {
  const allowed = useCan(HEADS)
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const status = useQuery({
    queryKey: ['ai', 'status'],
    queryFn: getStatus,
    enabled: allowed,
    staleTime: 5 * 60_000,
    retry: false,
  })
  if (!allowed || !status.data?.enabled) return null
  const active = pathname.startsWith('/assistant')
  return (
    <Tooltip title="Trợ lý AI — hỏi về máy, vật tư, sửa chữa">
      <Button
        shape="round"
        type={active ? 'primary' : 'default'}
        ghost={active}
        icon={<Sparkles size={16} aria-hidden />}
        href="/assistant"
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey) return
          e.preventDefault()
          navigate('/assistant')
        }}
        aria-label="Trợ lý AI"
        data-testid="ai-header-button"
      >
        <span className="hidden md:inline">AI Assistant</span>
      </Button>
    </Tooltip>
  )
}
