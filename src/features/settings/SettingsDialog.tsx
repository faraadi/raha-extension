import {
  Database,
  LayoutGrid,
  type LucideIcon,
  Palette,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { BrandMark } from '@/components/BrandMark'
import { Dialog } from '@/components/ui/Dialog'
import { AppearancePanel } from '@/features/appearance/AppearancePanel'
import { type MessageKey, useI18n } from '@/lib/i18n'
import { DataPanel } from './DataPanel'
import { GeneralPanel } from './GeneralPanel'
import { PrivacyPanel } from './PrivacyPanel'
import { WidgetsPanel } from './WidgetsPanel'

type SettingsTab = 'general' | 'appearance' | 'widgets' | 'privacy' | 'data'

const TABS: ReadonlyArray<{ id: SettingsTab; icon: LucideIcon; labelKey: MessageKey }> = [
  { id: 'general', icon: SlidersHorizontal, labelKey: 'settings.tab.general' },
  { id: 'appearance', icon: Palette, labelKey: 'settings.tab.appearance' },
  { id: 'widgets', icon: LayoutGrid, labelKey: 'settings.tab.widgets' },
  { id: 'privacy', icon: ShieldCheck, labelKey: 'settings.tab.privacy' },
  { id: 'data', icon: Database, labelKey: 'settings.tab.data' },
]

export function SettingsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useI18n()
  const [tab, setTab] = useState<SettingsTab>('general')

  useEffect(() => {
    if (open) setTab('general')
  }, [open])

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t('settings.title')}
      size="xl"
      className="settings-dialog"
    >
      <div className="settings-layout">
        <nav className="settings-nav scroll-thin" aria-label={t('settings.title')}>
          {TABS.map((entry) => {
            const Icon = entry.icon
            const active = tab === entry.id
            return (
              <button
                key={entry.id}
                type="button"
                className="settings-tab"
                data-on={active}
                aria-current={active ? 'page' : undefined}
                onClick={() => setTab(entry.id)}
              >
                <Icon size={16} strokeWidth={1.8} aria-hidden="true" />
                <span>{t(entry.labelKey)}</span>
              </button>
            )
          })}
          <div className="settings-brand">
            <BrandMark className="settings-brand-mark" />
            <span className="settings-brand-copy">
              <span className="settings-wordmark">{t('app.brandName')}</span>
              <span className="settings-tagline">{t('app.brandLine')}</span>
            </span>
          </div>
        </nav>
        <div className="settings-content scroll-thin">
          {tab === 'general' ? <GeneralPanel /> : null}
          {tab === 'appearance' ? <AppearancePanel /> : null}
          {tab === 'widgets' ? <WidgetsPanel /> : null}
          {tab === 'privacy' ? <PrivacyPanel /> : null}
          {tab === 'data' ? <DataPanel /> : null}
        </div>
      </div>
    </Dialog>
  )
}
