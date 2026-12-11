import { useState } from 'react'
import {
  disableVaultEncryption,
  enableVaultEncryption,
  isActiveVaultEncrypted,
} from '../db/client'
import { isDesktopApp } from '../db/desktopStore'
import type { WorkspaceMeta } from '../lib/workspaces'
import { IconPlus, IconRename, IconTrash, IconWorkspace } from './KindIcons'
import { PaneBackNav } from './PaneBackNav'
import { PasswordDialog, type PasswordDialogMode } from './PasswordDialog'

type Props = {
  workspaces: WorkspaceMeta[]
  activeId: string
  busy?: boolean
  onBack: () => void
  backLabel?: string
  onSwitch: (id: string) => void
  onCreate: () => void
  onRename: (id: string) => void
  onDelete: (id: string) => void
  onOpenImportExport?: () => void
  /** Called after encrypt on/off so Settings / shell can refresh if needed. */
  onEncryptionChange?: (encrypted: boolean) => void
}

/**
 * Dedicated Workspaces page — switch / create / rename / delete vaults,
 * plus Encrypt data for the active workspace. Export/Import stays on the
 * sidebar Import / Export control.
 */
export function WorkspacesView({
  workspaces,
  activeId,
  busy = false,
  onBack,
  backLabel = 'Home',
  onSwitch,
  onCreate,
  onRename,
  onDelete,
  onOpenImportExport,
  onEncryptionChange,
}: Props) {
  const active =
    workspaces.find((w) => w.id === activeId) ?? workspaces[0] ?? null
  const canDelete = workspaces.length > 1
  const desktop = isDesktopApp()

  const [encrypted, setEncrypted] = useState(() => isActiveVaultEncrypted())
  const [cryptoBusy, setCryptoBusy] = useState(false)
  const [passwordMode, setPasswordMode] = useState<PasswordDialogMode | null>(
    null,
  )
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [cryptoMsg, setCryptoMsg] = useState<string | null>(null)

  const onPasswordSubmit = async (password: string) => {
    if (!passwordMode) return
    setCryptoBusy(true)
    setPasswordError(null)
    try {
      if (passwordMode === 'enable') {
        await enableVaultEncryption(password)
        setEncrypted(true)
        setCryptoMsg('Vault encrypted at rest. Exports will be ciphertext.')
        onEncryptionChange?.(true)
      } else if (passwordMode === 'disable') {
        await disableVaultEncryption(password)
        setEncrypted(false)
        setCryptoMsg('Encryption turned off. Vault stored as plaintext.')
        onEncryptionChange?.(false)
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
    <div className="pane workspaces-pane">
      <header className="pane-header">
        <div>
          <PaneBackNav
            kind="Workspaces"
            kindIcon={<IconWorkspace className="kind-icon" />}
            backLabel={backLabel}
            onBack={onBack}
          />
          <h1>Workspaces</h1>
        </div>
        <div className="pane-actions">
          <button
            type="button"
            className="add-action"
            disabled={busy}
            onClick={onCreate}
          >
            <IconPlus className="kind-icon" />
            Workspace
          </button>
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
          }}
        />
      ) : null}

      <p className="muted small workspaces-lead">
        Each workspace is a separate local vault
        {desktop ? ' under AppData' : ' in this browser'}. Switch below, or
        create another for a clean vault. Delete asks you to type the name
        {encrypted ? ' and the encryption password' : ''}. Export / Import moves
        the active vault as a <code>.b64</code> dump
        {onOpenImportExport ? (
          <>
            {' '}
            (
            <button
              type="button"
              className="linkish"
              onClick={onOpenImportExport}
            >
              Import / Export
            </button>
            ).
          </>
        ) : (
          ' (sidebar Import / Export).'
        )}
      </p>

      <p className="workspaces-active muted small">
        Active: <strong>{active?.name ?? 'Workspace'}</strong>
      </p>

      <section
        className="workspaces-list-section"
        aria-labelledby="workspaces-list-title"
      >
        <h2 id="workspaces-list-title">Vaults</h2>
        <div
          className="workspaces-page-list"
          role="listbox"
          aria-label="Workspaces"
        >
          {workspaces.map((w) => {
            const selected = w.id === activeId
            return (
              <div
                key={w.id}
                className={`workspace-switcher-row ${selected ? 'active' : ''}`}
                role="option"
                aria-selected={selected}
              >
                <button
                  type="button"
                  className="workspace-switcher-item"
                  disabled={busy}
                  onClick={() => {
                    if (!selected) onSwitch(w.id)
                  }}
                >
                  <span className="workspace-switcher-item-name">{w.name}</span>
                  {selected ? (
                    <span className="workspace-switcher-check" aria-hidden>
                      ✓
                    </span>
                  ) : null}
                </button>
                <div className="workspace-switcher-row-actions">
                  <button
                    type="button"
                    className="ghost icon-action workspace-switcher-action"
                    title={`Rename “${w.name}”`}
                    aria-label={`Rename workspace ${w.name}`}
                    disabled={busy}
                    onClick={() => onRename(w.id)}
                  >
                    <IconRename className="kind-icon" />
                  </button>
                  <button
                    type="button"
                    className="ghost danger icon-action workspace-switcher-action"
                    title={
                      canDelete
                        ? `Delete “${w.name}”`
                        : 'Cannot delete the last workspace'
                    }
                    aria-label={
                      canDelete
                        ? `Delete workspace ${w.name}`
                        : 'Cannot delete the last workspace'
                    }
                    disabled={busy || !canDelete}
                    onClick={() => {
                      if (!canDelete) return
                      onDelete(w.id)
                    }}
                  >
                    <IconTrash className="kind-icon" />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      <section
        className="moc-section workspaces-encrypt-section"
        aria-labelledby="workspaces-encrypt-title"
      >
        <h2 id="workspaces-encrypt-title">Encrypt data</h2>
        <p className="muted small">
          Encrypt the active workspace at rest with a password (PBKDF2 +
          AES-GCM). Only salt and a verifier are stored — never the password.
          Unlock, export/import, and delete of an encrypted workspace require the
          password. There is no recovery without it.
        </p>
        <label
          className={`settings-option ${encrypted ? 'on' : ''}`}
          style={{ marginTop: '0.75rem' }}
        >
          <input
            type="checkbox"
            checked={encrypted}
            disabled={cryptoBusy || busy}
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
        {cryptoMsg ? <p className="muted small">{cryptoMsg}</p> : null}
      </section>
    </div>
  )
}
