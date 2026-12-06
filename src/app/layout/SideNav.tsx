import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router'
import { Button, Drawer, Grid, Layout, Menu, Tooltip, type MenuProps } from 'antd'
import { MenuFoldOutlined, MenuUnfoldOutlined } from '@ant-design/icons'
import {
  BarChart3,
  Bot,
  Boxes,
  ClipboardCheck,
  ClipboardList,
  Cog,
  FileText,
  LayoutDashboard,
  Microscope,
  PieChart,
  ShoppingCart,
  Trophy,
  Wrench,
  type LucideIcon,
} from 'lucide-react'
import { MENU, type MenuGroup, findMenuItem } from '@/routes/menu'
import { hasRole, useAuthStore } from '@/stores/auth.store'
import { Brand } from './Brand'

/** Biểu tượng của từng nhóm menu. */
const GROUP_ICON: Record<string, LucideIcon> = {
  overview: LayoutDashboard,
  equipment: Microscope,
  repairs: Wrench,
  performance: Trophy,
  maintenance: ClipboardCheck,
  supplies: Boxes,
  requests: FileText,
  stocktake: ClipboardList,
  procurement: ShoppingCart,
  reports: BarChart3,
  assistant: Bot,
  admin: Cog,
  sys: PieChart,
}

const COLLAPSE_KEY = 'side-nav-collapsed'
export const SIDER_WIDTH = 264
export const SIDER_COLLAPSED_WIDTH = 64

export function useVisibleGroups(): MenuGroup[] {
  const user = useAuthStore((s) => s.user)
  return useMemo(
    () =>
      MENU.filter((group) => !group.roles || hasRole(user, group.roles))
        .map((group) => ({
          ...group,
          items: group.items.filter(
            (item) => !item.hidden && (!item.roles || hasRole(user, item.roles)),
          ),
        }))
        .filter((group) => group.items.length > 0),
    [user],
  )
}

/** Nhóm đang mở, suy từ đường dẫn hiện tại (khớp dài nhất). */
export function useActiveGroup(): MenuGroup | undefined {
  const groups = useVisibleGroups()
  const { pathname } = useLocation()
  let best: { group: MenuGroup; len: number } | undefined
  for (const group of groups)
    for (const item of group.items) {
      const match = pathname === item.path || pathname.startsWith(`${item.path}/`)
      if (match && (!best || item.path.length > best.len)) best = { group, len: item.path.length }
    }
  return best?.group ?? groups[0]
}

function readCollapsed() {
  try {
    return localStorage.getItem(COLLAPSE_KEY) === '1'
  } catch {
    return false
  }
}

/** Trạng thái thu gọn menu (nhớ giữa các lần mở) + phím tắt `[`. */
export function useSideNavCollapsed() {
  const [collapsed, setCollapsed] = useState(readCollapsed)
  useEffect(() => {
    try {
      localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0')
    } catch {
      /* chế độ riêng tư chặn localStorage — bỏ qua */
    }
  }, [collapsed])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null
      const typing = el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))
      if (e.key === '[' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) setCollapsed((v) => !v)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  return [collapsed, setCollapsed] as const
}

/** Menu điều hướng: mỗi nhóm là một mục cha, mở một nhóm mỗi lúc (giống clinic-web). */
function NavMenu({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const { t } = useTranslation('menu')
  const groups = useVisibleGroups()
  const active = useActiveGroup()
  const { pathname } = useLocation()
  const current = findMenuItem(pathname)
  const label = (key: string) => t(key.replace('menu:', ''))
  const [openKeys, setOpenKeys] = useState<string[]>(active ? [active.key] : [])

  // Đổi trang sang nhóm khác (link trong trang, tìm kiếm…) → mở nhóm đó.
  useEffect(() => {
    if (active) setOpenKeys((k) => (k.includes(active.key) ? k : [active.key]))
  }, [active])

  const items: MenuProps['items'] = groups.map((group) => {
    const Icon = GROUP_ICON[group.key] ?? LayoutDashboard
    const icon = <Icon size={18} aria-hidden />
    const only = group.items.length === 1 ? group.items[0] : undefined
    // Nhóm chỉ có một màn (Tổng quan, Trợ lý AI…): hiện thẳng là mục, không cần mở nhóm.
    if (only)
      return {
        key: only.path,
        icon,
        label: (
          <Link to={only.path} onClick={onNavigate} data-testid="nav-item">
            {label(only.labelKey)}
          </Link>
        ),
      }
    const children = group.items.map((item) => ({
      key: item.path,
      label: (
        <Link to={item.path} onClick={onNavigate} data-testid="nav-item">
          {label(item.labelKey)}
        </Link>
      ),
    }))
    return {
      key: group.key,
      icon,
      label: label(group.labelKey),
      // Thu gọn: menu con bật ra bên cạnh — thêm tên nhóm ở đầu để biết đang ở nhóm nào.
      children: collapsed
        ? [
            {
              type: 'group' as const,
              key: `${group.key}:title`,
              label: label(group.labelKey),
              children,
            },
          ]
        : children,
    }
  })

  return (
    <Menu
      mode="inline"
      className="side-nav-menu"
      items={items}
      // Chỉ mục khớp tiền tố DÀI NHẤT được chọn: /repairs/stats không làm sáng /repairs,
      // còn màn chi tiết /equipment/123 vẫn sáng mục Thiết bị.
      selectedKeys={current ? [current.item.path] : []}
      inlineCollapsed={collapsed}
      {...(collapsed
        ? {}
        : { openKeys, onOpenChange: (keys: string[]) => setOpenKeys(keys.slice(-1)) })}
      style={{ borderInlineEnd: 'none' }}
    />
  )
}

/** Thanh menu trái cố định (desktop) hoặc ngăn kéo (điện thoại). */
export function SideNav({
  collapsed,
  onCollapse,
  mobileOpen,
  onMobileClose,
}: {
  collapsed: boolean
  onCollapse: (v: boolean) => void
  mobileOpen: boolean
  onMobileClose: () => void
}) {
  const screens = Grid.useBreakpoint()
  // useBreakpoint trả {} ở lần render đầu: chỉ coi là điện thoại khi đã đo xong.
  const isMobile = screens.md === false

  if (isMobile)
    return (
      <Drawer
        placement="left"
        open={mobileOpen}
        onClose={onMobileClose}
        width={SIDER_WIDTH + 16}
        closable={false}
        styles={{ body: { padding: 0 } }}
      >
        <div className="side-nav-brand">
          <Brand />
        </div>
        <NavMenu collapsed={false} onNavigate={onMobileClose} />
      </Drawer>
    )

  return (
    <Layout.Sider
      width={SIDER_WIDTH}
      collapsedWidth={SIDER_COLLAPSED_WIDTH}
      collapsed={collapsed}
      trigger={null}
      className="side-nav"
      data-testid="side-nav"
    >
      <div className="side-nav-inner">
        <div className="side-nav-brand">
          <Brand compact={collapsed} />
        </div>
        <nav aria-label="Điều hướng chính" className="side-nav-scroll">
          <NavMenu collapsed={collapsed} />
        </nav>
        <div className="side-nav-foot">
          <Tooltip
            title={collapsed ? 'Mở rộng menu ( [ )' : 'Thu gọn menu ( [ )'}
            placement="right"
          >
            <Button
              type="text"
              block={!collapsed}
              icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              onClick={() => onCollapse(!collapsed)}
              aria-label={collapsed ? 'Mở rộng menu' : 'Thu gọn menu'}
              aria-pressed={!collapsed}
              data-testid="side-nav-toggle"
              style={{ justifyContent: collapsed ? 'center' : 'flex-start' }}
            >
              {!collapsed && 'Thu gọn'}
            </Button>
          </Tooltip>
        </div>
      </div>
    </Layout.Sider>
  )
}
