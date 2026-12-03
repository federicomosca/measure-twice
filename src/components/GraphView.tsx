import { useMemo } from 'react'
import type { TreeAccount } from '../db/types'

type Props = {
  tree: TreeAccount[]
  onOpenItem: (id: string) => void
  onOpenProject: (id: string) => void
  onBack: () => void
}

type Node = {
  id: string
  label: string
  kind: 'account' | 'project' | 'tema' | 'item'
  status?: string
  x: number
  y: number
}

type Edge = { from: string; to: string }

function statusColor(status?: string): string {
  if (status === 'done') return 'var(--done)'
  if (status === 'suspended') return 'var(--suspended)'
  if (status === 'todo') return 'var(--todo)'
  return 'var(--muted)'
}

/** Vista grafo essenziale: layout a livelli Account → Progetto → Tema → Item. */
export function GraphView({ tree, onOpenItem, onOpenProject, onBack }: Props) {
  const { nodes, edges, width, height } = useMemo(() => {
    const nodes: Node[] = []
    const edges: Edge[] = []
    const colX = [80, 260, 460, 700]
    let yAcc = 40

    for (const account of tree) {
      const aY = yAcc
      nodes.push({
        id: account.id,
        label: account.name,
        kind: 'account',
        x: colX[0],
        y: aY,
      })
      let projectOffset = 0
      for (const project of account.projects) {
        const pY = aY + projectOffset
        nodes.push({
          id: project.id,
          label: project.name,
          kind: 'project',
          x: colX[1],
          y: pY,
        })
        edges.push({ from: account.id, to: project.id })
        let temaOffset = 0
        for (const tema of project.temi) {
          const tY = pY + temaOffset
          nodes.push({
            id: tema.id,
            label: tema.title,
            kind: 'tema',
            x: colX[2],
            y: tY,
          })
          edges.push({ from: project.id, to: tema.id })
          tema.items.forEach((item, i) => {
            const iY = tY + i * 28
            nodes.push({
              id: item.id,
              label: item.title,
              kind: 'item',
              status: item.status,
              x: colX[3],
              y: iY,
            })
            edges.push({ from: tema.id, to: item.id })
          })
          temaOffset += Math.max(36, tema.items.length * 28 + 12)
        }
        for (const item of project.looseItems) {
          const iY = pY + temaOffset
          nodes.push({
            id: item.id,
            label: item.title,
            kind: 'item',
            status: item.status,
            x: colX[3],
            y: iY,
          })
          edges.push({ from: project.id, to: item.id })
          temaOffset += 28
        }
        projectOffset += Math.max(48, temaOffset + 16)
      }
      yAcc += Math.max(64, projectOffset + 24)
    }

    return {
      nodes,
      edges,
      width: 920,
      height: Math.max(420, yAcc + 40),
    }
  }, [tree])

  const byId = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes])

  return (
    <div className="pane graph-pane">
      <header className="pane-header">
        <div>
          <button type="button" className="linkish" onClick={onBack}>
            ← Workspace
          </button>
          <h1>Grafo</h1>
          <p className="muted small">
            Colori item: da fare / sospeso / fatto. Click su nodo per aprire.
          </p>
        </div>
      </header>

      <div className="graph-scroll">
        <svg
          className="graph-svg"
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="Grafo progetti"
        >
          {edges.map((e) => {
            const a = byId.get(e.from)
            const b = byId.get(e.to)
            if (!a || !b) return null
            return (
              <line
                key={`${e.from}-${e.to}`}
                x1={a.x + 8}
                y1={a.y + 8}
                x2={b.x - 4}
                y2={b.y + 8}
                stroke="var(--line-strong)"
                strokeWidth={1}
              />
            )
          })}
          {nodes.map((n) => (
            <g
              key={n.id}
              className="graph-node"
              transform={`translate(${n.x}, ${n.y})`}
              onClick={() => {
                if (n.kind === 'item') onOpenItem(n.id)
                if (n.kind === 'project') onOpenProject(n.id)
              }}
              style={{ cursor: n.kind === 'item' || n.kind === 'project' ? 'pointer' : 'default' }}
            >
              <circle
                r={n.kind === 'item' ? 5 : n.kind === 'tema' ? 5.5 : 6.5}
                fill={
                  n.kind === 'item'
                    ? statusColor(n.status)
                    : n.kind === 'tema'
                      ? 'var(--muted)'
                      : n.kind === 'project'
                        ? 'var(--accent)'
                        : 'var(--ink)'
                }
              />
              <text x={12} y={4} fontSize={11} fill="var(--ink)">
                {n.label.length > 34 ? `${n.label.slice(0, 34)}…` : n.label}
              </text>
            </g>
          ))}
        </svg>
      </div>
    </div>
  )
}
