import { useEffect, useRef, useState } from 'react'
import { getStorageKey, loadDatabaseFromBase64 } from '../db/client'
import { getDesktopDataDir, isDesktopApp } from '../db/desktopStore'
import {
  getActiveWorkspace,
  workspaceFolderName,
} from '../lib/workspaces'
import {
  downloadJsonFile,
  exportWorkspaceDump,
} from '../db/exportJson'
import {
  checkForAppUpdate,
  getAppVersionLabel,
  installAppUpdate,
  openReleasesPage,
  type UpdateCheckResult,
} from '../lib/appUpdater'
import { getCrashLogPath } from '../lib/crashLog'
import {
  loadCheckOnStartup,
  loadGithubUpdaterToken,
  saveCheckOnStartup,
  saveGithubUpdaterToken,
} from '../lib/updaterPrefs'
import { useSpellcheck } from '../hooks/useSpellcheck'
import {
  loadUatFollowUpPref,
  saveUatFollowUpPref,
  type UatFollowUpPref,
} from '../lib/uatFollowUpPref'
import type { ThemeMode } from '../hooks/useTheme'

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
  const [uatPref, setUatPref] = useState<UatFollowUpPref>(() => loadUatFollowUpPref())
  const { spellcheck, setSpellcheck } = useSpellcheck()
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

  const setPref = (pref: UatFollowUpPref) => {
    saveUatFollowUpPref(pref)
    setUatPref(pref)
  }

  const onPickSeed = async (file: File | null) => {
    if (!file) return
    try {
      const text = await file.text()
      loadDatabaseFromBase64(text)
      setLoadMsg(
        desktop
          ? `Loaded ${file.name} into local AppData.`
          : `Loaded ${file.name} into this browser only.`,
      )
      onDataLoaded?.()
    } catch (err) {
      setLoadMsg(err instanceof Error ? err.message : 'Failed to load seed dump')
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

      <section className="moc-section" style={{ borderTop: 0, paddingTop: 0, marginTop: 0 }}>
        <h2>Appearance</h2>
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
      </section>

      <section className="moc-section">
        <h2>Lifecycle follow-up</h2>
        <p className="muted small">
          When you mark an item Done in a Development Tema, MTCO can create “portare
          in ambiente di collaudo” and move the Tema to UAT. When the Tema is in UAT,
          it can create “portare in ambiente di produzione” and move it to Production.
          Choose how that prompt behaves.
        </p>
        <div className="settings-options">
          {(
            [
              {
                value: 'ask' as const,
                label: 'Ask',
                hint: 'Prompt each time',
              },
              {
                value: 'always' as const,
                label: 'Always',
                hint: 'Create without asking',
              },
              {
                value: 'never' as const,
                label: 'Never',
                hint: 'Do not create or prompt',
              },
            ] as const
          ).map((opt) => (
            <label key={opt.value} className={`settings-option ${uatPref === opt.value ? 'on' : ''}`}>
              <input
                type="radio"
                name="uat-pref"
                checked={uatPref === opt.value}
                onChange={() => setPref(opt.value)}
              />
              <span>
                <strong>{opt.label}</strong>
                <span className="muted small">{opt.hint}</span>
              </span>
            </label>
          ))}
        </div>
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
              the cloud. Switch or create workspaces from the sidebar dropdown.
              Browser (Vite) localStorage is a separate store — use
              Export/Import to move data.
            </>
          ) : (
            <>
              Each workspace is a separate vault in this browser (
              <code>localStorage</code> key{' '}
              <code>{getStorageKey()}</code> — not IndexedDB). Registry:{' '}
              <code>mtco.workspaces.v1</code>. Origin matters:{' '}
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
        <p className="muted small">
          Seed from zip: <code>node scripts/seed-local-from-zip.mjs</code> →
          temp <code>mtco-local-seed.b64</code> (never commit). Load below or
          via Workspace Import.
        </p>
        <div className="settings-data-actions">
          <button
            type="button"
            onClick={() => {
              const { filename, content } = exportWorkspaceDump()
              downloadJsonFile(filename, content)
              setLoadMsg(`Downloaded ${filename}`)
            }}
          >
            Download vault dump (.b64)…
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".b64,text/plain"
            hidden
            onChange={(e) => onPickSeed(e.target.files?.[0] ?? null)}
          />
          <button type="button" onClick={() => fileRef.current?.click()}>
            Load vault dump (.b64)…
          </button>
        </div>
        {loadMsg ? <p className="muted small">{loadMsg}</p> : null}
      </section>
    </div>
  )
}
