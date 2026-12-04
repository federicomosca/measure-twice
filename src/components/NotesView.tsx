import { useMemo } from 'react'
import type { Note } from '../db/types'
import {
  formatDateTime,
  formatLegacyQuickNoteTitle,
  formatQuickNoteTitle,
} from '../lib/formatDate'
import { IconPage, IconPlus, IconTrash } from './KindIcons'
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
  const { todayNote, otherNotes } = useMemo(() => {
    const todayTitles = new Set([
      formatQuickNoteTitle(),
      formatLegacyQuickNoteTitle(),
    ])
    const todayNote = notes.find((n) => todayTitles.has(n.title)) ?? null
    const otherNotes = notes.filter((n) => n.id !== todayNote?.id)
    return { todayNote, otherNotes }
  }, [notes])

  return (
    <div className="pane">
      <header className="pane-header">
        <div>
          <PaneBackNav
            kind="Notes"
            kindIcon={<IconPage className="kind-icon" />}
            backLabel="Workspace"
            onBack={onBack}
          />
          <h1>Notes</h1>
        </div>
      </header>

      <div className="notes-list-top">
        <button
          type="button"
          className="notes-daily-btn"
          onClick={onQuickNote}
        >
          <span className="notes-list-index" aria-hidden>
            1.
          </span>
          <IconPage className="kind-icon" />
          <span className="notes-daily-btn-label">
            <strong>Today’s Daily Note</strong>
            {todayNote ? (
              <span className="muted small">{todayNote.title}</span>
            ) : (
              <span className="muted small">Open or create today’s note</span>
            )}
          </span>
        </button>

        <button
          type="button"
          className="ghost add-action notes-new-btn"
          onClick={onCreate}
        >
          <IconPlus className="kind-icon" />
          Note
        </button>
      </div>

      {otherNotes.length > 0 ? (
        <ol className="notes-numbered-list" start={2}>
          {otherNotes.map((n, index) => (
            <li key={n.id}>
              <button type="button" onClick={() => onOpen(n.id)}>
                <span className="notes-list-index" aria-hidden>
                  {index + 2}.
                </span>
                <span className="notes-list-title">{n.title}</span>
              </button>
            </li>
          ))}
        </ol>
      ) : null}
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
