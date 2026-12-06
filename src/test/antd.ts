import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

/**
 * Trợ giúp test cho ô chọn Ant Design trong jsdom.
 *
 * - Ô chọn (`Select`, `MultiSelect`, `SearchableSelect`, `AsyncSelect`) là một `<input
 *   role="combobox">` mang tên của ô (aria-label / label htmlFor).
 * - Danh sách thả xuống nằm trong portal ở `document.body`; dòng là `.ant-select-item-option`
 *   (danh sách ngắn có luôn `role="option"`).
 * - Chữ của giá trị đang chọn KHÔNG nằm trong input — dùng `selectText()`.
 */

type Root = Pick<typeof screen, 'getByRole' | 'findByRole'>

const user = () => userEvent.setup({ pointerEventsCheck: 0 })

/** Phần tử `.ant-select` bao quanh ô combobox. */
export function selectRoot(combobox: HTMLElement): HTMLElement {
  const root = combobox.closest('.ant-select')
  if (!root) throw new Error('Không phải ô antd Select')
  return root as HTMLElement
}

/** Chữ đang hiển thị trong ô chọn (giá trị đã chọn hoặc placeholder). */
export function selectText(combobox: HTMLElement): string {
  return selectRoot(combobox).textContent ?? ''
}

/** Mở danh sách của ô chọn (nhấn chuột vào khung ô như người dùng). */
export async function openSelect(combobox: HTMLElement) {
  await user().click(combobox)
}

function visibleOptions(): HTMLElement[] {
  return Array.from(
    document.querySelectorAll<HTMLElement>(
      '.ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option',
    ),
  )
}

const matches = (el: HTMLElement, text: string | RegExp) => {
  const content = (el.getAttribute('title') || el.textContent || '').trim()
  const full = (el.textContent ?? '').trim()
  return typeof text === 'string'
    ? content === text || full === text
    : text.test(content) || text.test(full)
}

/** Tìm dòng đang hiện trong danh sách thả xuống theo chữ (đợi danh sách tải xong). */
export async function findSelectOption(text: string | RegExp): Promise<HTMLElement> {
  let found: HTMLElement | undefined
  await waitFor(() => {
    found = visibleOptions().find((el) => matches(el, text))
    if (!found) throw new Error(`Không thấy dòng "${String(text)}" trong danh sách`)
  })
  return found!
}

/** Bấm chọn một dòng của danh sách đang mở. */
export async function clickSelectOption(text: string | RegExp) {
  await user().click(await findSelectOption(text))
}

/**
 * Mở ô chọn có tên `label` rồi chọn dòng `option`.
 * `root` cho phép giới hạn tìm ô trong một vùng (vd. `within(dialog)`).
 */
export async function pickSelectOption(
  label: string | RegExp,
  option: string | RegExp,
  root: Root = screen,
) {
  const combobox = await root.findByRole('combobox', { name: label })
  await openSelect(combobox)
  await clickSelectOption(option)
  return combobox
}

/** Gõ tìm trong ô chọn có `showSearch` (AsyncSelect / SearchableSelect). */
export async function typeInSelect(label: string | RegExp, text: string, root: Root = screen) {
  const combobox = await root.findByRole('combobox', { name: label })
  await openSelect(combobox)
  await user().type(combobox, text)
  return combobox
}

/**
 * Ô ngày antd: gõ `dd/mm/yyyy` (hoặc `dd/mm/yyyy hh:mm`) rồi Tab ra ngoài để chốt giá trị.
 * Không dùng Enter: trong form, Enter còn gửi luôn form (đóng hộp thoại).
 */
export async function typeDate(input: HTMLElement, text: string) {
  const u = user()
  await u.click(input)
  await u.clear(input)
  await u.type(input, text)
  await u.tab()
}
