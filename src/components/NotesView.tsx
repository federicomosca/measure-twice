import type { Note, TreeAccount } from '../db/types'
import { formatDateTime } from '../lib/formatDate'
import { NotesEditor } from './NotesEditor'
import { PaneBackNav } from './PaneBackNav'
import { TitleInput } from './TitleInput'

type ListProps = {
  notes: Note[]
  tree: TreeAccount[]
  onOpen: (id: string) => void
  onCreate: () => void
  onQuickNote: () => void
  onBack: () => void
}

function projectLabel(tree: TreeAccount[], projectId: string | null): string {
  if (!projectId) return 'Scratch'
  for (const a of tree) {
    const p = a.projects.find((x) => x.id === projectId)
    if (p) return `${a.name} · ${p.name}`
  }
  return 'Scratch'
}

export function NotesListView({
  notes,
  tree,
  onOpen,
  onCreate,
  onQuickNote,
  onBack,
}: ListProps) {
  const scratch = notes.filter((n) => !n.project_id)
  const assigned = notes.filter((n) => n.project_id)

  return (
    <div className="pane">
      <header className="pane-header">
        <div>
          <button type="button" className="linkish" onClick={onBack}>
            ← Workspace
          </button>
          <h1>Notes</h1>
          <p className="muted small">
            Today’s Quick Note is one scratch per day (like SAL). Link a project
            later if needed.
          </p>
        </div>
        <div className="pane-header-actions">
          <button type="button" className="ghost" onClick={onCreate}>
            + Note
          </button>
          <button type="button" onClick={onQuickNote}>
            Today’s Quick Note
          </button>
        </div>
      </header>

      {notes.length === 0 ? (
        <p className="empty-hint">
          No notes yet. Use Today’s Quick Note for fast capture.
        </p>
      ) : (
        <>
          {scratch.length > 0 && (
            <section className="moc-section" style={{ borderTop: 0, paddingTop: 0, marginTop: 0 }}>
              <h2>Scratch</h2>
              <ul className="moc-items flat">
                {scratch.map((n) => (
                  <li key={n.id}>
                    <button type="button" onClick={() => onOpen(n.id)}>
                      <span className="badge scratch-badge">Scratch</span>
                      {n.title}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {assigned.length > 0 && (
            <section className="moc-section">
              <h2>Assigned</h2>
              <ul className="moc-items flat">
                {assigned.map((n) => (
                  <li key={n.id}>
                    <button type="button" onClick={() => onOpen(n.id)}>
                      <span className="note-project muted small">
                        {projectLabel(tree, n.project_id)}
                      </span>
                      {n.title}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  )
}

type EditorProps = {
  note: Note
  tree: TreeAccount[]
  onChange: (patch: Partial<Pick<Note, 'title' | 'body' | 'project_id'>>) => void
  onBack: () => void
  backLabel?: string
  onDelete?: () => void
  /** When true, focus the body for fast capture. */
  focusBody?: boolean
}

export function NoteEditorView({
  note,
  tree,
  onChange,
  onBack,
  backLabel = 'Notes',
  onDelete,
  focusBody = false,
}: EditorProps) {
  const projects = tree.flatMap((a) =>
    a.projects.map((p) => ({
      id: p.id,
      label: `${a.name} · ${p.name}`,
    })),
  )

  return (
    <div className="pane">
      <header className="pane-header">
        <div>
          <PaneBackNav kind="Note" backLabel={backLabel} onBack={onBack} />
          <TitleInput
            value={note.title}
            aria-label="Note title"
            onChange={(title) => onChange({ title })}
          />
        </div>
        {onDelete ? (
          <div className="pane-actions">
            <button type="button" className="ghost danger" onClick={onDelete}>
              Delete
            </button>
          </div>
        ) : null}
      </header>
      <p className="muted small">
        created {formatDateTime(note.created_at)} · updated{' '}
        {formatDateTime(note.updated_at)}
      </p>

      <div className="prop-row note-project-row">
        <div className="prop-key">project</div>
        <div className="prop-val">
          <select
            value={note.project_id ?? ''}
            aria-label="Assign project"
            onChange={(e) =>
              onChange({ project_id: e.target.value ? e.target.value : null })
            }
          >
            <option value="">— Scratch (unassigned) —</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <label className="body-field">
        <span>Body</span>
        <NotesEditor
          value={note.body}
          rows={16}
          placeholder="Capture the thought… assign a project later if needed."
          aria-label="Note body"
          autoFocus={focusBody}
          onChange={(body) => onChange({ body })}
        />
      </label>
    </div>
  )
}
