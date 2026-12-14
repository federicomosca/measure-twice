import type { Item, Tema, TemaStage, TreeAccount, TreeProject } from '../db/types'
import { getWorkspaceEntityConfig } from '../db/queries'
import { compareTemi, sortItems } from '../lib/itemSort'
import { isOpenItemStatus, isTemaListPriorityActive } from '../lib/itemStatus'
import { optionLabel } from '../lib/projectConfig'
import { IconTema } from './KindIcons'
import { TemaTypeTag } from './ItemTypeTag'
import { ListPriorityMark } from './PriorityMark'

type Props = {
  tree: TreeAccount[]
  unassignedProjects?: TreeProject[]
  onOpenTema: (id: string) => void
  onBack: () => void
}

const COLUMNS: { stage: TemaStage; label: string }[] = [
  { stage: 'think', label: 'Think' },
  { stage: 'sviluppo', label: 'DEV' },
  { stage: 'collaudo', label: 'UAT' },
]

type PipelineTema = Tema & {
  items: Item[]
  projectName: string
  accountName: string
  openCount: number
  openItems: Item[]
}

function pushTemiForProject(
  out: PipelineTema[],
  project: TreeProject,
  accountName: string,
  stage: TemaStage,
) {
  for (const tema of project.temi) {
    if (tema.stage !== stage) continue
    const openItems = sortItems(
      tema.items.filter((item) => isOpenItemStatus(item.status)),
      () => tema.stage,
    )
    out.push({
      ...tema,
      projectName: project.name,
      accountName,
      openCount: openItems.length,
      openItems,
    })
  }
}

/** Temi whose stage matches the column (think → Think, sviluppo → DEV, collaudo → UAT). */
function temiForStage(
  tree: TreeAccount[],
  stage: TemaStage,
  unassigned: TreeProject[] = [],
): PipelineTema[] {
  const out: PipelineTema[] = []
  for (const account of tree) {
    for (const project of account.projects) {
      pushTemiForProject(out, project, account.name, stage)
    }
  }
  for (const project of unassigned) {
    pushTemiForProject(out, project, '', stage)
  }
  // Same column ⇒ stage tied; order Temi by the same ranking as items.
  return out.sort(compareTemi)
}

export function PipelineView({
  tree,
  unassignedProjects = [],
  onOpenTema,
  onBack,
}: Props) {
  const stages = getWorkspaceEntityConfig().stages
  const columnLabel = (stage: TemaStage, fallback: string) => {
    const opt = stages.find((s) => s.id === stage)
    return opt ? optionLabel(opt, stage) : fallback
  }
  return (
    <div className="pane pipeline-pane">
      <header className="pane-header">
        <div>
          <button type="button" className="linkish" onClick={onBack}>
            ← Home
          </button>
          <h1>Pipeline</h1>
          <p className="muted small">
            Temi by stage · {columnLabel('think', 'Think')} →{' '}
            {columnLabel('sviluppo', 'DEV')} → {columnLabel('collaudo', 'UAT')}{' '}
            — change stage on the Tema page
          </p>
        </div>
      </header>

      <div className="pipeline-board">
        {COLUMNS.map((col) => {
          const temi = temiForStage(tree, col.stage, unassignedProjects)
          return (
            <section
              key={col.stage}
              className="pipeline-col"
              data-stage={col.stage}
            >
              <header>
                <h2>{columnLabel(col.stage, col.label)}</h2>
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
                          <ListPriorityMark
                            priority={tema.priority}
                            enabled={getWorkspaceEntityConfig().tema_priority}
                            active={isTemaListPriorityActive(tema.items)}
                          />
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
