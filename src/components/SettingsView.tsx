import { useEffect, useRef, useState } from 'react'
import {
  disableVaultEncryption,
  enableVaultEncryption,
  getStorageKey,
  isActiveVaultEncrypted,
  loadDatabaseFromImportText,
} from '../db/client'
import { getDesktopDataDir, isDesktopApp } from '../db/desktopStore'
import {
  getActiveWorkspace,
  workspaceFolderName,
} from '../lib/workspaces'
import {
  downloadJsonFile,
  exportWorkspaceDumpAsync,
} from '../db/exportJson'
import {
  checkForAppUpdate,
  getAppVersionLabel,
  installAppUpdate,
  openReleasesPage,
  type UpdateCheckResult,
} from '../lib/appUpdater'
import { getCrashLogPath } from '../lib/crashLog'
import { looksLikeEncryptedVault } from '../lib/vaultCrypto'
import {
  loadCheckOnStartup,
  loadGithubUpdaterToken,
  saveCheckOnStartup,
  saveGithubUpdaterToken,
} from '../lib/updaterPrefs'
import { useCloseBehavior } from '../hooks/useCloseBehavior'
import { useDefaultPage } from '../hooks/useDefaultPage'
import { useI18n } from '../hooks/useI18n'
import { useOfficeArrivalPrompt } from '../hooks/useOfficeArrivalPrompt'
import { useOpenOnCreate } from '../hooks/useOpenOnCreate'
import { useSpellcheck } from '../hooks/useSpellcheck'
import { useTimeTrackingUi } from '../hooks/useTimeTrackingUi'
import { useWorkspaceMode } from '../hooks/useWorkspaceMode'
import type { ThemeMode } from '../hooks/useTheme'
import type { CloseBehavior } from '../lib/closeBehaviorPref'
import {
  defaultPageLabel,
  DEFAULT_PAGE_OPTIONS,
} from '../lib/i18n'
import type { AppLanguage } from '../lib/languagePref'
import type { DefaultPageKind } from '../lib/defaultPagePref'
import type { WorkspaceMode } from '../lib/workspaceModePref'
import { IconMoon, IconSun } from './KindIcons'
import { PasswordDialog, type PasswordDialogMode } from './PasswordDialog'
import { SettingsChipGroup } from './SettingsChips'

type Props = {
  onBack: () => void
  theme: ThemeMode
  onThemeChange: (mode: ThemeMode) => void
  onDataLoaded?: () => void
  /** Notify the shell badge when a manual check finds (or clears) an update. */
  onUpdateCheckResult?: (result: UpdateCheckResult) => void
}

export function SettingsView({
  onBack,
  theme,
  onThemeChange,
  onDataLoaded,
  onUpdateCheckResult,
}: Props) {
  const { lang, setLang, t } = useI18n()
  const { spellcheck, setSpellcheck } = useSpellcheck()
  const { openOnCreate, setOpenOnCreate } = useOpenOnCreate()
  const { closeBehavior, setCloseBehavior } = useCloseBehavior()
  const { officeArrivalPrompt, setOfficeArrivalPrompt } =
    useOfficeArrivalPrompt()
  const { defaultPage, setDefaultPage } = useDefaultPage()
  const { workspaceMode, setWorkspaceMode } = useWorkspaceMode()
  const { showTimeTrackingUi, setShowTimeTrackingUi } = useTimeTrackingUi()
  const [loadMsg, setLoadMsg] = useState<string | null>(null)
  const [dataDir, setDataDir] = useState<string | null>(null)
  const [logPath, setLogPath] = useState<string | null>(null)
  const [appVersion, setAppVersion] = useState('…')
  const [checkOnStartup, setCheckOnStartup] = useState(() => loadCheckOnStartup())
  const [ghToken, setGhToken] = useState(() => loadGithubUpdaterToken())
  const [updateBusy, setUpdateBusy] = useState(false)
  const [updateMsg, setUpdateMsg] = useState<string | null>(null)
  const [pendingUpdate, setPendingUpdate] = useState<UpdateCheckResult | null>(
    null,
  )
  const [encrypted, setEncrypted] = useState(() => isActiveVaultEncrypted())
  const [cryptoBusy, setCryptoBusy] = useState(false)
  const [passwordMode, setPasswordMode] = useState<PasswordDialogMode | null>(
    null,
  )
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [pendingImportText, setPendingImportText] = useState<string | null>(
    null,
  )
  const fileRef = useRef<HTMLInputElement>(null)
  const desktop = isDesktopApp()

  useEffect(() => {
    if (!desktop) return
    void getDesktopDataDir().then(setDataDir)
    void getCrashLogPath().then(setLogPath)
    void getAppVersionLabel().then(setAppVersion)
  }, [desktop])

  const runUpdateCheck = async () => {
    setUpdateBusy(true)
    setUpdateMsg(null)
    setPendingUpdate(null)
    const result = await checkForAppUpdate()
    setPendingUpdate(result)
    onUpdateCheckResult?.(result)
    if (result.status === 'up-to-date') {
      setUpdateMsg(`Up to date (v${result.currentVersion}).`)
    } else if (result.status === 'available') {
      setUpdateMsg(
        `Update available: v${result.version} (current v${result.currentVersion}).`,
      )
    } else if (result.status === 'error') {
      setUpdateMsg(
        `Check failed: ${result.message}. Private repo needs a GitHub token below, or open Releases manually.`,
      )
    }
    setUpdateBusy(false)
  }

  const runInstallUpdate = async () => {
    setUpdateBusy(true)
    setUpdateMsg('Downloading and installing…')
    const result = await installAppUpdate()
    if (!result.ok) {
      setUpdateMsg(`Install failed: ${result.message}`)
      setUpdateBusy(false)
    }
    // On success the app relaunches.
  }

  const finishImport = async (text: string, password?: string) => {
    const result = await loadDatabaseFromImportText(text, password)
    setEncrypted(isActiveVaultEncrypted())
    setLoadMsg(
      desktop
        ? `Loaded dump into local AppData${result.encrypted ? ' (encrypted)' : ''}.`
        : `Loaded dump into this browser only${result.encrypted ? ' (encrypted)' : ''}.`,
    )
    onDataLoaded?.()
  }

  const onPickSeed = async (file: File | null) => {
    if (!file) return
    try {
      const text = await file.text()
      if (looksLikeEncryptedVault(text)) {
        setPendingImportText(text)
        setPasswordError(null)
        setPasswordMode('import')
        return
      }
      await finishImport(text)
    } catch (err) {
      setLoadMsg(err instanceof Error ? err.message : 'Failed to load seed dump')
    }
  }

  const onPasswordSubmit = async (password: string) => {
    if (!passwordMode) return
    setCryptoBusy(true)
    setPasswordError(null)
    try {
      if (passwordMode === 'enable') {
        await enableVaultEncryption(password)
        setEncrypted(true)
        setLoadMsg('Vault encrypted at rest. Exports will be ciphertext.')
      } else if (passwordMode === 'disable') {
        await disableVaultEncryption(password)
        setEncrypted(false)
        setLoadMsg('Encryption turned off. Vault stored as plaintext.')
      } else if (passwordMode === 'import' && pendingImportText) {
        await finishImport(pendingImportText, password)
        setPendingImportText(null)
      }
      setPasswordMode(null)
    } catch (err) {
      setPasswordError(
        err instanceof Error ? err.message : 'Password action failed',
      )
    } finally {
      setCryptoBusy(false)
    }
  }

  const pageOptions = DEFAULT_PAGE_OPTIONS.filter(
    (p) => showTimeTrackingUi || p !== 'timeline',
  )

  return (
    <div className="pane settings-pane">
      <header className="pane-header">
        <div>
          <button type="button" className="linkish" onClick={onBack}>
            {t('settings.backWorkspace')}
          </button>
          <h1>{t('settings.title')}</h1>
        </div>
      </header>

      {passwordMode ? (
        <PasswordDialog
          mode={passwordMode}
          busy={cryptoBusy}
          error={passwordError}
          onSubmit={(pw) => {
            void onPasswordSubmit(pw)
          }}
          onCancel={() => {
            if (cryptoBusy) return
            setPasswordMode(null)
            setPasswordError(null)
            setPendingImportText(null)
          }}
        />
      ) : null}

      <section className="moc-section" style={{ borderTop: 0, paddingTop: 0, marginTop: 0 }}>
        <h2>{t('settings.about')}</h2>
        <p className="muted small">
          <strong>Measure Twice</strong>
          {desktop ? (
            <>
              {' '}
              <code>v{appVersion}</code>
            </>
          ) : null}
          . {t('settings.aboutBody')}
        </p>

        <h2 style={{ marginTop: '1.25rem' }}>{t('settings.appearance')}</h2>
        <p className="muted small">{t('settings.appearanceHint')}</p>
        <div
          className="settings-chips"
          role="radiogroup"
          aria-label={t('settings.appearance')}
        >
          {(
            [
              {
                value: 'light' as ThemeMode,
                label: t('common.light'),
                Icon: IconSun,
              },
              {
                value: 'dark' as ThemeMode,
                label: t('common.dark'),
                Icon: IconMoon,
              },
            ] as const
          ).map((opt) => {
            const on = theme === opt.value
            return (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={on}
                aria-label={opt.label}
                title={opt.label}
                className={on ? 'settings-chip settings-chip-icon on' : 'settings-chip settings-chip-icon'}
                onClick={() => onThemeChange(opt.value)}
              >
                <opt.Icon className="kind-icon" />
              </button>
            )
          })}
        </div>

        <h2 style={{ marginTop: '1.25rem' }}>{t('settings.language')}</h2>
        <p className="muted small">{t('settings.languageHint')}</p>
        <SettingsChipGroup
          label={t('settings.language')}
          value={lang}
          onChange={(next) => setLang(next as AppLanguage)}
          options={
            [
              { value: 'it' as AppLanguage, label: t('settings.language.it') },
              { value: 'en' as AppLanguage, label: t('settings.language.en') },
            ] as const
          }
        />

        <h2 style={{ marginTop: '1.25rem' }}>{t('settings.defaultPage')}</h2>
        <p className="muted small">{t('settings.defaultPageHint')}</p>
        <div className="settings-select-field">
          <select
            aria-label={t('settings.defaultPage')}
            value={
              pageOptions.includes(defaultPage) ? defaultPage : 'schematic'
            }
            onChange={(e) =>
              setDefaultPage(e.target.value as DefaultPageKind)
            }
          >
            {pageOptions.map((page) => (
              <option key={page} value={page}>
                {defaultPageLabel(lang, page)}
              </option>
            ))}
          </select>
        </div>

        <h2 style={{ marginTop: '1.25rem' }}>{t('settings.workspaceMode')}</h2>
        <p className="muted small">{t('settings.workspaceModeHint')}</p>
        <SettingsChipGroup
          label={t('settings.workspaceMode')}
          value={workspaceMode}
          onChange={(next) => setWorkspaceMode(next as WorkspaceMode)}
          options={
            [
              {
                value: 'single' as WorkspaceMode,
                label: t('settings.workspaceMode.single'),
              },
              {
                value: 'multi' as WorkspaceMode,
                label: t('settings.workspaceMode.multi'),
              },
            ] as const
          }
        />

        <h2 style={{ marginTop: '1.25rem' }}>{t('settings.officeArrival')}</h2>
        <p className="muted small">{t('settings.officeArrivalHint')}</p>
        <SettingsChipGroup
          label={t('settings.officeArrival')}
          value={officeArrivalPrompt}
          onChange={setOfficeArrivalPrompt}
          options={
            [
              { value: true, label: t('common.on') },
              { value: false, label: t('common.off') },
            ] as const
          }
        />

        <h2 style={{ marginTop: '1.25rem' }}>{t('settings.timeTracking')}</h2>
        <p className="muted small">{t('settings.timeTrackingHint')}</p>
        <SettingsChipGroup
          label={t('settings.timeTracking')}
          value={showTimeTrackingUi}
          onChange={(on) => {
            setShowTimeTrackingUi(on)
            if (!on && defaultPage === 'timeline') {
              setDefaultPage('schematic')
            }
          }}
          options={
            [
              { value: true, label: t('common.on') },
              { value: false, label: t('common.off') },
            ] as const
          }
        />

        <h2 style={{ marginTop: '1.25rem' }}>{t('settings.openOnCreate')}</h2>
        <p className="muted small">{t('settings.openOnCreateHint')}</p>
        <SettingsChipGroup
          label={t('settings.openOnCreate')}
          value={openOnCreate}
          onChange={setOpenOnCreate}
          options={
            [
              {
                value: true,
                label: t('common.on'),
                title: t('settings.openOnCreate.onTitle'),
              },
              {
                value: false,
                label: t('common.off'),
                title: t('settings.openOnCreate.offTitle'),
              },
            ] as const
          }
        />

        <h2 style={{ marginTop: '1.25rem' }}>{t('settings.spellcheck')}</h2>
        <p className="muted small">{t('settings.spellcheckHint')}</p>
        <SettingsChipGroup
          label={t('settings.spellcheck')}
          value={spellcheck}
          onChange={setSpellcheck}
          options={
            [
              {
                value: false,
                label: t('common.off'),
                title: t('settings.spellcheck.offTitle'),
              },
              {
                value: true,
                label: t('common.on'),
                title: t('settings.spellcheck.onTitle'),
              },
            ] as const
          }
        />

        {desktop ? (
          <>
            <h2 style={{ marginTop: '1.25rem' }}>{t('settings.closeWindow')}</h2>
            <p className="muted small">{t('settings.closeWindowHint')}</p>
            <SettingsChipGroup
              label={t('settings.closeWindow')}
              value={(closeBehavior ?? '') as CloseBehavior}
              onChange={setCloseBehavior}
              options={
                [
                  {
                    value: 'background' as const,
                    label: t('settings.close.background'),
                    title: t('settings.close.backgroundTitle'),
                  },
                  {
                    value: 'quit' as const,
                    label: t('settings.close.quit'),
                    title: t('settings.close.quitTitle'),
                  },
                ] as const
              }
            />
          </>
        ) : null}
      </section>

      {desktop ? (
        <section className="moc-section">
          <h2>{t('settings.updates')}</h2>
          <p className="muted small">
            App version <code>v{appVersion}</code>. Checks GitHub Releases
            (signed). Private repo: paste a fine-grained PAT with Contents read
            access, or open Releases in the browser.
          </p>
          <div className="settings-data-actions">
            <button
              type="button"
              disabled={updateBusy}
              onClick={() => void runUpdateCheck()}
            >
              {updateBusy ? 'Checking…' : 'Check for updates'}
            </button>
            {pendingUpdate?.status === 'available' ? (
              <button
                type="button"
                disabled={updateBusy}
                onClick={() => void runInstallUpdate()}
              >
                Download &amp; install
              </button>
            ) : null}
            <button type="button" className="ghost" onClick={openReleasesPage}>
              Open Releases…
            </button>
          </div>
          {updateMsg ? <p className="muted small">{updateMsg}</p> : null}
          <p className="muted small" style={{ marginTop: '0.75rem' }}>
            Check on startup — quiet check when the desktop app opens.
          </p>
          <SettingsChipGroup
            label="Check on startup"
            value={checkOnStartup}
            onChange={(on) => {
              setCheckOnStartup(on)
              saveCheckOnStartup(on)
            }}
            options={
              [
                { value: true, label: t('common.on') },
                { value: false, label: t('common.off') },
              ] as const
            }
          />
          <p className="muted small" style={{ marginTop: '0.75rem' }}>
            GitHub token (optional, stored in this browser/webview only — not
            uploaded):
          </p>
          <input
            type="password"
            autoComplete="off"
            spellCheck={false}
            placeholder="ghp_… or github_pat_…"
            value={ghToken}
            onChange={(e) => setGhToken(e.target.value)}
            onBlur={() => saveGithubUpdaterToken(ghToken)}
            style={{ width: 'min(100%, 28rem)' }}
          />
        </section>
      ) : null}

      <section className="moc-section">
        <h2>{t('settings.data')}</h2>
        <p className="muted small">
          {desktop ? (
            <>
              Each workspace is a separate local vault (sql.js dump under
              AppData <code>workspaces/&lt;id&gt;</code>). Nothing is synced to
              the cloud. Switch, create, rename, delete, or encrypt vaults on the
              Workspaces page (sidebar Workspace button; delete asks you to type
              the name, and the encryption password when encrypted; at least one
              workspace must remain). Browser (Vite) localStorage is a separate
              store — use Export/Import to move data.
            </>
          ) : (
            <>
              Each workspace is a separate vault in this browser (
              <code>localStorage</code> key{' '}
              <code>{getStorageKey()}</code> — not IndexedDB). Registry:{' '}
              <code>mtco.workspaces.v1</code>. Switch, create, rename, delete, or
              encrypt on the Workspaces page (sidebar Workspace button; delete
              requires typing the name, plus the encryption password when
              encrypted; you cannot remove the last workspace). Origin matters:{' '}
              <code>http://127.0.0.1:5173</code> ≠{' '}
              <code>http://localhost:5173</code>. Use Export for a{' '}
              <code>.b64</code> dump you can Import in the desktop app.
            </>
          )}
        </p>
        {desktop && dataDir ? (
          <p className="muted small">
            Data folder: <code>{dataDir}</code>
            <br />
            Active workspace: <code>{getActiveWorkspace().name}</code>
            <br />
            Database file:{' '}
            <code>
              workspaces\{workspaceFolderName(getActiveWorkspace().id)}
              \mtco.sqlite.v5.b64
            </code>
            <br />
            Crash log:{' '}
            <code>{logPath ?? `${dataDir}\\mtco.log`}</code>
            <br />
            After a crash, send that <code>mtco.log</code> file (email/USB) —
            nothing is uploaded automatically.
          </p>
        ) : null}

        <h2 style={{ marginTop: '1.25rem' }}>{t('settings.encrypt')}</h2>
        <p className="muted small">
          Encrypt this workspace at rest with a password (PBKDF2 + AES-GCM).
          Only salt and a verifier are stored — never the password. Unlock,
          export/import, and delete of an encrypted workspace require the
          password. There is no recovery without it.
        </p>
        <p className="muted small" style={{ marginTop: '0.75rem' }}>
          {encrypted
            ? 'On — vault stored as ciphertext; Export needs the same password to Import.'
            : 'Off — vault stored as plaintext dump.'}
        </p>
        <SettingsChipGroup
          label={t('settings.encrypt')}
          value={encrypted}
          disabled={cryptoBusy}
          onChange={(on) => {
            setPasswordError(null)
            if (on) setPasswordMode('enable')
            else setPasswordMode('disable')
          }}
          options={
            [
              { value: true, label: t('common.on') },
              { value: false, label: t('common.off') },
            ] as const
          }
        />

        <p className="muted small" style={{ marginTop: '1rem' }}>
          Seed from zip: <code>node scripts/seed-local-from-zip.mjs</code> →
          temp <code>mtco-local-seed.b64</code> (never commit). Load below or
          via Workspace Import.
        </p>
        <div className="settings-data-actions">
          <button
            type="button"
            onClick={() => {
              void (async () => {
                const { filename, content } = await exportWorkspaceDumpAsync()
                downloadJsonFile(filename, content)
                setLoadMsg(`Downloaded ${filename}`)
              })()
            }}
          >
            {encrypted
              ? 'Download encrypted vault…'
              : 'Download vault dump (.b64)…'}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".b64,.json,text/plain,application/json"
            hidden
            onChange={(e) => onPickSeed(e.target.files?.[0] ?? null)}
          />
          <button type="button" onClick={() => fileRef.current?.click()}>
            Load vault dump…
          </button>
        </div>
        {loadMsg ? <p className="muted small">{loadMsg}</p> : null}
      </section>
    </div>
  )
}
