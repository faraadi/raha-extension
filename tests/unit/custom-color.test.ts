import { describe, expect, it } from 'vitest'
import {
  CUSTOM_COLOR_TOKEN_KEYS,
  contrastRatio,
  customColorPreview,
  deriveCustomTokens,
  normalizeHexColor,
} from '@/features/appearance/custom-color'

const DARK_SURFACES = ['#171a20', '#171233']
const LIGHT_SURFACES = ['#f6eedb', '#f8f1e0', '#fbfaf7']
const SAMPLES = [
  '#e2a63e',
  '#3d63e6',
  '#808080',
  '#000000',
  '#ffffff',
  '#f25c9a',
  '#34d399',
  '#7c3aed',
  '#e11d48',
  '#123456',
  '#fefefe',
  '#111111',
]

describe('custom accent color helpers', () => {
  it('normalizes hex input and rejects junk', () => {
    expect(normalizeHexColor('#ABC')).toBe('#aabbcc')
    expect(normalizeHexColor('  #E2A63E ')).toBe('#e2a63e')
    expect(normalizeHexColor('e2a63e')).toBe('#e2a63e')
    expect(normalizeHexColor('#12')).toBeNull()
    expect(normalizeHexColor('#12345g')).toBeNull()
    expect(normalizeHexColor('red')).toBeNull()
    expect(normalizeHexColor(null)).toBeNull()
    expect(normalizeHexColor(42)).toBeNull()
  })

  it('derives accessible accent pairs for any color in both themes', () => {
    for (const color of SAMPLES) {
      for (const theme of ['dark', 'light'] as const) {
        const tokens = deriveCustomTokens(color, theme)
        for (const key of CUSTOM_COLOR_TOKEN_KEYS) {
          expect(tokens[key], `${theme} ${key} ${color}`).toBeTruthy()
        }
        expect(tokens['--accent']).toBe(color)
        expect(
          contrastRatio(tokens['--accent'] as string, tokens['--on-accent'] as string),
        ).toBeGreaterThanOrEqual(4.5)
        for (const surface of LIGHT_SURFACES) {
          expect(
            contrastRatio(tokens['--accent-ink'] as string, surface),
            `${color} accent-ink on ${surface}`,
          ).toBeGreaterThanOrEqual(4.5)
        }
        if (theme === 'dark') {
          for (const surface of DARK_SURFACES) {
            expect(
              contrastRatio(tokens['--accent-strong'] as string, surface),
              `${color} accent-strong on ${surface}`,
            ).toBeGreaterThanOrEqual(4.5)
          }
        }
      }
    }
  })

  it('returns three preview swatches per theme', () => {
    expect(customColorPreview('#3d63e6', 'dark')).toHaveLength(3)
    expect(customColorPreview('#3d63e6', 'light')).toHaveLength(3)
  })
})
