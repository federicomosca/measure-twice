import { useMemo, useState } from 'react'
import type { Note } from '../db/types'
import { formatDateTime } from '../lib/formatDate'
import {
  loadNotesKnowledgeFilterPref,
  saveNotesKnowledgeFilterPref,
} from '../lib/notesKnowledgeFilterPref'
import {
  IconDailyNote,
  IconKnowledge,
  IconPenLine,
  IconPlus,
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

/** Notes page: today’s Daily Note textarea + note list (incl. knowledge). */
export function DailyNotesView({
  note,
  pastDailyNotes,
  onChangeBody,
  onOpenPast,
  onCreateNote,
  onBack,
}: DailyProps) {
  const [knowledgeOnly, setKnowledgeOnly] = useState(
    loadNotesKnowledgeFilterPref,
  )
  const listed = useMemo(
    () =>
      knowledgeOnly
        ? pastDailyNotes.filter((n) => n.kind === 'knowledge')
        : pastDailyNotes,
    [pastDailyNotes, knowledgeOnly],
  )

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
          <button
            type="button"
            className={
              knowledgeOnly
                ? 'ghost notes-knowledge-filter active'
                : 'ghost notes-knowledge-filter'
            }
            title={
              knowledgeOnly
                ? 'Showing knowledge notes only — click to show all'
                : 'Show knowledge notes only'
            }
            aria-pressed={knowledgeOnly}
            aria-label={
              knowledgeOnly
                ? 'Knowledge filter on'
                : 'Filter to knowledge notes'
            }
            onClick={() => {
              const next = !knowledgeOnly
              setKnowledgeOnly(next)
              saveNotesKnowledgeFilterPref(next)
            }}
          >
            <IconKnowledge className="kind-icon" />
            <span>Knowledge</span>
          </button>
        </div>
      </div>

      {listed.length === 0 ? (
        <p className="empty-hint">
          {knowledgeOnly
            ? 'No knowledge notes yet. Mark a note as knowledge from its editor.'
            : 'No other Notes yet.'}
        </p>
      ) : (
        <ol className="notes-numbered-list" start={1}>
          {listed.map((n, index) => {
            const isKnowledge = n.kind === 'knowledge'
            const isDaily = n.kind === 'daily'
            return (
              <li
                key={n.id}
                className={
                  isKnowledge
                    ? 'notes-list-item knowledge'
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
  const isKnowledge = note.kind === 'knowledge'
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
