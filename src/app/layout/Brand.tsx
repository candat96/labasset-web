import { Link } from 'react-router'
import { Typography } from 'antd'
import { useUiStore } from '@/stores/ui.store'

/** Logo + tên sản phẩm ở đầu menu trái. `compact` = menu thu gọn, chỉ hiện logo. */
export function Brand({ compact = false }: { compact?: boolean }) {
  const hospitalName = useUiStore((s) => s.hospitalName)
  return (
    <Link
      to="/"
      aria-label="MedOne — trang chủ"
      style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, color: 'inherit' }}
    >
      {/* `?v=2` giống favicon và trang đăng nhập: thiếu nó thì trình duyệt đã cache
          logo LabAsset cũ sẽ hiện mãi dù file trên server đã là MedOne. */}
      <img
        src="/brand/logo-64.png?v=2"
        alt=""
        width={32}
        height={32}
        style={{ borderRadius: 8, flexShrink: 0 }}
      />
      {!compact && (
        <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0, lineHeight: 1.25 }}>
          <Typography.Text strong style={{ fontSize: 16, fontWeight: 700 }}>
            MedOne
          </Typography.Text>
          {hospitalName && (
            <Typography.Text type="secondary" ellipsis style={{ fontSize: 12, maxWidth: 180 }}>
              {hospitalName}
            </Typography.Text>
          )}
        </span>
      )}
    </Link>
  )
}
