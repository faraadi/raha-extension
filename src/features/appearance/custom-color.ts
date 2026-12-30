import type { ResolvedTheme } from './theme'

const DARK_SURFACES = ['#171a20', '#171233'] as const
const LIGHT_SURFACES = ['#f6eedb', '#f8f1e0', '#fbfaf7'] as const
const MIN_CONTRAST = 4.55

export interface Rgb {
  r: number
  g: number
  b: number
}

export function normalizeHexColor(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value.trim())
  if (!match) return null
  let hex = (match[1] ?? '').toLowerCase()
  if (hex.length === 3) {
    hex = hex
      .split('')
      .map((char) => char + char)
      .join('')
  }
  return `#${hex}`
}

export function hexToRgb(hex: string): Rgb {
  const normalized = normalizeHexColor(hex) ?? '#000000'
  return {
    r: Number.parseInt(normalized.slice(1, 3), 16),
    g: Number.parseInt(normalized.slice(3, 5), 16),
    b: Number.parseInt(normalized.slice(5, 7), 16),
  }
}

function rgbToHex({ r, g, b }: Rgb): string {
  const channel = (value: number) =>
    Math.min(255, Math.max(0, Math.round(value)))
      .toString(16)
      .padStart(2, '0')
  return `#${channel(r)}${channel(g)}${channel(b)}`
}

function linearChannel(channel: number): number {
  const value = channel / 255
  return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
}

export function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex)
  return 0.2126 * linearChannel(r) + 0.7152 * linearChannel(g) + 0.0722 * linearChannel(b)
}

export function contrastRatio(a: string, b: string): number {
  const [lighter, darker] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x) as [
    number,
    number,
  ]
  return (lighter + 0.05) / (darker + 0.05)
}

function mixHex(from: string, to: string, amount: number): string {
  const a = hexToRgb(from)
  const b = hexToRgb(to)
  return rgbToHex({
    r: a.r + (b.r - a.r) * amount,
    g: a.g + (b.g - a.g) * amount,
    b: a.b + (b.b - a.b) * amount,
  })
}

function ensureContrast(
  base: string,
  backgrounds: readonly string[],
  direction: 'lighter' | 'darker',
): string {
  const target = direction === 'lighter' ? '#ffffff' : '#000000'
  for (let step = 0; step <= 100; step += 1) {
    const candidate = mixHex(base, target, step / 100)
    if (backgrounds.every((background) => contrastRatio(candidate, background) >= MIN_CONTRAST)) {
      return candidate
    }
  }
  return target
}

export function onAccentColor(accent: string): string {
  const dark = '#000000'
  const light = '#ffffff'
  return contrastRatio(accent, dark) >= contrastRatio(accent, light) ? dark : light
}

function rgbToHsl({ r, g, b }: Rgb): { h: number; s: number; l: number } {
  const red = r / 255
  const green = g / 255
  const blue = b / 255
  const max = Math.max(red, green, blue)
  const min = Math.min(red, green, blue)
  const delta = max - min
  const l = (max + min) / 2
  let h = 0
  let s = 0
  if (delta > 0) {
    s = delta / (1 - Math.abs(2 * l - 1))
    if (max === red) h = ((green - blue) / delta) % 6
    else if (max === green) h = (blue - red) / delta + 2
    else h = (red - green) / delta + 4
    h *= 60
    if (h < 0) h += 360
  }
  return { h, s: s * 100, l: l * 100 }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function hsl(h: number, s: number, l: number, alpha?: number): string {
  const hue = Math.round(((h % 360) + 360) % 360)
  const sat = Math.round(clamp(s, 0, 100))
  const light = Math.round(clamp(l, 0, 100))
  return alpha === undefined
    ? `hsl(${hue} ${sat}% ${light}%)`
    : `hsl(${hue} ${sat}% ${light}% / ${alpha})`
}

export const CUSTOM_COLOR_TOKEN_KEYS = [
  '--accent',
  '--accent-rgb',
  '--accent-strong',
  '--accent-ink',
  '--on-accent',
  '--wp-sky-a',
  '--wp-sky-b',
  '--wp-glow-1',
  '--wp-glow-2',
  '--wp-far',
  '--wp-mid',
  '--wp-near',
  '--wp-pattern',
  '--wp-disc',
] as const

export function deriveCustomTokens(color: string, theme: ResolvedTheme): Record<string, string> {
  const accent = normalizeHexColor(color) ?? '#e2a63e'
  const rgb = hexToRgb(accent)
  const { h, s } = rgbToHsl(rgb)
  const accentInk = ensureContrast(accent, LIGHT_SURFACES, 'darker')
  const accentStrong =
    theme === 'dark' ? ensureContrast(accent, DARK_SURFACES, 'lighter') : accentInk
  const dark = theme === 'dark'
  const darkSat = clamp(s * 0.5, 18, 48)
  const lightSat = clamp(s * 0.55, 20, 58)

  const tokens: Record<string, string> = {
    '--accent': accent,
    '--accent-rgb': `${rgb.r} ${rgb.g} ${rgb.b}`,
    '--accent-strong': accentStrong,
    '--accent-ink': accentInk,
    '--on-accent': onAccentColor(accent),
  }

  if (dark) {
    tokens['--wp-sky-a'] = hsl(h, darkSat, 12)
    tokens['--wp-sky-b'] = hsl(h + 18, darkSat, 8)
    tokens['--wp-glow-1'] = hsl(h, clamp(s, 40, 85), 62, 0.26)
    tokens['--wp-glow-2'] = hsl(h + 55, clamp(s, 35, 75), 58, 0.14)
    tokens['--wp-far'] = hsl(h, clamp(s * 0.55, 24, 55), 26)
    tokens['--wp-mid'] = hsl(h + 16, clamp(s * 0.55, 24, 55), 40)
    tokens['--wp-near'] = hsl(h, clamp(s * 0.45, 20, 45), 7)
    tokens['--wp-pattern'] = hsl(h, clamp(s * 0.5, 20, 50), 82)
    tokens['--wp-disc'] = hsl(h + 8, clamp(s, 45, 85), 80)
  } else {
    tokens['--wp-sky-a'] = hsl(h, lightSat, 86)
    tokens['--wp-sky-b'] = hsl(h + 20, lightSat, 90)
    tokens['--wp-glow-1'] = hsl(h, clamp(s, 40, 85), 70, 0.32)
    tokens['--wp-glow-2'] = hsl(h + 55, clamp(s, 35, 75), 68, 0.18)
    tokens['--wp-far'] = hsl(h, clamp(s * 0.55, 24, 55), 42)
    tokens['--wp-mid'] = hsl(h + 16, clamp(s * 0.55, 24, 60), 50)
    tokens['--wp-near'] = hsl(h, clamp(s * 0.5, 24, 50), 22)
    tokens['--wp-pattern'] = hsl(h, clamp(s * 0.5, 20, 55), 88)
    tokens['--wp-disc'] = hsl(h + 8, clamp(s, 45, 85), 93)
  }

  return tokens
}

export function customColorPreview(color: string, theme: ResolvedTheme): [string, string, string] {
  const tokens = deriveCustomTokens(color, theme)
  return [
    tokens['--wp-sky-a'] ?? '#fbfaf7',
    tokens['--accent'] ?? '#e2a63e',
    theme === 'dark'
      ? (tokens['--accent-strong'] ?? '#f1f0eb')
      : (tokens['--accent-ink'] ?? '#1b1d1b'),
  ]
}
