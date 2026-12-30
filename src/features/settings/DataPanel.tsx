import { Download, LoaderCircle, RotateCcw, Upload } from 'lucide-react'
import { type ChangeEvent, useRef, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import {
  applyBackupImport,
  downloadBackup,
  importBackupText,
  resetAllData,
} from '@/features/backup/backup-io'
import {
  type BackupData,
  type ImportErrorCode,
  type ImportSummary,
  MAX_BACKUP_BYTES,
} from '@/features/backup/backup-schema'
import { type MessageKey, useI18n } from '@/lib/i18n'

interface PendingImport {
  data: BackupData
  wallpaperBlob: Blob | null
  summary: ImportSummary
  fileName: string
}

export function DataPanel() {
  const { t, n } = useI18n()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [exporting, setExporting] = useState(false)
  const [exported, setExported] = useState(false)
  const [exportFailed, setExportFailed] = useState(false)
  const [errors, setErrors] = useState<ImportErrorCode[]>([])
  const [pendingImport, setPendingImport] = useState<PendingImport | null>(null)
  const [busy, setBusy] = useState(false)
  const [resetOpen, setResetOpen] = useState(false)

  const handleExport = async () => {
    setExporting(true)
    setExported(false)
    setExportFailed(false)
    try {
      await downloadBackup()
      setExported(true)
    } catch {
      setExportFailed(true)
    } finally {
      setExporting(false)
    }
  }

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setErrors([])
    setExported(false)
    setExportFailed(false)
    if (file.size > MAX_BACKUP_BYTES) {
      setErrors(['fileTooLarge'])
      return
    }
    let text: string
    try {
      text = await file.text()
    } catch {
      setErrors(['read'])
      return
    }
    const result = importBackupText(text)
    if (!result.ok) {
      setErrors(result.errors)
      return
    }
    setPendingImport({
      data: result.data,
      wallpaperBlob: result.wallpaperBlob,
      summary: result.summary,
      fileName: file.name,
    })
  }

  const confirmImport = async () => {
    const pending = pendingImport
    if (!pending || busy) return
    setBusy(true)
    try {
      await applyBackupImport(pending.data, pending.wallpaperBlob)
      window.location.reload()
    } finally {
      setBusy(false)
    }
  }

  const confirmReset = async () => {
    if (busy) return
    setBusy(true)
    try {
      await resetAllData()
      window.location.reload()
    } finally {
      setBusy(false)
    }
  }

  const pendingSummaryLines = pendingImport
    ? [
        t('settings.data.summaryShortcuts', { count: n(pendingImport.summary.shortcuts) }),
        t('settings.data.summaryFeeds', { count: n(pendingImport.summary.feeds) }),
        t('settings.data.summaryMoods', { count: n(pendingImport.summary.moodDays) }),
        ...(pendingImport.summary.hasNote ? [t('settings.data.summaryNote')] : []),
        t('settings.data.summaryTodos', { count: n(pendingImport.summary.todos) }),
        t('settings.data.summaryFocusSessions', {
          count: n(pendingImport.summary.focusSessions),
        }),
        t('settings.data.summaryLayout', { count: n(pendingImport.summary.visibleWidgets) }),
        pendingImport.summary.hasWallpaper
          ? t('settings.data.summaryWallpaper')
          : t('settings.data.summaryNoWallpaper'),
      ]
    : []

  return (
    <div className="settings-sections">
      <section className="settings-section">
        <h3 className="settings-section-title">{t('settings.data.exportTitle')}</h3>
        <p className="hint">{t('settings.data.exportBody')}</p>
        <div className="settings-actions">
          <Button
            variant="primary"
            size="sm"
            onClick={() => void handleExport()}
            disabled={exporting}
          >
            {exporting ? (
              <LoaderCircle size={14} className="spin" aria-hidden="true" />
            ) : (
              <Download size={14} strokeWidth={2} aria-hidden="true" />
            )}
            {t('settings.data.export')}
          </Button>
        </div>
        {exported ? (
          <p className="dialog-success" role="status">
            {t('settings.data.exported')}
          </p>
        ) : null}
        {exportFailed ? (
          <p className="dialog-error" role="status">
            {t('settings.data.exportError')}
          </p>
        ) : null}
      </section>

      <section className="settings-section">
        <h3 className="settings-section-title">{t('settings.data.importTitle')}</h3>
        <p className="hint">{t('settings.data.importBody')}</p>
        <input
          ref={fileInputRef}
          id="backup-file"
          type="file"
          accept=".json,application/json"
          className="sr-only"
          onChange={(event) => {
            void handleFile(event)
          }}
        />
        <div className="settings-actions">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            disabled={busy}
          >
            <Upload size={14} strokeWidth={2} aria-hidden="true" />
            {t('settings.data.import')}
          </Button>
        </div>
        {errors.length > 0 ? (
          <div className="dialog-error" role="alert">
            <p className="import-error-title">{t('settings.data.importErrorTitle')}</p>
            <ul className="import-error-list">
              {errors.map((code) => (
                <li key={code}>{t(`import.error.${code}` as MessageKey)}</li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>

      <section className="settings-section">
        <h3 className="settings-section-title">{t('settings.data.resetTitle')}</h3>
        <p className="hint">{t('settings.data.resetBody')}</p>
        <div className="settings-actions">
          <Button
            variant="dangerGhost"
            size="sm"
            onClick={() => setResetOpen(true)}
            disabled={busy}
          >
            <RotateCcw size={14} strokeWidth={2} aria-hidden="true" />
            {t('settings.data.reset')}
          </Button>
        </div>
      </section>

      <ConfirmDialog
        open={pendingImport !== null}
        onClose={() => {
          if (!busy) setPendingImport(null)
        }}
        onConfirm={() => {
          void confirmImport()
        }}
        title={t('settings.data.importConfirmTitle')}
        message={
          pendingImport
            ? [
                t('settings.data.importConfirmBody'),
                '',
                ...pendingSummaryLines,
                '',
                t('settings.data.importConfirmNote', { name: pendingImport.fileName }),
              ].join('\n')
            : ''
        }
        confirmLabel={t('settings.data.importReplace')}
        busy={busy}
      />

      <ConfirmDialog
        open={resetOpen}
        onClose={() => {
          if (!busy) setResetOpen(false)
        }}
        onConfirm={() => {
          void confirmReset()
        }}
        title={t('settings.data.resetConfirmTitle')}
        message={t('settings.data.resetConfirmBody')}
        confirmLabel={t('settings.data.resetConfirm')}
        danger
        busy={busy}
      />
    </div>
  )
}
