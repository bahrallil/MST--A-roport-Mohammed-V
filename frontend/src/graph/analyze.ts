import type { Edge, Graph, Vertex } from '../engine/types'

export const neighbours = (g: Graph, id: string) =>
  g.edges.filter((e) => e.u === id || e.v === id).map((e) => ({ id: e.u === id ? e.v : e.u, w: e.w, edge: e.id }))

/** Connected components, found by breadth-first search. */
export function components(g: Graph, use: (e: Edge) => boolean = () => true): string[][] {
  const left = new Set(g.vertices.map((v) => v.id)), out: string[][] = []
  const links = new Map(g.vertices.map((v) => [v.id, [] as string[]]))
  for (const e of g.edges) if (use(e)) { links.get(e.u)?.push(e.v); links.get(e.v)?.push(e.u) }
  while (left.size) {
    const start = left.values().next().value as string, queue = [start]
    left.delete(start)
    for (let i = 0; i < queue.length; i++) for (const n of links.get(queue[i])!) if (left.delete(n)) queue.push(n)
    out.push(queue)
  }
  return out
}

/** A graph has a cycle exactly when it has more edges than a forest on the same components could have. */
export const hasCycle = (g: Graph, use: (e: Edge) => boolean = () => true) =>
  g.edges.filter(use).length > g.vertices.length - components(g, use).length

export function nextId(g: Graph): string {
  const used = new Set(g.vertices.map((v) => v.id))
  for (let i = 0; ; i++) {
    const id = String.fromCharCode(65 + (i % 26)) + (i >= 26 ? Math.floor(i / 26) : '')
    if (!used.has(id)) return id
  }
}

const crosses = (a: Vertex, b: Vertex, c: Vertex, d: Vertex) => {
  const side = (p: Vertex, q: Vertex, r: Vertex) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x))
  return side(a, b, c) !== side(a, b, d) && side(c, d, a) !== side(c, d, b)
}

/** Distance of p from the line segment between a and b. */
const apart = (p: Vertex, a: Vertex, b: Vertex) => {
  const dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)))
  return Math.hypot(a.x + t * dx - p.x, a.y + t * dy - p.y)
}

/** A connected random graph that stays readable: edges do not cross and keep clear of other vertices. `density` runs from 0 (tree) to 1. */
export function randomGraph(n: number, density: number, max: number): Graph {
  const vertices: Vertex[] = []
  for (let i = 0; i < n; i++) {
    let best: Vertex | null = null, gap = -1
    for (let k = 0; k < 40; k++) { // keep the candidate farthest from the vertices already placed
      const p = { id: String.fromCharCode(65 + i), label: String.fromCharCode(65 + i), x: Math.round((Math.random() - 0.5) * 2200), y: Math.round((Math.random() - 0.5) * 1400) }
      const d = Math.min(...vertices.map((v) => Math.hypot(v.x - p.x, v.y - p.y)), 9999)
      if (d > gap) { gap = d; best = p }
    }
    vertices.push(best!)
  }
  const pairs = vertices.flatMap((a, i) => vertices.slice(i + 1).map((b) => ({ a, b, d: Math.hypot(a.x - b.x, a.y - b.y) }))).sort((p, q) => p.d - q.d)
  const flat: typeof pairs = []
  for (const p of pairs) if (vertices.every((v) => v === p.a || v === p.b || apart(v, p.a, p.b) > 150) && !flat.some((q) => ![q.a, q.b].includes(p.a) && ![q.a, q.b].includes(p.b) && crosses(p.a, p.b, q.a, q.b))) flat.push(p)
  const make = (list: typeof pairs): Edge[] => list.map(({ a, b }) => ({ id: a.id + b.id, u: a.id, v: b.id, w: 1 + Math.floor(Math.random() * max) }))
  const all = make(flat.sort(() => Math.random() - 0.5))
  if (components({ vertices, edges: all }).length > 1) return randomGraph(n, density, max) // unlucky positions, roll again
  // first what is needed to connect everything, then as many extra edges as the density asks for
  const keep: Edge[] = [], extra: Edge[] = []
  for (const e of all) {
    const g = { vertices, edges: keep }, home = components(g).find((c) => c.includes(e.u))!
    ;(home.includes(e.v) ? extra : keep).push(e)
  }
  return { vertices, edges: [...keep, ...extra.slice(0, Math.round(extra.length * density))].sort(() => Math.random() - 0.5) }
}
