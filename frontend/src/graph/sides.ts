import type { Graph, Vertex } from '../engine/types'

/** Where a name stands next to its vertex. The last four keep above or below, but start or end at the vertex. */
export type Side = 'below' | 'above' | 'right' | 'left' | 'below right' | 'below left' | 'above right' | 'above left'
type Point = { x: number; y: number }
type Box = [x0: number, y0: number, x1: number, y1: number]

export const SHIFT: Record<Side, string> = {
  below: 'translate(-50%, 24px)', above: 'translate(-50%, calc(-100% - 24px))', right: 'translate(27px, -50%)', left: 'translate(calc(-100% - 27px), -50%)',
  'below right': 'translate(-20px, 24px)', 'below left': 'translate(calc(20px - 100%), 24px)', 'above right': 'translate(-20px, calc(-100% - 24px))', 'above left': 'translate(calc(20px - 100%), calc(-100% - 24px))',
}
/** Preferred places first: each one has to be clearly better than those before it. */
const BIAS: Record<Side, number> = { below: 0, above: 0.06, right: 0.12, left: 0.12, 'below right': 0.1, 'below left': 0.1, 'above right': 0.14, 'above left': 0.14 }

/** Size of a name in pixels, estimated from its length. The limit is the max-width of .vertex-name. */
export const nameSize = (label: string) => { const w = label.length * 6.7; return w > 146 ? { w: 146, h: 32 } : { w, h: 16 } }

/** The space that a name takes on one side of a vertex standing at 0, 0. */
export function nameBox(side: Side, { w, h }: { w: number; h: number }): Box {
  if (side === 'right') return [27, -h / 2, 27 + w, h / 2]
  if (side === 'left') return [-27 - w, -h / 2, -27, h / 2]
  const x0 = side.endsWith('right') ? -20 : side.endsWith('left') ? 20 - w : -w / 2
  return side.startsWith('below') ? [x0, 24, x0 + w, 24 + h] : [x0, -24 - h, x0 + w, -24]
}

const move = (b: Box, p: Point): Box => [b[0] + p.x, b[1] + p.y, b[2] + p.x, b[3] + p.y]
const around = (p: Point, w: number, h: number): Box => [p.x - w / 2, p.y - h / 2, p.x + w / 2, p.y + h / 2]
const shared = (a: Box, b: Box) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]))
/** Part of the line a–b that runs through a box, from 0 to 1 of the width of the box. */
function through([x0, y0, x1, y1]: Box, a: Point, b: Point) {
  let from = 0, to = 1
  for (const [p, d, lo, hi] of [[a.x, b.x - a.x, x0, x1], [a.y, b.y - a.y, y0, y1]]) {
    if (Math.abs(d) < 1e-9) { if (p < lo || p > hi) return 0 } else { const s = (lo - p) / d, t = (hi - p) / d; from = Math.max(from, Math.min(s, t)); to = Math.min(to, Math.max(s, t)) }
  }
  return to > from ? Math.min(1, ((to - from) * Math.hypot(b.x - a.x, b.y - a.y)) / (x1 - x0)) : 0
}

/** Everything that a name could hide. */
function scene(graph: Graph, points: Point[]) {
  const at = new Map(graph.vertices.map((v, i) => [v.id, points[i]]))
  const lines = graph.edges.map((e) => [at.get(e.u)!, at.get(e.v)!] as const)
  const plates = [...points.map((p) => around(p, 46, 46)), ...lines.map(([a, b]) => around({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, 44, 26))]
  return {
    named: graph.vertices.filter((v) => v.label !== v.id),
    taken: (v: Vertex, s: Side) => move(nameBox(s, nameSize(v.label)), at.get(v.id)!),
    hidden: (box: Box, others: Box[]) => [...plates, ...others].reduce((sum, p) => sum + (5 * shared(box, p)) / ((box[2] - box[0]) * (box[3] - box[1])), 0)
      + lines.reduce((sum, [a, b]) => sum + 0.5 * through(box, a, b), 0),
  }
}

/** How much all names together hide. 0 is a perfectly clear drawing. */
export function nameCost(graph: Graph, points: Point[], side: Record<string, Side>): number {
  const { named, taken, hidden } = scene(graph, points)
  return named.reduce((sum, v) => sum + hidden(taken(v, side[v.id]), named.filter((o) => o !== v).map((o) => taken(o, side[o.id]))), 0)
}

/**
 * Puts each name where it hides the fewest costs, vertices, other names and edges. `points` are screen pixels.
 * With `room`, the width and height of the window, names also avoid sticking out where that would shrink the graph.
 */
export function nameSides(graph: Graph, points: Point[], room?: [w: number, h: number]): Record<string, Side> {
  const { named, taken, hidden } = scene(graph, points)
  const all = [Math.min(...points.map((p) => p.x)), Math.min(...points.map((p) => p.y)), Math.max(...points.map((p) => p.x)), Math.max(...points.map((p) => p.y))]
  const wide = room && (all[2] - all[0]) / room[0] > (all[3] - all[1]) / room[1], [kx, ky] = !room ? [0, 0] : wide ? [1, 0.1] : [0.1, 1]
  const beyond = (b: Box) => kx * (Math.max(0, all[0] - 22 - b[0]) + Math.max(0, b[2] - all[2] - 22)) + ky * (Math.max(0, all[1] - 22 - b[1]) + Math.max(0, b[3] - all[3] - 22))
  const side = Object.fromEntries(graph.vertices.map((v) => [v.id, 'below' as Side]))
  // a name that moves can make room for another one, so a few rounds
  for (let round = 0; round < 4; round++) {
    for (const v of named) {
      const others = named.filter((o) => o !== v).map((o) => taken(o, side[o.id]))
      const cost = (s: Side) => { const box = taken(v, s); return BIAS[s] + beyond(box) / 160 + hidden(box, others) }
      side[v.id] = (Object.keys(BIAS) as Side[]).reduce((best, s) => (cost(s) < cost(best) - 0.01 ? s : best))
    }
  }
  return side
}
