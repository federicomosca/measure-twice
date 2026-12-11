import type { Item, Tema, TemaStage, TreeAccount } from '../db/types'
import { compareItems, sortItems } from '../lib/itemSort'
import { IconTema } from './KindIcons'
import { TemaTypeTag } from './ItemTypeTag'

type Props = {
  tree: TreeAccount[]
  onOpenTema: (id: string) => void
  onBack: () => void
}

const COLUMNS: { stage: TemaStage; label: string }[] = [
  { stage: 'sviluppo', label: 'DEV' },
  { stage: 'collaudo', label: 'UAT' },
]

type PipelineTema = Tema & {
  projectName: string
  accountName: string
  openCount: number
  openItems: Item[]
}

/** Temi whose stage matches the column (sviluppo → DEV, collaudo → UAT). */
function temiForStage(
  tree: TreeAccount[],
  stage: TemaStage,
): PipelineTema[] {
  const out: PipelineTema[] = []
  for (const account of tree) {
    for (const project of account.projects) {
      for (const tema of project.temi) {
        if (tema.stage !== stage) continue
        const openItems = sortItems(
          tema.items.filter((item) => item.status === 'todo'),
          () => tema.stage,
        )
        out.push({
          ...tema,
          projectName: project.name,
          accountName: account.name,
          openCount: openItems.length,
          openItems,
        })
      }
    }
  }
  // Same column ⇒ stage tied; order Temi by top open item (priority → time → name).
  return out.sort((a, b) => {
    const topA = a.openItems[0]
    const topB = b.openItems[0]
    if (topA && topB) {
      const byItem = compareItems(topA, topB, a.stage, b.stage)
      if (byItem !== 0) return byItem
    } else if (topA && !topB) return -1
    else if (!topA && topB) return 1
    return a.title.localeCompare(b.title, undefined, { sensitivity: 'base' })
  })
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
            Temi by stage · DEV → UAT — what to carry forward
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
                        <strong>
                          <TemaTypeTag type={tema.tema_type} />
                          {tema.title}
                        </strong>
                        <span className="muted small">
                          {tema.accountName} · {tema.projectName}
                        </span>
                        <span className="muted small">
                          {tema.openCount}{' '}
                          {tema.openCount === 1 ? 'open item' : 'open items'}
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
