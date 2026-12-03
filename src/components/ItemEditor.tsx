import { useEffect, useState } from 'react'
import {
  getRunningTimer,
  startTimer,
  stopTimer,
  type TimeEntry,
} from '../db/timeAndActivity'
import { formatDateTime } from '../lib/formatDate'
import { PriorityMark } from './PriorityMark'
import type { Item, ItemStage, ItemStatus, Project, Tema } from '../db/types'
import { NotesEditor } from './NotesEditor'

type Props = {
  item: Item
  project: Project | null
  temi: Tema[]
  onChange: (patch: Partial<Item>) => void
  onBackToProject: () => void
}

const STATUSES: { value: ItemStatus; label: string }[] = [
  { value: 'todo', label: 'To do' },
  { value: 'done', label: 'Done' },
  { value: 'suspended', label: 'Suspended' },
]

const STAGES: { value: ItemStage; label: string }[] = [
  { value: 'sviluppo', label: 'Development' },
  { value: 'collaudo', label: 'UAT' },
  { value: 'produzione', label: 'Production' },
]

export function ItemEditor({ item, project, temi, onChange, onBackToProject }: Props) {
  const [running, setRunning] = useState<TimeEntry | null>(null)

  useEffect(() => {
    setRunning(getRunningTimer(item.id))
  }, [item.id])

  const toggleTimer = () => {
    if (running) {
      stopTimer(running.id)
      setRunning(null)
    } else {
      setRunning(startTimer(item.id))
    }
  }

  return (
    <div className="pane item-pane">
      <button type="button" className="linkish" onClick={onBackToProject}>
        ← {project?.name ?? 'Project'}
      </button>

      <div className="title-row">
        <button
          type="button"
          className={`priority-btn ${item.top_priority ? 'on' : ''}`}
          title="Priority"
          aria-pressed={item.top_priority}
          onClick={() => onChange({ top_priority: !item.top_priority })}
        >
          <PriorityMark size={14} />
        </button>
        <input
          className="title-input"
          value={item.title}
          onChange={(e) => onChange({ title: e.target.value })}
          aria-label="Item title"
        />
        <button
          type="button"
          className={`ghost ${running ? 'timer-on' : ''}`}
          onClick={toggleTimer}
          title={running ? 'Stop timer' : 'Start timer'}
        >
          {running ? 'Stop timer' : 'Start timer'}
        </button>
      </div>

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
          <div className="prop-key">stage</div>
          <div className="prop-val">
            {STAGES.map((s) => (
              <label key={s.value} className="check">
                <input
                  type="checkbox"
                  checked={item.stage === s.value}
                  onChange={() =>
                    onChange({
                      stage: item.stage === s.value ? null : s.value,
                    })
                  }
                />
                {s.label}
              </label>
            ))}
          </div>
        </div>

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

        <div className="prop-row">
          <div className="prop-key">top_priority</div>
          <div className="prop-val">
            <label className="check">
              <input
                type="checkbox"
                checked={item.top_priority}
                onChange={(e) => onChange({ top_priority: e.target.checked })}
              />
              <PriorityMark className="priority-mark inline" size={11} /> priority
            </label>
          </div>
        </div>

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
    </div>
  )
}
