import type { Note } from '../db/types'
import { formatDateTime } from '../lib/formatDate'
import { IconKnowledge, IconPenLine, IconPlus, IconTrash } from './KindIcons'
import { NotesEditor } from './NotesEditor'
import { PaneBackNav } from './PaneBackNav'
import { TitleInput } from './TitleInput'

type DailyProps = {
  note: Note
  pastDailyNotes: Note[]
  onChangeBody: (body: string) => void
  onOpenPast: (id: string) => void
  onCreateNote: () => void
  onBack: () => void
}

/** Notes page: today’s Daily Note textarea + past Daily Notes list. */
export function DailyNotesView({
  note,
  pastDailyNotes,
  onChangeBody,
  onOpenPast,
  onCreateNote,
  onBack,
}: DailyProps) {
  return (
    <div className="pane">
      <header className="pane-header">
        <div>
          <PaneBackNav
            kind="Notes"
            kindIcon={<IconPenLine className="kind-icon" />}
            backLabel="Workspace"
            onBack={onBack}
          />
          <h1>Notes</h1>
        </div>
      </header>

      <div className="body-field daily-note-field">
        <NotesEditor
          value={note.body}
          rows={12}
          placeholder="Today’s Daily Note…"
          aria-label="Today’s Daily Note"
          autoFocus
          onChange={onChangeBody}
        />
      </div>

      <div className="notes-list-top">
        <button
          type="button"
          className="ghost add-action notes-new-btn"
          onClick={onCreateNote}
        >
          <IconPlus className="kind-icon" />
          New note
        </button>
      </div>

      {pastDailyNotes.length === 0 ? (
        <p className="empty-hint">No earlier Daily Notes yet.</p>
      ) : (
        <ol className="notes-numbered-list" start={1}>
          {pastDailyNotes.map((n, index) => (
            <li key={n.id}>
              <button type="button" onClick={() => onOpenPast(n.id)}>
                <span className="notes-list-index" aria-hidden>
                  {index + 1}.
                </span>
                <span className="notes-list-title">{n.title}</span>
              </button>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}

type KnowledgeListProps = {
  notes: Note[]
  onOpen: (id: string) => void
  onCreate: () => void
  onBack: () => void
}

export function KnowledgeListView({
  notes,
  onOpen,
  onCreate,
  onBack,
}: KnowledgeListProps) {
  return (
    <div className="pane">
      <header className="pane-header">
        <div>
          <PaneBackNav
            kind="Knowledge"
            kindIcon={<IconKnowledge className="kind-icon" />}
            backLabel="Workspace"
            onBack={onBack}
          />
          <h1>Knowledge</h1>
        </div>
      </header>

      <div className="notes-list-top">
        <button
          type="button"
          className="ghost add-action notes-new-btn"
          onClick={onCreate}
        >
          <IconPlus className="kind-icon" />
          New knowledge
        </button>
      </div>

      {notes.length === 0 ? (
        <p className="empty-hint">
          No knowledge notes yet. Capture URLs and general scraps here.
        </p>
      ) : (
        <ol className="notes-numbered-list" start={1}>
          {notes.map((n, index) => (
            <li key={n.id}>
              <button type="button" onClick={() => onOpen(n.id)}>
                <span className="notes-list-index" aria-hidden>
                  {index + 1}.
                </span>
                <span className="notes-list-title">{n.title}</span>
              </button>
            </li>
          ))}
        </ol>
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
  focusBody?: boolean
}

export function NoteEditorView({
  note,
  onChange,
  onBack,
  backLabel = 'Knowledge',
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

      <div className="body-field">
        <NotesEditor
          value={note.body}
          rows={16}
          placeholder="Capture the thought…"
          aria-label="Note body"
          autoFocus={focusBody}
          onChange={(body) => onChange({ body })}
        />
      </div>
    </div>
  )
}
