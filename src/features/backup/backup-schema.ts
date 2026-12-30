import { type CompanionState, normalizeCompanion } from '@/features/companion/companion-store'
import { type FocusState, normalizeFocusState } from '@/features/focus/focus-store'
import { type LayoutState, WIDGET_IDS } from '@/features/layout/grid-engine'
import { normalizeLayout } from '@/features/layout/layout-store'
import { type LinksState, normalizeLinks } from '@/features/links/links-store'
import { type NotesState, normalizeNotes } from '@/features/notes/notes-store'
import { type FeedsState, normalizeFeeds } from '@/features/reading/feeds-store'
import { normalizeSettings, type Settings } from '@/features/settings/settings'

export const BACKUP_APP = 'raha'
export const BACKUP_SCHEMA = 1
export const MAX_BACKUP_BYTES = 12 * 1024 * 1024
export const MAX_BACKUP_WALLPAPER_BYTES = 4 * 1024 * 1024
export const ALLOWED_WALLPAPER_MIME = ['image/webp', 'image/jpeg', 'image/png'] as const

export type ImportErrorCode =
  | 'fileTooLarge'
  | 'read'
  | 'invalidJson'
  | 'wrongApp'
  | 'unsupportedSchema'
  | 'invalidData'
  | 'wallpaperTooLarge'
  | 'invalidWallpaper'
  | 'badBase64'

export interface BackupWallpaper {
  mime: string
  dataBase64: string
  width: number
  height: number
}

export interface BackupData {
  settings: Settings
  layout: LayoutState
  links: LinksState
  feeds: FeedsState
  companion: CompanionState
  notes: NotesState
  focus: FocusState
  wallpaper: BackupWallpaper | null
}

export interface ImportSummary {
  shortcuts: number
  feeds: number
  moodDays: number
  todos: number
  hasNote: boolean
  focusSessions: number
  visibleWidgets: number
  hasWallpaper: boolean
}

export type ImportResult =
  | {
      ok: true
      data: BackupData
      summary: ImportSummary
      wallpaperBlob: Blob | null
    }
  | { ok: false; errors: ImportErrorCode[] }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  }
  return btoa(binary)
}

export function decodeBase64Strict(input: string): Uint8Array | null {
  const cleaned = input.replace(/\s+/g, '')
  if (!cleaned || cleaned.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(cleaned)) {
    return null
  }
  try {
    const binary = atob(cleaned)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
    return bytes
  } catch {
    return null
  }
}

export function validateBackup(raw: unknown, todayKey: string): ImportResult {
  if (!isRecord(raw)) return { ok: false, errors: ['invalidData'] }
  if (raw.app !== BACKUP_APP) return { ok: false, errors: ['wrongApp'] }
  if (raw.schema !== BACKUP_SCHEMA) return { ok: false, errors: ['unsupportedSchema'] }
  const data = raw.data
  if (!isRecord(data)) return { ok: false, errors: ['invalidData'] }

  const settingsRaw = data.settings
  const layoutRaw = data.layout
  const linksRaw = data.links
  const feedsRaw = data.feeds
  const companionRaw = data.companion
  const notesRaw = data.notes
  const focusRaw = data.focus
  const validSlices =
    isRecord(settingsRaw) &&
    isRecord(layoutRaw) &&
    isRecord(layoutRaw.widgets) &&
    isRecord(linksRaw) &&
    Array.isArray(linksRaw.items) &&
    isRecord(feedsRaw) &&
    Array.isArray(feedsRaw.items) &&
    isRecord(companionRaw) &&
    (notesRaw === undefined || isRecord(notesRaw)) &&
    (focusRaw === undefined || isRecord(focusRaw))
  if (!validSlices) return { ok: false, errors: ['invalidData'] }

  const settings = normalizeSettings(settingsRaw)
  const layout = normalizeLayout(layoutRaw)
  const links = normalizeLinks(linksRaw)
  const feeds = normalizeFeeds(feedsRaw)
  const companion = normalizeCompanion(companionRaw, todayKey)
  const notes = normalizeNotes(notesRaw)
  const focus = normalizeFocusState(focusRaw)

  const errors: ImportErrorCode[] = []
  let wallpaper: BackupWallpaper | null = null
  let wallpaperBlob: Blob | null = null

  if (data.wallpaper !== null && data.wallpaper !== undefined) {
    const candidate = data.wallpaper
    const width = isRecord(candidate) ? Number(candidate.width) : Number.NaN
    const height = isRecord(candidate) ? Number(candidate.height) : Number.NaN
    const validMeta =
      isRecord(candidate) &&
      typeof candidate.mime === 'string' &&
      (ALLOWED_WALLPAPER_MIME as readonly string[]).includes(candidate.mime) &&
      typeof candidate.dataBase64 === 'string' &&
      Number.isFinite(width) &&
      Number.isFinite(height) &&
      width > 0 &&
      height > 0 &&
      width <= 10_000 &&
      height <= 10_000
    if (!validMeta) {
      errors.push('invalidWallpaper')
    } else {
      const mime = candidate.mime as string
      const dataBase64 = (candidate.dataBase64 as string).replace(/\s+/g, '')
      const padding = dataBase64.endsWith('==') ? 2 : dataBase64.endsWith('=') ? 1 : 0
      const estimatedBytes = Math.floor((dataBase64.length * 3) / 4) - padding
      if (estimatedBytes > MAX_BACKUP_WALLPAPER_BYTES) {
        errors.push('wallpaperTooLarge')
      } else {
        const bytes = decodeBase64Strict(dataBase64)
        if (!bytes) {
          errors.push('badBase64')
        } else if (bytes.length > MAX_BACKUP_WALLPAPER_BYTES) {
          errors.push('wallpaperTooLarge')
        } else {
          wallpaper = { mime, dataBase64, width, height }
          wallpaperBlob = new Blob([new Uint8Array(bytes).buffer], { type: mime })
        }
      }
    }
  }

  if (errors.length > 0) return { ok: false, errors }

  if (!wallpaper && settings.appearance.wallpaperId === 'custom') {
    settings.appearance.wallpaperId = 'ambient'
  }

  const focusSessions = Object.values(focus.stats.days).reduce((sum, day) => sum + day.sessions, 0)
  const summary: ImportSummary = {
    shortcuts: links.items.length,
    feeds: feeds.items.length,
    moodDays: Object.keys(companion.moodHistory).length,
    todos: notes.todos.length,
    hasNote: notes.note.trim().length > 0,
    focusSessions,
    visibleWidgets: WIDGET_IDS.filter((id) => layout.widgets[id].visible).length,
    hasWallpaper: wallpaper !== null,
  }

  return {
    ok: true,
    data: { settings, layout, links, feeds, companion, notes, focus, wallpaper },
    summary,
    wallpaperBlob,
  }
}

export function validateBackupText(text: string, todayKey: string): ImportResult {
  let raw: unknown
  try {
    raw = JSON.parse(text) as unknown
  } catch {
    return { ok: false, errors: ['invalidJson'] }
  }
  return validateBackup(raw, todayKey)
}
