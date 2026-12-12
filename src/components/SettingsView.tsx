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
import { useOpenOnCreate } from '../hooks/useOpenOnCreate'
import { useSpellcheck } from '../hooks/useSpellcheck'
import type { ThemeMode } from '../hooks/useTheme'
import type { CloseBehavior } from '../lib/closeBehaviorPref'
import { PasswordDialog, type PasswordDialogMode } from './PasswordDialog'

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
  const { spellcheck, setSpellcheck } = useSpellcheck()
  const { openOnCreate, setOpenOnCreate } = useOpenOnCreate()
  const { closeBehavior, setCloseBehavior } = useCloseBehavior()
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

  return (
    <div className="pane settings-pane">
      <header className="pane-header">
        <div>
          <button type="button" className="linkish" onClick={onBack}>
            ← Workspace
          </button>
          <h1>Settings</h1>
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
        <h2>About</h2>
        <p className="muted small">
          <strong>Measure Twice</strong>
          {desktop ? (
            <>
              {' '}
              <code>v{appVersion}</code>
            </>
          ) : null}
          . Local-first work app — measure twice, cut once.
        </p>

        <h2 style={{ marginTop: '1.25rem' }}>Appearance</h2>
        <p className="muted small">Light or dark theme for this browser.</p>
        <div className="settings-options">
          {(
            [
              { value: 'light' as ThemeMode, label: 'Light', hint: 'Bright workspace' },
              { value: 'dark' as ThemeMode, label: 'Dark', hint: 'Low-light workspace' },
            ] as const
          ).map((opt) => (
            <label
              key={opt.value}
              className={`settings-option ${theme === opt.value ? 'on' : ''}`}
            >
              <input
                type="radio"
                name="theme-pref"
                checked={theme === opt.value}
                onChange={() => onThemeChange(opt.value)}
              />
              <span>
                <strong>{opt.label}</strong>
                <span className="muted small">{opt.hint}</span>
              </span>
            </label>
          ))}
        </div>

        <h2 style={{ marginTop: '1.25rem' }}>Open on create</h2>
        <p className="muted small">
          When you create an account, project, Tema, item, or note, open its page
          right away — or stay on the view you were on.
        </p>
        <div className="settings-options">
          {(
            [
              {
                value: true,
                label: 'On',
                hint: 'Navigate to the new record',
              },
              {
                value: false,
                label: 'Off',
                hint: 'Stay on the current view',
              },
            ] as const
          ).map((opt) => (
            <label
              key={String(opt.value)}
              className={`settings-option ${openOnCreate === opt.value ? 'on' : ''}`}
            >
              <input
                type="radio"
                name="open-on-create-pref"
                checked={openOnCreate === opt.value}
                onChange={() => setOpenOnCreate(opt.value)}
              />
              <span>
                <strong>{opt.label}</strong>
                <span className="muted small">{opt.hint}</span>
              </span>
            </label>
          ))}
        </div>

        <h2 style={{ marginTop: '1.25rem' }}>Spellcheck</h2>
        <p className="muted small">
          Browser spellcheck in note editors. Default is off — Italian notes are often
          marked wrong by an English dictionary.
        </p>
        <div className="settings-options">
          {(
            [
              {
                value: false,
                label: 'Off',
                hint: 'Recommended for Italian notes',
              },
              {
                value: true,
                label: 'On',
                hint: 'Use the browser dictionary',
              },
            ] as const
          ).map((opt) => (
            <label
              key={String(opt.value)}
              className={`settings-option ${spellcheck === opt.value ? 'on' : ''}`}
            >
              <input
                type="radio"
                name="spellcheck-pref"
                checked={spellcheck === opt.value}
                onChange={() => setSpellcheck(opt.value)}
              />
              <span>
                <strong>{opt.label}</strong>
                <span className="muted small">{opt.hint}</span>
              </span>
            </label>
          ))}
        </div>

        {desktop ? (
          <>
            <h2 style={{ marginTop: '1.25rem' }}>Close window</h2>
            <p className="muted small">
              When you close the main window: keep Measure Twice in the system tray,
              or quit completely. First close asks if you have not chosen yet.
            </p>
            <div className="settings-options">
              {(
                [
                  {
                    value: 'background' as CloseBehavior,
                    label: 'Background',
                    hint: 'Hide to the system tray (open again from the tray)',
                  },
                  {
                    value: 'quit' as CloseBehavior,
                    label: 'Quit',
                    hint: 'Exit the app when the window closes',
                  },
                ] as const
              ).map((opt) => (
                <label
                  key={opt.value}
                  className={`settings-option ${closeBehavior === opt.value ? 'on' : ''}`}
                >
                  <input
                    type="radio"
                    name="close-behavior-pref"
                    checked={closeBehavior === opt.value}
                    onChange={() => setCloseBehavior(opt.value)}
                  />
                  <span>
                    <strong>{opt.label}</strong>
                    <span className="muted small">{opt.hint}</span>
                  </span>
                </label>
              ))}
            </div>
          </>
        ) : null}
      </section>

      {desktop ? (
        <section className="moc-section">
          <h2>Updates</h2>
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
          <label className="settings-option" style={{ marginTop: '0.75rem' }}>
            <input
              type="checkbox"
              checked={checkOnStartup}
              onChange={(e) => {
                const on = e.target.checked
                setCheckOnStartup(on)
                saveCheckOnStartup(on)
              }}
            />
            <span>
              <strong>Check on startup</strong>
              <span className="muted small">
                Quiet check when the desktop app opens
              </span>
            </span>
          </label>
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
        <h2>Data</h2>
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

        <h2 style={{ marginTop: '1.25rem' }}>Encrypt data</h2>
        <p className="muted small">
          Encrypt this workspace at rest with a password (PBKDF2 + AES-GCM).
          Only salt and a verifier are stored — never the password. Unlock,
          export/import, and delete of an encrypted workspace require the
          password. There is no recovery without it.
        </p>
        <label
          className={`settings-option ${encrypted ? 'on' : ''}`}
          style={{ marginTop: '0.75rem' }}
        >
          <input
            type="checkbox"
            checked={encrypted}
            disabled={cryptoBusy}
            onChange={(e) => {
              const on = e.target.checked
              setPasswordError(null)
              if (on) setPasswordMode('enable')
              else setPasswordMode('disable')
            }}
          />
          <span>
            <strong>Encrypt data</strong>
            <span className="muted small">
              {encrypted
                ? 'On — vault stored as ciphertext; Export needs the same password to Import'
                : 'Off — vault stored as plaintext dump'}
            </span>
          </span>
        </label>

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
