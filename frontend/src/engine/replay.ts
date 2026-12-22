import type { Frame, GraphState, RawTrace, Step, Trace, Value } from './types'

const EMPTY: GraphState = { visited: [], tree: [], look: null, best: null, rejected: [], frontier: [], total: 0, groups: null }

/** Turns the compact differences sent by Python into complete steps. */
export function replay(raw: RawTrace, source: Trace['source']): Trace {
  let stack: Frame[] = []
  let state = EMPTY
  const steps = raw.steps.map((r, index): Step => {
    const shared = stack
    stack = r.f.map((fn, depth) => ({ fn, vars: depth < shared.length ? { ...shared[depth].vars } : {} }))
    const changed = new Set<string>()
    const before: Record<string, Value | undefined> = {}
    for (const item of r.d) {
      const [depth, name] = item
      const id = `${depth}:${name}`
      if (item.length === 3) {
        const isNewFrame = depth >= shared.length
        if (!isNewFrame || depth === 0) {
          changed.add(id)
          before[id] = stack[depth].vars[name]
        }
        stack[depth].vars[name] = item[2]
      } else {
        delete stack[depth].vars[name]
      }
    }
    if (r.g) state = { ...state, ...r.g }
    return {
      index, line: r.l, fn: r.f[r.f.length - 1], phase: r.p ?? 'done', say: r.s, key: r.k,
      loops: r.o ?? [], loopEvent: r.e, cond: r.c, call: r.call?.name, returned: r.r,
      stack, changed, before, state,
    }
  })
  return { ...raw, steps, keys: steps.filter((s) => s.key).map((s) => s.index), source }
}

/** Prints a value the way Python would. */
export function py(value: Value | undefined): string {
  if (value === undefined) return ''
  if (value === null) return 'None'
  if (value === true) return 'True'
  if (value === false) return 'False'
  if (typeof value === 'number') return String(value)
  if (typeof value === 'string') return `'${value}'`
  if (Array.isArray(value)) return `[${value.map(py).join(', ')}]`
  if ('$' in value) return value.$ === 'inf' ? '∞' : value.$ === '-inf' ? '−∞' : value.$
  if ('$t' in value) return `(${value.$t.map(py).join(', ')}${value.$t.length === 1 ? ',' : ''})`
  if ('$s' in value) return value.$s.length ? `{${value.$s.map(py).join(', ')}}` : 'set()'
  return `{${value.$d.map(([k, v]) => `${py(k)}: ${py(v)}`).join(', ')}}`
}

/** (u, v, weight) tuples read from a Python list. */
export function edgesIn(value: Value | undefined): [string, string, number][] {
  if (!Array.isArray(value)) return []
  return value.flatMap((item) => {
    if (item && typeof item === 'object' && '$t' in item && item.$t.length === 3) {
      const [u, v, w] = item.$t
      if (typeof u === 'string' && typeof v === 'string' && typeof w === 'number') return [[u, v, w] as [string, string, number]]
    }
    return []
  })
}

/** Pairs of a dictionary, or of a list seen as {index: value}. */
export function entries(value: Value | undefined): [Value, Value][] {
  if (Array.isArray(value)) return value.map((v, i) => [i, v])
  if (value && typeof value === 'object' && '$d' in value) return value.$d
  return []
}
