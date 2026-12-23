import { create } from 'zustand'
import type { Facts } from '../engine/engine'
import type { Algorithm, AlgorithmId, Graph } from '../engine/types'

export const VIEWS = ['airport', 'learn', 'lab', 'simulator', 'compare', 'challenge'] as const
export type View = (typeof VIEWS)[number]
export const VIEW_NAMES: Record<View, string> = {
  airport: 'Aéroport', learn: 'Cours', lab: 'Éditeur de graphes', simulator: 'Simulateur',
  compare: 'Comparaison', challenge: 'Défi',
}

/** 'lab' stands for the graph currently in the graph lab, anything else is a preset. */
export type GraphKey = string
export type Detail = 'decisions' | 'lines'

interface Simulation { algorithm: AlgorithmId; graph: GraphKey; start: string; detail: Detail; at: number; playing: boolean; speed: number }
interface Comparison { left: { algorithm: AlgorithmId; graph: GraphKey }; right: { algorithm: AlgorithmId; graph: GraphKey }; at: number; playing: boolean; speed: number }

interface State {
  ready: boolean
  problem: string | null
  graphs: Record<string, Graph>
  algorithms: Record<AlgorithmId, Algorithm>
  facts: Facts
  server: string | null

  view: View
  /** Lesson shown on the Learn page. */
  lesson: string
  lab: Graph
  sim: Simulation
  compare: Comparison
  /** 0 is the whole airport, 1 is the abstract graph. `to` is where the camera is heading. */
  zoom: { to: number; nonce: number; seconds: number | null }
  /** Screen positions of the vertices when a graph moves from one view to the next. */
  handoff: Record<string, { x: number; y: number }> | null
  present: { on: boolean; stop: number; startedAt: number | null; notes: boolean }
}

const empty: Graph = { vertices: [], edges: [] }

export const useApp = create<State>()(() => ({
  ready: false, problem: null, graphs: {}, algorithms: {} as Record<AlgorithmId, Algorithm>,
  facts: {} as Facts, server: null,
  view: 'airport',
  lesson: 'graph',
  lab: empty,
  sim: { algorithm: 'prim', graph: 'airport', start: 'T', detail: 'decisions', at: 0, playing: false, speed: 1 },
  compare: { left: { algorithm: 'prim', graph: 'airport' }, right: { algorithm: 'kruskal', graph: 'airport' }, at: 0, playing: false, speed: 1 },
  zoom: { to: 0, nonce: 0, seconds: null },
  handoff: null,
  present: { on: false, stop: 0, startedAt: null, notes: false },
}))

const set = useApp.setState
const get = useApp.getState

export const setSim = (patch: Partial<Simulation>) => set((s) => ({ sim: { ...s.sim, ...patch } }))
export const setCompare = (patch: Partial<Comparison>) => set((s) => ({ compare: { ...s.compare, ...patch } }))
export const setLab = (lab: Graph) => set((s) => ({
  lab,
  // a trace of the old graph no longer fits
  sim: s.sim.graph === 'lab' ? { ...s.sim, at: 0, playing: false, start: lab.vertices.some((v) => v.id === s.sim.start) ? s.sim.start : lab.vertices[0]?.id ?? '' } : s.sim,
}))

export function go(view: View) {
  if (location.hash.slice(1) !== view) location.hash = view
  set({ view })
}

/** Send the 3D camera to a level (1 to 4) or to any point between 0 and 1. */
export const LEVELS = [0, 0.34, 0.67, 1]
export const flyTo = (to: number, seconds: number | null = null) => set((s) => ({ zoom: { to, nonce: s.zoom.nonce + 1, seconds } }))

export const graphOf = (key: GraphKey): Graph => (key === 'lab' ? get().lab : get().graphs[key]) ?? empty
export const useGraph = (key: GraphKey): Graph => useApp((s) => (key === 'lab' ? s.lab : s.graphs[key]) ?? empty)

/** Open the simulator with a graph and, optionally, an algorithm. */
export function simulate(patch: Partial<Simulation>) {
  const s = get().sim
  const graph = patch.graph ?? s.graph
  const g = graphOf(graph)
  const start = patch.start ?? (g.vertices.some((v) => v.id === s.start) ? s.start : g.vertices[0]?.id ?? '')
  setSim({ at: 0, playing: false, ...patch, graph, start })
  go('simulator')
}
