import type { ReactNode } from 'react'
import { Button, Flex, Layout } from 'antd'
import { MenuOutlined } from '@ant-design/icons'
import { Breadcrumbs } from './Breadcrumbs'
import { GlobalSearch } from './GlobalSearch'
import { UserMenu } from './UserMenu'
import { AiButton } from './AiButton'

/** Thanh trên: đường dẫn trang bên trái, tìm kiếm / thông báo / AI / tài khoản bên phải. */
export function Topbar({
  notifications,
  onOpenMenu,
}: {
  notifications?: ReactNode
  /** Có = màn hẹp: hiện nút mở menu trái dạng ngăn kéo. */
  onOpenMenu?: () => void
}) {
  return (
    <Layout.Header className="app-header">
      {onOpenMenu && (
        <Button
          type="text"
          icon={<MenuOutlined />}
          onClick={onOpenMenu}
          aria-label="Mở menu"
          data-testid="mobile-menu"
        />
      )}
      <div className="app-header-crumbs">
        <Breadcrumbs />
      </div>
      <Flex align="center" gap={8} style={{ flexShrink: 0 }}>
        <GlobalSearch />
        {notifications}
        <AiButton />
        <UserMenu />
      </Flex>
    </Layout.Header>
  )
}
