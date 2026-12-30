import { useState } from 'react'
import { PageControls } from '@/app/PageControls'
import { BrandMark } from '@/components/BrandMark'
import { WallpaperLayer } from '@/features/appearance/WallpaperLayer'
import { FocusMode } from '@/features/focus/FocusMode'
import { BentoGrid } from '@/features/layout/BentoGrid'
import { LAYOUT_KEY, normalizeLayout } from '@/features/layout/layout-store'
import { SearchBar } from '@/features/search/SearchBar'
import { SettingsDialog } from '@/features/settings/SettingsDialog'
import { useI18n } from '@/lib/i18n'
import { useStorageSlice } from '@/lib/storage'

export function Page() {
  const { t } = useI18n()
  const layoutSlice = useStorageSlice(LAYOUT_KEY, normalizeLayout)
  const [editing, setEditing] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [focusOpen, setFocusOpen] = useState(false)

  const openFocus = () => {
    setEditing(false)
    setSettingsOpen(false)
    setFocusOpen(true)
  }

  return (
    <div className="page" data-editing={editing ? 'true' : undefined}>
      <WallpaperLayer />
      {focusOpen ? (
        <FocusMode onExit={() => setFocusOpen(false)} />
      ) : (
        <>
          <div className="page-inner">
            <div className="top-area">
              <div className="masthead">
                <BrandMark className="masthead-mark" />
                <span className="masthead-copy">
                  <span className="masthead-name">{t('app.brandName')}</span>
                  <span className="masthead-tagline">{t('app.brandLine')}</span>
                </span>
              </div>
              <SearchBar />
              <PageControls
                editing={editing}
                onToggleEditing={() => setEditing((value) => !value)}
                onOpenSettings={() => setSettingsOpen(true)}
                onOpenFocus={openFocus}
              />
            </div>
            {editing ? (
              <p className="edit-helper" id="edit-helper">
                {t('page.editHelper')}
              </p>
            ) : null}
            <BentoGrid
              layout={layoutSlice.value}
              onLayoutChange={(next) => layoutSlice.setValue(next)}
              editing={editing}
              onExitEditing={() => setEditing(false)}
              helperId={editing ? 'edit-helper' : undefined}
            />
          </div>
          <SettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} />
        </>
      )}
    </div>
  )
}
