import { Page } from '@/app/Page'
import { ThemeProvider } from '@/features/appearance/ThemeProvider'
import { FocusProvider } from '@/features/focus/FocusProvider'
import { SoundStudioProvider } from '@/features/focus/SoundStudioProvider'
import { SettingsProvider, useSettings } from '@/features/settings/SettingsProvider'
import type { Settings } from '@/features/settings/settings'
import { I18nProvider } from '@/lib/i18n'
import { ErrorBoundary } from './ErrorBoundary'

function LocalizedApp() {
  const { settings } = useSettings()
  return (
    <I18nProvider languageSetting={settings.language}>
      <FocusProvider>
        <SoundStudioProvider>
          <Page />
        </SoundStudioProvider>
      </FocusProvider>
    </I18nProvider>
  )
}

function ThemedApp() {
  return (
    <ThemeProvider>
      <LocalizedApp />
    </ThemeProvider>
  )
}

export function App({ initialSettings }: { initialSettings?: Settings }) {
  return (
    <ErrorBoundary>
      <SettingsProvider initial={initialSettings}>
        <ThemedApp />
      </SettingsProvider>
    </ErrorBoundary>
  )
}
