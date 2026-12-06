import { LeftOutlined, RightOutlined } from '@ant-design/icons'
import type { PaginationProps } from 'antd'

/**
 * `itemRender` dùng chung cho antd Pagination: nút lùi/tiến có tên tiếng Việt
 * ("Trang trước" / "Trang sau") và số trang là nút thật có `aria-current`. Bấm
 * nút thì sự kiện nổi lên ô `li` của antd, antd đổi trang như bình thường; nút
 * để `tabIndex=-1` vì chính ô `li` đã nhận phím Tab/Enter.
 */
export function pagerItemRender(labels: {
  prev: string
  next: string
  current: number
}): PaginationProps['itemRender'] {
  return (page, type, original) => {
    if (type === 'prev')
      return (
        <button
          type="button"
          className="ant-pagination-item-link"
          aria-label={labels.prev}
          tabIndex={-1}
        >
          <LeftOutlined aria-hidden />
        </button>
      )
    if (type === 'next')
      return (
        <button
          type="button"
          className="ant-pagination-item-link"
          aria-label={labels.next}
          tabIndex={-1}
        >
          <RightOutlined aria-hidden />
        </button>
      )
    if (type === 'page')
      return (
        <button
          type="button"
          className="ui-pager-item tabular-nums"
          tabIndex={-1}
          aria-current={page === labels.current ? 'page' : undefined}
        >
          {page}
        </button>
      )
    return original
  }
}
