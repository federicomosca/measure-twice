import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import type { ItemStatus, TreeAccount } from '../db/types'

type Props = {
  tree: TreeAccount[]
  onOpenAccount: (id: string) => void
  onOpenProject: (id: string) => void
  onOpenTema: (id: string) => void
  onOpenItem: (id: string) => void
  onBack: () => void
}

type Kind = 'account' | 'project' | 'tema' | 'item'

type GraphNode = {
  id: string
  label: string
  kind: Kind
  status?: ItemStatus
  priority?: boolean
  x: number
  y: number
  vx: number
  vy: number
}

type GraphEdge = { from: string; to: string }

type ViewTransform = { x: number; y: number; k: number }

const KIND_RADIUS: Record<Kind, number> = {
  account: 11,
  project: 8.5,
  tema: 6.5,
  item: 5,
}

function statusColor(status?: string): string {
  if (status === 'done') return 'var(--done)'
  if (status === 'suspended') return 'var(--suspended)'
  if (status === 'todo') return 'var(--todo)'
  return 'var(--muted)'
}

function kindFill(kind: Kind, status?: string): string {
  if (kind === 'item') return statusColor(status)
  if (kind === 'tema') return 'var(--prop-label)'
  if (kind === 'project') return 'var(--accent)'
  return 'var(--ink)'
}

function truncate(label: string, max = 28): string {
  return label.length > max ? `${label.slice(0, max)}…` : label
}

function buildTopology(tree: TreeAccount[]): {
  nodes: GraphNode[]
  edges: GraphEdge[]
  counts: { accounts: number; projects: number; temi: number; items: number; open: number }
} {
  const nodes: GraphNode[] = []
  const edges: GraphEdge[] = []
  let accounts = 0
  let projects = 0
  let temi = 0
  let items = 0
  let open = 0
  let i = 0

  const place = (partial: Omit<GraphNode, 'x' | 'y' | 'vx' | 'vy'>): GraphNode => {
    // Seed in a loose spiral so force settles faster than a single pile.
    const angle = i * 0.55
    const radius = 40 + i * 7
    i += 1
    return {
      ...partial,
      x: Math.cos(angle) * radius,
      y: Math.sin(angle) * radius,
      vx: 0,
      vy: 0,
    }
  }

  for (const account of tree) {
    accounts += 1
    nodes.push(place({ id: account.id, label: account.name, kind: 'account' }))

    for (const project of account.projects) {
      projects += 1
      nodes.push(place({ id: project.id, label: project.name, kind: 'project' }))
      edges.push({ from: account.id, to: project.id })

      for (const tema of project.temi) {
        temi += 1
        nodes.push(place({ id: tema.id, label: tema.title, kind: 'tema' }))
        edges.push({ from: project.id, to: tema.id })

        for (const item of tema.items) {
          items += 1
          if (item.status === 'todo') open += 1
          nodes.push(
            place({
              id: item.id,
              label: item.title,
              kind: 'item',
              status: item.status,
              priority: item.top_priority,
            }),
          )
          edges.push({ from: tema.id, to: item.id })
        }
      }

      for (const item of project.looseItems) {
        items += 1
        if (item.status === 'todo') open += 1
        nodes.push(
          place({
            id: item.id,
            label: item.title,
            kind: 'item',
            status: item.status,
            priority: item.top_priority,
          }),
        )
        edges.push({ from: project.id, to: item.id })
      }
    }
  }

  return { nodes, edges, counts: { accounts, projects, temi, items, open } }
}

function neighborMap(edges: GraphEdge[]): Map<string, Set<string>> {
  const map = new Map<string, Set<string>>()
  const add = (a: string, b: string) => {
    if (!map.has(a)) map.set(a, new Set())
    map.get(a)!.add(b)
  }
  for (const e of edges) {
    add(e.from, e.to)
    add(e.to, e.from)
  }
  return map
}

/** Lightweight force simulation (no d3) — enough for MTCO-scale graphs. */
function tickForce(
  nodes: GraphNode[],
  edges: GraphEdge[],
  byId: Map<string, GraphNode>,
  alpha: number,
  pinnedId: string | null,
) {
  const n = nodes.length
  if (n === 0) return

  // Repulsion
  for (let i = 0; i < n; i += 1) {
    for (let j = i + 1; j < n; j += 1) {
      const a = nodes[i]
      const b = nodes[j]
      let dx = b.x - a.x
      let dy = b.y - a.y
      let dist2 = dx * dx + dy * dy
      if (dist2 < 0.01) {
        dx = (Math.random() - 0.5) * 0.5
        dy = (Math.random() - 0.5) * 0.5
        dist2 = dx * dx + dy * dy
      }
      const dist = Math.sqrt(dist2)
      const strength =
        (KIND_RADIUS[a.kind] + KIND_RADIUS[b.kind] + 28) ** 2 / dist2
      const force = Math.min(strength, 8) * alpha
      const fx = (dx / dist) * force
      const fy = (dy / dist) * force
      if (a.id !== pinnedId) {
        a.vx -= fx
        a.vy -= fy
      }
      if (b.id !== pinnedId) {
        b.vx += fx
        b.vy += fy
      }
    }
  }

  // Springs along edges
  for (const e of edges) {
    const a = byId.get(e.from)
    const b = byId.get(e.to)
    if (!a || !b) continue
    const dx = b.x - a.x
    const dy = b.y - a.y
    const dist = Math.max(Math.sqrt(dx * dx + dy * dy), 0.01)
    const ideal =
      a.kind === 'item' || b.kind === 'item'
        ? 72
        : a.kind === 'tema' || b.kind === 'tema'
          ? 96
          : 120
    const diff = dist - ideal
    const force = diff * 0.045 * alpha
    const fx = (dx / dist) * force
    const fy = (dy / dist) * force
    if (a.id !== pinnedId) {
      a.vx += fx
      a.vy += fy
    }
    if (b.id !== pinnedId) {
      b.vx -= fx
      b.vy -= fy
    }
  }

  // Soft centering
  let cx = 0
  let cy = 0
  for (const node of nodes) {
    cx += node.x
    cy += node.y
  }
  cx /= n
  cy /= n
  for (const node of nodes) {
    if (node.id === pinnedId) continue
    node.vx += (0 - cx) * 0.01 * alpha
    node.vy += (0 - cy) * 0.01 * alpha
  }

  // Integrate
  const damp = 0.82
  for (const node of nodes) {
    if (node.id === pinnedId) {
      node.vx = 0
      node.vy = 0
      continue
    }
    node.vx *= damp
    node.vy *= damp
    node.x += node.vx
    node.y += node.vy
  }
}

/**
 * Vista grafo interattiva (stile overview Obsidian):
 * force layout, filtri stato, zoom/pan, highlight vicini.
 */
export function GraphView({
  tree,
  onOpenAccount,
  onOpenProject,
  onOpenTema,
  onOpenItem,
  onBack,
}: Props) {
  const topology = useMemo(() => buildTopology(tree), [tree])
  const [nodes, setNodes] = useState<GraphNode[]>(() =>
    topology.nodes.map((n) => ({ ...n })),
  )
  const [filter, setFilter] = useState<'all' | ItemStatus>('all')
  const [hoverId, setHoverId] = useState<string | null>(null)
  const [transform, setTransform] = useState<ViewTransform>({ x: 0, y: 0, k: 1 })
  const [showLabels, setShowLabels] = useState(true)

  const viewportRef = useRef<HTMLDivElement>(null)
  const nodesRef = useRef(nodes)
  const edgesRef = useRef(topology.edges)
  const pinnedRef = useRef<string | null>(null)
  const alphaRef = useRef(1)
  const dragMode = useRef<'none' | 'pan' | 'node'>('none')
  const dragNodeId = useRef<string | null>(null)
  const lastPointer = useRef({ x: 0, y: 0 })
  const movedRef = useRef(false)
  const didAutoFit = useRef(false)

  useEffect(() => {
    const next = topology.nodes.map((n) => ({ ...n }))
    nodesRef.current = next
    edgesRef.current = topology.edges
    setNodes(next)
    alphaRef.current = 1
    pinnedRef.current = null
    didAutoFit.current = false
  }, [topology])

  useEffect(() => {
    const el = viewportRef.current
    if (!el) return
    setTransform({ x: el.clientWidth / 2, y: el.clientHeight / 2, k: 1 })
  }, [])

  useEffect(() => {
    let frame = 0
    const step = () => {
      const alpha = alphaRef.current
      if (alpha > 0.012) {
        const byId = new Map(nodesRef.current.map((n) => [n.id, n]))
        tickForce(
          nodesRef.current,
          edgesRef.current,
          byId,
          alpha,
          pinnedRef.current,
        )
        alphaRef.current = alpha * 0.965
        setNodes(nodesRef.current.map((n) => ({ ...n })))
      }
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [])

  const byId = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes])
  const neighbors = useMemo(() => neighborMap(topology.edges), [topology.edges])

  const visibleIds = useMemo(() => {
    if (filter === 'all') return null
    const keep = new Set<string>()
    const parentOf = new Map<string, string>()
    for (const e of topology.edges) parentOf.set(e.to, e.from)
    for (const n of nodes) {
      if (n.kind === 'item' && n.status === filter) {
        let cur: string | undefined = n.id
        while (cur) {
          keep.add(cur)
          cur = parentOf.get(cur)
        }
      }
    }
    return keep
  }, [filter, nodes, topology.edges])

  const isVisible = useCallback(
    (n: GraphNode): boolean => (visibleIds ? visibleIds.has(n.id) : true),
    [visibleIds],
  )

  const hoverSet = useMemo(() => {
    if (!hoverId) return null
    const set = new Set<string>([hoverId])
    for (const id of neighbors.get(hoverId) ?? []) set.add(id)
    return set
  }, [hoverId, neighbors])

  const openNode = (n: GraphNode) => {
    if (n.kind === 'account') onOpenAccount(n.id)
    if (n.kind === 'project') onOpenProject(n.id)
    if (n.kind === 'tema') onOpenTema(n.id)
    if (n.kind === 'item') onOpenItem(n.id)
  }

  useEffect(() => {
    const el = viewportRef.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const rect = el.getBoundingClientRect()
      const mx = e.clientX - rect.left
      const my = e.clientY - rect.top
      const factor = e.deltaY < 0 ? 1.08 : 0.92
      setTransform((t) => {
        const nextK = Math.min(3.2, Math.max(0.35, t.k * factor))
        const wx = (mx - t.x) / t.k
        const wy = (my - t.y) / t.k
        return { k: nextK, x: mx - wx * nextK, y: my - wy * nextK }
      })
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])

  const endDrag = useCallback(() => {
    const wasNode = dragMode.current === 'node'
    const moved = movedRef.current
    const nodeId = dragNodeId.current
    dragMode.current = 'none'
    dragNodeId.current = null
    pinnedRef.current = null
    if (!wasNode || moved || !nodeId) return
    const target = nodesRef.current.find((x) => x.id === nodeId)
    if (!target) return
    if (target.kind === 'account') onOpenAccount(target.id)
    if (target.kind === 'project') onOpenProject(target.id)
    if (target.kind === 'tema') onOpenTema(target.id)
    if (target.kind === 'item') onOpenItem(target.id)
  }, [onOpenAccount, onOpenProject, onOpenTema, onOpenItem])

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (dragMode.current === 'none') return
      const dx = e.clientX - lastPointer.current.x
      const dy = e.clientY - lastPointer.current.y
      if (Math.abs(dx) + Math.abs(dy) > 2) movedRef.current = true
      lastPointer.current = { x: e.clientX, y: e.clientY }

      if (dragMode.current === 'pan') {
        setTransform((t) => ({ ...t, x: t.x + dx, y: t.y + dy }))
        return
      }

      if (dragMode.current === 'node' && dragNodeId.current) {
        const id = dragNodeId.current
        setTransform((t) => {
          const node = nodesRef.current.find((n) => n.id === id)
          if (node) {
            node.x += dx / t.k
            node.y += dy / t.k
            node.vx = 0
            node.vy = 0
            setNodes(nodesRef.current.map((n) => ({ ...n })))
          }
          return t
        })
        alphaRef.current = Math.max(alphaRef.current, 0.25)
      }
    }
    const onUp = () => {
      if (dragMode.current === 'none') return
      endDrag()
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
  }, [endDrag])

  const onPointerDownBg = (e: ReactPointerEvent) => {
    if (e.button !== 0) return
    dragMode.current = 'pan'
    movedRef.current = false
    lastPointer.current = { x: e.clientX, y: e.clientY }
  }

  const onPointerDownNode = (e: ReactPointerEvent, id: string) => {
    e.stopPropagation()
    if (e.button !== 0) return
    dragMode.current = 'node'
    dragNodeId.current = id
    pinnedRef.current = id
    movedRef.current = false
    lastPointer.current = { x: e.clientX, y: e.clientY }
    alphaRef.current = Math.max(alphaRef.current, 0.35)
  }

  const fitView = useCallback(() => {
    const el = viewportRef.current
    const live = nodesRef.current
    if (!el || live.length === 0) return
    let minX = Infinity
    let minY = Infinity
    let maxX = -Infinity
    let maxY = -Infinity
    for (const n of live) {
      if (visibleIds && !visibleIds.has(n.id)) continue
      minX = Math.min(minX, n.x)
      minY = Math.min(minY, n.y)
      maxX = Math.max(maxX, n.x)
      maxY = Math.max(maxY, n.y)
    }
    if (!Number.isFinite(minX)) return
    const pad = 64
    const w = Math.max(maxX - minX, 40)
    const h = Math.max(maxY - minY, 40)
    const k = Math.min(
      2.2,
      Math.max(0.4, Math.min((el.clientWidth - pad * 2) / w, (el.clientHeight - pad * 2) / h)),
    )
    const cx = (minX + maxX) / 2
    const cy = (minY + maxY) / 2
    setTransform({
      k,
      x: el.clientWidth / 2 - cx * k,
      y: el.clientHeight / 2 - cy * k,
    })
  }, [visibleIds])

  useEffect(() => {
    if (didAutoFit.current) return
    const timer = window.setTimeout(() => {
      fitView()
      didAutoFit.current = true
    }, 700)
    return () => window.clearTimeout(timer)
  }, [fitView, topology])

  const reheat = () => {
    alphaRef.current = 1
    window.setTimeout(() => fitView(), 750)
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
            {topology.counts.accounts} account · {topology.counts.projects} progetti ·{' '}
            {topology.counts.temi} temi · {topology.counts.items} item ·{' '}
            {topology.counts.open} aperti
          </p>
        </div>
        <div className="graph-toolbar">
          <div className="graph-legend" aria-label="Filtra per stato">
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
          <div className="graph-actions">
            <button type="button" className="ghost tiny-label" onClick={() => setShowLabels((v) => !v)}>
              {showLabels ? 'Nascondi etichette' : 'Mostra etichette'}
            </button>
            <button type="button" className="ghost tiny-label" onClick={fitView}>
              Adatta
            </button>
            <button type="button" className="ghost tiny-label" onClick={reheat}>
              Riorganizza
            </button>
          </div>
        </div>
      </header>

      <p className="muted small graph-hint">
        Rotella = zoom · trascina lo sfondo = pan · trascina un nodo · clic = apri
      </p>

      <div
        ref={viewportRef}
        className="graph-viewport"
        onPointerDown={onPointerDownBg}
      >
        <svg
          className="graph-svg"
          width="100%"
          height="100%"
          role="img"
          aria-label="Grafo interattivo Account Progetto Tema Item"
        >
          <g transform={`translate(${transform.x} ${transform.y}) scale(${transform.k})`}>
            {topology.edges.map((e) => {
              const a = byId.get(e.from)
              const b = byId.get(e.to)
              if (!a || !b) return null
              if (!isVisible(a) || !isVisible(b)) return null
              const related =
                hoverSet != null && hoverSet.has(a.id) && hoverSet.has(b.id)
              const faded = hoverSet != null && !related
              return (
                <line
                  key={`${e.from}-${e.to}`}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={related ? 'var(--accent)' : 'var(--line-strong)'}
                  strokeWidth={(related ? 1.6 : 1) / transform.k}
                  opacity={faded ? 0.12 : related ? 0.95 : 0.45}
                />
              )
            })}

            {nodes.map((n) => {
              if (!isVisible(n)) return null
              const active = hoverId === n.id
              const related = hoverSet == null || hoverSet.has(n.id)
              const r = KIND_RADIUS[n.kind]
              const labelAlways =
                showLabels &&
                (n.kind === 'account' ||
                  n.kind === 'project' ||
                  active ||
                  (hoverSet != null && hoverSet.has(n.id)))
              return (
                <g
                  key={n.id}
                  className={`graph-node ${related ? '' : 'dim'}`}
                  transform={`translate(${n.x}, ${n.y})`}
                  onPointerDown={(e) => onPointerDownNode(e, n.id)}
                  onPointerEnter={() => setHoverId(n.id)}
                  onPointerLeave={() => setHoverId((cur) => (cur === n.id ? null : cur))}
                  style={{ cursor: 'pointer' }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(ev) => {
                    if (ev.key === 'Enter' || ev.key === ' ') {
                      ev.preventDefault()
                      openNode(n)
                    }
                  }}
                >
                  <title>
                    {n.kind.toUpperCase()}
                    {n.status ? ` · ${n.status}` : ''} — {n.label}
                  </title>
                  <circle
                    r={active ? r + 1.4 : r}
                    fill={kindFill(n.kind, n.status)}
                    stroke={active ? 'var(--ink)' : 'var(--paper)'}
                    strokeWidth={(active ? 1.4 : 0.8) / transform.k}
                  />
                  {n.priority ? (
                    <text
                      x={0}
                      y={-r - 4}
                      textAnchor="middle"
                      fontSize={10 / transform.k}
                      fill="var(--suspended)"
                    >
                      ★
                    </text>
                  ) : null}
                  {labelAlways ? (
                    <text
                      x={r + 5}
                      y={3.5}
                      fontSize={Math.max(9, 11 / Math.sqrt(transform.k))}
                      fill="var(--ink)"
                    >
                      {truncate(n.label, n.kind === 'item' ? 34 : 22)}
                    </text>
                  ) : null}
                </g>
              )
            })}
          </g>
        </svg>
      </div>

      <div className="graph-kind-legend muted small" aria-hidden>
        <span>
          <span className="swatch" style={{ background: 'var(--ink)' }} /> Account
        </span>
        <span>
          <span className="swatch project" /> Progetto
        </span>
        <span>
          <span className="swatch tema" /> Tema
        </span>
        <span>
          <span className="swatch todo" /> Item (colore = stato)
        </span>
      </div>
    </div>
  )
}
