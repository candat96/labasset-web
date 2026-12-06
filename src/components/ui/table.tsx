import * as React from 'react'
import { cn } from '@/lib/utils'

/**
 * Bảng HTML trần nhưng nhìn giống Ant Design `Table` (đầu bảng nền muted chữ đậm,
 * hàng rê chuột tô brand nhạt, viền dưới mảnh, đệm ô cỡ "middle"). Kiểu nằm ở mục
 * `.ui-table` trong app/theme/global.css (lớp `components`, nên lớp Tailwind truyền
 * vào từng ô vẫn đè được). Bảng có phân trang/sắp xếp phía server thì dùng DataTable.
 */
function Table({
  className,
  size = 'middle',
  ...props
}: React.ComponentProps<'table'> & { size?: 'middle' | 'small' }) {
  return (
    <div data-slot="table-container" className="ui-table-wrap">
      <table
        data-slot="table"
        className={cn('ui-table', size === 'small' && 'ui-table--small', className)}
        {...props}
      />
    </div>
  )
}

function TableHeader({ className, ...props }: React.ComponentProps<'thead'>) {
  return <thead data-slot="table-header" className={className} {...props} />
}

function TableBody({ className, ...props }: React.ComponentProps<'tbody'>) {
  return <tbody data-slot="table-body" className={className} {...props} />
}

function TableFooter({ className, ...props }: React.ComponentProps<'tfoot'>) {
  return <tfoot data-slot="table-footer" className={className} {...props} />
}

function TableRow({ className, ...props }: React.ComponentProps<'tr'>) {
  return <tr data-slot="table-row" className={className} {...props} />
}

function TableHead({ className, ...props }: React.ComponentProps<'th'>) {
  return <th data-slot="table-head" className={className} {...props} />
}

function TableCell({ className, ...props }: React.ComponentProps<'td'>) {
  return <td data-slot="table-cell" className={className} {...props} />
}

function TableCaption({ className, ...props }: React.ComponentProps<'caption'>) {
  return <caption data-slot="table-caption" className={className} {...props} />
}

export { Table, TableHeader, TableBody, TableFooter, TableHead, TableRow, TableCell, TableCaption }
