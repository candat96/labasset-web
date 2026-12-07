import '@tanstack/react-table'

declare module '@tanstack/react-table' {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData, TValue> {
    /** Nhãn hiển thị trong menu ẩn/hiện cột */
    label?: string
    align?: 'left' | 'right' | 'center'
    /** Lớp CSS cho ô (vd. w-0 cho cột hành động) */
    className?: string
    /** Độ rộng cột (px hoặc chuỗi CSS) — chuyển thẳng cho antd Table. */
    width?: number | string
    /** Cắt chữ dài bằng "…" (kèm tooltip của trình duyệt); cần `width` để có tác dụng. */
    ellipsis?: boolean
    /** Ghim cột khi bảng cuộn ngang (vd. mã/tên ở trái, thao tác ở phải). */
    fixed?: 'left' | 'right'
  }
}
