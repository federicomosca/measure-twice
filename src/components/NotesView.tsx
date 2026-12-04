import type { Note } from '../db/types'
import { formatDateTime } from '../lib/formatDate'
import { IconPlus, IconTrash } from './KindIcons'
import { NotesEditor } from './NotesEditor'
import { PaneBackNav } from './PaneBackNav'
import { TitleInput } from './TitleInput'

type ListProps = {
  notes: Note[]
  onOpen: (id: string) => void
  onCreate: () => void
  onQuickNote: () => void
  onBack: () => void
}

export function NotesListView({
  notes,
  onOpen,
  onCreate,
  onQuickNote,
  onBack,
}: ListProps) {
  return (
    <div className="pane">
      <header className="pane-header">
        <div>
          <button type="button" className="linkish" onClick={onBack}>
            ← Workspace
          </button>
          <h1>Notes</h1>
          <p className="muted small">
            Free-form notes — Today’s Quick Note is one capture per day.
          </p>
        </div>
        <div className="pane-header-actions">
          <button type="button" className="ghost add-action" onClick={onCreate}>
            <IconPlus className="kind-icon" />
            Note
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
        <ul className="moc-items flat">
          {notes.map((n) => (
            <li key={n.id}>
              <button type="button" onClick={() => onOpen(n.id)}>
                {n.title}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

type EditorProps = {
  note: Note
  onChange: (patch: Partial<Pick<Note, 'title' | 'body'>>) => void
  onBack: () => void
  backLabel?: string
  onDelete?: () => void
  /** When true, focus the body for fast capture. */
  focusBody?: boolean
}

export function NoteEditorView({
  note,
  onChange,
  onBack,
  backLabel = 'Notes',
  onDelete,
  focusBody = false,
}: EditorProps) {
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
            <button
              type="button"
              className="ghost danger icon-action"
              title="Delete"
              aria-label="Delete"
              onClick={onDelete}
            >
              <IconTrash className="kind-icon" />
            </button>
          </div>
        ) : null}
      </header>
      <p className="muted small">
        created {formatDateTime(note.created_at)} · updated{' '}
        {formatDateTime(note.updated_at)}
      </p>

      <label className="body-field">
        <span>Body</span>
        <NotesEditor
          value={note.body}
          rows={16}
          placeholder="Capture the thought…"
          aria-label="Note body"
          autoFocus={focusBody}
          onChange={(body) => onChange({ body })}
        />
      </label>
    </div>
  )
}
