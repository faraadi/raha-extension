import type { Settings } from '@/features/settings/settings'
import { CUSTOM_COLOR_TOKEN_KEYS, deriveCustomTokens, normalizeHexColor } from './custom-color'
import type { ThemeMode } from './palettes'

export type ResolvedTheme = 'dark' | 'light'

export function systemPrefersLight(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  try {
    return window.matchMedia('(prefers-color-scheme: light)').matches
  } catch {
    return false
  }
}

export function resolveTheme(mode: ThemeMode): ResolvedTheme {
  if (mode === 'light' || mode === 'dark') return mode
  return systemPrefersLight() ? 'light' : 'dark'
}

export function applyThemeToDocument(appearance: Settings['appearance']): ResolvedTheme {
  const theme = resolveTheme(appearance.theme)
  if (typeof document !== 'undefined') {
    const root = document.documentElement
    root.dataset.theme = theme
    root.dataset.palette = appearance.palette
    root.dataset.pattern = appearance.pattern ? 'on' : 'off'
    root.dataset.font = appearance.fontFamily
    root.dataset.fontSize = appearance.fontSize
    for (const key of CUSTOM_COLOR_TOKEN_KEYS) root.style.removeProperty(key)
    const customColor = normalizeHexColor(appearance.customColor)
    if (customColor) {
      const tokens = deriveCustomTokens(customColor, theme)
      for (const [key, value] of Object.entries(tokens)) root.style.setProperty(key, value)
    }
  }
  return theme
}
