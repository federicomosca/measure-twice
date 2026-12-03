export type GraphPos = { x: number; y: number }
export type GraphTransform = { x: number; y: number; k: number }

export type GraphLayoutStore = {
  positions: Record<string, GraphPos>
  transform?: GraphTransform
}

/** Bump when default physics / clustering changes so fresh layouts form. */
const KEY = 'mtco.graph.layout.v3'

export function loadGraphLayout(): GraphLayoutStore {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return { positions: {} }
    const parsed = JSON.parse(raw) as GraphLayoutStore
    if (!parsed || typeof parsed !== 'object') return { positions: {} }
    return {
      positions: parsed.positions && typeof parsed.positions === 'object' ? parsed.positions : {},
      transform: parsed.transform,
    }
  } catch {
    return { positions: {} }
  }
}

export function saveGraphLayout(store: GraphLayoutStore): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(store))
  } catch {
    /* ignore quota */
  }
}

export function persistGraphPositions(
  nodes: Array<{ id: string; x: number; y: number }>,
  transform?: GraphTransform,
): void {
  const prev = loadGraphLayout()
  const positions = { ...prev.positions }
  for (const n of nodes) {
    positions[n.id] = { x: n.x, y: n.y }
  }
  saveGraphLayout({
    positions,
    transform: transform ?? prev.transform,
  })
}
