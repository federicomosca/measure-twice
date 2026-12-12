import { useMemo, useState } from 'react'
import { baseNoteKindForTitle } from '../db/queries'
import type { Note } from '../db/types'
import { formatDateTime } from '../lib/formatDate'
import {
  loadNotesListFilterPref,
  notesFilterFromKindBits,
  notesFilterShowsKnowledge,
  notesFilterShowsQuestion,
  saveNotesListFilterPref,
  type NotesListFilter,
} from '../lib/notesListFilterPref'
import {
  IconBook,
  IconDailyNote,
  IconKnowledge,
  IconPage,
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
  /** Save today’s Daily Note into the list early as a Quick Note. */
  onSaveAsQuickNote: () => void
  onBack: () => void
}

function applyListFilter(notes: Note[], filter: NotesListFilter): Note[] {
  if (filter === 'knowledge') {
    return notes.filter((n) => n.kind === 'knowledge')
  }
  if (filter === 'question') {
    return notes.filter((n) => n.kind === 'question')
  }
  if (filter === 'both') {
    return notes.filter(
      (n) => n.kind === 'knowledge' || n.kind === 'question',
    )
  }
  if (filter === 'neither') {
    return notes.filter(
      (n) => n.kind !== 'knowledge' && n.kind !== 'question',
    )
  }
  return notes
}

function emptyHintForFilter(filter: NotesListFilter): string {
  if (filter === 'knowledge') {
    return 'No knowledge notes yet. Mark a note as knowledge from its editor.'
  }
  if (filter === 'question') {
    return 'No question notes yet. Mark a note as question from its editor.'
  }
  if (filter === 'both') {
    return 'No knowledge or question notes yet.'
  }
  if (filter === 'neither') {
    return 'No daily or quick notes yet.'
  }
  return 'No other Notes yet.'
}

/** Notes page: today’s Daily Note textarea + note list (incl. knowledge/question). */
export function DailyNotesView({
  note,
  pastDailyNotes,
  onChangeBody,
  onOpenPast,
  onCreateNote,
  onSaveAsQuickNote,
  onBack,
}: DailyProps) {
  const [listFilter, setListFilter] = useState<NotesListFilter>(
    loadNotesListFilterPref,
  )
  const listed = useMemo(
    () => applyListFilter(pastDailyNotes, listFilter),
    [pastDailyNotes, listFilter],
  )

  const setFilter = (next: NotesListFilter) => {
    setListFilter(next)
    saveNotesListFilterPref(next)
  }

  const knowledgeOn = notesFilterShowsKnowledge(listFilter)
  const questionOn = notesFilterShowsQuestion(listFilter)
  const neitherOn = listFilter === 'neither'
  const canSaveAsQuick = Boolean(note.body.trim())

  const toggleKnowledge = () => {
    if (neitherOn) {
      setFilter('knowledge')
      return
    }
    setFilter(notesFilterFromKindBits(!knowledgeOn, questionOn))
  }

  const toggleQuestion = () => {
    if (neitherOn) {
      setFilter('question')
      return
    }
    setFilter(notesFilterFromKindBits(knowledgeOn, !questionOn))
  }

  const toggleNeither = () => {
    setFilter(neitherOn ? 'all' : 'neither')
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

      <div className="daily-note-actions">
        <button
          type="button"
          className="ghost add-action notes-save-quick-btn"
          disabled={!canSaveAsQuick}
          title={
            canSaveAsQuick
              ? 'Save today’s Daily Note as a Quick Note now and start a fresh Daily Note'
              : 'Write something in today’s Daily Note first'
          }
          aria-label="Save as Quick Note"
          onClick={onSaveAsQuickNote}
        >
          <IconDailyNote className="kind-icon" />
          Save as Quick Note
        </button>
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
                knowledgeOn
                  ? 'ghost notes-kind-filter active'
                  : 'ghost notes-kind-filter'
              }
              title={
                knowledgeOn
                  ? questionOn
                    ? 'Knowledge included — click to hide knowledge notes'
                    : 'Showing knowledge notes only — click to show all'
                  : 'Show knowledge notes'
              }
              aria-pressed={knowledgeOn}
              aria-label={
                knowledgeOn
                  ? 'Knowledge filter on'
                  : 'Filter to knowledge notes'
              }
              onClick={toggleKnowledge}
            >
              <IconKnowledge className="kind-icon" />
              <span>Knowledge</span>
            </button>
            <button
              type="button"
              className={
                questionOn
                  ? 'ghost notes-kind-filter notes-question-filter active'
                  : 'ghost notes-kind-filter notes-question-filter'
              }
              title={
                questionOn
                  ? knowledgeOn
                    ? 'Questions included — click to hide question notes'
                    : 'Showing question notes only — click to show all'
                  : 'Show question notes'
              }
              aria-pressed={questionOn}
              aria-label={
                questionOn
                  ? 'Question filter on'
                  : 'Filter to question notes'
              }
              onClick={toggleQuestion}
            >
              <IconQuestion className="kind-icon" />
              <span>Question</span>
            </button>
            <button
              type="button"
              className={
                neitherOn
                  ? 'ghost notes-kind-filter notes-neither-filter active'
                  : 'ghost notes-kind-filter notes-neither-filter'
              }
              title={
                neitherOn
                  ? 'Showing only daily and generic notes — click to show all'
                  : 'Hide knowledge and question notes (daily + generic only)'
              }
              aria-pressed={neitherOn}
              aria-label={
                neitherOn
                  ? 'Neither filter on'
                  : 'Filter to daily and generic notes only'
              }
              onClick={toggleNeither}
            >
              <IconPage className="kind-icon" />
              <span>Neither</span>
            </button>
          </div>
        </div>
      </div>

      {listed.length === 0 ? (
        <p className="empty-hint">{emptyHintForFilter(listFilter)}</p>
      ) : (
        <ol className="notes-numbered-list" start={1}>
          {listed.map((n, index) => {
            const isKnowledge = n.kind === 'knowledge'
            const isQuestion = n.kind === 'question'
            const isDaily = n.kind === 'daily'
            const isQuick = n.kind === 'quick'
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
                        : isQuick
                          ? 'notes-list-item quick'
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
                  ) : isQuick ? (
                    <span className="notes-quick-badge" title="Quick note">
                      <IconPage className="kind-icon" />
                      <span>Quick</span>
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
              onChange({
                kind: isKnowledge
                  ? baseNoteKindForTitle(note.title)
                  : 'knowledge',
              })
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
              onChange({
                kind: isQuestion
                  ? baseNoteKindForTitle(note.title)
                  : 'question',
              })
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
