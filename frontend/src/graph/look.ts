import type { AlgorithmId, Graph, Step } from '../engine/types'

/** `mark` is for lessons: highlighted without any meaning for an algorithm. */
export type EdgeState = 'idle' | 'frontier' | 'look' | 'best' | 'mark' | 'tree' | 'rejected'
export interface EdgeLook { state: EdgeState; focus?: boolean }
export type VertexState = 'idle' | 'tree' | 'here' | 'picked' | 'faded'

export interface Look {
  edges: Record<string, EdgeLook>
  vertices: Record<string, VertexState>
  groups: Record<string, string> | null
}

export const EDGE_WORDS: Record<EdgeState, string> = {
  idle: 'pas encore traitée', frontier: 'candidate', look: 'en cours d’examen', best: 'la meilleure jusqu’ici', mark: 'mise en évidence', tree: 'dans l’arbre', rejected: 'rejetée, créerait un cycle',
}

/** Translates one execution step into the appearance of the graph. */
export function lookOf(graph: Graph, step: Step | undefined, algorithm: AlgorithmId): Look {
  const look: Look = { edges: {}, vertices: {}, groups: null }
  if (!step) return look
  const s = step.state
  for (const e of graph.edges) {
    const state: EdgeState = s.tree.includes(e.id) ? 'tree'
      : s.rejected.includes(e.id) ? 'rejected'
      : s.look === e.id ? 'look'
      : s.best === e.id ? 'best'
      : s.frontier.includes(e.id) ? 'frontier' : 'idle'
    look.edges[e.id] = { state, focus: s.look === e.id && (state === 'tree' || state === 'rejected') }
  }
  const main = step.stack[0]?.vars ?? {}
  for (const v of graph.vertices) look.vertices[v.id] = s.visited.includes(v.id) ? 'tree' : 'idle'
  const here: unknown[] = []
  if (algorithm === 'prim') {
    if (step.loops.some((l) => l[1] === 'for')) here.push(main.u)
    else if (step.key === 'select' || step.key === 'start') here.push(s.visited[s.visited.length - 1])
  } else if (s.look) {
    const e = graph.edges.find((x) => x.id === s.look)
    if (e) here.push(e.u, e.v)
  }
  for (const id of here) if (typeof id === 'string' && id in look.vertices) look.vertices[id] = 'here'
  if (s.groups) look.groups = Object.fromEntries(graph.vertices.map((v, i) => [v.id, s.groups![i]]))
  return look
}

const HUES = ['#5aa9f0', '#b58cf2', '#f08cc0', '#4fc7b8', '#f09a5e', '#9bb6d3', '#d8bfa0', '#8a94f7', '#d8a883', '#74d3f3', '#dcaaf2', '#a8d6b4', '#e3b7c6', '#88b8a8', '#bdb0ff', '#e0c48c']
export const groupColour = (graph: Graph, root: string) => HUES[Math.max(0, graph.vertices.findIndex((v) => v.id === root)) % HUES.length]
