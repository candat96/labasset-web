import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders, fakeSession } from '@/test/utils'
import { useAuthStore } from '@/stores/auth.store'
import { SideNav, useSideNavCollapsed } from './SideNav'

const realMatchMedia = window.matchMedia
beforeEach(() => {
  useAuthStore.getState().setSession(fakeSession())
  localStorage.clear()
  // Màn desktop: mọi breakpoint min-width đều khớp (jsdom mặc định không khớp → coi là điện thoại).
  window.matchMedia = ((q: string) => ({
    matches: q.includes('min-width'),
    media: q,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  })) as typeof window.matchMedia
})
afterEach(() => {
  window.matchMedia = realMatchMedia
})

function Harness() {
  const [collapsed, setCollapsed] = useSideNavCollapsed()
  return (
    <SideNav
      collapsed={collapsed}
      onCollapse={setCollapsed}
      mobileOpen={false}
      onMobileClose={() => {}}
    />
  )
}

const selectedLabels = () =>
  [...document.querySelectorAll('.ant-menu-item-selected')].map((el) => el.textContent?.trim())

it('mở sẵn nhóm của trang đang xem, chỉ mục khớp dài nhất được chọn', async () => {
  renderWithProviders(<Harness />, { route: '/repairs/stats' })
  expect(await screen.findByRole('link', { name: /thống kê sửa chữa/i })).toBeVisible()
  expect(screen.getByRole('link', { name: /^phiếu sửa chữa$/i })).toBeVisible()
  expect(selectedLabels()).toEqual(['Thống kê sửa chữa'])
})

it('màn chi tiết vẫn sáng mục cha', async () => {
  renderWithProviders(<Harness />, { route: '/equipment/abc-123' })
  await screen.findByRole('link', { name: /^hồ sơ thiết bị$/i })
  expect(selectedLabels()).toEqual(['Hồ sơ thiết bị'])
})

it('mở nhóm khác thì đóng nhóm đang mở (một nhóm mỗi lúc)', async () => {
  renderWithProviders(<Harness />, { route: '/repairs' })
  await screen.findByRole('link', { name: /^phiếu sửa chữa$/i })
  await userEvent.click(screen.getByText('Thiết bị'))
  // jsdom không chạy hiệu ứng mở/đóng — kiểm qua trạng thái mở của nhóm.
  const open = [...document.querySelectorAll('.ant-menu-submenu-open')]
  expect(open).toHaveLength(1)
  expect(open[0]).toHaveTextContent('Hồ sơ thiết bị')
})

it('nút thu gọn đổi trạng thái và nhớ lựa chọn', async () => {
  renderWithProviders(<Harness />, { route: '/repairs' })
  const toggle = await screen.findByTestId('side-nav-toggle')
  await userEvent.click(toggle)
  expect(screen.getByTestId('side-nav')).toHaveClass('ant-layout-sider-collapsed')
  expect(localStorage.getItem('side-nav-collapsed')).toBe('1')
  await userEvent.click(screen.getByTestId('side-nav-toggle'))
  expect(screen.getByTestId('side-nav')).not.toHaveClass('ant-layout-sider-collapsed')
})
