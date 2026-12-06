import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { renderWithProviders } from '@/test/utils'
import { typeDate } from '@/test/antd'
import { DatePicker } from './date-picker'

it('mở lịch là nhảy được sang bảng chọn năm (máy mua từ lâu)', async () => {
  renderWithProviders(<DatePicker value="2026-10-07" onChange={() => {}} ariaLabel="Ngày nhận" />)
  const input = screen.getByRole('textbox', { name: 'Ngày nhận' })
  expect(input).toHaveValue('07/10/2026')
  await userEvent.click(input)

  // Bấm tiêu đề năm trên lịch → bảng chọn năm, có nút lùi thập kỷ để về các năm cũ.
  const yearBtn = await waitFor(() => {
    const el = document.querySelector<HTMLElement>('.ant-picker-dropdown .ant-picker-year-btn')
    expect(el).toBeTruthy()
    return el!
  })
  expect(yearBtn).toHaveTextContent('2026')
  await userEvent.click(yearBtn)
  await waitFor(() =>
    expect(document.querySelector('.ant-picker-dropdown .ant-picker-year-panel')).toBeTruthy(),
  )
  expect(
    document.querySelector('.ant-picker-dropdown .ant-picker-header-super-prev-btn'),
  ).toBeTruthy()
})

it('gõ tay dd/mm/yyyy thì trả về chuỗi YYYY-MM-DD; xoá trả về undefined', async () => {
  const onChange = vi.fn()
  function Harness() {
    const [value, setValue] = useState<string | undefined>('2026-10-07')
    return (
      <DatePicker
        value={value}
        onChange={(v) => {
          onChange(v)
          setValue(v)
        }}
        ariaLabel="Ngày nhận"
      />
    )
  }
  renderWithProviders(<Harness />)
  await typeDate(screen.getByRole('textbox', { name: 'Ngày nhận' }), '15/03/2008')
  await waitFor(() => expect(onChange).toHaveBeenLastCalledWith('2008-03-15'))

  await userEvent.click(screen.getByRole('button', { name: 'Xoá ngày' }))
  expect(onChange).toHaveBeenLastCalledWith(undefined)
})
