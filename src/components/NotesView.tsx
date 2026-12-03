import type { Note } from '../db/types'
import { formatDateTime } from '../lib/formatDate'
import { NotesEditor } from './NotesEditor'

type ListProps = {
  notes: Note[]
  onOpen: (id: string) => void
  onCreate: () => void
  onBack: () => void
}

export function NotesListView({ notes, onOpen, onCreate, onBack }: ListProps) {
  return (
    <div className="pane">
      <header className="pane-header">
        <div>
          <button type="button" className="linkish" onClick={onBack}>
            ← Workspace
          </button>
          <h1>Notes</h1>
        </div>
        <button type="button" onClick={onCreate}>
          + Note
        </button>
      </header>
      {notes.length === 0 ? (
        <p className="empty-hint">No notes yet.</p>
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
}

export function NoteEditorView({ note, onChange, onBack }: EditorProps) {
  return (
    <div className="pane">
      <button type="button" className="linkish" onClick={onBack}>
        ← Notes
      </button>
      <input
        className="title-input"
        value={note.title}
        aria-label="Note title"
        onChange={(e) => onChange({ title: e.target.value })}
      />
      <p className="muted small">
        created {formatDateTime(note.created_at)} · updated{' '}
        {formatDateTime(note.updated_at)}
      </p>
      <label className="body-field">
        <span>Body</span>
        <NotesEditor
          value={note.body}
          rows={16}
          placeholder="Note…"
          aria-label="Note body"
          onChange={(body) => onChange({ body })}
        />
      </label>
    </div>
  )
}
