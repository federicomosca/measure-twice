import { useRef, type DragEvent } from 'react'
import type {
  Item,
  Tema,
  TemaStage,
  TreeAccount,
  TreeProject,
} from '../db/types'
import { compareItems, sortItems } from '../lib/itemSort'
import { IconTema } from './KindIcons'
import { TemaTypeTag } from './ItemTypeTag'

type Props = {
  tree: TreeAccount[]
  unassignedProjects?: TreeProject[]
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

function pushTemiForProject(
  out: PipelineTema[],
  project: TreeProject,
  accountName: string,
  stage: TemaStage,
) {
  for (const tema of project.temi) {
    if (tema.stage !== stage) continue
    const openItems = sortItems(
      tema.items.filter((item) => item.status === 'todo'),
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

function isPipelineDrag(e: DragEvent): boolean {
  const types = Array.from(e.dataTransfer.types)
  // Chromium may list only "Text" / "text/plain" for custom payloads mid-drag.
  return (
    types.includes(DND_MIME) ||
    types.includes('text/plain') ||
    types.includes('Text')
  )
}

export function PipelineView({
  tree,
  unassignedProjects = [],
  onOpenTema,
  onMoveTemaStage,
  onBack,
}: Props) {
  // Imperative DnD chrome: React setState during dragStart/dragOver remounts or
  // mutates the drag source and cancels native HTML5 drag (regression after Think).
  const boardRef = useRef<HTMLDivElement>(null)
  const dragTemaIdRef = useRef<string | null>(null)
  /** Suppress the ghost click on the drag source after a drag gesture. */
  const suppressClickTemaIdRef = useRef<string | null>(null)
  const suppressClickTimerRef = useRef<number | null>(null)

  const clearSuppressClickSoon = () => {
    if (suppressClickTimerRef.current != null) {
      window.clearTimeout(suppressClickTimerRef.current)
    }
    suppressClickTimerRef.current = window.setTimeout(() => {
      suppressClickTemaIdRef.current = null
      suppressClickTimerRef.current = null
    }, 0)
  }

  const clearDragChrome = () => {
    const board = boardRef.current
    if (!board) return
    board
      .querySelectorAll('.pipeline-col.drop-target')
      .forEach((el) => el.classList.remove('drop-target'))
    board
      .querySelectorAll('li.pipeline-dragging')
      .forEach((el) => el.classList.remove('pipeline-dragging'))
  }

  const setDropTarget = (stage: TemaStage | null) => {
    const board = boardRef.current
    if (!board) return
    board.querySelectorAll('.pipeline-col').forEach((el) => {
      const col = el as HTMLElement
      col.classList.toggle('drop-target', col.dataset.stage === stage)
    })
  }

  const allowDrop = (e: DragEvent, stage: TemaStage) => {
    if (!isPipelineDrag(e)) return
    e.preventDefault()
    e.stopPropagation()
    e.dataTransfer.dropEffect = 'move'
    setDropTarget(stage)
  }

  const onDropColumn = (e: DragEvent, stage: TemaStage) => {
    e.preventDefault()
    e.stopPropagation()
    const temaId = readTemaId(e) ?? dragTemaIdRef.current
    clearDragChrome()
    dragTemaIdRef.current = null
    if (!temaId) return
    suppressClickTemaIdRef.current = temaId
    onMoveTemaStage(temaId, stage)
    // Cross-column move unmounts the source → dragend may never run.
    clearSuppressClickSoon()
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

      <div className="pipeline-board" ref={boardRef}>
        {COLUMNS.map((col) => {
          const temi = temiForStage(tree, col.stage, unassignedProjects)
          return (
            <section
              key={col.stage}
              className="pipeline-col"
              data-stage={col.stage}
              onDragOver={(e) => allowDrop(e, col.stage)}
              onDragEnter={(e) => allowDrop(e, col.stage)}
              onDragLeave={(e) => {
                const related = e.relatedTarget as Node | null
                if (related && e.currentTarget.contains(related)) return
                const board = boardRef.current
                const stillOver = board?.querySelector(
                  `.pipeline-col.drop-target[data-stage="${col.stage}"]`,
                )
                if (stillOver === e.currentTarget) {
                  e.currentTarget.classList.remove('drop-target')
                }
              }}
              onDrop={(e) => onDropColumn(e, col.stage)}
            >
              <header>
                <h2>{col.label}</h2>
                <span className="muted small">{temi.length}</span>
              </header>
              <ul>
                {temi.map((tema) => (
                  <li key={`${col.stage}:${tema.id}`}>
                    <button
                      type="button"
                      draggable
                      onDragStart={(e) => {
                        dragTemaIdRef.current = tema.id
                        suppressClickTemaIdRef.current = null
                        setTemaPayload(e, tema.id)
                        // Defer chrome so React does not touch the drag source
                        // in the same turn as the native dragstart.
                        const li = e.currentTarget.parentElement
                        requestAnimationFrame(() => {
                          if (dragTemaIdRef.current !== tema.id) return
                          li?.classList.add('pipeline-dragging')
                        })
                      }}
                      onDragEnd={() => {
                        const draggedId = dragTemaIdRef.current
                        clearDragChrome()
                        dragTemaIdRef.current = null
                        if (draggedId) {
                          suppressClickTemaIdRef.current = draggedId
                          clearSuppressClickSoon()
                        }
                      }}
                      onClick={() => {
                        if (suppressClickTemaIdRef.current === tema.id) {
                          suppressClickTemaIdRef.current = null
                          return
                        }
                        onOpenTema(tema.id)
                      }}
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
