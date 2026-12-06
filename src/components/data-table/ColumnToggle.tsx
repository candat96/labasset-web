import type { Table } from '@tanstack/react-table'
import { useState } from 'react'
import { SettingOutlined } from '@ant-design/icons'
import { Button, Checkbox, Popover } from 'antd'
import { useTranslation } from 'react-i18next'
import { columnLabel } from './column-label'

/** Nút "Cột": danh sách ô tích ẩn/hiện cột (popover antd, bấm tích không đóng popover). */
export function ColumnToggle<T>({ table }: { table: Table<T> }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const columns = table.getAllLeafColumns().filter((c) => c.getCanHide())
  return (
    <Popover
      trigger="click"
      placement="bottomRight"
      arrow={false}
      open={open}
      onOpenChange={setOpen}
      content={
        <div
          className="flex max-h-80 w-48 flex-col gap-1.5 overflow-y-auto"
          role="group"
          aria-label={t('table.columns')}
        >
          {columns.map((c) => (
            <Checkbox
              key={c.id}
              checked={c.getIsVisible()}
              onChange={(e) => c.toggleVisibility(e.target.checked)}
            >
              {columnLabel(c)}
            </Checkbox>
          ))}
        </div>
      }
    >
      <Button size="small" icon={<SettingOutlined aria-hidden />} aria-label={t('table.columns')}>
        <span className="hidden sm:inline">{t('table.columns')}</span>
      </Button>
    </Popover>
  )
}
