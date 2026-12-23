/**
 * Gets execution traces. The algorithms only exist in Python, so there are three ways to obtain one:
 *   recorded  a run of the same files, saved by tools/record.py (used for the built-in graphs, works offline)
 *   server    the FastAPI backend on this computer
 *   browser   the same Python files, executed by CPython compiled to WebAssembly (Pyodide)
 */
import { replay } from './replay'
import type { Algorithm, AlgorithmId, Graph, RawTrace, Trace } from './types'

export const asset = (path: string) => new URL(path, document.baseURI).href

async function json<T>(path: string): Promise<T> {
  const res = await fetch(asset(path))
  if (!res.ok) throw new Error(`Le fichier ${path} n’a pas pu être chargé (${res.status})`)
  return res.json() as Promise<T>
}

let graphs: Record<string, Graph> = {}
let algorithms: Algorithm[] = []
let server: string | null = null

export interface Facts {
  spanning: { count: number; min: number; max: number; mean: number; histogram: [number, number][] }
  measured: {
    n: number; m: number; kind: 'sparse' | 'dense'
    prim: { lines: number; comparisons: number }
    kruskal: { lines: number; comparisons: number }
  }[]
}

export async function boot() {
  const local = ['localhost', '127.0.0.1'].includes(location.hostname)
  if (local) {
    server = await fetch(asset('api/health')).then((r) => r.json()).then((r) => r.python as string).catch(() => null)
  }
  graphs = await json<Record<string, Graph>>('data/graphs.json')
  // The server reads the files as they are now; the saved copy is from the last recording.
  algorithms = await json<Algorithm[]>(server ? 'api/algorithms' : 'data/algorithms.json')
  return { graphs, algorithms, server, facts: await json<Facts>('data/facts.json') }
}

const same = (a: Graph, b: Graph) =>
  a.vertices.length === b.vertices.length && a.edges.length === b.edges.length &&
  a.vertices.every((v, i) => v.id === b.vertices[i].id && v.label === b.vertices[i].label) &&
  a.edges.every((e, i) => e.id === b.edges[i].id && e.u === b.edges[i].u && e.v === b.edges[i].v && e.w === b.edges[i].w)

const cache = new Map<string, Promise<Trace>>()

export function getTrace(algorithm: AlgorithmId, graph: Graph, start: string): Promise<Trace> {
  const key = JSON.stringify([algorithm, algorithm === 'prim' ? start : '', graph.vertices.map((v) => [v.id, v.label]), graph.edges])
  let found = cache.get(key)
  if (!found) {
    found = load(algorithm, graph, start)
    cache.set(key, found)
    found.catch(() => cache.delete(key))
  }
  return found
}

async function load(algorithm: AlgorithmId, graph: Graph, start: string): Promise<Trace> {
  const name = Object.keys(graphs).find((k) => same(graphs[k], graph))
  const digest = algorithms.find((a) => a.id === algorithm)?.digest
  if (name) {
    const first = graphs[name].vertices[0].id
    const known = !graphs[name].of || start === first
    if (algorithm === 'kruskal' || known) {
      try {
        const raw = await json<RawTrace>(`traces/${name}-${algorithm}${algorithm === 'prim' ? `-${start}` : ''}.json`)
        if (raw.digest === digest) return replay(raw, 'recorded')
      } catch { /* fall through and run it */ }
    }
  }
  const payload = {
    vertices: graph.vertices.map(({ id, label }) => ({ id, label })),
    edges: graph.edges,
  }
  if (server) {
    const res = await fetch(asset('api/run'), {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ algorithm, graph: payload, start }),
    })
    const body = await res.json()
    if (!res.ok) throw new Error(typeof body.detail === 'string' ? body.detail : 'Le graphe n’a pas pu être lu.')
    return replay(body as RawTrace, 'server')
  }
  return replay(await runInBrowser(algorithm, JSON.stringify(payload), start), 'browser')
}

// ---------------------------------------------------------------- Python in the browser
type Listener = (status: PythonStatus) => void
export type PythonStatus = 'idle' | 'loading' | 'ready' | 'failed'
let status: PythonStatus = 'idle'
const listeners = new Set<Listener>()
const setStatus = (s: PythonStatus) => { status = s; listeners.forEach((f) => f(s)) }
export const pythonStatus = () => status
export const onPythonStatus = (f: Listener) => { listeners.add(f); return () => { listeners.delete(f) } }

let worker: Worker | null = null
let ticket = 0
const waiting = new Map<number, { resolve: (t: RawTrace) => void; reject: (e: Error) => void }>()

function startWorker() {
  worker = new Worker(new URL('./python.worker.ts', import.meta.url), { type: 'module' })
  setStatus('loading')
  worker.onmessage = (e: MessageEvent) => {
    const { id, ready, trace, error, fatal } = e.data
    if (ready) return setStatus('ready')
    if (fatal) {
      setStatus('failed')
      waiting.forEach((w) => w.reject(new Error(fatal)))
      waiting.clear()
      worker?.terminate()
      worker = null
      return
    }
    const job = waiting.get(id)
    waiting.delete(id)
    if (error) job?.reject(new Error(error))
    else job?.resolve(trace)
  }
  worker.onerror = () => worker?.dispatchEvent(new MessageEvent('message', { data: { fatal: 'Python n’a pas pu démarrer dans ce navigateur.' } }))
  worker.postMessage({ boot: asset('') })
}

function runInBrowser(algorithm: AlgorithmId, graph: string, start: string): Promise<RawTrace> {
  if (!worker) startWorker()
  return new Promise((resolve, reject) => {
    const id = ++ticket
    waiting.set(id, { resolve, reject })
    worker!.postMessage({ id, algorithm, graph, start })
  })
}

export const hasServer = () => server !== null
