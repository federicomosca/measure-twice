import type { Item, ItemStage, TreeAccount } from '../db/types'
import { ItemTypeTag } from './ItemTypeTag'
import { StatusMark } from './StatusMark'

type Props = {
  tree: TreeAccount[]
  onOpenItem: (id: string) => void
  onBack: () => void
}

const COLUMNS: { stage: ItemStage; label: string }[] = [
  { stage: 'sviluppo', label: 'Development' },
  { stage: 'collaudo', label: 'UAT' },
  { stage: 'produzione', label: 'Production' },
]

function collectItems(tree: TreeAccount[]): Array<Item & { projectName: string; accountName: string }> {
  const out: Array<Item & { projectName: string; accountName: string }> = []
  for (const account of tree) {
    for (const project of account.projects) {
      for (const tema of project.temi) {
        for (const item of tema.items) {
          out.push({ ...item, projectName: project.name, accountName: account.name })
        }
      }
      for (const item of project.looseItems) {
        out.push({ ...item, projectName: project.name, accountName: account.name })
      }
    }
  }
  return out
}

export function PipelineView({ tree, onOpenItem, onBack }: Props) {
  // Pipeline = completed work by stage; open/todo stays in the sidebar.
  const done = collectItems(tree).filter((i) => i.status === 'done')
  const unstaged = done.filter((i) => !i.stage)

  return (
    <div className="pane pipeline-pane">
      <header className="pane-header">
        <div>
          <button type="button" className="linkish" onClick={onBack}>
            ← Workspace
          </button>
          <h1>Pipeline</h1>
          <p className="muted small">
            Done items by stage · Development → UAT → Production
          </p>
        </div>
      </header>

      <div className="pipeline-board">
        {COLUMNS.map((col) => {
          const colItems = done.filter((i) => i.stage === col.stage)
          return (
            <section key={col.stage} className="pipeline-col">
              <header>
                <h2>{col.label}</h2>
                <span className="muted small">{colItems.length}</span>
              </header>
              <ul>
                {colItems.map((item) => (
                  <li key={item.id}>
                    <button type="button" onClick={() => onOpenItem(item.id)}>
                      <StatusMark status={item.status} priority={item.top_priority} />
                      <span className="pipeline-item-text">
                        <ItemTypeTag type={item.item_type} />
                        {item.title}
                        <span className="muted small">
                          {item.accountName} · {item.projectName}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
                {colItems.length === 0 && (
                  <li className="empty-hint">No done items</li>
                )}
              </ul>
            </section>
          )
        })}
      </div>

      {unstaged.length > 0 && (
        <section className="moc-section">
          <h2>Done · unstaged</h2>
          <ul className="moc-items flat">
            {unstaged.map((item) => (
              <li key={item.id}>
                <button type="button" onClick={() => onOpenItem(item.id)}>
                  <StatusMark status={item.status} priority={item.top_priority} />
                  <ItemTypeTag type={item.item_type} />
                  {item.title}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
