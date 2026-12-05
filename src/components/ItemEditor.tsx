import { useEffect, useState } from 'react'
import {
  createTimeEntry,
  deleteTimeEntry,
  getRunningTimer,
  listTimeEntriesForItem,
  startTimer,
  stopTimer,
  updateTimeEntry,
  type TimeEntry,
} from '../db/timeAndActivity'
import {
  formatDateTime,
  fromDatetimeLocalValue,
  toDatetimeLocalValue,
} from '../lib/formatDate'
import type { Account, Item, ItemStatus, Project, Tema } from '../db/types'
import { CRM_ARTIFACTS } from '../lib/crmArtifact'
import {
  ITEM_PRIORITIES,
  nextPriority,
  priorityLabel,
} from '../lib/itemPriority'
import { ITEM_TYPES } from '../lib/itemType'
import { ConfirmDialog } from './ConfirmDialog'
import { IconItem, IconTrash } from './KindIcons'
import { ItemTypeIcon } from './ItemTypeTag'
import { NotesEditor } from './NotesEditor'
import { PaneBackNav } from './PaneBackNav'
import { PriorityMark } from './PriorityMark'
import { TitleInput } from './TitleInput'

type Props = {
  item: Item
  project: Project | null
  account?: Account | null
  temi: Tema[]
  sourceItem?: Item | null
  onChange: (patch: Partial<Item>) => void
  /** History Back (previous view); falls back to tree parent if omitted. */
  onBack?: () => void
  backLabel?: string
  /** Breadcrumb: open project (tree ascent). */
  onBackToProject: () => void
  /** Breadcrumb: open tema (tree ascent). */
  onBackToTema?: (temaId: string) => void
  onOpenAccount?: (accountId: string) => void
  onDelete?: () => void
  onPromoteToTema?: () => void
  onMarkAsLesson?: () => void
  onOpenSourceItem?: (id: string) => void
  /** Called after timer start/stop/edit/delete so rollups refresh. */
  onTimeChanged?: () => void
}

const STATUSES: { value: ItemStatus; label: string }[] = [
  { value: 'todo', label: 'To do' },
  { value: 'done', label: 'Done' },
  { value: 'suspended', label: 'Suspended' },
]

function parseEntryMs(iso: string): number {
  // Stored as UTC without Z (from Date.toISOString().slice(0, 19))
  const withZ = /Z$|[+-]\d{2}:\d{2}$/.test(iso) ? iso : `${iso}Z`
  const t = Date.parse(withZ)
  return Number.isFinite(t) ? t : Date.now()
}

function formatElapsed(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  if (h > 0) return `${h}:${pad(m)}:${pad(s)}`
  return `${pad(m)}:${pad(s)}`
}

function IconTimer({ running }: { running: boolean }) {
  return (
    <svg
      className="timer-icon"
      viewBox="0 0 16 16"
      width="16"
      height="16"
      aria-hidden
    >
      <circle
        cx="8"
        cy="8.5"
        r="5.25"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
      />
      <path
        d="M8 5.8V8.5l2 1.2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M6.2 2.4h3.6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      {running ? (
        <circle cx="8" cy="8.5" r="1.1" fill="currentColor" />
      ) : null}
    </svg>
  )
}

export function ItemEditor({
  item,
  project,
  account = null,
  temi,
  sourceItem = null,
  onChange,
  onBack: onNavigateBack,
  backLabel: navigateBackLabel,
  onBackToProject,
  onBackToTema,
  onOpenAccount,
  onDelete,
  onPromoteToTema,
  onMarkAsLesson,
  onOpenSourceItem,
  onTimeChanged,
}: Props) {
  const [running, setRunning] = useState<TimeEntry | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const [history, setHistory] = useState<TimeEntry[]>([])
  /** Existing entry id, or `'new'` while adding a manual entry. */
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editStart, setEditStart] = useState('')
  const [editEnd, setEditEnd] = useState('')
  const [editError, setEditError] = useState<string | null>(null)
  const [pendingDelete, setPendingDelete] = useState<TimeEntry | null>(null)
  const isAdding = editingId === 'new'
  const showPriority = item.status === 'todo'
  const parentTema = item.tema_id
    ? temi.find((t) => t.id === item.tema_id) ?? null
    : null
  const treeBackLabel = parentTema?.title ?? project?.name ?? 'Project'
  const backLabel = navigateBackLabel ?? treeBackLabel
  const onBack = () => {
    if (onNavigateBack) {
      onNavigateBack()
      return
    }
    if (parentTema && onBackToTema) onBackToTema(parentTema.id)
    else onBackToProject()
  }

  const reloadTimers = () => {
    setRunning(getRunningTimer(item.id))
    setHistory(listTimeEntriesForItem(item.id))
  }

  useEffect(() => {
    setRunning(getRunningTimer(item.id))
    setHistory(listTimeEntriesForItem(item.id))
    setEditingId(null)
    setPendingDelete(null)
    setEditError(null)
  }, [item.id])

  useEffect(() => {
    if (!running) return
    setNow(Date.now())
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [running])

  const notifyTimeChanged = () => {
    onTimeChanged?.()
  }

  const toggleTimer = () => {
    if (running) {
      stopTimer(running.id)
      setRunning(null)
      setHistory(listTimeEntriesForItem(item.id))
    } else {
      setRunning(startTimer(item.id))
      setNow(Date.now())
      setHistory(listTimeEntriesForItem(item.id))
    }
    notifyTimeChanged()
  }

  const beginEdit = (entry: TimeEntry) => {
    setEditingId(entry.id)
    setEditStart(toDatetimeLocalValue(entry.started_at))
    setEditEnd(entry.ended_at ? toDatetimeLocalValue(entry.ended_at) : '')
    setEditError(null)
  }

  const beginAdd = () => {
    const end = new Date()
    const start = new Date(end.getTime() - 60 * 60 * 1000)
    const toLocal = (d: Date) => {
      const yyyy = d.getFullYear()
      const mm = String(d.getMonth() + 1).padStart(2, '0')
      const dd = String(d.getDate()).padStart(2, '0')
      const hh = String(d.getHours()).padStart(2, '0')
      const min = String(d.getMinutes()).padStart(2, '0')
      return `${yyyy}-${mm}-${dd}T${hh}:${min}`
    }
    setEditingId('new')
    setEditStart(toLocal(start))
    setEditEnd(toLocal(end))
    setEditError(null)
  }

  const cancelEdit = () => {
    setEditingId(null)
    setEditError(null)
  }

  const saveEdit = (entryId: string) => {
    const started_at = fromDatetimeLocalValue(editStart)
    if (!started_at) {
      setEditError('Start is required')
      return
    }
    if (entryId === 'new') {
      const ended_at = fromDatetimeLocalValue(editEnd)
      if (!ended_at) {
        setEditError('End is required')
        return
      }
      const created = createTimeEntry(item.id, { started_at, ended_at })
      if (!created) {
        setEditError('End must be after start')
        return
      }
    } else {
      const ended_at = editEnd.trim()
        ? fromDatetimeLocalValue(editEnd)
        : null
      if (editEnd.trim() && !ended_at) {
        setEditError('End datetime is invalid')
        return
      }
      const updated = updateTimeEntry(entryId, { started_at, ended_at })
      if (!updated) {
        setEditError('End must be after start')
        return
      }
    }
    setEditingId(null)
    setEditError(null)
    reloadTimers()
    notifyTimeChanged()
  }

  const renderEditForm = (saveId: string) => (
    <div className="timer-edit">
      <label>
        <span>Start</span>
        <input
          type="datetime-local"
          value={editStart}
          onChange={(e) => {
            setEditStart(e.target.value)
            setEditError(null)
          }}
        />
      </label>
      <label>
        <span>End</span>
        <input
          type="datetime-local"
          value={editEnd}
          onChange={(e) => {
            setEditEnd(e.target.value)
            setEditError(null)
          }}
        />
      </label>
      {editError ? <p className="timer-edit-error">{editError}</p> : null}
      <div className="timer-edit-actions">
        <button type="button" className="ghost" onClick={cancelEdit}>
          Cancel
        </button>
        <button type="button" onClick={() => saveEdit(saveId)}>
          Save
        </button>
      </div>
    </div>
  )

  const confirmDeleteEntry = () => {
    if (!pendingDelete) return
    const id = pendingDelete.id
    deleteTimeEntry(id)
    if (editingId === id) setEditingId(null)
    setPendingDelete(null)
    reloadTimers()
    notifyTimeChanged()
  }

  const elapsedMs = running ? now - parseEntryMs(running.started_at) : 0
  const elapsedLabel = running ? formatElapsed(elapsedMs) : '00:00'

  return (
    <div className="pane item-pane">
      <header className="pane-header">
        <div>
          <PaneBackNav
            kind="Item"
            kindIcon={
              <IconItem
                className="kind-icon"
                status={item.status}
                priority={item.priority}
              />
            }
            backLabel={backLabel}
            onBack={onBack}
            crumbs={[
              ...(account
                ? [
                    {
                      label: account.name,
                      onClick: onOpenAccount
                        ? () => onOpenAccount(account.id)
                        : undefined,
                    },
                  ]
                : []),
              ...(project
                ? [
                    {
                      label: project.name,
                      onClick: onBackToProject,
                    },
                  ]
                : []),
              ...(parentTema
                ? [
                    {
                      label: parentTema.title,
                      onClick: onBackToTema
                        ? () => onBackToTema(parentTema.id)
                        : undefined,
                    },
                  ]
                : []),
            ]}
          />

          <div className="title-row">
            {showPriority ? (
              <button
                type="button"
                className={`priority-btn level-${item.priority}${
                  item.priority !== 'low' ? ' on' : ''
                }`}
                title={`Priority: ${priorityLabel(item.priority)} (click to cycle)`}
                aria-label={`Priority ${priorityLabel(item.priority)}`}
                onClick={() =>
                  onChange({ priority: nextPriority(item.priority) })
                }
              >
                <PriorityMark size={14} level={item.priority} />
              </button>
            ) : null}
            <TitleInput
              value={item.title}
              onChange={(title) => onChange({ title })}
              aria-label="Item title"
            />
          </div>
        </div>
        {onPromoteToTema || onMarkAsLesson || onDelete ? (
          <div className="pane-actions">
            {onPromoteToTema ? (
              <button
                type="button"
                className="ghost"
                title="Turn this item into a Tema (same title and notes); the item is removed"
                onClick={onPromoteToTema}
              >
                Make it a Tema
              </button>
            ) : null}
            {onMarkAsLesson ? (
              <button type="button" className="ghost" onClick={onMarkAsLesson}>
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
        ) : null}
      </header>

      {item.source_item_id ? (
        <p className="lesson-source">
          {sourceItem && onOpenSourceItem ? (
            <button
              type="button"
              className="linkish"
              onClick={() => onOpenSourceItem(item.source_item_id!)}
            >
              Source item: {sourceItem.title}
            </button>
          ) : (
            <span className="muted small">Source item linked</span>
          )}
        </p>
      ) : null}

      <section className="props" aria-label="Properties">
        <div className="props-head">
          <span>Properties</span>
        </div>

        <div className="prop-row">
          <div className="prop-key">status</div>
          <div className="prop-val">
            {STATUSES.map((s) => (
              <label key={s.value} className="check">
                <input
                  type="checkbox"
                  checked={item.status === s.value}
                  onChange={() => onChange({ status: s.value })}
                />
                {s.label}
              </label>
            ))}
          </div>
        </div>

        <div className="prop-row">
          <div className="prop-key">type</div>
          <div className="prop-val">
            {ITEM_TYPES.map((t) => (
              <label key={t.value} className="check item-type-option">
                <input
                  type="checkbox"
                  checked={item.item_type === t.value}
                  onChange={() =>
                    onChange({
                      item_type: item.item_type === t.value ? null : t.value,
                    })
                  }
                />
                <ItemTypeIcon type={t.value} />
                {t.label}
              </label>
            ))}
          </div>
        </div>

        {project?.crm !== false ? (
          <div
            className="prop-row item-crm-artifact-row"
            role="group"
            aria-label="Artifact"
          >
            <div className="prop-key">artifact</div>
            <div className="prop-val">
              {CRM_ARTIFACTS.map((a) => (
                <label key={a.value} className="check">
                  <input
                    type="radio"
                    name={`item-crm-artifact-${item.id}`}
                    checked={item.crm_artifact === a.value}
                    onChange={() => onChange({ crm_artifact: a.value })}
                    onClick={(e) => {
                      // Allow clearing by clicking the active radio again.
                      if (item.crm_artifact === a.value) {
                        e.preventDefault()
                        onChange({ crm_artifact: null })
                      }
                    }}
                  />
                  {a.label}
                </label>
              ))}
            </div>
          </div>
        ) : null}

        <div className="prop-row">
          <div className="prop-key">tema</div>
          <div className="prop-val">
            <select
              value={item.tema_id ?? ''}
              onChange={(e) =>
                onChange({ tema_id: e.target.value ? e.target.value : null })
              }
            >
              <option value="">— Quick Item —</option>
              {temi.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        {showPriority ? (
          <div
            className="prop-row"
            role="radiogroup"
            aria-label="Priority"
          >
            <div className="prop-key">priority</div>
            <div className="prop-val">
              {ITEM_PRIORITIES.map((p) => (
                <label key={p.value} className="check item-priority-option">
                  <input
                    type="radio"
                    name={`item-priority-${item.id}`}
                    checked={item.priority === p.value}
                    onChange={() => onChange({ priority: p.value })}
                  />
                  <PriorityMark
                    className="priority-mark inline"
                    size={11}
                    level={p.value}
                  />
                  {p.label}
                </label>
              ))}
            </div>
          </div>
        ) : null}

        <div className="prop-row">
          <div className="prop-key">start</div>
          <div className="prop-val">
            <span className="muted">{formatDateTime(item.start_at) || '—'}</span>
          </div>
        </div>

        <div className="prop-row">
          <div className="prop-key">end</div>
          <div className="prop-val">
            <span className="muted">{formatDateTime(item.end_at) || '—'}</span>
          </div>
        </div>
      </section>

      <section className="timer-section" aria-label="Time tracker">
        <div className="props-head">
          <span>Time tracker</span>
        </div>
        <div className={`timer-row ${running ? 'running' : ''}`}>
          <span className={`timer-glyph ${running ? 'on' : ''}`} aria-hidden>
            <IconTimer running={Boolean(running)} />
          </span>
          <span
            className={`timer-elapsed ${running ? 'live' : ''}`}
            aria-live="polite"
            aria-atomic="true"
          >
            {elapsedLabel}
          </span>
          <button
            type="button"
            className={`ghost timer-toggle ${running ? 'timer-on' : ''}`}
            onClick={toggleTimer}
            title={running ? 'Stop timer' : 'Start timer'}
            aria-pressed={Boolean(running)}
          >
            {running ? 'Stop' : 'Start'}
          </button>
          <button
            type="button"
            className="ghost"
            onClick={beginAdd}
            disabled={isAdding}
            title="Add a past time entry"
          >
            Add entry
          </button>
        </div>
        {(history.length > 0 || isAdding) && (
          <ul className="timer-history">
            {isAdding ? (
              <li key="new" className="editing">
                {renderEditForm('new')}
              </li>
            ) : null}
            {history.map((entry) => {
              const start = parseEntryMs(entry.started_at)
              const end = entry.ended_at ? parseEntryMs(entry.ended_at) : null
              const durationLabel = end
                ? formatElapsed(end - start)
                : 'running'
              const isEditing = editingId === entry.id
              return (
                <li key={entry.id} className={isEditing ? 'editing' : undefined}>
                  {isEditing ? (
                    renderEditForm(entry.id)
                  ) : (
                    <>
                      <div className="timer-history-main">
                        <span className="muted">
                          {formatDateTime(entry.started_at)}
                          {entry.ended_at
                            ? ` → ${formatDateTime(entry.ended_at)}`
                            : ''}
                        </span>
                        <span className="timer-history-duration">
                          {durationLabel}
                        </span>
                      </div>
                      <div className="timer-history-actions">
                        <button
                          type="button"
                          className="ghost tiny-label"
                          onClick={() => beginEdit(entry)}
                          disabled={isAdding}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="ghost tiny-label danger"
                          onClick={() => setPendingDelete(entry)}
                          disabled={isAdding}
                          title="Delete"
                          aria-label="Delete"
                        >
                          <IconTrash className="kind-icon" />
                        </button>
                      </div>
                    </>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <label className="body-field">
        <span>Notes</span>
        <NotesEditor
          value={item.body}
          rows={14}
          placeholder="Free text… Use - for lists, Tab to indent"
          aria-label="Item notes"
          onChange={(body) => onChange({ body })}
        />
      </label>

      <footer className="editor-meta">
        <span>created {formatDateTime(item.created_at)}</span>
        <span>updated {formatDateTime(item.updated_at)}</span>
      </footer>

      {pendingDelete ? (
        <ConfirmDialog
          title="Delete time entry?"
          message={`Remove the record from ${formatDateTime(pendingDelete.started_at)}${
            pendingDelete.ended_at
              ? ` → ${formatDateTime(pendingDelete.ended_at)}`
              : ' (running)'
          }?`}
          confirmLabel="Delete"
          onCancel={() => setPendingDelete(null)}
          onConfirm={confirmDeleteEntry}
        />
      ) : null}
    </div>
  )
}
