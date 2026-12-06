import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { palette, theme } from '@/app/theme/tokens'

/** Biến CSS (lớp Tailwind) phải khớp palette của Ant Design (đồng bộ clinic-web) —
 *  đổi màu ở tokens.ts thì sửa luôn src/index.css, test này giữ hai nơi không trôi nhau. */
const css = readFileSync('src/index.css', 'utf8')
const root = css.slice(css.indexOf(':root {'), css.indexOf('@theme inline'))
const read = (name: string): string =>
  (root.match(new RegExp(`--${name}:\\s*([^;]+);`))?.[1] ?? '').trim().toLowerCase()
const lc = (v: string) => v.toLowerCase()

describe('token đồng bộ clinic-web', () => {
  it('màu vai trò khớp palette antd', () => {
    expect(read('primary')).toBe(lc(palette.brand))
    expect(read('primary-hover')).toBe(lc(palette.brandHover))
    expect(read('primary-soft')).toBe(lc(palette.brandTint))
    expect(read('destructive')).toBe(lc(palette.danger))
    expect(read('destructive-bg')).toBe(lc(palette.dangerTint))
    expect(read('success')).toBe(lc(palette.success))
    expect(read('warning')).toBe(lc(palette.warning))
    expect(read('warning-bg')).toBe(lc(palette.warningTint))
    expect(read('info')).toBe(lc(palette.info))
    expect(read('info-bg')).toBe(lc(palette.infoTint))
  })
  it('thang xám, viền, nền', () => {
    expect(read('foreground')).toBe(lc(palette.fg))
    expect(read('muted')).toBe(lc(palette.muted))
    expect(read('muted-foreground')).toBe(lc(palette.mutedFg))
    expect(read('border')).toBe(lc(palette.border))
    expect(read('input')).toBe(lc(palette.input))
    expect(read('surface-2')).toBe(lc(palette.bg))
    expect(read('ring')).toBe(lc(palette.ring))
  })
  it('bo góc 12px như antd', () => {
    expect(read('radius')).toBe(`${theme.token?.borderRadius}px`)
  })
  it('không còn chế độ tối riêng (clinic-web chỉ có giao diện sáng)', () => {
    expect(css).not.toContain('.dark {')
  })
})
