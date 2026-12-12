import { useEffect, useState } from 'react'
import {
  disableVaultEncryption,
  enableVaultEncryption,
  isActiveVaultEncrypted,
  isWorkspaceEncrypted,
} from '../db/client'
import { isDesktopApp } from '../db/desktopStore'
import type { WorkspaceMeta } from '../lib/workspaces'
import type { WorkspaceMode } from '../lib/workspaceModePref'
import { useI18n } from '../hooks/useI18n'
import { IconPlus, IconRename, IconTrash, IconWorkspace } from './KindIcons'
import { PaneBackNav } from './PaneBackNav'
import { PasswordDialog, type PasswordDialogMode } from './PasswordDialog'
import { SettingsChipGroup } from './SettingsChips'

type Props = {
  workspaces: WorkspaceMeta[]
  activeId: string
  busy?: boolean
  /** single (default) hides create/switch; multi shows full vault list. */
  workspaceMode?: WorkspaceMode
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
 * plus Encrypt data for the active workspace. Export/Import lives in
 * Workspace settings (also linked from this page when provided).
 */
export function WorkspacesView({
  workspaces,
  activeId,
  busy = false,
  workspaceMode = 'single',
  onBack,
  backLabel = 'Home',
  onSwitch,
  onCreate,
  onRename,
  onDelete,
  onOpenImportExport,
  onEncryptionChange,
}: Props) {
  const { t } = useI18n()
  const multi = workspaceMode === 'multi'
  const active =
    workspaces.find((w) => w.id === activeId) ?? workspaces[0] ?? null
  const listed = multi ? workspaces : active ? [active] : []
  const canDelete = multi && workspaces.length > 1
  const desktop = isDesktopApp()

  const [encrypted, setEncrypted] = useState(() => isActiveVaultEncrypted())
  const [cryptoBusy, setCryptoBusy] = useState(false)
  const [passwordMode, setPasswordMode] = useState<PasswordDialogMode | null>(
    null,
  )
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [cryptoMsg, setCryptoMsg] = useState<string | null>(null)

  // Per-vault encryption — refresh when switching the active workspace.
  useEffect(() => {
    setEncrypted(isActiveVaultEncrypted())
    setCryptoMsg(null)
    setPasswordMode(null)
    setPasswordError(null)
  }, [activeId])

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
            kind={t('nav.workspaces')}
            kindIcon={<IconWorkspace className="kind-icon" />}
            backLabel={backLabel}
            onBack={onBack}
          />
          <h1>{t('nav.workspaces')}</h1>
        </div>
        {multi ? (
          <div className="pane-actions">
            <button
              type="button"
              className="add-action"
              disabled={busy}
              onClick={onCreate}
            >
              <IconPlus className="kind-icon" />
              {t('workspaces.new')}
            </button>
          </div>
        ) : null}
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
        {multi ? (
          <>
            Each workspace is a separate local vault
            {desktop ? ' under AppData' : ' in this browser'}. Switch below, or
            create another for a clean vault. Delete asks you to type the name
            {encrypted ? ' and the encryption password' : ''}. Export / Import
            moves the active vault as a <code>.b64</code> dump
            {onOpenImportExport ? (
              <>
                {' '}
                (
                <button
                  type="button"
                  className="linkish"
                  onClick={onOpenImportExport}
                >
                  {t('nav.importExport')}
                </button>
                ).
              </>
            ) : (
              ` (${t('workspaces.settings')}).`
            )}
          </>
        ) : (
          <>
            {t('workspaces.singleHint')} Export / Import moves this vault as a{' '}
            <code>.b64</code> dump
            {onOpenImportExport ? (
              <>
                {' '}
                (
                <button
                  type="button"
                  className="linkish"
                  onClick={onOpenImportExport}
                >
                  {t('nav.importExport')}
                </button>
                ).
              </>
            ) : (
              ` (${t('workspaces.settings')}).`
            )}
          </>
        )}
      </p>

      <p className="workspaces-active muted small">
        {t('workspaces.active')}:{' '}
        <strong>{active?.name ?? t('nav.workspace')}</strong>
      </p>

      <section
        className="workspaces-list-section"
        aria-labelledby="workspaces-list-title"
      >
        <h2 id="workspaces-list-title">{t('workspaces.vaults')}</h2>
        <div
          className="workspaces-page-list"
          role="listbox"
          aria-label={t('nav.workspaces')}
        >
          {listed.map((w) => {
            const selected = w.id === activeId
            const vaultEncrypted =
              selected ? encrypted : isWorkspaceEncrypted(w.id)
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
                  disabled={busy || (!multi && selected)}
                  onClick={() => {
                    if (!multi) return
                    if (!selected) onSwitch(w.id)
                  }}
                >
                  <span className="workspace-switcher-item-name">{w.name}</span>
                  {vaultEncrypted ? (
                    <span
                      className="workspace-encrypted-badge muted small"
                      title="Encrypted at rest"
                    >
                      Encrypted
                    </span>
                  ) : null}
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
                  {multi ? (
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
                  ) : null}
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
        <h2 id="workspaces-encrypt-title">{t('settings.encrypt')}</h2>
        <p className="muted small">
          Encrypt this vault only (
          <strong>{active?.name ?? t('nav.workspace')}</strong>
          ) — each workspace has its own password and ciphertext. PBKDF2 +
          AES-GCM at rest; only salt and a verifier are stored — never the
          password. Unlock, export/import, and delete of an encrypted workspace
          require the password. There is no recovery without it. Switch vaults
          above to encrypt another one.
        </p>
        <p className="muted small" style={{ marginTop: '0.75rem' }}>
          {encrypted
            ? 'On — this vault stored as ciphertext; Export needs the same password to Import.'
            : 'Off — this vault stored as plaintext dump.'}
        </p>
        <SettingsChipGroup
          label={t('settings.encrypt')}
          value={encrypted}
          disabled={cryptoBusy || busy}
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
        {cryptoMsg ? <p className="muted small">{cryptoMsg}</p> : null}
      </section>
    </div>
  )
}
