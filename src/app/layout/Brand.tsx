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
      {/* Logo tách nền (PNG trong suốt, cắt sát hình khối) — không còn ô vuông nền trắng. */}
      <img
        src="/brand/mark-64.png"
        srcSet="/brand/mark-64.png 1x, /brand/mark-128.png 2x"
        alt=""
        width={34}
        height={34}
        style={{ flexShrink: 0, objectFit: 'contain' }}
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
