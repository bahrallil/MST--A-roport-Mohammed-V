import type { ReactNode } from 'react'
import { edgesIn, entries, py } from '../engine/replay'
import type { Frame, Graph, Step, Value } from '../engine/types'
import type { Look } from '../graph/look'
import { Icon } from '../ui/icons'

const isVertex = (g: Graph, v: Value | undefined): v is string => typeof v === 'string' && g.vertices.some((x) => x.id === v)

export function Chip({ id, tone = 'plain' }: { id: string; tone?: 'plain' | 'tree' | 'here' | 'new' }) {
  const c = { plain: 'border-edge bg-raised text-ink', tree: 'border-tree bg-[#10402b] text-[#dcfbe9]', here: 'border-look bg-[#05080c] text-look', new: 'border-look bg-[#4a3a12] text-[#ffe4a6]' }[tone]
  return <span className={`inline-grid h-6 min-w-6 place-items-center rounded border px-1.5 text-[13px] font-bold leading-none ${c}`}>{id}</span>
}

export function EdgeChip({ u, v, w, state, current }: { u: string; v: string; w: number; state?: string; current?: boolean }) {
  const c = state === 'tree' ? 'border-tree bg-tree text-[#04210f]' : state === 'rejected' ? 'border-reject bg-[#c53a48] text-white' : state === 'look' || state === 'best' ? 'border-look bg-look text-[#191004]' : 'border-edge bg-stage text-soft'
  return (
    <span className={`inline-flex h-6 items-center gap-1 rounded border px-1.5 text-[13px] leading-none ${c} ${current ? 'ring-2 ring-look/70' : ''}`}>
      {state === 'tree' && <Icon name="check" size={11} strokeWidth={3.5} />}
      {state === 'rejected' && <Icon name="cross" size={11} strokeWidth={3.5} />}
      <b>{u}–{v}</b> {w}
    </span>
  )
}

function Row({ name, changed, before, children }: { name: string; changed: boolean; before?: string; children: ReactNode }) {
  return (
    <div className={`border-b border-line px-3 py-2 ${changed ? 'bg-[#3a2e10]' : ''}`}>
      <div className="flex items-baseline justify-between gap-3">
        <span className={`font-mono text-[13px] ${changed ? 'text-[#ffd98a]' : 'text-soft'}`}>{name}</span>
        {changed && before && <span className="truncate text-[13px] text-[#cdb987]">avant : {before}</span>}
      </div>
      <div className="mt-1 break-words">{children}</div>
    </div>
  )
}

const Plain = ({ children }: { children: ReactNode }) => <span className="font-mono text-[15px]">{children}</span>
const none = <span className="text-[13px] text-dim">vide</span>

/** Two or more dictionaries with one entry per vertex, shown as one table (parent and rank). */
function VertexTable({ graph, frame, names, step, depth }: { graph: Graph; frame: Frame; names: string[]; step: Step; depth: number }) {
  const keys = entries(frame.vars[names[0]]).map(([k]) => k)
  const top = step.stack[step.stack.length - 1].vars
  const here = new Set<Value>([top.i, top.a, top.b].filter((x) => isVertex(graph, x)))
  return (
    <div className="border-b border-line px-3 py-2">
      <table className="w-full table-fixed text-center text-[13px]">
        <thead>
          <tr>
            <th className="w-14 text-left font-mono font-normal text-soft">sommet</th>
            {keys.map((k) => <th key={py(k)} className={`py-0.5 font-bold ${here.has(k) ? 'text-look' : ''}`}>{String(k)}</th>)}
          </tr>
        </thead>
        <tbody>
          {names.map((name) => {
            const old = entries(step.before[`${depth}:${name}`])
            return (
              <tr key={name}>
                <th className="text-left font-mono font-normal text-soft">{name}</th>
                {entries(frame.vars[name]).map(([k, v], i) => {
                  const changed = step.changed.has(`${depth}:${name}`) && old.length > 0 && py(old[i]?.[1]) !== py(v)
                  const root = name === 'parent' && py(k) === py(v)
                  return <td key={py(k)} className={`border border-line py-1 font-mono ${changed ? 'bg-[#5a450f] font-bold text-[#ffe4a6]' : root ? 'text-cyan' : ''}`}>{typeof v === 'string' ? v : py(v)}</td>
                })}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

/** Shows every variable of the running function in the form that suits its type. */
export function Variables({ graph, step, look, inputs, names }: { graph: Graph; step: Step; look: Look; inputs: string[]; names: Record<string, string[]> }) {
  const idOf = (u: string, v: string) => graph.edges.find((e) => (e.u === u && e.v === v) || (e.u === v && e.v === u))?.id ?? ''

  const render = (frame: Frame, depth: number) => {
    const vars = frame.vars
    const order = names[frame.fn] ?? []
    const rank = (n: string) => (order.includes(n) ? order.indexOf(n) : 99)
    const all = Object.keys(vars).sort((a, b) => rank(a) - rank(b))
    const tables = all.filter((n) => { const e = entries(vars[n]); return !Array.isArray(vars[n]) && e.length === graph.vertices.length && e.every(([k, v]) => isVertex(graph, k) && !Array.isArray(v)) })
    const rows = all.filter((n) => !tables.includes(n) && !(depth === 0 && inputs.includes(n)))
    const simple = rows.filter((n) => { const v = vars[n]; return v === null || typeof v !== 'object' || '$' in v })
    const rich = rows.filter((n) => !simple.includes(n))
    const changed = (n: string) => step.changed.has(`${depth}:${n}`)
    const was = (n: string) => { const b = step.before[`${depth}:${n}`]; return b === undefined ? undefined : py(b) }

    return (
      <section key={depth}>
        {step.stack.length > 1 && (
          <h3 className="sticky top-0 z-10 border-b border-line bg-[#0d1a2c] px-3 py-1.5 font-mono text-[13px] font-normal text-cyan">{depth === step.stack.length - 1 ? `dans ${frame.fn}()` : `${frame.fn}(), en attente`}</h3>
        )}
        {simple.length > 0 && (
          <div className="overflow-hidden border-b border-line"><div className="-mb-px -mr-px grid grid-cols-[repeat(auto-fill,minmax(104px,1fr))]">
            {simple.map((n) => (
              <div key={n} className={`border-b border-r border-line px-3 py-1.5 ${changed(n) ? 'bg-[#3a2e10]' : ''}`} title={changed(n) && was(n) ? `avant : ${was(n)}` : undefined}>
                <div className={`truncate font-mono text-[13px] ${changed(n) ? 'text-[#ffd98a]' : 'text-soft'}`}>{n}</div>
                <div className="flex items-baseline gap-2">
                  <Plain>{isVertex(graph, vars[n]) ? <Chip id={vars[n] as string} tone={changed(n) ? 'new' : 'plain'} /> : py(vars[n])}</Plain>
                  {changed(n) && was(n) && !isVertex(graph, vars[n]) && <span className="truncate text-[13px] text-[#cdb987]">avant : {was(n)}</span>}
                </div>
              </div>
            ))}
          </div></div>
        )}
        {tables.length > 0 && <VertexTable graph={graph} frame={frame} names={tables} step={step} depth={depth} />}
        {rich.map((n) => {
          const value = vars[n], edges = edgesIn(value)
          let body: ReactNode = <Plain>{py(value)}</Plain>
          let before = was(n)
          if (edges.length && Array.isArray(value)) {
            const queue = edges.length === graph.edges.length
            const turn = queue ? step.loops.find((l) => l[1] === 'for')?.[3] ?? 0 : 0
            body = <div className="flex flex-wrap gap-1">{edges.map(([u, v, w], i) => <EdgeChip key={i} u={u} v={v} w={w} current={queue && i === turn - 1 && step.loopEvent !== 'end'} state={look.edges[idOf(u, v)]?.state === 'frontier' ? undefined : look.edges[idOf(u, v)]?.state} />)}</div>
            before = undefined
          } else if (Array.isArray(value)) {
            const fresh = changed(n) ? value.length - (Array.isArray(step.before[`${depth}:${n}`]) ? (step.before[`${depth}:${n}`] as Value[]).length : value.length) : 0
            body = !value.length ? none : value.every((v) => isVertex(graph, v))
              ? <div className="flex flex-wrap gap-1">{value.map((v, i) => <Chip key={i} id={v as string} tone={i >= value.length - fresh ? 'new' : look.vertices[v as string] === 'here' ? 'here' : 'tree'} />)}</div> : body
            before = undefined
          } else if (value && typeof value === 'object' && '$t' in value && edgesIn([value]).length) {
            const [u, v, w] = edgesIn([value])[0]
            body = <EdgeChip u={u} v={v} w={w} state={look.edges[idOf(u, v)]?.state === 'tree' ? 'tree' : 'best'} />
          } else if (value && typeof value === 'object' && '$s' in value && value.$s.every((v) => isVertex(graph, v))) {
            body = value.$s.length ? <div className="flex flex-wrap gap-1">{value.$s.map((v) => <Chip key={py(v)} id={v as string} tone="tree" />)}</div> : none
          }
          return <Row key={n} name={n} changed={changed(n)} before={before}>{body}</Row>
        })}
      </section>
    )
  }

  const main = step.stack[0].vars
  const adjacency = inputs.map((n) => [n, main[n]] as const).find(([, v]) => v && typeof v === 'object' && '$d' in v && v.$d.every(([, l]) => Array.isArray(l)))
  const row = adjacency && isVertex(graph, main.u) ? entries(adjacency[1]).find(([k]) => k === main.u)?.[1] : undefined
  const inner = step.loops.filter((l) => l[1] === 'for')[1]

  return (
    <div>
      {[...step.stack.keys()].reverse().map((d) => render(step.stack[d], d))}
      {Array.isArray(row) && step.loops.some((l) => l[1] === 'for') && (
        <Row name={`${adjacency![0]}['${main.u}']`} changed={false}>
          <div className="flex flex-wrap gap-1">
            {row.map((t, i) => {
              const pair = t && typeof t === 'object' && '$t' in t ? t.$t : []
              const on = inner && i === inner[3] - 1 && step.loopEvent !== 'end'
              return <span key={i} className={`rounded border px-1.5 py-0.5 font-mono text-[13px] ${on ? 'border-look bg-[#4a3a12] text-[#ffe4a6]' : 'border-line text-soft'}`}>({pair.map((x) => (typeof x === 'string' ? x : py(x))).join(', ')})</span>
            })}
          </div>
        </Row>
      )}
    </div>
  )
}
