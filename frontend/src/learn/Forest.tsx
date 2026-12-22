import { entries } from '../engine/replay'
import type { Graph, Value } from '../engine/types'
import { groupColour } from '../graph/look'

interface Node { id: string; x: number; y: number; parent: string }

/** Draws the Union-Find structure: every vertex points to its parent, roots point to themselves. */
export function Forest({ graph, parent, rank, marked = [] }: { graph: Graph; parent: Value | undefined; rank?: Value; marked?: string[] }) {
  const up = new Map(entries(parent).map(([k, v]) => [String(k), String(v)]))
  const ranks = new Map(entries(rank).map(([k, v]) => [String(k), Number(v)]))
  const kids = (id: string) => [...up].filter(([k, v]) => v === id && k !== id).map(([k]) => k)
  const nodes: Node[] = []
  let cursor = 0, deep = 0
  const lay = (id: string, depth: number): number => {
    deep = Math.max(deep, depth)
    const xs = kids(id).map((k) => lay(k, depth + 1))
    const x = xs.length ? (xs[0] + xs[xs.length - 1]) / 2 : cursor++
    nodes.push({ id, x, y: depth, parent: up.get(id)! })
    return x
  }
  for (const [id, p] of up) if (id === p) { lay(id, 0); cursor += 0.12 }
  const at = new Map(nodes.map((n) => [n.id, n])), DX = 58, DY = 76, W = Math.max(cursor, 1) * DX + 14, H = (deep + 1) * DY + 24
  const rootOf = (id: string): string => { let r = id; for (let i = 0; i < 20 && up.get(r) !== r; i++) r = up.get(r)!; return r }
  const px = (n: Node) => [n.x * DX + 32, n.y * DY + 38] as const

  return (
    <svg viewBox={`0 0 ${W} ${Math.max(H, 250)}`} className="block h-full w-full" role="img" aria-label={`Composantes d’Union-Find : ${[...new Set([...up.keys()].map(rootOf))].map((r) => `racine ${r} avec ${[...up.keys()].filter((k) => rootOf(k) === r).join(', ')}`).join('; ')}`}>
      <defs><marker id="tip" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0l8 4-8 4z" fill="#a9bad0" /></marker></defs>
      {nodes.filter((n) => n.parent !== n.id).map((n) => { const [x, y] = px(n), [a, b] = px(at.get(n.parent)!); return <line key={n.id} x1={x} y1={y - 19} x2={a + (x - a) * 0.12} y2={b + 24} stroke="#a9bad0" strokeWidth="2" markerEnd="url(#tip)" style={{ transition: 'all .4s' }} /> })}
      {nodes.map((n) => { const [x, y] = px(n), root = n.parent === n.id, on = marked.includes(n.id); return (
        <g key={n.id} style={{ transform: `translate(${x}px, ${y}px)`, transition: 'transform .4s' }}>
          <rect x="-18" y="-18" width="36" height="36" rx="7" fill={on ? '#05080c' : '#14263f'} stroke={on ? '#f6bd41' : groupColour(graph, rootOf(n.id))} strokeWidth="3" />
          <text y="6" textAnchor="middle" fontSize="16" fontWeight="700" fill={on ? '#f6bd41' : '#e6edf6'}>{n.id}</text>
          {root && rank !== undefined && <text y="-24" textAnchor="middle" fontSize="13" fill="#a9bad0">rang {ranks.get(n.id)}</text>}
        </g>) })}
    </svg>
  )
}
