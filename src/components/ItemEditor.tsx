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

const STAGES: { value: '' | ItemStage; label: string }[] = [
  { value: '', label: '— nessuno —' },
  { value: 'sviluppo', label: 'Sviluppo' },
  { value: 'collaudo', label: 'Collaudo' },
  { value: 'produzione', label: 'Produzione' },
]

export function ItemEditor({ item, project, temi, onChange, onBackToProject }: Props) {
  return (
    <div className="pane item-pane">
      <header className="pane-header">
        <div>
          <button type="button" className="linkish" onClick={onBackToProject}>
            ← {project?.name ?? 'Progetto'}
          </button>
          <input
            className="title-input"
            value={item.title}
            onChange={(e) => onChange({ title: e.target.value })}
            aria-label="Titolo item"
          />
        </div>
      </header>

      <div className="editor-toolbar">
        <label>
          Stato
          <select
            value={item.status}
            onChange={(e) => onChange({ status: e.target.value as ItemStatus })}
          >
            {STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </label>

        <label>
          Stadio
          <select
            value={item.stage ?? ''}
            onChange={(e) => {
              const v = e.target.value
              onChange({
                stage: v === '' ? null : (v as ItemStage),
              })
            }}
          >
            {STAGES.map((s) => (
              <option key={s.label} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </label>

        <label>
          Tema
          <select
            value={item.tema_id ?? ''}
            onChange={(e) =>
              onChange({ tema_id: e.target.value ? e.target.value : null })
            }
          >
            <option value="">— radice progetto —</option>
            {temi.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>
        </label>

        <label className="check">
          <input
            type="checkbox"
            checked={item.top_priority}
            onChange={(e) => onChange({ top_priority: e.target.checked })}
          />
          Priorità
        </label>
      </div>

      <label className="body-field">
        <span>Note</span>
        <textarea
          value={item.body}
          onChange={(e) => onChange({ body: e.target.value })}
          placeholder="Markdown / testo libero…"
          rows={16}
        />
      </label>

      <footer className="editor-meta">
        <span>creato {item.created_at}</span>
        <span>aggiornato {item.updated_at}</span>
        {item.start_at && <span>inizio {item.start_at}</span>}
        {item.end_at && <span>fine {item.end_at}</span>}
      </footer>
    </div>
  )
}
