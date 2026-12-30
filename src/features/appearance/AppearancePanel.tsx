import { ImagePlus, LoaderCircle, Trash2, Upload } from 'lucide-react'
import { type ChangeEvent, type FormEvent, useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Segmented } from '@/components/ui/Segmented'
import { SwitchRow } from '@/components/ui/Switch'
import { useSettings } from '@/features/settings/SettingsProvider'
import type { Settings } from '@/features/settings/settings'
import { type MessageKey, useI18n } from '@/lib/i18n'
import { deleteStoredWallpaper } from '@/lib/idb'
import { customColorPreview, normalizeHexColor } from './custom-color'
import { FONT_FAMILIES, FONT_SIZE_IDS, type FontFamilyId, type FontSizeId } from './fonts'
import {
  DIM_IDS,
  PALETTES,
  SCENES,
  type SceneId,
  sceneSupportsPattern,
  THEME_MODES,
  type WallpaperId,
} from './palettes'
import { useResolvedTheme } from './ThemeProvider'
import {
  notifyWallpaperChanged,
  saveCustomWallpaperFile,
  type WallpaperUploadError,
} from './upload'
import { useCustomWallpaperUrl } from './useCustomWallpaperUrl'
import { SceneThumbnail } from './WallpaperLayer'

const UPLOAD_ERROR_KEYS: Record<WallpaperUploadError, MessageKey> = {
  type: 'settings.appearance.uploadErrorType',
  size: 'settings.appearance.uploadErrorSize',
  decode: 'settings.appearance.uploadErrorDecode',
  storage: 'settings.appearance.uploadErrorStorage',
}

export function AppearancePanel() {
  const { settings, update } = useSettings()
  const { t } = useI18n()
  const resolvedTheme = useResolvedTheme()
  const customUrl = useCustomWallpaperUrl(true)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<MessageKey | null>(null)
  const [hexDraft, setHexDraft] = useState(settings.appearance.customColor ?? '')
  const [hexError, setHexError] = useState(false)
  const appearance = settings.appearance
  const customColor = appearance.customColor
  const customActive = customColor !== null
  const paletteAccent = PALETTES.find((palette) => palette.id === appearance.palette)?.preview[
    resolvedTheme
  ][1]
  const customPreview =
    customActive && customColor ? customColorPreview(customColor, resolvedTheme) : null

  useEffect(() => {
    setHexDraft(customColor ?? '')
    setHexError(false)
  }, [customColor])

  const patchAppearance = (patch: Partial<Settings['appearance']>) => {
    update((previous) => ({
      ...previous,
      appearance: { ...previous.appearance, ...patch },
    }))
  }

  const applyCustomColor = (raw: string) => {
    const normalized = normalizeHexColor(raw)
    if (!normalized) {
      setHexError(true)
      return
    }
    setHexError(false)
    patchAppearance({ customColor: normalized })
  }

  const submitHexColor = (event: FormEvent) => {
    event.preventDefault()
    applyCustomColor(hexDraft)
  }

  const selectWallpaper = (id: WallpaperId) => {
    setUploadError(null)
    patchAppearance({ wallpaperId: id })
  }

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setUploading(true)
    setUploadError(null)
    const result = await saveCustomWallpaperFile(file)
    setUploading(false)
    if (!result.ok) {
      setUploadError(UPLOAD_ERROR_KEYS[result.error])
      return
    }
    patchAppearance({ wallpaperId: 'custom' })
  }

  const removeCustom = async () => {
    setUploadError(null)
    await deleteStoredWallpaper()
    notifyWallpaperChanged()
    if (appearance.wallpaperId === 'custom') patchAppearance({ wallpaperId: 'ambient' })
  }

  const patternsSupported = sceneSupportsPattern(appearance.wallpaperId)

  return (
    <div className="settings-sections">
      <section className="settings-section">
        <h3 className="settings-section-title">{t('settings.appearance.theme')}</h3>
        <Segmented
          value={appearance.theme}
          onChange={(value) => patchAppearance({ theme: value })}
          label={t('settings.appearance.theme')}
          options={THEME_MODES.map((value) => ({ value, label: t(`theme.${value}`) }))}
        />
      </section>

      <section className="settings-section">
        <h3 className="settings-section-title">{t('settings.appearance.typography')}</h3>
        <label className="label" htmlFor="settings-font-family">
          {t('settings.appearance.fontFamily')}
        </label>
        <select
          id="settings-font-family"
          className="select settings-select"
          value={appearance.fontFamily}
          onChange={(event) => patchAppearance({ fontFamily: event.target.value as FontFamilyId })}
        >
          {FONT_FAMILIES.map((font) => (
            <option key={font.id} value={font.id}>
              {t(font.labelKey)}
            </option>
          ))}
        </select>
        <span className="label">{t('settings.appearance.fontSize')}</span>
        <Segmented
          value={appearance.fontSize}
          onChange={(value) => patchAppearance({ fontSize: value as FontSizeId })}
          label={t('settings.appearance.fontSize')}
          options={FONT_SIZE_IDS.map((value) => ({
            value,
            label: t(`fontSize.${value}`),
          }))}
        />
      </section>

      <section className="settings-section">
        <h3 className="settings-section-title">{t('settings.appearance.palette')}</h3>
        <div className="palette-grid">
          {PALETTES.map((palette) => {
            const active = !customActive && appearance.palette === palette.id
            const colors = palette.preview[resolvedTheme]
            return (
              <button
                key={palette.id}
                type="button"
                className="palette-card"
                data-on={active}
                aria-pressed={active}
                onClick={() => patchAppearance({ palette: palette.id, customColor: null })}
              >
                <span className="palette-swatches" aria-hidden="true">
                  <i style={{ background: colors[0] }} />
                  <i style={{ background: colors[1] }} />
                  <i style={{ background: colors[2] }} />
                </span>
                <span className="palette-name">{t(palette.labelKey)}</span>
                <span className="palette-desc">{t(palette.descKey)}</span>
              </button>
            )
          })}
        </div>
        <div className="custom-color-card" data-on={customActive}>
          <span className="custom-color-preview" aria-hidden="true">
            <i style={{ background: customPreview?.[0] ?? 'var(--surface-solid)' }} />
            <i style={{ background: customPreview?.[1] ?? paletteAccent ?? 'var(--accent)' }} />
            <i style={{ background: customPreview?.[2] ?? 'var(--text)' }} />
          </span>
          <div className="custom-color-main">
            <span className="custom-color-title">{t('palette.custom')}</span>
            <span className="custom-color-desc">{t('settings.appearance.customColorHint')}</span>
            <form className="custom-color-form" onSubmit={submitHexColor}>
              <input
                id="custom-color-input"
                type="color"
                className="custom-color-picker"
                value={normalizeHexColor(customColor) ?? paletteAccent ?? '#e2a63e'}
                onChange={(event) => {
                  setHexDraft(event.target.value)
                  applyCustomColor(event.target.value)
                }}
                aria-label={t('settings.appearance.customColor')}
              />
              <label className="sr-only" htmlFor="custom-color-hex">
                {t('settings.appearance.customColorHex')}
              </label>
              <input
                id="custom-color-hex"
                className="input custom-color-hex ltr"
                value={hexDraft}
                onChange={(event) => {
                  setHexDraft(event.target.value)
                  setHexError(false)
                }}
                placeholder="#E2A63E"
                maxLength={7}
                spellCheck={false}
                autoComplete="off"
                aria-invalid={hexError || undefined}
              />
              <Button type="submit" variant="ghost" size="sm">
                {t('settings.appearance.customColorApply')}
              </Button>
              {customActive ? (
                <Button
                  type="button"
                  variant="quiet"
                  size="sm"
                  onClick={() => patchAppearance({ customColor: null })}
                >
                  {t('settings.appearance.customColorReset')}
                </Button>
              ) : null}
            </form>
            {hexError ? (
              <p className="field-error" role="status">
                {t('settings.appearance.customColorInvalid')}
              </p>
            ) : null}
          </div>
        </div>
      </section>

      <section className="settings-section">
        <h3 className="settings-section-title">{t('settings.appearance.wallpaper')}</h3>
        <div className="scene-grid">
          {SCENES.map((scene) => {
            const active = appearance.wallpaperId === scene.id
            return (
              <button
                key={scene.id}
                type="button"
                className="scene-option"
                data-on={active}
                aria-pressed={active}
                onClick={() => selectWallpaper(scene.id)}
              >
                <SceneThumbnail id={scene.id as SceneId} />
                <span>{t(scene.labelKey)}</span>
              </button>
            )
          })}
          <div className="scene-custom">
            {customUrl ? (
              <button
                type="button"
                className="scene-option"
                data-on={appearance.wallpaperId === 'custom'}
                aria-pressed={appearance.wallpaperId === 'custom'}
                onClick={() => selectWallpaper('custom')}
              >
                <span
                  className="wp-thumb wp-thumb-custom"
                  style={{ backgroundImage: `url("${customUrl}")` }}
                  aria-hidden="true"
                />
                <span>{t('scene.custom')}</span>
              </button>
            ) : (
              <div className="scene-option scene-option-static">
                <span className="wp-thumb wp-thumb-empty" aria-hidden="true">
                  <ImagePlus size={22} strokeWidth={1.6} />
                </span>
                <span>{t('scene.custom')}</span>
              </div>
            )}
            <div className="scene-custom-actions">
              <input
                ref={fileInputRef}
                id="wallpaper-file"
                type="file"
                accept="image/png,image/jpeg,image/webp,image/avif"
                className="sr-only"
                onChange={(event) => {
                  void handleFile(event)
                }}
              />
              <Button
                variant="ghost"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
              >
                {uploading ? (
                  <LoaderCircle size={14} className="spin" aria-hidden="true" />
                ) : (
                  <Upload size={14} strokeWidth={1.9} aria-hidden="true" />
                )}
                {uploading
                  ? t('settings.appearance.uploading')
                  : customUrl
                    ? t('settings.appearance.replace')
                    : t('settings.appearance.upload')}
              </Button>
              {customUrl ? (
                <Button
                  variant="quiet"
                  size="sm"
                  onClick={() => {
                    void removeCustom()
                  }}
                >
                  <Trash2 size={14} strokeWidth={1.9} aria-hidden="true" />
                  {t('settings.appearance.remove')}
                </Button>
              ) : null}
            </div>
          </div>
        </div>
        <p className="hint">{t('settings.appearance.customHint')}</p>
        {uploadError ? (
          <p className="field-error" role="status">
            {t(uploadError)}
          </p>
        ) : null}
      </section>

      <section className="settings-section">
        <h3 className="settings-section-title">{t('settings.appearance.dim')}</h3>
        <Segmented
          value={appearance.dim}
          onChange={(value) => patchAppearance({ dim: value })}
          label={t('settings.appearance.dim')}
          options={DIM_IDS.map((value) => ({ value, label: t(`dim.${value}`) }))}
        />
        <SwitchRow
          label={t('settings.appearance.pattern')}
          description={patternsSupported ? undefined : t('settings.appearance.patternDisabled')}
          checked={appearance.pattern && patternsSupported}
          disabled={!patternsSupported}
          onChange={(next) => patchAppearance({ pattern: next })}
        />
      </section>
    </div>
  )
}
