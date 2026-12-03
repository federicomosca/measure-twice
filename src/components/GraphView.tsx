import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import type { ItemStatus, TreeAccount } from '../db/types'
import {
  loadGraphLayout,
  persistGraphPositions,
  type GraphTransform,
} from '../lib/graphLayout'

type Props = {
  tree: TreeAccount[]
  onOpenAccount: (id: string) => void
  onOpenProject: (id: string) => void
  onOpenTema: (id: string) => void
  onOpenItem: (id: string) => void
  onBack: () => void
}

type Kind = 'org' | 'account' | 'project' | 'tema' | 'item'

type GraphNode = {
  id: string
  label: string
  kind: Kind
  status?: ItemStatus
  priority?: boolean
  rootId: string
  x: number
  y: number
  vx: number
  vy: number
  lx: number
  ly: number
  labelHidden?: boolean
}

type GraphEdge = { from: string; to: string }

const ORG_ID = 'org-root'
const ORG_NAME = 'Bluarancio S.p.A.'

const KIND_RADIUS: Record<Kind, number> = {
  org: 14,
  account: 10,
  project: 7.5,
  tema: 5.5,
  item: 4.2,
}

const LINK_IDEAL: Record<string, number> = {
  'org-account': 88,
  'account-project': 48,
  'project-tema': 34,
  'tema-item': 24,
  'project-item': 28,
}

const LABEL_PRIORITY: Record<Kind, number> = {
  org: 5,
  account: 4,
  project: 3,
  tema: 2,
  item: 1,
}

function statusColor(status?: string): string {
  if (status === 'done') return 'var(--done)'
  if (status === 'suspended') return 'var(--suspended)'
  // Graph todo nodes are red (lists keep green checkbox icons).
  if (status === 'todo') return 'var(--priority)'
  return 'var(--muted)'
}

function kindFill(kind: Kind, status?: string): string {
  if (kind === 'item') return statusColor(status)
  if (kind === 'tema') return 'var(--prop-label)'
  if (kind === 'project') return 'var(--accent)'
  if (kind === 'org') return 'var(--ink)'
  return 'var(--ink-soft)'
}

function truncate(label: string, max = 28): string {
  return label.length > max ? `${label.slice(0, max)}…` : label
}

function labelText(n: GraphNode): string {
  const max = n.kind === 'item' ? 26 : n.kind === 'org' ? 22 : 18
  return truncate(n.label, max)
}

function labelFontSize(n: GraphNode): number {
  if (n.kind === 'org') return 12
  if (n.kind === 'account') return 11
  if (n.kind === 'project') return 10
  return 9
}

function labelBox(n: GraphNode): { x: number; y: number; w: number; h: number } {
  const text = labelText(n)
  const fs = labelFontSize(n)
  const w = Math.max(12, text.length * fs * 0.58)
  const h = fs * 1.25
  return {
    x: n.x + KIND_RADIUS[n.kind] + 6 + n.lx,
    y: n.y - h / 2 + n.ly,
    w,
    h,
  }
}

function boxesOverlap(
  a: { x: number; y: number; w: number; h: number },
  b: { x: number; y: number; w: number; h: number },
  pad = 4,
): boolean {
  return !(
    a.x + a.w + pad < b.x ||
    b.x + b.w + pad < a.x ||
    a.y + a.h + pad < b.y ||
    b.y + b.h + pad < a.y
  )
}

function circleHitsBox(
  cx: number,
  cy: number,
  r: number,
  box: { x: number; y: number; w: number; h: number },
  pad = 4,
): boolean {
  const nearestX = Math.max(box.x - pad, Math.min(cx, box.x + box.w + pad))
  const nearestY = Math.max(box.y - pad, Math.min(cy, box.y + box.h + pad))
  const dx = cx - nearestX
  const dy = cy - nearestY
  return dx * dx + dy * dy < r * r
}

function resolveLabelOverlaps(nodes: GraphNode[], showAll: boolean): void {
  for (const n of nodes) {
    n.lx = 0
    n.ly = 0
    n.labelHidden = false
  }

  const candidates = nodes.filter((n) => {
    if (n.kind === 'org' || n.kind === 'account') return true
    if (!showAll) return n.kind === 'project'
    return true
  })

  for (let iter = 0; iter < 18; iter += 1) {
    let moved = false
    for (let i = 0; i < candidates.length; i += 1) {
      const a = candidates[i]
      if (a.labelHidden) continue
      // Push labels off foreign node circles (not their own).
      for (const other of nodes) {
        if (other.id === a.id) continue
        const box = labelBox(a)
        const r = KIND_RADIUS[other.kind] + 2
        if (!circleHitsBox(other.x, other.y, r, box)) continue
        moved = true
        a.ly += other.y >= a.y ? -8 : 8
        if (Math.abs(a.ly) > 40) {
          a.lx = -(KIND_RADIUS[a.kind] * 2 + box.w + 14)
          a.ly *= 0.35
        }
      }
      for (let j = i + 1; j < candidates.length; j += 1) {
        const b = candidates[j]
        if (b.labelHidden) continue
        const ba = labelBox(a)
        const bb = labelBox(b)
        if (!boxesOverlap(ba, bb)) continue
        moved = true
        const dy = ba.y + ba.h / 2 <= bb.y + bb.h / 2 ? -1 : 1
        const move = LABEL_PRIORITY[a.kind] >= LABEL_PRIORITY[b.kind] ? b : a
        const box = move === a ? ba : bb
        move.ly += (move === a ? 1 : -1) * dy * 8
        if (Math.abs(move.ly) > 40) {
          move.lx = -(KIND_RADIUS[move.kind] * 2 + box.w + 14)
          move.ly *= 0.35
        }
      }
    }
    if (!moved) break
  }

  for (let i = 0; i < candidates.length; i += 1) {
    for (let j = i + 1; j < candidates.length; j += 1) {
      const a = candidates[i]
      const b = candidates[j]
      if (a.labelHidden || b.labelHidden) continue
      if (!boxesOverlap(labelBox(a), labelBox(b))) continue
      // Never hide Organization / Account labels — push the other one away or hide it.
      const aProtected = a.kind === 'org' || a.kind === 'account'
      const bProtected = b.kind === 'org' || b.kind === 'account'
      if (aProtected && !bProtected) {
        b.labelHidden = true
        continue
      }
      if (bProtected && !aProtected) {
        a.labelHidden = true
        continue
      }
      if (aProtected && bProtected) {
        // Both protected: force further vertical separation instead of hiding.
        b.ly += 14
        continue
      }
      if (LABEL_PRIORITY[a.kind] < LABEL_PRIORITY[b.kind]) a.labelHidden = true
      else if (LABEL_PRIORITY[b.kind] < LABEL_PRIORITY[a.kind]) b.labelHidden = true
      else b.labelHidden = true
    }
  }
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
  const accountCount = Math.max(tree.length, 1)

  nodes.push({
    id: ORG_ID,
    label: ORG_NAME,
    kind: 'org',
    rootId: ORG_ID,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    lx: 0,
    ly: 0,
  })

  tree.forEach((account, ai) => {
    accounts += 1
    const sector = (ai / accountCount) * Math.PI * 2 - Math.PI / 2
    const ax = Math.cos(sector) * 120
    const ay = Math.sin(sector) * 120
    nodes.push({
      id: account.id,
      label: account.name,
      kind: 'account',
      rootId: account.id,
      x: ax,
      y: ay,
      vx: 0,
      vy: 0,
      lx: 0,
      ly: 0,
    })
    edges.push({ from: ORG_ID, to: account.id })

    account.projects.forEach((project, pi) => {
      projects += 1
      const pa = sector + (pi - (account.projects.length - 1) / 2) * 0.32
      const px = ax + Math.cos(pa) * 48
      const py = ay + Math.sin(pa) * 48
      nodes.push({
        id: project.id,
        label: project.name,
        kind: 'project',
        rootId: account.id,
        x: px,
        y: py,
        vx: 0,
        vy: 0,
        lx: 0,
        ly: 0,
      })
      edges.push({ from: account.id, to: project.id })

      project.temi.forEach((tema, ti) => {
        temi += 1
        const ta = pa + (ti - (project.temi.length - 1) / 2) * 0.26
        const tx = px + Math.cos(ta) * 32
        const ty = py + Math.sin(ta) * 32
        nodes.push({
          id: tema.id,
          label: tema.title,
          kind: 'tema',
          rootId: account.id,
          x: tx,
          y: ty,
          vx: 0,
          vy: 0,
          lx: 0,
          ly: 0,
        })
        edges.push({ from: project.id, to: tema.id })

        tema.items.forEach((item, ii) => {
          items += 1
          if (item.status === 'todo') open += 1
          const ia = ta + (ii - (tema.items.length - 1) / 2) * 0.2
          nodes.push({
            id: item.id,
            label: item.title,
            kind: 'item',
            status: item.status,
            priority: item.top_priority,
            rootId: account.id,
            x: tx + Math.cos(ia) * 20,
            y: ty + Math.sin(ia) * 20,
            vx: 0,
            vy: 0,
            lx: 0,
            ly: 0,
          })
          edges.push({ from: tema.id, to: item.id })
        })
      })

      project.looseItems.forEach((item, ii) => {
        items += 1
        if (item.status === 'todo') open += 1
        const ia = pa + 0.35 + ii * 0.18
        nodes.push({
          id: item.id,
          label: item.title,
          kind: 'item',
          status: item.status,
          priority: item.top_priority,
          rootId: account.id,
          x: px + Math.cos(ia) * 28,
          y: py + Math.sin(ia) * 28,
          vx: 0,
          vy: 0,
          lx: 0,
          ly: 0,
        })
        edges.push({ from: project.id, to: item.id })
      })
    })
  })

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

function childrenMap(edges: GraphEdge[]): Map<string, string[]> {
  const map = new Map<string, string[]>()
  for (const e of edges) {
    if (!map.has(e.from)) map.set(e.from, [])
    map.get(e.from)!.push(e.to)
  }
  return map
}

function collectDescendants(rootId: string, children: Map<string, string[]>): string[] {
  const out: string[] = []
  const stack = [...(children.get(rootId) ?? [])]
  while (stack.length) {
    const id = stack.pop()!
    out.push(id)
    for (const c of children.get(id) ?? []) stack.push(c)
  }
  return out
}

function linkIdeal(a: GraphNode, b: GraphNode): number {
  const key = `${a.kind}-${b.kind}`
  const rev = `${b.kind}-${a.kind}`
  return LINK_IDEAL[key] ?? LINK_IDEAL[rev] ?? 40
}

function tickForce(
  nodes: GraphNode[],
  edges: GraphEdge[],
  byId: Map<string, GraphNode>,
  alpha: number,
  pinnedId: string | null,
  pinnedIds: Set<string>,
) {
  const n = nodes.length
  if (n === 0) return
  const isPinned = (id: string) => id === pinnedId || pinnedIds.has(id)

  for (let i = 0; i < n; i += 1) {
    for (let j = i + 1; j < n; j += 1) {
      const a = nodes[i]
      const b = nodes[j]
      let dx = b.x - a.x
      let dy = b.y - a.y
      let dist2 = dx * dx + dy * dy
      if (dist2 < 0.01) {
        dx = (Math.random() - 0.5) * 0.4
        dy = (Math.random() - 0.5) * 0.4
        dist2 = dx * dx + dy * dy
      }
      const dist = Math.sqrt(dist2)
      const sameCluster =
        a.rootId === b.rootId && a.kind !== 'org' && b.kind !== 'org'
      const pad = KIND_RADIUS[a.kind] + KIND_RADIUS[b.kind] + (sameCluster ? 10 : 40)
      const strength = (pad * pad) / dist2
      const force = Math.min(strength, sameCluster ? 4.2 : 7.5) * alpha * (sameCluster ? 0.5 : 1)
      const fx = (dx / dist) * force
      const fy = (dy / dist) * force
      if (!isPinned(a.id)) {
        a.vx -= fx
        a.vy -= fy
      }
      if (!isPinned(b.id)) {
        b.vx += fx
        b.vy += fy
      }
    }
  }

  for (const e of edges) {
    const a = byId.get(e.from)
    const b = byId.get(e.to)
    if (!a || !b) continue
    const dx = b.x - a.x
    const dy = b.y - a.y
    const dist = Math.max(Math.sqrt(dx * dx + dy * dy), 0.01)
    const force = (dist - linkIdeal(a, b)) * 0.13 * alpha
    const fx = (dx / dist) * force
    const fy = (dy / dist) * force
    if (!isPinned(a.id)) {
      a.vx += fx
      a.vy += fy
    }
    if (!isPinned(b.id)) {
      b.vx -= fx
      b.vy -= fy
    }
  }

  // Cluster gravity toward account centroid (skip org)
  const clusters = new Map<string, { x: number; y: number; n: number }>()
  for (const node of nodes) {
    if (node.kind === 'org') continue
    const c = clusters.get(node.rootId) ?? { x: 0, y: 0, n: 0 }
    c.x += node.x
    c.y += node.y
    c.n += 1
    clusters.set(node.rootId, c)
  }
  for (const c of clusters.values()) {
    c.x /= c.n
    c.y /= c.n
  }
  for (const node of nodes) {
    if (isPinned(node.id) || node.kind === 'org' || node.kind === 'account') continue
    const c = clusters.get(node.rootId)
    if (!c) continue
    node.vx += (c.x - node.x) * 0.025 * alpha
    node.vy += (c.y - node.y) * 0.025 * alpha
  }

  // Keep org near origin
  const org = byId.get(ORG_ID)
  if (org && !isPinned(org.id)) {
    org.vx += (0 - org.x) * 0.04 * alpha
    org.vy += (0 - org.y) * 0.04 * alpha
  }

  let cx = 0
  let cy = 0
  for (const node of nodes) {
    cx += node.x
    cy += node.y
  }
  cx /= n
  cy /= n
  for (const node of nodes) {
    if (isPinned(node.id)) continue
    node.vx += (0 - cx) * 0.006 * alpha
    node.vy += (0 - cy) * 0.006 * alpha
  }

  const damp = 0.78
  for (const node of nodes) {
    if (isPinned(node.id)) {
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

/** Interactive Obsidian-like force graph with Organization root + persisted layout. */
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
  const [transform, setTransform] = useState<GraphTransform>({ x: 0, y: 0, k: 1 })
  const [showLabels, setShowLabels] = useState(true)

  const viewportRef = useRef<HTMLDivElement>(null)
  const nodesRef = useRef(nodes)
  const edgesRef = useRef(topology.edges)
  const childrenRef = useRef(childrenMap(topology.edges))
  const pinnedRef = useRef<string | null>(null)
  const pinnedLayoutRef = useRef<Set<string>>(new Set())
  const dragSubtreeRef = useRef<Set<string>>(new Set())
  const alphaRef = useRef(0)
  const transformRef = useRef(transform)
  const showLabelsRef = useRef(showLabels)
  const dragMode = useRef<'none' | 'pan' | 'node'>('none')
  const dragNodeId = useRef<string | null>(null)
  const lastPointer = useRef({ x: 0, y: 0 })
  const movedRef = useRef(false)
  const didAutoFit = useRef(false)
  const restoreDone = useRef(false)
  const persistTimer = useRef(0)

  transformRef.current = transform
  showLabelsRef.current = showLabels

  const schedulePersist = useCallback(() => {
    window.clearTimeout(persistTimer.current)
    persistTimer.current = window.setTimeout(() => {
      persistGraphPositions(nodesRef.current, transformRef.current)
    }, 200)
  }, [])

  useEffect(() => {
    const saved = loadGraphLayout()
    const prevById = new Map(nodesRef.current.map((n) => [n.id, n]))
    const parentOf = new Map(topology.edges.map((e) => [e.to, e.from]))
    const pinned = new Set<string>()
    let newCount = 0

    const next = topology.nodes.map((seed) => {
      const fromDisk = saved.positions[seed.id]
      if (fromDisk) {
        pinned.add(seed.id)
        return { ...seed, x: fromDisk.x, y: fromDisk.y, vx: 0, vy: 0, lx: 0, ly: 0 }
      }
      const live = prevById.get(seed.id)
      if (live) {
        return { ...seed, x: live.x, y: live.y, vx: 0, vy: 0, lx: 0, ly: 0 }
      }
      newCount += 1
      const parentId = parentOf.get(seed.id)
      const parentPos =
        (parentId && saved.positions[parentId]) ||
        (parentId ? prevById.get(parentId) : undefined)
      if (parentPos) {
        return {
          ...seed,
          x: parentPos.x + 28 + Math.random() * 18,
          y: parentPos.y + 28 + Math.random() * 18,
          vx: 0,
          vy: 0,
          lx: 0,
          ly: 0,
        }
      }
      return { ...seed }
    })

    resolveLabelOverlaps(next, showLabelsRef.current)
    nodesRef.current = next
    edgesRef.current = topology.edges
    childrenRef.current = childrenMap(topology.edges)
    pinnedLayoutRef.current = pinned
    setNodes(next.map((n) => ({ ...n })))
    alphaRef.current = newCount > 0 || pinned.size === 0 ? 0.75 : 0

    if (!restoreDone.current) {
      restoreDone.current = true
      if (saved.transform) {
        setTransform(saved.transform)
        didAutoFit.current = true
      }
    }
  }, [topology])

  useEffect(() => {
    const el = viewportRef.current
    if (!el) return
    if (!loadGraphLayout().transform) {
      setTransform({ x: el.clientWidth / 2, y: el.clientHeight / 2, k: 1 })
    }
  }, [])

  useEffect(() => {
    let frame = 0
    let lastAlpha = alphaRef.current
    const step = () => {
      const alpha = alphaRef.current
      if (alpha > 0.012) {
        const byId = new Map(nodesRef.current.map((n) => [n.id, n]))
        const pinned = new Set(pinnedLayoutRef.current)
        for (const id of dragSubtreeRef.current) pinned.add(id)
        // While dragging a parent subtree, freeze every node so springs don't tug neighbors.
        if (dragSubtreeRef.current.size > 0) {
          for (const n of nodesRef.current) pinned.add(n.id)
        }
        tickForce(
          nodesRef.current,
          edgesRef.current,
          byId,
          alpha,
          pinnedRef.current,
          pinned,
        )
        resolveLabelOverlaps(nodesRef.current, showLabelsRef.current)
        alphaRef.current = alpha * 0.965
        setNodes(nodesRef.current.map((n) => ({ ...n })))
        lastAlpha = alphaRef.current
      } else if (lastAlpha > 0.012) {
        lastAlpha = 0
        pinnedLayoutRef.current = new Set()
        resolveLabelOverlaps(nodesRef.current, showLabelsRef.current)
        setNodes(nodesRef.current.map((n) => ({ ...n })))
        schedulePersist()
      }
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [schedulePersist])

  useEffect(() => {
    resolveLabelOverlaps(nodesRef.current, showLabels)
    setNodes(nodesRef.current.map((n) => ({ ...n })))
  }, [showLabels])

  useEffect(() => () => window.clearTimeout(persistTimer.current), [])

  const byId = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes])
  const neighbors = useMemo(() => neighborMap(topology.edges), [topology.edges])

  const visibleIds = useMemo(() => {
    if (filter === 'all') return null
    const keep = new Set<string>([ORG_ID])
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
    if (n.kind === 'org') return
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
        const next = { k: nextK, x: mx - wx * nextK, y: my - wy * nextK }
        transformRef.current = next
        return next
      })
      schedulePersist()
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [schedulePersist])

  const endDrag = useCallback(() => {
    const wasNode = dragMode.current === 'node'
    const wasPan = dragMode.current === 'pan'
    const moved = movedRef.current
    const nodeId = dragNodeId.current
    dragMode.current = 'none'
    dragNodeId.current = null
    pinnedRef.current = null
    dragSubtreeRef.current = new Set()
    if (wasNode || wasPan) schedulePersist()
    if (!wasNode || moved || !nodeId) return
    const target = nodesRef.current.find((x) => x.id === nodeId)
    if (!target || target.kind === 'org') return
    if (target.kind === 'account') onOpenAccount(target.id)
    if (target.kind === 'project') onOpenProject(target.id)
    if (target.kind === 'tema') onOpenTema(target.id)
    if (target.kind === 'item') onOpenItem(target.id)
  }, [onOpenAccount, onOpenProject, onOpenTema, onOpenItem, schedulePersist])

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (dragMode.current === 'none') return
      const dx = e.clientX - lastPointer.current.x
      const dy = e.clientY - lastPointer.current.y
      if (Math.abs(dx) + Math.abs(dy) > 2) movedRef.current = true
      lastPointer.current = { x: e.clientX, y: e.clientY }

      if (dragMode.current === 'pan') {
        setTransform((t) => {
          const next = { ...t, x: t.x + dx, y: t.y + dy }
          transformRef.current = next
          return next
        })
        return
      }

      if (dragMode.current === 'node' && dragNodeId.current) {
        // Read k from ref — do not use setState updaters (Strict Mode would double-apply).
        const k = transformRef.current.k || 1
        const wx = dx / k
        const wy = dy / k
        for (const n of nodesRef.current) {
          if (!dragSubtreeRef.current.has(n.id)) continue
          n.x += wx
          n.y += wy
          n.vx = 0
          n.vy = 0
        }
        resolveLabelOverlaps(nodesRef.current, showLabelsRef.current)
        setNodes(nodesRef.current.map((n) => ({ ...n })))
        // Freeze the rest of the graph while moving a subtree.
        alphaRef.current = 0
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
    e.preventDefault()
    dragMode.current = 'pan'
    movedRef.current = false
    lastPointer.current = { x: e.clientX, y: e.clientY }
  }

  const onPointerDownNode = (e: ReactPointerEvent, id: string) => {
    e.stopPropagation()
    if (e.button !== 0) return
    e.preventDefault()
    dragMode.current = 'node'
    dragNodeId.current = id
    pinnedRef.current = id
    const subtree = new Set<string>([id, ...collectDescendants(id, childrenRef.current)])
    dragSubtreeRef.current = subtree
    for (const sid of subtree) pinnedLayoutRef.current.delete(sid)
    movedRef.current = false
    lastPointer.current = { x: e.clientX, y: e.clientY }
    alphaRef.current = Math.max(alphaRef.current, 0.18)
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
    const pad = 72
    const w = Math.max(maxX - minX, 40)
    const h = Math.max(maxY - minY, 40)
    const k = Math.min(
      2.2,
      Math.max(0.4, Math.min((el.clientWidth - pad * 2) / w, (el.clientHeight - pad * 2) / h)),
    )
    const cx = (minX + maxX) / 2
    const cy = (minY + maxY) / 2
    const next = {
      k,
      x: el.clientWidth / 2 - cx * k,
      y: el.clientHeight / 2 - cy * k,
    }
    transformRef.current = next
    setTransform(next)
    schedulePersist()
  }, [visibleIds, schedulePersist])

  useEffect(() => {
    if (didAutoFit.current) return
    const timer = window.setTimeout(() => {
      if (didAutoFit.current) return
      fitView()
      didAutoFit.current = true
    }, 550)
    return () => window.clearTimeout(timer)
  }, [fitView, topology])

  const reheat = () => {
    pinnedLayoutRef.current = new Set()
    alphaRef.current = 1
    window.setTimeout(() => {
      fitView()
      schedulePersist()
    }, 900)
  }

  return (
    <div className="pane graph-pane">
      <header className="pane-header">
        <div>
          <button type="button" className="linkish" onClick={onBack}>
            ← Workspace
          </button>
          <h1>Graph</h1>
          <p className="muted small">
            {ORG_NAME} · {topology.counts.accounts} accounts · {topology.counts.projects}{' '}
            projects · {topology.counts.temi} temi · {topology.counts.items} items ·{' '}
            {topology.counts.open} open
          </p>
        </div>
        <div className="graph-toolbar">
          <div className="graph-legend" aria-label="Filter by status">
            <button
              type="button"
              className={`legend-chip ${filter === 'all' ? 'active' : ''}`}
              onClick={() => setFilter('all')}
            >
              All
            </button>
            <button
              type="button"
              className={`legend-chip ${filter === 'todo' ? 'active' : ''}`}
              onClick={() => setFilter('todo')}
            >
              <span className="swatch todo" /> To do
            </button>
            <button
              type="button"
              className={`legend-chip ${filter === 'suspended' ? 'active' : ''}`}
              onClick={() => setFilter('suspended')}
            >
              <span className="swatch suspended" /> Suspended
            </button>
            <button
              type="button"
              className={`legend-chip ${filter === 'done' ? 'active' : ''}`}
              onClick={() => setFilter('done')}
            >
              <span className="swatch done" /> Done
            </button>
          </div>
          <div className="graph-actions">
            <button
              type="button"
              className="ghost tiny-label"
              onClick={() => setShowLabels((v) => !v)}
            >
              {showLabels ? 'Hide labels' : 'Show labels'}
            </button>
            <button type="button" className="ghost tiny-label" onClick={fitView}>
              Fit
            </button>
            <button type="button" className="ghost tiny-label" onClick={reheat}>
              Relayout
            </button>
          </div>
        </div>
      </header>

      <p className="muted small graph-hint">
        Scroll = zoom · drag background = pan · drag node (parents move children) · click =
        open · layout is saved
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
          aria-label="Interactive organization graph"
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
                  opacity={faded ? 0.1 : related ? 0.95 : 0.4}
                />
              )
            })}

            {nodes.map((n) => {
              if (!isVisible(n)) return null
              const active = hoverId === n.id
              const related = hoverSet == null || hoverSet.has(n.id)
              const r = KIND_RADIUS[n.kind]
              const drawLabel =
                !n.labelHidden &&
                (n.kind === 'org' ||
                  n.kind === 'account' ||
                  (showLabels &&
                    (n.kind === 'project' ||
                      n.kind === 'tema' ||
                      n.kind === 'item' ||
                      active ||
                      (hoverSet != null && hoverSet.has(n.id)))))
              return (
                <g
                  key={n.id}
                  className={`graph-node ${related ? '' : 'dim'}`}
                  transform={`translate(${n.x}, ${n.y})`}
                  onPointerDown={(e) => onPointerDownNode(e, n.id)}
                  onPointerEnter={() => setHoverId(n.id)}
                  onPointerLeave={() => setHoverId((cur) => (cur === n.id ? null : cur))}
                  style={{ cursor: n.kind === 'org' ? 'grab' : 'pointer' }}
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
                    {n.kind === 'org' ? 'Organization' : n.kind}
                    {n.status ? ` · ${n.status}` : ''} — {n.label}
                  </title>
                  {n.priority ? (
                    <circle
                      className="graph-priority-ring"
                      r={(active ? r + 1.4 : r) + 3.4 / Math.max(transform.k, 0.75)}
                      fill="none"
                      stroke="var(--priority)"
                      strokeWidth={2.1 / Math.max(transform.k, 0.75)}
                    />
                  ) : null}
                  <circle
                    r={active ? r + 1.4 : r}
                    fill={kindFill(n.kind, n.status)}
                    stroke={
                      n.kind === 'org'
                        ? 'var(--accent)'
                        : active
                          ? 'var(--ink)'
                          : 'var(--paper)'
                    }
                    strokeWidth={(n.kind === 'org' ? 2 : active ? 1.4 : 0.8) / transform.k}
                  />
                  {drawLabel ? (
                    <text
                      x={r + 6 + n.lx}
                      y={3.5 + n.ly}
                      fontSize={labelFontSize(n) / Math.sqrt(Math.max(transform.k, 0.85))}
                      fontWeight={n.kind === 'org' || n.kind === 'account' ? 600 : 400}
                      fill="var(--ink)"
                    >
                      {labelText(n)}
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
          <span className="swatch" style={{ background: 'var(--ink)' }} /> Organization
        </span>
        <span>
          <span className="swatch" style={{ background: 'var(--ink-soft)' }} /> Account
        </span>
        <span>
          <span className="swatch project" /> Project
        </span>
        <span>
          <span className="swatch tema" /> Tema
        </span>
        <span>
          <span className="swatch todo" /> Item (color = status)
        </span>
      </div>
    </div>
  )
}
