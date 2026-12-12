import { useMemo, useState } from 'react'
import type { Note } from '../db/types'
import { formatDateTime } from '../lib/formatDate'
import {
  loadNotesListFilterPref,
  saveNotesListFilterPref,
  type NotesListFilter,
} from '../lib/notesListFilterPref'
import {
  IconBook,
  IconDailyNote,
  IconKnowledge,
  IconPenLine,
  IconPlus,
  IconQuestion,
  IconTrash,
} from './KindIcons'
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

/** Notes page: today’s Daily Note textarea + note list (incl. knowledge/question). */
export function DailyNotesView({
  note,
  pastDailyNotes,
  onChangeBody,
  onOpenPast,
  onCreateNote,
  onBack,
}: DailyProps) {
  const [listFilter, setListFilter] = useState<NotesListFilter>(
    loadNotesListFilterPref,
  )
  const listed = useMemo(() => {
    if (listFilter === 'knowledge') {
      return pastDailyNotes.filter((n) => n.kind === 'knowledge')
    }
    if (listFilter === 'question') {
      return pastDailyNotes.filter((n) => n.kind === 'question')
    }
    return pastDailyNotes
  }, [pastDailyNotes, listFilter])

  const setFilter = (next: NotesListFilter) => {
    setListFilter(next)
    saveNotesListFilterPref(next)
  }

  const toggleFilter = (kind: 'knowledge' | 'question') => {
    setFilter(listFilter === kind ? 'all' : kind)
  }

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
        <div className="notes-list-toolbar">
          <button
            type="button"
            className="ghost add-action notes-new-btn"
            onClick={onCreateNote}
          >
            <IconPlus className="kind-icon" />
            New note
          </button>
          <div className="notes-list-filters">
            <button
              type="button"
              className={
                listFilter === 'knowledge'
                  ? 'ghost notes-kind-filter active'
                  : 'ghost notes-kind-filter'
              }
              title={
                listFilter === 'knowledge'
                  ? 'Showing knowledge notes only — click to show all'
                  : 'Show knowledge notes only'
              }
              aria-pressed={listFilter === 'knowledge'}
              aria-label={
                listFilter === 'knowledge'
                  ? 'Knowledge filter on'
                  : 'Filter to knowledge notes'
              }
              onClick={() => toggleFilter('knowledge')}
            >
              <IconKnowledge className="kind-icon" />
              <span>Knowledge</span>
            </button>
            <button
              type="button"
              className={
                listFilter === 'question'
                  ? 'ghost notes-kind-filter notes-question-filter active'
                  : 'ghost notes-kind-filter notes-question-filter'
              }
              title={
                listFilter === 'question'
                  ? 'Showing question notes only — click to show all'
                  : 'Show question notes only'
              }
              aria-pressed={listFilter === 'question'}
              aria-label={
                listFilter === 'question'
                  ? 'Question filter on'
                  : 'Filter to question notes'
              }
              onClick={() => toggleFilter('question')}
            >
              <IconQuestion className="kind-icon" />
              <span>Question</span>
            </button>
          </div>
        </div>
      </div>

      {listed.length === 0 ? (
        <p className="empty-hint">
          {listFilter === 'knowledge'
            ? 'No knowledge notes yet. Mark a note as knowledge from its editor.'
            : listFilter === 'question'
              ? 'No question notes yet. Mark a note as question from its editor.'
              : 'No other Notes yet.'}
        </p>
      ) : (
        <ol className="notes-numbered-list" start={1}>
          {listed.map((n, index) => {
            const isKnowledge = n.kind === 'knowledge'
            const isQuestion = n.kind === 'question'
            const isDaily = n.kind === 'daily'
            return (
              <li
                key={n.id}
                className={
                  isKnowledge
                    ? 'notes-list-item knowledge'
                    : isQuestion
                      ? 'notes-list-item question'
                      : isDaily
                        ? 'notes-list-item daily'
                        : undefined
                }
              >
                <button type="button" onClick={() => onOpenPast(n.id)}>
                  <span className="notes-list-index" aria-hidden>
                    {index + 1}.
                  </span>
                  <span className="notes-list-title">{n.title}</span>
                  {isKnowledge ? (
                    <span className="notes-knowledge-badge" title="Knowledge">
                      <IconKnowledge className="kind-icon" />
                      <span>Knowledge</span>
                    </span>
                  ) : isQuestion ? (
                    <span className="notes-question-badge" title="Question">
                      <IconQuestion className="kind-icon" />
                      <span>Question</span>
                    </span>
                  ) : isDaily ? (
                    <span className="notes-daily-badge" title="Daily note">
                      <IconDailyNote className="kind-icon" />
                      <span>Daily</span>
                    </span>
                  ) : null}
                </button>
              </li>
            )
          })}
        </ol>
      )}
    </div>
  )
}

type EditorProps = {
  note: Note
  onChange: (patch: Partial<Pick<Note, 'title' | 'body' | 'kind'>>) => void
  onBack: () => void
  backLabel?: string
  onDelete?: () => void
  /** Knowledge notes only — copy to Learn and leave Notes. */
  onMarkAsLesson?: () => void
  focusBody?: boolean
}

export function NoteEditorView({
  note,
  onChange,
  onBack,
  backLabel = 'Notes',
  onDelete,
  onMarkAsLesson,
  focusBody = false,
}: EditorProps) {
  const isKnowledge = note.kind === 'knowledge'
  const isQuestion = note.kind === 'question'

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
        <div className="pane-actions">
          <button
            type="button"
            className={`ghost ${isKnowledge ? 'notes-knowledge-toggle active' : 'notes-knowledge-toggle'}`}
            title={
              isKnowledge ? 'Unmark as knowledge' : 'Mark as knowledge'
            }
            aria-pressed={isKnowledge}
            onClick={() =>
              onChange({ kind: isKnowledge ? 'daily' : 'knowledge' })
            }
          >
            <IconKnowledge className="kind-icon" />
            {isKnowledge ? 'Knowledge' : 'Mark as knowledge'}
          </button>
          <button
            type="button"
            className={`ghost ${isQuestion ? 'notes-question-toggle active' : 'notes-question-toggle'}`}
            title={isQuestion ? 'Unmark as question' : 'Mark as question'}
            aria-pressed={isQuestion}
            onClick={() =>
              onChange({ kind: isQuestion ? 'daily' : 'question' })
            }
          >
            <IconQuestion className="kind-icon" />
            {isQuestion ? 'Question' : 'Mark as question'}
          </button>
          {isKnowledge && onMarkAsLesson ? (
            <button
              type="button"
              className="ghost notes-lesson-toggle"
              title="Mark as lesson — copy to Learn and leave Notes"
              onClick={onMarkAsLesson}
            >
              <IconBook className="kind-icon" />
              Mark as lesson
            </button>
          ) : null}
          {onDelete ? (
            <button
              type="button"
              className="ghost danger icon-action"
              title="Delete"
              aria-label="Delete"
              onClick={onDelete}
            >
              <IconTrash className="kind-icon" />
            </button>
          ) : null}
        </div>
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
