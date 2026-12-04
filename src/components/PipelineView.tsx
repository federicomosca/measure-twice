import type { ItemStage, Tema, TreeAccount } from '../db/types'
import { IconTema } from './KindIcons'

type Props = {
  tree: TreeAccount[]
  onOpenTema: (id: string) => void
  onBack: () => void
}

const COLUMNS: { stage: ItemStage; label: string }[] = [
  { stage: 'sviluppo', label: 'DEV' },
  { stage: 'collaudo', label: 'UAT' },
]

type PipelineTema = Tema & {
  projectName: string
  accountName: string
  doneCount: number
}

/** Temi that have at least one done item at the given stage. */
function temiForStage(
  tree: TreeAccount[],
  stage: ItemStage,
): PipelineTema[] {
  const out: PipelineTema[] = []
  for (const account of tree) {
    for (const project of account.projects) {
      for (const tema of project.temi) {
        const doneAtStage = tema.items.filter(
          (item) => item.status === 'done' && item.stage === stage,
        )
        if (doneAtStage.length === 0) continue
        out.push({
          ...tema,
          projectName: project.name,
          accountName: account.name,
          doneCount: doneAtStage.length,
        })
      }
    }
  }
  return out.sort((a, b) =>
    a.title.localeCompare(b.title, undefined, { sensitivity: 'base' }),
  )
}

export function PipelineView({ tree, onOpenTema, onBack }: Props) {
  return (
    <div className="pane pipeline-pane">
      <header className="pane-header">
        <div>
          <button type="button" className="linkish" onClick={onBack}>
            ← Workspace
          </button>
          <h1>Pipeline</h1>
          <p className="muted small">
            Temi with done work · DEV → UAT — what to carry forward
          </p>
        </div>
      </header>

      <div className="pipeline-board pipeline-board-2">
        {COLUMNS.map((col) => {
          const temi = temiForStage(tree, col.stage)
          return (
            <section key={col.stage} className="pipeline-col">
              <header>
                <h2>{col.label}</h2>
                <span className="muted small">{temi.length}</span>
              </header>
              <ul>
                {temi.map((tema) => (
                  <li key={`${col.stage}:${tema.id}`}>
                    <button type="button" onClick={() => onOpenTema(tema.id)}>
                      <IconTema className="kind-icon" />
                      <span className="pipeline-item-text">
                        <strong>{tema.title}</strong>
                        <span className="muted small">
                          {tema.accountName} · {tema.projectName}
                        </span>
                        <span className="muted small">
                          {tema.doneCount}{' '}
                          {tema.doneCount === 1 ? 'done item' : 'done items'}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
                {temi.length === 0 && (
                  <li className="empty-hint">No temi ready</li>
                )}
              </ul>
            </section>
          )
        })}
      </div>
    </div>
  )
}
