export type AlgorithmId = 'prim' | 'kruskal'

export interface Vertex { id: string; label: string; x: number; y: number }
export interface Edge { id: string; u: string; v: string; w: number }
export interface Graph {
  title?: string
  note?: string
  vertices: Vertex[]
  edges: Edge[]
  /** Set on "what if" variants: the preset they are derived from, and the edges that differ. */
  of?: string
  changed?: string[]
}

/** A Python value as JSON. Tuples, sets, dictionaries and infinity are tagged. */
export type Value =
  | null | boolean | number | string | Value[]
  | { $: string } | { $t: Value[] } | { $s: Value[] } | { $d: [Value, Value][] }

export interface CondPart { text: string; value: boolean | null; sides?: Value[]; ops?: string[] }
export interface Cond { kind: 'if' | 'while'; text: string; value: boolean; joiner?: 'and' | 'or'; parts: CondPart[] }

/** What the algorithm has decided so far, in terms of the graph. */
export interface GraphState {
  visited: string[]
  tree: string[]
  look: string | null
  best: string | null
  rejected: string[]
  frontier: string[]
  total: number
  groups?: string[] | null
}

/** Steps worth stopping at when you follow the decisions instead of every line. */
export type KeyKind = 'start' | 'round' | 'choose' | 'select' | 'sort' | 'consider' | 'reject' | 'end'

export type LoopInfo = [line: number, kind: 'for' | 'while', target: string | null, n: number, of: number | null]

/** One record as sent by Python. Only differences to the previous step are stored. */
export interface RawStep {
  l: number
  f: string[]
  d: ([number, string, Value] | [number, string])[]
  s: string
  p?: 'call' | 'return'
  o?: LoopInfo[]
  e?: 'next' | 'end'
  c?: Cond
  call?: { name: string }
  r?: Value
  g?: Partial<GraphState>
  k?: KeyKind
}

export interface Counts {
  lines: number
  conditions: number
  edges: number
  find: number
  union: number
  rounds: number
  comparisons: number | null
}

export interface RawTrace {
  algorithm: AlgorithmId
  start: string | null
  file: string
  python: string
  where: 'server' | 'browser'
  digest: string
  steps: RawStep[]
  result: { tree: string[]; total: number; rejected: string[]; spanning: boolean }
  counts: Counts
}

export interface Frame { fn: string; vars: Record<string, Value> }

/** A step with everything filled in, ready to display. */
export interface Step {
  index: number
  line: number
  fn: string
  phase: 'call' | 'return' | 'done'
  say: string
  key?: KeyKind
  loops: LoopInfo[]
  loopEvent?: 'next' | 'end'
  cond?: Cond
  call?: string
  returned?: Value
  stack: Frame[]
  /** "depth:name" of every variable this step changed. */
  changed: Set<string>
  before: Record<string, Value | undefined>
  state: GraphState
}

export interface Trace extends Omit<RawTrace, 'steps'> {
  steps: Step[]
  /** Indexes of the decision steps. */
  keys: number[]
  source: 'recorded' | 'server' | 'browser'
}

export interface Section {
  id: string
  title: string
  first: number
  last: number
  quick: { does: string; why: string; uses: string; changes: string } | null
  detail: {
    steps: [string, string][]
    loop: string
    conditions: string
    structures: string
    math: string
    visual: string
  } | null
}

export interface Algorithm {
  id: AlgorithmId
  title: string
  file: string
  source: string
  standIn: boolean
  digest: string
  /** Variables of each function, in the order the code introduces them. */
  names: Record<string, string[]>
  sections: Section[]
}
