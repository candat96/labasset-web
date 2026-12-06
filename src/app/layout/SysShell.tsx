import { Link, Outlet, useLocation, useNavigate } from 'react-router'
import { FlaskConical } from 'lucide-react'
import { Suspense } from 'react'
import { Button, Layout, Menu, Typography } from 'antd'
import { LogoutOutlined, MenuFoldOutlined, MenuUnfoldOutlined } from '@ant-design/icons'
import { PageSkeleton } from './AppShell'
import { useTranslation } from 'react-i18next'
import { SYS_ITEMS } from '@/routes/menu'
import { useSysAuthStore } from '@/stores/sys-auth.store'
import { SIDER_COLLAPSED_WIDTH, SIDER_WIDTH, useSideNavCollapsed } from './SideNav'

export function SysShell() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const user = useSysAuthStore((s) => s.user)
  const [collapsed, setCollapsed] = useSideNavCollapsed()
  const selected = SYS_ITEMS.find((i) => pathname.startsWith(i.path))?.path

  return (
    <Layout className="app-shell" hasSider>
      <Layout.Sider
        width={SIDER_WIDTH}
        collapsedWidth={SIDER_COLLAPSED_WIDTH}
        collapsed={collapsed}
        trigger={null}
        className="side-nav"
      >
        <div className="side-nav-inner">
          <div className="side-nav-brand">
            <Link
              to="/sys/hospitals"
              style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'inherit' }}
            >
              <span className="sys-logo">
                <FlaskConical size={16} aria-hidden />
              </span>
              {!collapsed && (
                <span style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.25 }}>
                  <Typography.Text strong style={{ fontWeight: 700 }}>
                    MedOne
                  </Typography.Text>
                  <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                    Hệ thống
                  </Typography.Text>
                </span>
              )}
            </Link>
          </div>
          <nav aria-label="Điều hướng hệ thống" className="side-nav-scroll">
            <Menu
              mode="inline"
              className="side-nav-menu"
              inlineCollapsed={collapsed}
              selectedKeys={selected ? [selected] : []}
              style={{ borderInlineEnd: 'none' }}
              items={SYS_ITEMS.map((item) => ({
                key: item.path,
                icon: <item.icon size={18} aria-hidden />,
                label: <Link to={item.path}>{t(item.labelKey)}</Link>,
              }))}
            />
          </nav>
          <div className="side-nav-foot">
            <Button
              type="text"
              block={!collapsed}
              icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              onClick={() => setCollapsed(!collapsed)}
              aria-label={collapsed ? 'Mở rộng menu' : 'Thu gọn menu'}
              style={{ justifyContent: collapsed ? 'center' : 'flex-start' }}
            >
              {!collapsed && 'Thu gọn'}
            </Button>
          </div>
        </div>
      </Layout.Sider>
      <Layout style={{ minWidth: 0 }}>
        <Layout.Header className="app-header">
          <div className="app-header-crumbs">
            <Typography.Text strong>{user?.fullName ?? user?.username}</Typography.Text>
          </div>
          <Button
            type="text"
            icon={<LogoutOutlined />}
            onClick={() => {
              useSysAuthStore.getState().logout()
              navigate('/sys/login', { replace: true })
            }}
          >
            Đăng xuất
          </Button>
        </Layout.Header>
        <Layout.Content className="app-content">
          <Suspense fallback={<PageSkeleton />}>
            <Outlet />
          </Suspense>
        </Layout.Content>
      </Layout>
    </Layout>
  )
}
