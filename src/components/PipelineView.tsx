import type { Item, Tema, TreeAccount, TreeProject } from '../db/types'
import { getWorkspaceEntityConfig } from '../db/queries'
import { compareTemi, sortItems } from '../lib/itemSort'
import { isOpenItemStatus, isTemaListPriorityActive } from '../lib/itemStatus'
import { isBuiltinStage, optionLabel } from '../lib/projectConfig'
import { IconTema } from './KindIcons'
import { TemaTypeTag } from './ItemTypeTag'
import { ListPriorityMark } from './PriorityMark'

type Props = {
  tree: TreeAccount[]
  unassignedProjects?: TreeProject[]
  onOpenTema: (id: string) => void
  onBack: () => void
}

type PipelineCol =
  | { kind: 'builtin'; stage: 'sviluppo' | 'collaudo' | 'produzione' }
  | { kind: 'custom' }

const COLUMNS: PipelineCol[] = [
  { kind: 'builtin', stage: 'sviluppo' },
  { kind: 'builtin', stage: 'collaudo' },
  { kind: 'builtin', stage: 'produzione' },
  { kind: 'custom' },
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
  match: (tema: Tema) => boolean,
) {
  for (const tema of project.temi) {
    if (!match(tema)) continue
    const openItems = sortItems(
      tema.items.filter((item) => isOpenItemStatus(item.status)),
      (item) => item.stage ?? tema.stage,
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

function collectTemi(
  tree: TreeAccount[],
  unassigned: TreeProject[],
  match: (tema: Tema) => boolean,
): PipelineTema[] {
  const out: PipelineTema[] = []
  for (const account of tree) {
    for (const project of account.projects) {
      pushTemiForProject(out, project, account.name, match)
    }
  }
  for (const project of unassigned) {
    pushTemiForProject(out, project, '', match)
  }
  return out.sort(compareTemi)
}

export function PipelineView({
  tree,
  unassignedProjects = [],
  onOpenTema,
  onBack,
}: Props) {
  const stages = getWorkspaceEntityConfig().stages
  const columnLabel = (stage: string, fallback: string) => {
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
            Temi by stage · {columnLabel('sviluppo', 'Sviluppo')} →{' '}
            {columnLabel('collaudo', 'Collaudo')} →{' '}
            {columnLabel('produzione', 'Produzione')} → Custom — change stage on
            the Tema page
          </p>
        </div>
      </header>

      <div className="pipeline-board">
        {COLUMNS.map((col) => {
          const key = col.kind === 'builtin' ? col.stage : 'custom'
          const temi =
            col.kind === 'builtin'
              ? collectTemi(
                  tree,
                  unassignedProjects,
                  (t) => t.stage === col.stage,
                )
              : collectTemi(
                  tree,
                  unassignedProjects,
                  (t) => Boolean(t.stage) && !isBuiltinStage(t.stage),
                )
          const heading =
            col.kind === 'builtin'
              ? columnLabel(col.stage, col.stage)
              : 'Custom'
          return (
            <section
              key={key}
              className="pipeline-col"
              data-stage={key}
            >
              <header>
                <h2>{heading}</h2>
                <span className="muted small">{temi.length}</span>
              </header>
              <ul>
                {temi.map((tema) => (
                  <li key={`${key}:${tema.id}`}>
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
                          {col.kind === 'custom' && tema.stage ? (
                            <span className="pipeline-custom-stage">
                              {tema.stage}
                            </span>
                          ) : null}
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
