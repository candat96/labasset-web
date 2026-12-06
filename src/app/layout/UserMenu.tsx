import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { Avatar, Button, Dropdown, Flex, Typography } from 'antd'
import {
  DownOutlined,
  EditOutlined,
  KeyOutlined,
  LaptopOutlined,
  LogoutOutlined,
  UserOutlined,
} from '@ant-design/icons'
import { useAuthStore } from '@/stores/auth.store'

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(-2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('')
}

export function UserMenu() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)
  if (!user) return null
  const roles = user.roles.map((r) => t(`auth:roles.${r}`, { defaultValue: r })).join(', ')

  return (
    <Dropdown
      trigger={['click']}
      placement="bottomRight"
      menu={{
        items: [
          { key: '/profile', icon: <UserOutlined />, label: t('menu:items.profile') },
          { key: '/change-password', icon: <KeyOutlined />, label: t('menu:items.changePassword') },
          {
            key: '/settings/signing',
            icon: <EditOutlined />,
            label: t('menu:items.signingProfile'),
          },
          { key: '/sessions', icon: <LaptopOutlined />, label: t('menu:items.sessions') },
          { type: 'divider' },
          { key: 'logout', icon: <LogoutOutlined />, danger: true, label: t('actions.logout') },
        ],
        onClick: ({ key }) => (key === 'logout' ? logout('manual') : navigate(key)),
      }}
    >
      <Button type="text" style={{ height: 44, paddingInline: 6 }} aria-label={user.fullName}>
        <Flex align="center" gap={8}>
          <Avatar
            size={30}
            style={{
              background: 'var(--c-brand-tint)',
              color: 'var(--c-brand-hover)',
              fontWeight: 700,
            }}
          >
            {initials(user.fullName)}
          </Avatar>
          <Flex vertical align="start" className="user-menu-text" style={{ lineHeight: 1.2 }}>
            <span style={{ fontWeight: 600, maxWidth: 180 }} className="truncate">
              {user.fullName}
            </span>
            <Typography.Text type="secondary" ellipsis style={{ fontSize: 12, maxWidth: 180 }}>
              {roles}
            </Typography.Text>
          </Flex>
          <DownOutlined style={{ fontSize: 10 }} />
        </Flex>
      </Button>
    </Dropdown>
  )
}
