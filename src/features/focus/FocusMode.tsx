import { BarChart3, ChevronLeft, ChevronRight, Settings2, Timer, Volume2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { BrandMark } from '@/components/BrandMark'
import { IconButton } from '@/components/ui/Button'
import { useI18n } from '@/lib/i18n'
import { useFocus } from './FocusProvider'
import { FocusSettingsDialog } from './FocusSettingsDialog'
import { FocusStatsView } from './FocusStatsView'
import { FocusTimerView } from './FocusTimerView'
import { SoundLibraryView } from './SoundLibraryView'

type FocusTab = 'focus' | 'sounds' | 'stats'
const FOCUS_TABS: readonly FocusTab[] = ['focus', 'sounds', 'stats']
const TAB_IDS: Record<FocusTab, { tab: string; panel: string }> = {
  focus: { tab: 'focus-tab-focus', panel: 'focus-panel-focus' },
  sounds: { tab: 'focus-tab-sounds', panel: 'focus-panel-sounds' },
  stats: { tab: 'focus-tab-stats', panel: 'focus-panel-stats' },
}

function TabIcon({ tab }: { tab: FocusTab }) {
  if (tab === 'sounds') return <Volume2 size={16} strokeWidth={1.9} aria-hidden="true" />
  if (tab === 'stats') return <BarChart3 size={16} strokeWidth={1.9} aria-hidden="true" />
  return <Timer size={16} strokeWidth={1.9} aria-hidden="true" />
}

export function FocusMode({ onExit }: { onExit: () => void }) {
  const { t, dir } = useI18n()
  const { state, ready } = useFocus()
  const [tab, setTab] = useState<FocusTab>('focus')
  const [settingsOpen, setSettingsOpen] = useState(false)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      if (document.querySelector('dialog[open]')) return
      const target = event.target as HTMLElement | null
      const tag = target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return
      }
      onExit()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onExit])

  return (
    <div
      className="focus-shell"
      data-phase={state.timer.phase}
      data-ready={ready ? 'true' : undefined}
    >
      <div className="focus-backdrop" aria-hidden="true">
        <svg
          className="focus-scene"
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
          focusable="false"
        >
          <circle className="focus-scene-sun" cx="1120" cy="250" r="150" />
          <circle className="focus-scene-ring" cx="1120" cy="250" r="205" />
          <path
            className="focus-scene-arch"
            d="M690 720V440c0-150 70-250 190-250s190 100 190 250v280h-70V450c0-110-48-188-120-188s-120 78-120 188v270z"
          />
          <path
            className="focus-scene-hill-far"
            d="M0 700c220-130 420-140 660-30s480 80 780-40v270H0z"
          />
          <path
            className="focus-scene-hill-mid"
            d="M0 770c260-90 460-70 700 20s470 70 740-20v130H0z"
          />
          <path
            className="focus-scene-hill-near"
            d="M0 850c300-70 560-60 840 10s420 20 600-10v50H0z"
          />
          <g className="focus-scene-trees">
            <path d="M170 790c-34-70-10-160 34-230 44 70 68 160 34 230z" />
            <path d="M310 800c-28-56-8-128 28-184 36 56 56 128 28 184z" />
            <path d="M1270 800c-30-60-9-137 30-197 39 60 60 137 30 197z" />
          </g>
        </svg>
        <div className="focus-backdrop-veil" />
        <div className="wp-grain" />
      </div>

      <header className="focus-header">
        <button
          type="button"
          className="focus-back-btn"
          aria-label={t('focus.close')}
          title={t('focus.close')}
          onClick={onExit}
        >
          {dir === 'rtl' ? (
            <ChevronRight size={17} strokeWidth={2} aria-hidden="true" />
          ) : (
            <ChevronLeft size={17} strokeWidth={2} aria-hidden="true" />
          )}
          <span>{t('focus.close')}</span>
        </button>
        <div className="focus-brand">
          <BrandMark className="focus-brand-mark" />
          <h1 className="focus-heading">{t('focus.title')}</h1>
        </div>
        <div className="focus-header-actions">
          <IconButton
            label={t('focus.settingsAria')}
            className="focus-settings-btn"
            onClick={() => setSettingsOpen(true)}
          >
            <Settings2 size={18} strokeWidth={1.9} aria-hidden="true" />
          </IconButton>
        </div>
      </header>

      <div className="focus-tablist" role="tablist" aria-label={t('focus.tabsAria')}>
        {FOCUS_TABS.map((item) => (
          <button
            key={item}
            id={TAB_IDS[item].tab}
            type="button"
            role="tab"
            className="focus-tab"
            aria-selected={tab === item}
            aria-controls={TAB_IDS[item].panel}
            tabIndex={tab === item ? 0 : -1}
            onClick={() => setTab(item)}
            onKeyDown={(event) => {
              if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
              event.preventDefault()
              const direction = (event.key === 'ArrowRight' ? 1 : -1) * (dir === 'rtl' ? -1 : 1)
              const index = FOCUS_TABS.indexOf(tab)
              const next =
                FOCUS_TABS[(index + direction + FOCUS_TABS.length) % FOCUS_TABS.length] ?? tab
              setTab(next)
              document.getElementById(TAB_IDS[next].tab)?.focus()
            }}
          >
            <TabIcon tab={item} />
            <span>{t(`focus.tab.${item}`)}</span>
          </button>
        ))}
      </div>

      <main
        id={TAB_IDS[tab].panel}
        className="focus-main"
        role="tabpanel"
        aria-labelledby={TAB_IDS[tab].tab}
      >
        {tab === 'focus' ? <FocusTimerView onOpenSounds={() => setTab('sounds')} /> : null}
        {tab === 'sounds' ? <SoundLibraryView /> : null}
        {tab === 'stats' ? <FocusStatsView /> : null}
      </main>

      <FocusSettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  )
}
