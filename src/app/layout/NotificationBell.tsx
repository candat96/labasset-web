import { useState } from 'react'
import { notificationLink } from '@/lib/notification-link'
import { BellOutlined } from '@ant-design/icons'
import { Badge, Button, Divider, Empty, Flex, Popover, Typography } from 'antd'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import { formatRelative } from '@/lib/format/date'
import {
  useMarkAllRead,
  useMarkRead,
  useNotificationStream,
  useNotifications,
} from '@/features/notifications/hooks'
import type { Notification } from '@/features/notifications/api'

export function NotificationBell() {
  const { t } = useTranslation()
  const { t: tn } = useTranslation('notifications')
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  useNotificationStream()
  const list = useNotifications({ page: 1, limit: 8 })
  const markRead = useMarkRead()
  const markAll = useMarkAllRead()
  const unread = list.data?.unreadCount ?? 0

  const openItem = (n: Notification) => {
    if (!n.readAt) markRead.mutate(n.id)
    setOpen(false)
    const path = notificationLink(n.data, n.type)
    if (path) navigate(path)
  }

  const content = (
    <div style={{ width: 380, maxWidth: 'calc(100vw - 32px)' }}>
      <Flex align="center" justify="space-between" style={{ padding: '8px 12px' }}>
        <Typography.Text strong>{tn('title')}</Typography.Text>
        <Button
          type="link"
          size="small"
          disabled={unread === 0 || markAll.isPending}
          onClick={() => markAll.mutate()}
        >
          {t('actions.markAllRead')}
        </Button>
      </Flex>
      <Divider style={{ margin: 0 }} />
      <ul className="notif-list">
        {list.data?.items.length ? (
          list.data.items.map((n) => (
            <li key={n.id}>
              <button
                type="button"
                className={n.readAt ? 'notif-item' : 'notif-item notif-item--unread'}
                onClick={() => openItem(n)}
              >
                <div className="notif-item__title">{n.title}</div>
                <div className="notif-item__body">{n.body}</div>
                <div className="notif-item__time">{formatRelative(n.createdAt)}</div>
              </button>
            </li>
          ))
        ) : (
          <li style={{ padding: 16 }}>
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={tn('empty')} />
          </li>
        )}
      </ul>
      <Divider style={{ margin: 0 }} />
      <div style={{ padding: '8px 12px', textAlign: 'center' }}>
        <Link to="/notifications" onClick={() => setOpen(false)}>
          {t('actions.viewAll')}
        </Link>
      </div>
    </div>
  )

  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      trigger="click"
      placement="bottomRight"
      content={content}
      styles={{ body: { padding: 0 } }}
      arrow={false}
    >
      <Badge
        count={unread}
        overflowCount={99}
        size="small"
        offset={[-4, 4]}
        data-testid={unread > 0 ? 'unread-badge' : undefined}
      >
        <Button
          type="text"
          shape="circle"
          icon={<BellOutlined style={{ fontSize: 18 }} />}
          aria-label={`${tn('title')}${unread ? ` (${unread} ${tn('unread').toLowerCase()})` : ''}`}
        />
      </Badge>
    </Popover>
  )
}
