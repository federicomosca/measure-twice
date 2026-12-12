import { useState, type DragEvent } from 'react'
import type { Item, Tema, TemaStage, TreeAccount } from '../db/types'
import { compareItems, sortItems } from '../lib/itemSort'
import { IconTema } from './KindIcons'
import { TemaTypeTag } from './ItemTypeTag'

type Props = {
  tree: TreeAccount[]
  onOpenTema: (id: string) => void
  onMoveTemaStage: (temaId: string, stage: TemaStage) => void
  onBack: () => void
}

const COLUMNS: { stage: TemaStage; label: string }[] = [
  { stage: 'think', label: 'Think' },
  { stage: 'sviluppo', label: 'DEV' },
  { stage: 'collaudo', label: 'UAT' },
]

const DND_MIME = 'application/x-mtco-pipeline-tema'

type PipelineTema = Tema & {
  projectName: string
  accountName: string
  openCount: number
  openItems: Item[]
}

/** Temi whose stage matches the column (think → Think, sviluppo → DEV, collaudo → UAT). */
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

function readTemaId(e: DragEvent): string | null {
  try {
    const raw =
      e.dataTransfer.getData(DND_MIME) || e.dataTransfer.getData('text/plain')
    if (!raw) return null
    const data = JSON.parse(raw) as { kind?: string; id?: string }
    if (data?.kind === 'tema' && typeof data.id === 'string') return data.id
  } catch {
    /* ignore */
  }
  return null
}

function setTemaPayload(e: DragEvent, temaId: string) {
  const raw = JSON.stringify({ kind: 'tema', id: temaId })
  e.dataTransfer.setData(DND_MIME, raw)
  e.dataTransfer.setData('text/plain', raw)
  e.dataTransfer.effectAllowed = 'move'
}

export function PipelineView({
  tree,
  onOpenTema,
  onMoveTemaStage,
  onBack,
}: Props) {
  const [dropStage, setDropStage] = useState<TemaStage | null>(null)
  const [draggingId, setDraggingId] = useState<string | null>(null)

  const allowDrop = (e: DragEvent, stage: TemaStage) => {
    const types = Array.from(e.dataTransfer.types)
    if (types.includes(DND_MIME) || types.includes('text/plain')) {
      e.preventDefault()
      e.dataTransfer.dropEffect = 'move'
      if (dropStage !== stage) setDropStage(stage)
    }
  }

  const onDropColumn = (e: DragEvent, stage: TemaStage) => {
    e.preventDefault()
    e.stopPropagation()
    setDropStage(null)
    setDraggingId(null)
    const temaId = readTemaId(e)
    if (!temaId) return
    onMoveTemaStage(temaId, stage)
  }

  return (
    <div className="pane pipeline-pane">
      <header className="pane-header">
        <div>
          <button type="button" className="linkish" onClick={onBack}>
            ← Workspace
          </button>
          <h1>Pipeline</h1>
          <p className="muted small">
            Temi by stage · Think → DEV → UAT — drag to change stage
          </p>
        </div>
      </header>

      <div className="pipeline-board">
        {COLUMNS.map((col) => {
          const temi = temiForStage(tree, col.stage)
          const isDropTarget = dropStage === col.stage
          return (
            <section
              key={col.stage}
              className={`pipeline-col${isDropTarget ? ' drop-target' : ''}`}
              onDragOver={(e) => allowDrop(e, col.stage)}
              onDragLeave={() => {
                if (dropStage === col.stage) setDropStage(null)
              }}
              onDrop={(e) => onDropColumn(e, col.stage)}
            >
              <header>
                <h2>{col.label}</h2>
                <span className="muted small">{temi.length}</span>
              </header>
              <ul>
                {temi.map((tema) => (
                  <li
                    key={`${col.stage}:${tema.id}`}
                    className={
                      draggingId === tema.id ? 'pipeline-dragging' : undefined
                    }
                  >
                    <button
                      type="button"
                      draggable
                      onDragStart={(e) => {
                        setDraggingId(tema.id)
                        setTemaPayload(e, tema.id)
                      }}
                      onDragEnd={() => {
                        setDraggingId(null)
                        setDropStage(null)
                      }}
                      onClick={() => onOpenTema(tema.id)}
                    >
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
