import { render, screen } from '@testing-library/react'
import { Badge } from './badge'

describe('Badge = antd Tag', () => {
  it.each([
    ['success', 'ant-tag-success'],
    ['warning', 'ant-tag-warning'],
    ['danger', 'ant-tag-error'],
    ['info', 'ant-tag-processing'],
  ] as const)('variant %s dùng màu preset theo token (%s), không viền', (variant, preset) => {
    render(
      <Badge variant={variant} data-testid="b">
        {variant}
      </Badge>,
    )
    const el = screen.getByTestId('b')
    expect(el.dataset.variant).toBe(variant)
    expect(el).toHaveClass('ant-tag', preset, 'ant-tag-borderless')
  })

  it('neutral: Tag mặc định không viền', () => {
    render(
      <Badge variant="neutral" data-testid="b">
        Khác
      </Badge>,
    )
    const el = screen.getByTestId('b')
    expect(el).toHaveClass('ant-tag', 'ant-tag-borderless')
    expect(el.className).not.toMatch(/ant-tag-(success|warning|error|processing)/)
  })

  it('dot 6px tuỳ chọn, mặc định không có', () => {
    const { rerender } = render(
      <Badge variant="success" data-testid="b">
        OK
      </Badge>,
    )
    expect(screen.getByTestId('b').querySelector('span[aria-hidden]')).toBeNull()
    rerender(
      <Badge variant="success" dot data-testid="b">
        OK
      </Badge>,
    )
    const dotEl = screen.getByTestId('b').querySelector('span[aria-hidden]')
    expect(dotEl).not.toBeNull()
    expect(dotEl!.className).toContain('size-1.5')
  })

  it('asChild vẫn slot đúng 1 element con (không chèn dot)', () => {
    render(
      <Badge asChild>
        <a href="/x">Liên kết</a>
      </Badge>,
    )
    expect(screen.getByRole('link', { name: 'Liên kết' })).toBeInTheDocument()
  })
})
