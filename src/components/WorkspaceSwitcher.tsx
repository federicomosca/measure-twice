import { useEffect, useRef, useState } from 'react'
import type { WorkspaceMeta } from '../lib/workspaces'

type Props = {
  workspaces: WorkspaceMeta[]
  activeId: string
  onSwitch: (id: string) => void
  onCreate: () => void
  disabled?: boolean
}

/**
 * Obsidian-light vault switcher: compact trigger above the sidebar nav strip.
 */
export function WorkspaceSwitcher({
  workspaces,
  activeId,
  onSwitch,
  onCreate,
  disabled = false,
}: Props) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const active =
    workspaces.find((w) => w.id === activeId) ?? workspaces[0] ?? null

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
              <button
                key={w.id}
                type="button"
                role="option"
                aria-selected={selected}
                className={`workspace-switcher-item ${selected ? 'active' : ''}`}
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
            )
          })}
          <div className="workspace-switcher-divider" role="separator" />
          <button
            type="button"
            className="workspace-switcher-item create"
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
