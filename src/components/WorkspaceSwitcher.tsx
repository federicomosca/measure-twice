import { useEffect } from 'react'
import type { WorkspaceMeta } from '../lib/workspaces'
import { IconRename, IconTrash } from './KindIcons'

type Props = {
  open: boolean
  workspaces: WorkspaceMeta[]
  activeId: string
  onClose: () => void
  onSwitch: (id: string) => void
  onCreate: () => void
  onRename: (id: string) => void
  onDelete: (id: string) => void
  disabled?: boolean
}

/**
 * Workspace switch / create / rename / delete — modal opened from the
 * sidebar tool-grid Workspace button (no dropdown trigger).
 */
export function WorkspaceSwitcher({
  open,
  workspaces,
  activeId,
  onClose,
  onSwitch,
  onCreate,
  onRename,
  onDelete,
  disabled = false,
}: Props) {
  const active =
    workspaces.find((w) => w.id === activeId) ?? workspaces[0] ?? null
  const canDelete = workspaces.length > 1

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="modal workspace-switcher-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="workspace-switcher-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="workspace-switcher-title">Workspaces</h2>
        <p className="workspace-switcher-active muted small">
          Active: <strong>{active?.name ?? 'Workspace'}</strong>
        </p>
        <div
          className="workspace-switcher-menu"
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
                  disabled={disabled}
                  onClick={() => {
                    onClose()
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
                    disabled={disabled}
                    onClick={(e) => {
                      e.stopPropagation()
                      onClose()
                      onRename(w.id)
                    }}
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
                    disabled={disabled || !canDelete}
                    onClick={(e) => {
                      e.stopPropagation()
                      if (!canDelete) return
                      onClose()
                      onDelete(w.id)
                    }}
                  >
                    <IconTrash className="kind-icon" />
                  </button>
                </div>
              </div>
            )
          })}
          <div className="workspace-switcher-divider" role="separator" />
          <button
            type="button"
            className="workspace-switcher-item create"
            disabled={disabled}
            onClick={() => {
              onClose()
              onCreate()
            }}
          >
            Create new workspace…
          </button>
        </div>
        <div className="modal-actions">
          <button type="button" className="ghost" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
