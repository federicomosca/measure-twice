import type { Item, Lesson } from '../db/types'
import { IconTrash } from './KindIcons'
import { NotesEditor } from './NotesEditor'
import { PaneBackNav } from './PaneBackNav'
import { TitleInput } from './TitleInput'

type ListProps = {
  lessons: Lesson[]
  onOpen: (id: string) => void
  onBack: () => void
}

export function LessonsListView({ lessons, onOpen, onBack }: ListProps) {
  return (
    <div className="pane">
      <header className="pane-header">
        <div>
          <button type="button" className="linkish" onClick={onBack}>
            ← Workspace
          </button>
          <h1>Learn</h1>
          <p className="muted small">Edu — editable copies of items marked as lessons.</p>
        </div>
      </header>
      {lessons.length === 0 ? (
        <p className="empty-hint">Nothing in Learn yet. Mark an item as a lesson to create one.</p>
      ) : (
        <ol className="notes-numbered-list" start={1}>
          {lessons.map((l, index) => (
            <li key={l.id}>
              <button type="button" onClick={() => onOpen(l.id)}>
                <span className="notes-list-index" aria-hidden>
                  {index + 1}.
                </span>
                <span className="notes-list-title">{l.title}</span>
              </button>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}

type EditorProps = {
  lesson: Lesson
  sourceItem: Item | null
  onChange: (patch: Partial<Pick<Lesson, 'title' | 'body'>>) => void
  onBack: () => void
  backLabel?: string
  onDelete?: () => void
  onOpenSourceItem: (id: string) => void
}

export function LessonEditorView({
  lesson,
  sourceItem,
  onChange,
  onBack,
  backLabel = 'Learn',
  onDelete,
  onOpenSourceItem,
}: EditorProps) {
  return (
    <div className="pane">
      <header className="pane-header">
        <div>
          <PaneBackNav kind="Learn" backLabel={backLabel} onBack={onBack} />
          <TitleInput
            value={lesson.title}
            aria-label="Learn title"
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

      {lesson.source_item_id ? (
        <p className="lesson-source">
          {sourceItem ? (
            <button
              type="button"
              className="linkish"
              onClick={() => onOpenSourceItem(lesson.source_item_id!)}
            >
              Source item: {sourceItem.title}
            </button>
          ) : (
            <span className="muted small">Source item no longer available</span>
          )}
        </p>
      ) : null}

      <label className="body-field">
        <span>Notes</span>
        <NotesEditor
          value={lesson.body}
          rows={16}
          placeholder="Learn…"
          aria-label="Learn body"
          onChange={(body) => onChange({ body })}
        />
      </label>
    </div>
  )
}
