import { useMemo, useState } from 'react'
import {
  getLatestTemaForProject,
  getProject,
  listSalEntries,
  listSals,
  syncSalEntries,
  updateSalEntry,
} from '../db/queries'
import type { Sal, SalEntry, TreeAccount } from '../db/types'
import { SAL_TILE_COLORS } from '../db/types'
import { NotesEditor } from './NotesEditor'
import { PaneBackNav } from './PaneBackNav'

type ListProps = {
  onOpen: (id: string) => void
  onOpenToday: () => void
  onBack: () => void
  tick: number
}

export function SalListView({ onOpen, onOpenToday, onBack, tick }: ListProps) {
  const sals = useMemo(() => listSals(), [tick])
  return (
    <div className="pane">
      <header className="pane-header">
        <div>
          <button type="button" className="linkish" onClick={onBack}>
            ← Workspace
          </button>
          <h1>SAL</h1>
          <p className="muted small">Status snapshots — one per day.</p>
        </div>
        <button type="button" onClick={onOpenToday}>
          Today’s SAL
        </button>
      </header>
      {sals.length === 0 ? (
        <p className="empty-hint">No SAL yet. Press Alt+S or Today’s SAL.</p>
      ) : (
        <ul className="moc-items flat">
          {sals.map((s) => (
            <li key={s.id}>
              <button type="button" onClick={() => onOpen(s.id)}>
                {s.title}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

const FLAGS: Array<{
  key: keyof Pick<
    SalEntry,
    'developments' | 'uat' | 'in_production' | 'closed'
  >
  label: string
}> = [
  { key: 'developments', label: 'Developments' },
  { key: 'uat', label: 'UAT' },
  { key: 'in_production', label: 'In production' },
  { key: 'closed', label: 'Closed' },
]

type EditorProps = {
  sal: Sal
  tree: TreeAccount[]
  tick: number
  onBack: () => void
  backLabel?: string
  onOpenTema: (id: string) => void
  onOpenProject: (id: string) => void
  onChanged: () => void
}

export function SalEditorView({
  sal,
  tree,
  tick,
  onBack,
  backLabel = 'SAL history',
  onOpenTema,
  onOpenProject,
  onChanged,
}: EditorProps) {
  const entries = useMemo(() => {
    syncSalEntries(sal.id)
    return listSalEntries(sal.id)
  }, [sal.id, tick, tree])

  const accountByProject = useMemo(() => {
    const map = new Map<string, string>()
    for (const a of tree) {
      for (const p of a.projects) map.set(p.id, a.name)
    }
    return map
  }, [tree])

  return (
    <div className="pane sal-pane">
      <PaneBackNav kind="SAL" backLabel={backLabel} onBack={onBack} />
      <h1 className="sal-day-title">{sal.title}</h1>
      <p className="muted small">Day {sal.day}</p>

      <div className="sal-tiles">
        {entries.map((entry) => {
          const project = getProject(entry.project_id)
          const accountName = accountByProject.get(entry.project_id) ?? ''
          const latest = getLatestTemaForProject(entry.project_id)
          const title = project
            ? `${accountName ? `${accountName} - ` : ''}${project.name}`
            : entry.project_id
          return (
            <article
              key={entry.id}
              className={`sal-tile ${entry.hot ? 'is-hot' : ''}`}
            >
              <header
                className="sal-tile-banner"
                style={{ background: entry.color }}
              >
                <button
                  type="button"
                  className="sal-tile-title"
                  onClick={() => onOpenProject(entry.project_id)}
                >
                  {title}
                </button>
                <div className="sal-tile-banner-actions">
                  <button
                    type="button"
                    className={`sal-hot-toggle ${entry.hot ? 'on' : ''}`}
                    title={entry.hot ? 'Unmark Hot' : 'Mark Hot'}
                    aria-label={entry.hot ? 'Unmark Hot' : 'Mark Hot'}
                    aria-pressed={entry.hot}
                    onClick={() => {
                      updateSalEntry(entry.id, { hot: !entry.hot })
                      onChanged()
                    }}
                  >
                    Hot
                  </button>
                  <ColorPicker
                    value={entry.color}
                    onChange={(color) => {
                      updateSalEntry(entry.id, { color })
                      onChanged()
                    }}
                  />
                </div>
              </header>

              <div className="sal-tile-flags">
                {FLAGS.map((f) => (
                  <label key={f.key} className="check sal-flag">
                    <input
                      type="checkbox"
                      checked={entry[f.key]}
                      onChange={(e) => {
                        updateSalEntry(entry.id, { [f.key]: e.target.checked })
                        onChanged()
                      }}
                    />
                    <strong>{f.label}</strong>
                  </label>
                ))}
              </div>

              <label className="sal-tile-notes">
                <span className="muted small">Notes</span>
                <NotesEditor
                  value={entry.notes}
                  rows={3}
                  placeholder="Status notes…"
                  aria-label={`${title} notes`}
                  onChange={(notes) => {
                    updateSalEntry(entry.id, { notes })
                    onChanged()
                  }}
                />
              </label>

              <div className="sal-tile-meta">
                {latest ? (
                  <button
                    type="button"
                    className="ghost tiny-label"
                    onClick={() => onOpenTema(latest.id)}
                  >
                    Latest Tema: {latest.title}
                  </button>
                ) : (
                  <span className="muted small">No tema yet</span>
                )}
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}

function ColorPicker({
  value,
  onChange,
}: {
  value: string
  onChange: (color: string) => void
}) {
  const [open, setOpen] = useState(false)
  return (
    <div className="sal-color-picker">
      <button
        type="button"
        className="sal-color-swatch-btn"
        title="Tile color"
        aria-label="Choose tile color"
        onClick={() => setOpen((v) => !v)}
        style={{ background: value }}
      />
      {open ? (
        <div className="sal-color-menu" role="listbox">
          {SAL_TILE_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              className={`sal-color-option ${c === value ? 'on' : ''}`}
              style={{ background: c }}
              aria-label={c}
              onClick={() => {
                onChange(c)
                setOpen(false)
              }}
            />
          ))}
        </div>
      ) : null}
    </div>
  )
}
