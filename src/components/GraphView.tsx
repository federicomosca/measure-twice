import { useMemo, useState } from 'react'
import type { ItemStatus, TreeAccount } from '../db/types'

type Props = {
  tree: TreeAccount[]
  onOpenAccount: (id: string) => void
  onOpenProject: (id: string) => void
  onOpenTema: (id: string) => void
  onOpenItem: (id: string) => void
  onBack: () => void
}

type Node = {
  id: string
  label: string
  kind: 'account' | 'project' | 'tema' | 'item'
  status?: ItemStatus
  priority?: boolean
  x: number
  y: number
}

type Edge = { from: string; to: string }

const COL = { account: 56, project: 220, tema: 420, item: 640 } as const
const ROW = 26

function statusColor(status?: string): string {
  if (status === 'done') return 'var(--done)'
  if (status === 'suspended') return 'var(--suspended)'
  if (status === 'todo') return 'var(--todo)'
  return 'var(--muted)'
}

function kindFill(kind: Node['kind'], status?: string): string {
  if (kind === 'item') return statusColor(status)
  if (kind === 'tema') return 'var(--prop-label)'
  if (kind === 'project') return 'var(--accent)'
  return 'var(--ink)'
}

function truncate(label: string, max = 36): string {
  return label.length > max ? `${label.slice(0, max)}…` : label
}

function buildGraph(tree: TreeAccount[]): {
  nodes: Node[]
  edges: Edge[]
  width: number
  height: number
  counts: { accounts: number; projects: number; temi: number; items: number; open: number }
} {
  const nodes: Node[] = []
  const edges: Edge[] = []
  let yCursor = 48
  let accounts = 0
  let projects = 0
  let temi = 0
  let items = 0
  let open = 0

  for (const account of tree) {
    accounts += 1
    const accountStartY = yCursor
    const projectBlocks: Array<{ projectId: string; start: number; end: number }> = []

    for (const project of account.projects) {
      projects += 1
      const projectStartY = yCursor
      const temaBlocks: Array<{ temaId: string; start: number; end: number }> = []

      for (const tema of project.temi) {
        temi += 1
        const temaStartY = yCursor
        if (tema.items.length === 0) {
          // keep a slot so empty temi remain visible
          yCursor += ROW
        } else {
          for (const item of tema.items) {
            items += 1
            if (item.status === 'todo') open += 1
            nodes.push({
              id: item.id,
              label: item.title,
              kind: 'item',
              status: item.status,
              priority: item.top_priority,
              x: COL.item,
              y: yCursor,
            })
            edges.push({ from: tema.id, to: item.id })
            yCursor += ROW
          }
        }
        const temaEndY = yCursor - ROW
        const temaMid = (temaStartY + Math.max(temaStartY, temaEndY)) / 2
        nodes.push({
          id: tema.id,
          label: tema.title,
          kind: 'tema',
          x: COL.tema,
          y: temaMid,
        })
        edges.push({ from: project.id, to: tema.id })
        temaBlocks.push({ temaId: tema.id, start: temaStartY, end: temaEndY })
        yCursor += 8
      }

      for (const item of project.looseItems) {
        items += 1
        if (item.status === 'todo') open += 1
        nodes.push({
          id: item.id,
          label: item.title,
          kind: 'item',
          status: item.status,
          priority: item.top_priority,
          x: COL.item,
          y: yCursor,
        })
        edges.push({ from: project.id, to: item.id })
        yCursor += ROW
      }

      if (project.temi.length === 0 && project.looseItems.length === 0) {
        yCursor += ROW
      }

      const projectEndY = yCursor - ROW
      const projectMid = (projectStartY + Math.max(projectStartY, projectEndY)) / 2
      nodes.push({
        id: project.id,
        label: project.name,
        kind: 'project',
        x: COL.project,
        y: projectMid,
      })
      edges.push({ from: account.id, to: project.id })
      projectBlocks.push({
        projectId: project.id,
        start: projectStartY,
        end: projectEndY,
      })
      yCursor += 14
    }

    if (account.projects.length === 0) {
      yCursor += ROW
    }

    const accountEndY = yCursor - ROW
    const accountMid = (accountStartY + Math.max(accountStartY, accountEndY)) / 2
    nodes.push({
      id: account.id,
      label: account.name,
      kind: 'account',
      x: COL.account,
      y: accountMid,
    })
    yCursor += 28
  }

  return {
    nodes,
    edges,
    width: 920,
    height: Math.max(360, yCursor + 24),
    counts: { accounts, projects, temi, items, open },
  }
}

/** Vista grafo essenziale: livelli Account → Progetto → Tema → Item. */
export function GraphView({
  tree,
  onOpenAccount,
  onOpenProject,
  onOpenTema,
  onOpenItem,
  onBack,
}: Props) {
  const [filter, setFilter] = useState<'all' | ItemStatus>('all')
  const [hoverId, setHoverId] = useState<string | null>(null)

  const graph = useMemo(() => buildGraph(tree), [tree])
  const byId = useMemo(() => new Map(graph.nodes.map((n) => [n.id, n])), [graph.nodes])

  const visibleItemIds = useMemo(() => {
    if (filter === 'all') return null
    return new Set(
      graph.nodes.filter((n) => n.kind === 'item' && n.status === filter).map((n) => n.id),
    )
  }, [filter, graph.nodes])

  const dimmed = (n: Node): boolean => {
    if (!visibleItemIds) return false
    if (n.kind === 'item') return !visibleItemIds.has(n.id)
    // keep structural nodes visible but slightly dim if they have no matching items downstream
    return false
  }

  const openNode = (n: Node) => {
    if (n.kind === 'account') onOpenAccount(n.id)
    if (n.kind === 'project') onOpenProject(n.id)
    if (n.kind === 'tema') onOpenTema(n.id)
    if (n.kind === 'item') onOpenItem(n.id)
  }

  return (
    <div className="pane graph-pane">
      <header className="pane-header">
        <div>
          <button type="button" className="linkish" onClick={onBack}>
            ← Workspace
          </button>
          <h1>Grafo</h1>
          <p className="muted small">
            {graph.counts.accounts} account · {graph.counts.projects} progetti ·{' '}
            {graph.counts.temi} temi · {graph.counts.items} item · {graph.counts.open} aperti
          </p>
        </div>
        <div className="graph-legend" aria-label="Legenda">
          <button
            type="button"
            className={`legend-chip ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            Tutti
          </button>
          <button
            type="button"
            className={`legend-chip ${filter === 'todo' ? 'active' : ''}`}
            onClick={() => setFilter('todo')}
          >
            <span className="swatch todo" /> Da fare
          </button>
          <button
            type="button"
            className={`legend-chip ${filter === 'suspended' ? 'active' : ''}`}
            onClick={() => setFilter('suspended')}
          >
            <span className="swatch suspended" /> Sospeso
          </button>
          <button
            type="button"
            className={`legend-chip ${filter === 'done' ? 'active' : ''}`}
            onClick={() => setFilter('done')}
          >
            <span className="swatch done" /> Fatto
          </button>
        </div>
      </header>

      <div className="graph-cols muted small" aria-hidden>
        <span style={{ left: COL.account }}>Account</span>
        <span style={{ left: COL.project }}>Progetto</span>
        <span style={{ left: COL.tema }}>Tema</span>
        <span style={{ left: COL.item }}>Item</span>
      </div>

      <div className="graph-scroll">
        <svg
          className="graph-svg"
          width={graph.width}
          height={graph.height}
          viewBox={`0 0 ${graph.width} ${graph.height}`}
          role="img"
          aria-label="Grafo Account Progetto Tema Item"
        >
          {graph.edges.map((e) => {
            const a = byId.get(e.from)
            const b = byId.get(e.to)
            if (!a || !b) return null
            const related =
              hoverId != null && (hoverId === a.id || hoverId === b.id)
            const hide =
              visibleItemIds &&
              ((b.kind === 'item' && !visibleItemIds.has(b.id)) ||
                (a.kind === 'item' && !visibleItemIds.has(a.id)))
            if (hide) return null
            const midX = (a.x + b.x) / 2
            return (
              <path
                key={`${e.from}-${e.to}`}
                d={`M ${a.x + 7} ${a.y} C ${midX} ${a.y}, ${midX} ${b.y}, ${b.x - 7} ${b.y}`}
                fill="none"
                stroke={related ? 'var(--accent)' : 'var(--line-strong)'}
                strokeWidth={related ? 1.4 : 1}
                opacity={related ? 1 : 0.7}
              />
            )
          })}

          {graph.nodes.map((n) => {
            if (visibleItemIds && n.kind === 'item' && !visibleItemIds.has(n.id)) {
              return null
            }
            const active = hoverId === n.id
            const r = n.kind === 'item' ? 5 : n.kind === 'tema' ? 5.5 : 6.5
            return (
              <g
                key={n.id}
                className={`graph-node ${dimmed(n) ? 'dim' : ''}`}
                transform={`translate(${n.x}, ${n.y})`}
                onClick={() => openNode(n)}
                onMouseEnter={() => setHoverId(n.id)}
                onMouseLeave={() => setHoverId(null)}
                style={{ cursor: 'pointer' }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    openNode(n)
                  }
                }}
              >
                <title>{n.label}</title>
                <rect
                  x={-10}
                  y={-11}
                  width={260}
                  height={22}
                  fill="transparent"
                />
                <circle
                  r={active ? r + 1.2 : r}
                  fill={kindFill(n.kind, n.status)}
                  stroke={active ? 'var(--ink)' : 'transparent'}
                  strokeWidth={1}
                />
                <text x={12} y={4} fontSize={11} fill="var(--ink)">
                  {n.priority ? '★ ' : ''}
                  {truncate(n.label, n.kind === 'item' ? 40 : 28)}
                </text>
              </g>
            )
          })}
        </svg>
      </div>
    </div>
  )
}
