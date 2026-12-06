import { useLayoutEffect, useRef } from 'react'
import type { RefSelectProps } from 'antd'

/**
 * Tìm trong ô chọn không phân biệt dấu tiếng Việt và hoa/thường
 * (gõ "xet nghiem" vẫn ra "Xét nghiệm") — cùng cách `fold()` của clinic-web.
 */
export const foldVi = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase()

/** `filterOption` cho antd Select có `showSearch`: so khớp nhãn (chuỗi) đã bỏ dấu. */
export function filterOptionVi(input: string, option?: { label?: unknown; title?: unknown }) {
  const text =
    typeof option?.label === 'string'
      ? option.label
      : typeof option?.title === 'string'
        ? option.title
        : ''
  return foldVi(text).includes(foldVi(input.trim()))
}

/**
 * Giữ aria-* chỉ ở ô `<input role="combobox">` của antd Select. rc-select rải mọi
 * aria-* lên cả khung `div` bao ngoài, nên `getByLabelText` / trình đọc màn hình thấy
 * hai phần tử cùng tên. Sau mỗi lần vẽ, gỡ aria-* khỏi khung (React chỉ ghi lại thuộc
 * tính khi giá trị đổi, lần đó hook lại gỡ tiếp). Trả về ref để gắn vào `<Select ref>`.
 */
export function useInputOnlyAria() {
  const ref = useRef<RefSelectProps>(null)
  useLayoutEffect(() => {
    const root = ref.current?.nativeElement
    if (!root) return
    for (const attr of Array.from(root.attributes)) {
      if (attr.name.startsWith('aria-')) root.removeAttribute(attr.name)
    }
  })
  return ref
}

/**
 * jsdom không phát `animationend`, nên danh sách thả xuống / lịch đã đóng kẹt mãi ở
 * trạng thái "đang rời" — vẫn nằm trong DOM và bị test tìm thấy nhầm. Riêng môi trường
 * test thì tắt hiệu ứng mở/đóng popup; ứng dụng thật giữ nguyên hiệu ứng của antd.
 */
export const popupMotion: { transitionName?: string } =
  import.meta.env.MODE === 'test' ? { transitionName: '' } : {}
