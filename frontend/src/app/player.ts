import { useEffect, useState } from 'react'
import { getTrace } from '../engine/engine'
import type { AlgorithmId, Graph, KeyKind, Trace } from '../engine/types'
import type { Detail } from './store'

export type TraceState = { trace: Trace | null; error: string | null; loading: boolean }

/** Runs (or loads) one algorithm on one graph. */
export function useTrace(algorithm: AlgorithmId, graph: Graph, start: string): TraceState {
  const [state, setState] = useState<TraceState>({ trace: null, error: null, loading: true })
  useEffect(() => {
    if (!graph.vertices.length) return setState({ trace: null, error: 'Le graphe est vide. Ajoutez des sommets dans l’éditeur de graphes.', loading: false })
    let current = true
    setState((s) => ({ ...s, loading: true, error: null }))
    getTrace(algorithm, graph, start).then(
      (trace) => current && setState({ trace, error: null, loading: false }),
      (e: Error) => current && setState({ trace: null, error: e.message, loading: false }),
    )
    return () => { current = false }
  }, [algorithm, graph, start])
  return state
}

export const last = (t: Trace) => t.steps.length - 1
export const ahead = (t: Trace, at: number, detail: Detail) => (detail === 'lines' ? Math.min(at + 1, last(t)) : t.keys.find((k) => k > at) ?? last(t))
export const back = (t: Trace, at: number, detail: Detail) => (detail === 'lines' ? Math.max(at - 1, 0) : t.keys.findLast((k) => k < at) ?? t.keys[0])
export const origin = (t: Trace, detail: Detail) => (detail === 'lines' ? 0 : t.keys[0])
/** Position and length in the units the reader is stepping through. */
export const place = (t: Trace, at: number, detail: Detail): [number, number] =>
  detail === 'lines' ? [at + 1, t.steps.length] : [Math.max(1, t.keys.filter((k) => k <= at).length), t.keys.length]

/** Calls `tick` at a steady pace while playing. */
export function usePlayback(playing: boolean, delay: number, at: number, tick: () => void) {
  useEffect(() => {
    if (!playing) return
    const id = setTimeout(tick, delay)
    return () => clearTimeout(id)
  }, [playing, delay, at])
}
/** Arrow keys and the space bar, unless a control has the focus. */
export function useKeys(map: Record<string, () => unknown>) {
  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      const on = e.target as HTMLElement
      if (e.ctrlKey || e.metaKey || e.altKey || on.closest('input, select, textarea') || (e.key === ' ' && on.closest('button, a, summary')) || !map[e.key]) return
      e.preventDefault()
      map[e.key]()
    }
    addEventListener('keydown', press)
    return () => removeEventListener('keydown', press)
  })
}

export const DELAY: Record<Detail, number> = { decisions: 2000, lines: 700 }
export const SPEEDS = [0.5, 1, 2, 4, 8]

export const KEY_WORDS: Record<KeyKind, { text: string; tone: 'plain' | 'look' | 'tree' | 'reject' }> = {
  start: { text: 'Départ', tone: 'plain' }, round: { text: 'Nouveau tour', tone: 'plain' }, choose: { text: 'Choix', tone: 'look' },
  select: { text: 'Retenue', tone: 'tree' }, sort: { text: 'Tri', tone: 'plain' }, consider: { text: 'Arête suivante', tone: 'look' },
  reject: { text: 'Rejetée', tone: 'reject' }, end: { text: 'Terminé', tone: 'tree' },
}
