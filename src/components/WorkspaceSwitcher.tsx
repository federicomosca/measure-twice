import { useEffect, useRef, useState } from 'react'
import type { WorkspaceMeta } from '../lib/workspaces'
import { IconPenLine, IconTrash } from './KindIcons'

type Props = {
  workspaces: WorkspaceMeta[]
  activeId: string
  onSwitch: (id: string) => void
  onCreate: () => void
  onRename: (id: string) => void
  onDelete: (id: string) => void
  disabled?: boolean
}

/**
 * Obsidian-light vault switcher: compact trigger above the sidebar nav strip.
 * Rename / delete act on the chosen row (active or selected); last workspace cannot be deleted.
 */
export function WorkspaceSwitcher({
  workspaces,
  activeId,
  onSwitch,
  onCreate,
  onRename,
  onDelete,
  disabled = false,
}: Props) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const active =
    workspaces.find((w) => w.id === activeId) ?? workspaces[0] ?? null
  const canDelete = workspaces.length > 1

  useEffect(() => {
    if (!open) return
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className="workspace-switcher" ref={rootRef}>
      <button
        type="button"
        className={`workspace-switcher-trigger ${open ? 'open' : ''}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Workspace: ${active?.name ?? 'Workspace'}`}
        title={active?.name ?? 'Workspace'}
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="workspace-switcher-name">
          {active?.name ?? 'Workspace'}
        </span>
        <span className="workspace-switcher-chevron" aria-hidden>
          ▾
        </span>
      </button>
      {open ? (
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
                    setOpen(false)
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
                      setOpen(false)
                      onRename(w.id)
                    }}
                  >
                    <IconPenLine className="kind-icon" />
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
                      setOpen(false)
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
              setOpen(false)
              onCreate()
            }}
          >
            Create new workspace…
          </button>
        </div>
      ) : null}
    </div>
  )
}
