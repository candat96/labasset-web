import { AnnouncementBanner } from '@/components/announcement-banner'
import { Suspense, useState, type CSSProperties } from 'react'
import { Outlet } from 'react-router'
import { Grid, Layout, Skeleton } from 'antd'
import { SideNav, SIDER_COLLAPSED_WIDTH, SIDER_WIDTH, useSideNavCollapsed } from './SideNav'
import { Topbar } from './Topbar'
import { NotificationBell } from './NotificationBell'
import { useBootstrapSession, usePublicSettings } from '@/features/auth/hooks'

export function PageSkeleton() {
  return (
    <div aria-busy>
      <Skeleton active paragraph={{ rows: 6 }} />
    </div>
  )
}

/** Khung ứng dụng: menu trái cố định + thanh trên + nội dung (bố cục giống clinic-web). */
export function AppShell() {
  useBootstrapSession()
  usePublicSettings()
  const [collapsed, setCollapsed] = useSideNavCollapsed()
  const [mobileOpen, setMobileOpen] = useState(false)
  const screens = Grid.useBreakpoint()
  const isMobile = screens.md === false
  const left = isMobile ? 0 : collapsed ? SIDER_COLLAPSED_WIDTH : SIDER_WIDTH

  return (
    <Layout className="app-shell" hasSider>
      <SideNav
        collapsed={collapsed}
        onCollapse={setCollapsed}
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
      />
      {/* --content-left: mép trái vùng nội dung để thanh nút ghim đáy (.sticky-actions) đặt đúng chỗ */}
      <Layout style={{ minWidth: 0, '--content-left': `${left}px` } as CSSProperties}>
        <Topbar
          notifications={<NotificationBell />}
          onOpenMenu={isMobile ? () => setMobileOpen(true) : undefined}
        />
        <AnnouncementBanner />
        <Layout.Content className="app-content">
          <Suspense fallback={<PageSkeleton />}>
            <Outlet />
          </Suspense>
        </Layout.Content>
      </Layout>
    </Layout>
  )
}
