import { formatDateTime } from '../lib/formatDate'
import type { Item, ItemStage, ItemStatus, Project, Tema } from '../db/types'

type Props = {
  item: Item
  project: Project | null
  temi: Tema[]
  onChange: (patch: Partial<Item>) => void
  onBackToProject: () => void
}

const STATUSES: { value: ItemStatus; label: string }[] = [
  { value: 'todo', label: 'Da fare' },
  { value: 'done', label: 'Fatto' },
  { value: 'suspended', label: 'Sospeso' },
]

const STAGES: { value: ItemStage; label: string }[] = [
  { value: 'sviluppo', label: 'Sviluppo' },
  { value: 'collaudo', label: 'Collaudo' },
  { value: 'produzione', label: 'Produzione' },
]

export function ItemEditor({ item, project, temi, onChange, onBackToProject }: Props) {
  return (
    <div className="pane item-pane">
      <button type="button" className="linkish" onClick={onBackToProject}>
        ← {project?.name ?? 'Progetto'}
      </button>

      <div className="title-row">
        <button
          type="button"
          className={`star-btn ${item.top_priority ? 'on' : ''}`}
          title="Priorità"
          aria-pressed={item.top_priority}
          onClick={() => onChange({ top_priority: !item.top_priority })}
        >
          ★
        </button>
        <input
          className="title-input"
          value={item.title}
          onChange={(e) => onChange({ title: e.target.value })}
          aria-label="Titolo item"
        />
      </div>

      <section className="props" aria-label="Proprietà">
        <div className="props-head">
          <span>Proprietà</span>
        </div>

        <div className="prop-row">
          <div className="prop-key">stato</div>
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
          <div className="prop-key">stadio</div>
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
              ★ priorità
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
        <span>Note</span>
        <textarea
          value={item.body}
          onChange={(e) => onChange({ body: e.target.value })}
          placeholder="Testo libero…"
          rows={14}
        />
      </label>

      <footer className="editor-meta">
        <span>creato {formatDateTime(item.created_at)}</span>
        <span>aggiornato {formatDateTime(item.updated_at)}</span>
      </footer>
    </div>
  )
}
