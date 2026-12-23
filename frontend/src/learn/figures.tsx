import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { ahead, back, last, origin, place, useKeys, usePlayback, useTrace } from '../app/player'
import { simulate, useApp, useGraph } from '../app/store'
import { entries, py } from '../engine/replay'
import type { AlgorithmId, Edge, Graph, Step } from '../engine/types'
import { components, hasCycle, neighbours } from '../graph/analyze'
import { GraphView } from '../graph/GraphView'
import { lookOf, type EdgeLook, type VertexState } from '../graph/look'
import { Narration } from '../simulator/Transport'
import { EdgeChip } from '../simulator/Variables'
import { Icon } from '../ui/icons'
import { count, num } from '../ui/text'
import { useWidth } from '../ui/chart'
import { Forest } from './Forest'

type Looks = Record<string, EdgeLook>
const paint = (g: Graph, f: (e: Edge) => EdgeLook['state']): Looks => Object.fromEntries(g.edges.map((e) => [e.id, { state: f(e) }]))
const sum = (g: Graph, ids: Iterable<string>) => [...ids].reduce((s, id) => s + (g.edges.find((e) => e.id === id)?.w ?? 0), 0)
const toggle = (s: Set<string>, id: string) => { const n = new Set(s); if (!n.delete(id)) n.add(id); return n }
/** « {T, S} et {C, R} » */
const listed = (parts: string[][]) => parts.map((p) => `{${p.join(', ')}}`).join(' et ')
const groupsOf = (parts: string[][]) => Object.fromEntries(parts.flatMap((p) => p.map((v) => [v, p[0]])))

/** Frame shared by all lesson figures: the drawing, what it says, and its controls. */
function Figure({ children, say, controls, tall }: { children: ReactNode; say?: ReactNode; controls?: ReactNode; tall?: boolean }) {
  return (
    <figure className="flex h-full min-h-[420px] flex-col overflow-hidden rounded-lg border border-line bg-panel max-wide:min-h-0">
      <div className={`stage-grid relative min-h-0 flex-1 ${tall ? 'max-wide:min-h-[420px]' : 'max-wide:min-h-[340px]'}`}><div className="absolute inset-0">{children}</div></div>
      {(say || controls) && <figcaption className="space-y-3 border-t border-line px-4 py-3 text-[15px]">{say && <div aria-live="polite">{say}</div>}{controls && <div className="flex flex-wrap gap-2">{controls}</div>}</figcaption>}
    </figure>
  )
}
const fill = 'h-full'

export function GraphFigure() {
  const g = useGraph('airport')
  const [spots, setSpots] = useState<Record<string, [number, number]>>({})
  const shown = useMemo(() => ({ ...g, vertices: g.vertices.map((v) => (spots[v.id] ? { ...v, x: spots[v.id][0], y: spots[v.id][1] } : v)) }), [g, spots])
  const shuffle = () => {
    const turn = Math.random() * 6.28, order = [...g.vertices].sort(() => Math.random() - 0.5)
    setSpots(Object.fromEntries(order.map((v, i) => [v.id, [Math.round(1000 * Math.cos(turn + (i / order.length) * 6.283)), Math.round(640 * Math.sin(turn + (i / order.length) * 6.283))]])))
  }
  return (
    <Figure say={<p>V = {'{'}{g.vertices.map((v) => v.id).join(', ')}{'}'} et E contient {g.edges.length} paires comme {'{T, S}'} et {'{C, R}'}. Déplacer les sommets ne change aucun des deux ensembles.</p>}
      controls={<><button className="btn" onClick={shuffle}>Dessiner autrement</button><button className="btn btn-quiet" onClick={() => setSpots({})}>Dessin d’origine</button></>}>
      <GraphView graph={shown} className={fill} movable onMove={(id, x, y) => setSpots({ ...spots, [id]: [x, y] })} fitKey={JSON.stringify(Object.values(spots).slice(0, 1))} />
    </Figure>
  )
}

export function DegreeFigure() {
  const g = useGraph('airport')
  const [at, setAt] = useState('S')
  const near = neighbours(g, at)
  const states: Record<string, VertexState> = Object.fromEntries(g.vertices.map((v) => [v.id, v.id === at ? 'here' : near.some((n) => n.id === v.id) ? 'picked' : 'faded']))
  return (
    <Figure say={<><p>Le sommet <b>{at} ({g.vertices.find((v) => v.id === at)!.label})</b> est de degré {near.length}. Ses voisins sont {near.map((n) => n.id).join(', ')}.</p>
      <p className="mt-1 text-soft">Tous les degrés : {g.vertices.map((v) => <button key={v.id} onClick={() => setAt(v.id)} className={`mr-2.5 ${v.id === at ? 'font-bold text-look' : 'hover:text-ink'}`}>{v.id} {neighbours(g, v.id).length}</button>)} <span className="whitespace-nowrap">Somme : {g.edges.length * 2} = 2 × {g.edges.length} arêtes.</span></p></>}>
      <GraphView graph={g} className={fill} vertices={states} edges={paint(g, (e) => (e.u === at || e.v === at ? 'mark' : 'idle'))} onVertex={setAt} names={false} />
    </Figure>
  )
}

export function WeightFigure() {
  const g = useGraph('airport')
  const [on, setOn] = useState(new Set(['TS', 'SF', 'FD']))
  const chosen = g.edges.filter((e) => on.has(e.id))
  return (
    <Figure say={<p>{chosen.length ? <>w({chosen.map((e) => `${e.u}${e.v}`).join(') + w(')}) = {chosen.map((e) => e.w).join(' + ')} = <b className="text-[20px]">{sum(g, on)}</b></> : 'Cliquez sur des coûts du graphe pour les additionner.'}</p>}
      controls={<><button className="btn btn-quiet" onClick={() => setOn(new Set())}>Effacer</button><button className="btn btn-quiet" onClick={() => setOn(new Set(g.edges.map((e) => e.id)))}>Poser tous les câbles</button></>}>
      <GraphView graph={g} className={fill} edges={paint(g, (e) => (on.has(e.id) ? 'mark' : 'idle'))} onEdge={(id) => setOn(toggle(on, id))} />
    </Figure>
  )
}

export function ConnectedFigure() {
  const g = useGraph('airport')
  const [cut, setCut] = useState(new Set(['CR', 'RF', 'RM']))
  const kept = useMemo(() => ({ ...g, edges: g.edges.filter((e) => !cut.has(e.id)) }), [g, cut])
  const parts = components(kept)
  return (
    <Figure say={<p><b>{parts.length === 1 ? 'Connexe.' : `Non connexe : ${parts.length} composantes connexes.`}</b> {parts.length === 1 ? cut.size ? `${count(cut.size, 'câble coupé', 'câbles coupés')}, et chaque installation peut encore atteindre toutes les autres.` : 'Aucun câble n’est coupé.' : `${listed(parts)}.`}</p>}
      controls={<button className="btn btn-quiet" onClick={() => setCut(new Set())}>Rétablir tous les câbles</button>}>
      <GraphView graph={g} className={fill} edges={paint(g, (e) => (cut.has(e.id) ? 'rejected' : 'tree'))} groups={groupsOf(parts)} onEdge={(id) => setCut(toggle(cut, id))} names={false} />
    </Figure>
  )
}

const CYCLES = [['TS', 'CS', 'TC'], ['TO', 'SO', 'TS'], ['SF', 'FD', 'OD', 'SO'], ['TM', 'OM', 'TO'], ['CR', 'RF', 'CF'], ['RM', 'TM', 'TC', 'CR']]
export function CycleFigure() {
  const g = useGraph('airport')
  const [n, setN] = useState(0)
  const [out, setOut] = useState<string | null>(null)
  const ids = CYCLES[n], name = (id: string) => { const e = g.edges.find((x) => x.id === id)!; return `${e.u}–${e.v}` }
  const worst = ids.reduce((a, b) => (sum(g, [b]) > sum(g, [a]) ? b : a))
  return (
    <Figure say={<p>{out ? <><b>{name(out)} est retirée,</b> et les installations du cycle restent reliées par l’autre côté. {out === worst ? 'C’est l’arête la plus chère du cycle, donc la bonne à retirer.' : `Retirer ${name(worst)} ferait économiser davantage.`}</> : <>Ce cycle a {ids.length} arêtes : {ids.map(name).join(', ')}. Cliquez sur l’une d’elles pour la retirer.</>}</p>}
      controls={<button className="btn" onClick={() => { setN((n + 1) % CYCLES.length); setOut(null) }}>Montrer un autre cycle</button>}>
      <GraphView graph={g} className={fill} names={false} edges={paint(g, (e) => (e.id === out ? 'rejected' : ids.includes(e.id) ? 'mark' : 'idle'))} onEdge={(id) => ids.includes(id) && setOut(out === id ? null : id)} />
    </Figure>
  )
}

const MST = ['CS', 'TS', 'FD', 'TO', 'OM', 'SF', 'CR']
/** Edges of the cycle that appears when `extra` joins a tree. */
function closes(g: Graph, tree: string[], extra: string): string[] {
  const all = new Set([...tree, extra])
  return [...all].filter((id) => components(g, (e) => all.has(e.id) && e.id !== id).length === components(g, (e) => all.has(e.id)).length)
}
export function TreeFigure() {
  const g = useGraph('airport')
  const [edit, setEdit] = useState<string | null>(null)
  const added = edit && !MST.includes(edit), cycle = added ? closes(g, MST, edit) : []
  const parts = edit && !added ? components(g, (e) => MST.includes(e.id) && e.id !== edit) : null
  const e = g.edges.find((x) => x.id === edit)
  return (
    <Figure say={<p>{!edit ? <><b>{g.vertices.length} sommets, {MST.length} arêtes, aucun cycle.</b> Cliquez sur une arête verte pour la retirer, ou sur une arête grise pour l’ajouter.</>
      : added ? <><b>Ajouter {e!.u}–{e!.v} crée exactement un cycle</b> de {cycle.length} arêtes.</> : <><b>Retirer {e!.u}–{e!.v} coupe l’arbre en deux :</b> {listed(parts!)}.</>}</p>}
      controls={<button className="btn btn-quiet" disabled={!edit} onClick={() => setEdit(null)}>Revenir à l’arbre</button>}>
      <GraphView graph={g} className={fill} names={false} groups={parts ? groupsOf(parts) : null} onEdge={(id) => setEdit(edit === id ? null : id)}
        edges={paint(g, (x) => (x.id === edit && !added ? 'rejected' : cycle.includes(x.id) ? 'mark' : MST.includes(x.id) ? 'tree' : 'idle'))} />
    </Figure>
  )
}

function randomTree(g: Graph): string[] {
  const order = [...g.edges].sort(() => Math.random() - 0.5), keep: Edge[] = []
  for (const e of order) if (!components({ vertices: g.vertices, edges: keep }).some((p) => p.includes(e.u) && p.includes(e.v))) keep.push(e)
  return keep.map((e) => e.id)
}
export function SpanningFigure() {
  const g = useGraph('airport'), facts = useApp((s) => s.facts.spanning)
  const [tree, setTree] = useState(['TC', 'CS', 'SO', 'OM', 'RM', 'RF', 'OD'])
  const [seen, setSeen] = useState(1)
  return (
    <Figure say={<p>Voici l’un des {num(facts.count)} arbres couvrants de ce graphe. Il coûte <b className="text-[20px]">{sum(g, tree)}</b>. {seen > 1 && <span className="text-soft">Vous en avez vu {seen}.</span>}</p>}
      controls={<button className="btn" onClick={() => { setTree(randomTree(g)); setSeen(seen + 1) }}><Icon name="dice" size={18} />En montrer un autre</button>}>
      <GraphView graph={g} className={fill} names={false} edges={paint(g, (e) => (tree.includes(e.id) ? 'tree' : 'idle'))} />
    </Figure>
  )
}

export function MinimumFigure() {
  const g = useGraph('airport'), facts = useApp((s) => s.facts.spanning)
  const [on, setOn] = useState(new Set<string>(['CS', 'TS']))
  const used = (e: Edge) => on.has(e.id)
  const parts = components(g, used), cycle = hasCycle(g, used), total = sum(g, on), done = parts.length === 1 && !cycle
  return (
    <Figure tall say={<p>{done ? (total === facts.min ? <><b className="text-tree">{total}. C’est le minimum.</b> Aucun autre choix ne relie toutes les installations pour moins cher.</> : <><b>Un arbre couvrant de coût {total}.</b> Le moins cher coûte {total - facts.min} de moins. Saurez-vous le trouver ?</>)
      : <><b>Coût actuel : {total}.</b> {cycle ? 'Il y a un cycle, donc l’un de ses câbles est inutile. ' : ''}{parts.length > 1 ? `Le réseau est encore formé de ${parts.length} composantes séparées.` : ''}</>}</p>}
      controls={<><button className="btn btn-quiet" onClick={() => setOn(new Set())}>Recommencer</button><button className="btn btn-quiet" onClick={() => setOn(new Set(MST))}>Montrer la solution</button></>}>
      <div className="grid h-full grid-rows-[minmax(0,1fr)_128px]">
        <GraphView graph={g} names={false} className="min-h-0" edges={paint(g, (e) => (on.has(e.id) ? 'tree' : 'idle'))} groups={done ? null : groupsOf(parts)} onEdge={(id) => setOn(toggle(on, id))} />
        <Costs histogram={facts.histogram} mark={done ? total : null} />
      </div>
    </Figure>
  )
}

/** How many spanning trees have which total cost. */
function Costs({ histogram, mark }: { histogram: [number, number][]; mark: number | null }) {
  const [box, w] = useWidth<HTMLDivElement>()
  const [hover, setHover] = useState<number | null>(null)
  const top = Math.max(...histogram.map(([, n]) => n)), gap = 2, L = 12, slot = (w - 2 * L) / histogram.length, H = 84
  const focus = histogram.find(([c]) => c === hover) ?? null
  return (
    <div ref={box} className="relative border-t border-line bg-panel" onPointerLeave={() => setHover(null)}>
      <p className="px-3 pt-1.5 text-[13px] text-soft">{focus ? <><b className="text-ink">{focus[1]}</b> {focus[1] === 1 ? 'arbre couvrant' : 'arbres couvrants'} de coût {focus[0]}</> : 'Les 1 040 arbres couvrants, classés par coût total'}</p>
      {w > 0 && (
        <svg width={w} height={H + 18} className="block" role="img" aria-label={`Répartition du coût total de tous les arbres couvrants, de ${histogram[0][0]} à ${histogram.at(-1)![0]}`}>
          {histogram.map(([c, n], i) => (
            <g key={c} onPointerMove={() => setHover(c)}>
              <rect x={L + i * slot} y={0} width={slot} height={H} fill="transparent" />
              <path d={`M${L + i * slot + gap / 2},${H - 1} v${-Math.max(2, (n / top) * (H - 14))} q0,-2 2,-2 h${Math.max(0, slot - gap - 4)} q2,0 2,2 V${H - 1} z`} fill={c === mark ? '#f6bd41' : i === 0 ? '#4fd08c' : hover === c ? '#5dbcd8' : '#35718f'} />
            </g>
          ))}
          <text x={L} y={H + 13} fontSize="13" fill="#a9bad0">{histogram[0][0]}, le minimum</text>
          <text x={w - L} y={H + 13} textAnchor="end" fontSize="13" fill="#a9bad0">{histogram.at(-1)![0]}</text>
          {mark !== null && <text x={L + (mark - histogram[0][0] + 0.5) * slot} y={10} textAnchor={mark > 72 ? 'end' : 'middle'} fontSize="13" fontWeight="700" fill="#f6bd41">le vôtre</text>}
        </svg>
      )}
    </div>
  )
}

/** Plays the recorded run of one of the Python files, decision by decision. */
export function RunFigure({ algorithm }: { algorithm: AlgorithmId }) {
  const g = useGraph('airport')
  const { trace } = useTrace(algorithm, g, 'T')
  const [at, setAt] = useState(0), [playing, setPlaying] = useState(false)
  const now = trace ? Math.max(at, origin(trace, 'decisions')) : 0, step = trace?.steps[now]
  const look = useMemo(() => lookOf(g, step, algorithm), [g, step, algorithm])
  usePlayback(playing && !!trace, 2000, now, () => { const n = ahead(trace!, now, 'decisions'); setAt(n); setPlaying(n < last(trace!)) })
  const [n, of] = trace ? place(trace, now, 'decisions') : [0, 0]
  const move = (to: number) => { setPlaying(false); setAt(to) }
  const toggle = () => { if (trace && now >= last(trace)) setAt(0); setPlaying(!playing) }
  useKeys({ ArrowRight: () => trace && move(ahead(trace, now, 'decisions')), ArrowLeft: () => trace && move(back(trace, now, 'decisions')), ' ': toggle })
  return (
    <Figure tall say={<div className="min-h-[70px]"><Narration step={step} compact /></div>} controls={trace && <>
      <button className="btn btn-icon" aria-label="Étape précédente" disabled={n <= 1} onClick={() => move(back(trace, now, 'decisions'))}><Icon name="prev" /></button>
      <button className="btn btn-main" onClick={toggle}><Icon name={playing ? 'pause' : 'play'} size={17} />{playing ? 'Pause' : 'Lecture'}</button>
      <button className="btn btn-icon" aria-label="Étape suivante" disabled={n >= of} onClick={() => move(ahead(trace, now, 'decisions'))}><Icon name="next" /></button>
      <span className="self-center px-1 text-[14px] text-soft">{n} sur {of}</span>
      <button className="btn btn-quiet ml-auto" onClick={() => simulate({ algorithm, graph: 'airport', start: 'T', at: now })}>Voir le code</button></>}>
      <GraphView graph={g} className={fill} edges={look.edges} vertices={look.vertices} groups={look.groups} />
    </Figure>
  )
}

/** Union-Find, shown with the parent and rank dictionaries of the recorded Kruskal run. */
export function UnionFigure() {
  const g = useGraph('pointers')
  const { trace } = useTrace('kruskal', g, 'A')
  const stops = useMemo(() => (trace?.steps ?? []).filter((s) => s.stack[0].vars.rank !== undefined && (s.key === 'start' || s.changed.has('0:parent') || (s.fn === 'find' && s.cond) || s.key === 'reject')), [trace])
  const [i, setI] = useState(0)
  const s: Step | undefined = stops[Math.min(i, stops.length - 1)]
  useEffect(() => setI(0), [trace])
  useKeys({ ArrowRight: () => setI(Math.min(i + 1, stops.length - 1)), ArrowLeft: () => setI(Math.max(i - 1, 0)) })
  if (!s) return <Figure>{null}</Figure>
  const main = s.stack[0].vars, top = s.stack[s.stack.length - 1].vars
  const marked = [top.i, top.a, top.b].filter((x): x is string => typeof x === 'string')
  const look = lookOf(g, s, 'kruskal').edges
  return (
    <Figure tall say={<><p className="min-h-[46px]">{s.key === 'start' ? 'Au départ, chaque sommet est sa propre racine.' : s.say}</p>
      <div className="mt-2 overflow-x-auto"><table className="text-center font-mono text-[14px]"><tbody>
        <tr><th className="pr-3 text-left font-normal text-soft">sommet</th>{entries(main.parent).map(([k]) => <th key={py(k)} className="w-9">{String(k)}</th>)}</tr>
        {(['parent', 'rank'] as const).map((n) => <tr key={n}><th className="pr-3 text-left font-normal text-soft">{n}</th>{entries(main[n]).map(([k, v]) => <td key={py(k)} className={`border border-line ${n === 'parent' && k === v ? 'text-cyan' : ''}`}>{String(v)}</td>)}</tr>)}
      </tbody></table></div></>}
      controls={<><button className="btn btn-icon" aria-label="Revenir au début" disabled={!i} onClick={() => setI(0)}><Icon name="restart" /></button><button className="btn btn-icon" aria-label="Étape précédente" disabled={!i} onClick={() => setI(i - 1)}><Icon name="prev" /></button><button className="btn btn-main" disabled={i >= stops.length - 1} onClick={() => setI(i + 1)}>Étape suivante</button><span className="self-center px-1 text-[14px] text-soft">{i + 1} sur {stops.length}</span><button className="btn btn-quiet ml-auto" onClick={() => simulate({ algorithm: 'kruskal', graph: 'pointers', detail: 'lines', at: s.index })}>Voir le code</button></>}>
      <div className="flex h-full flex-col p-3">
        <ul className="flex flex-wrap justify-center gap-1.5 text-[14px]" aria-label="Arêtes triées">
          {[...g.edges].sort((a, b) => a.w - b.w).map((e) => <li key={e.id}><EdgeChip u={e.u} v={e.v} w={e.w} state={look[e.id]?.state ?? 'idle'} /></li>)}
        </ul>
        <div className="min-h-0 flex-1 pt-3"><Forest graph={g} parent={main.parent} rank={main.rank} marked={marked} /></div>
      </div>
    </Figure>
  )
}

export function GrowthFigure() {
  const [v, setV] = useState(1000), [d, setD] = useState(3)
  const e = Math.min(Math.round(v * d), (v * (v - 1)) / 2), lg = Math.log2
  const rows = [
    { name: 'Prim, en parcourant toutes les arêtes', f: 'V · E', n: v * e }, { name: 'Prim avec un tableau', f: 'V²', n: v * v },
    { name: 'Prim avec une file de priorité', f: 'E · log V', n: e * lg(v) }, { name: 'Kruskal', f: 'E · log E', n: e * lg(Math.max(2, e)) },
  ]
  const top = Math.max(...rows.map((r) => r.n)), best = Math.min(...rows.map((r) => r.n))
  const big = (n: number, word: string) => `${num(+n.toFixed(1))} ${word}${n >= 2 ? 's' : ''}`
  const show = (n: number) => (n >= 1e9 ? big(n / 1e9, 'milliard') : n >= 1e6 ? big(n / 1e6, 'million') : num(Math.round(n)))
  return (
    <Figure say={<p className="text-soft">Ordres de grandeur, sans les facteurs constants. Ils montrent comment le travail augmente, pas combien de secondes dure un programme.</p>}>
      <div className="flex h-full flex-col justify-center gap-5 bg-panel px-5 py-5">
        <label className="grid grid-cols-[110px_minmax(0,1fr)_96px] items-center gap-3"><span className="text-soft">Sommets V</span><input id="grow-v" type="range" min={1} max={4} step={0.05} value={Math.log10(v)} onChange={(x) => setV(Math.round(10 ** Number(x.target.value)))} /><b className="text-right tabular-nums">{num(v)}</b></label>
        <label className="grid grid-cols-[110px_minmax(0,1fr)_96px] items-center gap-3"><span className="text-soft">Arêtes E</span><input id="grow-e" type="range" min={0.1} max={3.7} step={0.05} value={Math.log10(d)} onChange={(x) => setD(10 ** Number(x.target.value))} /><b className="text-right tabular-nums">{num(e)}</b></label>
        <ul className="space-y-3">{rows.map((r) => (
          <li key={r.name}><div className="flex items-baseline justify-between gap-3 text-[15px]"><span>{r.name} <span className="ml-1 text-soft">{r.f}</span></span><b className="tabular-nums">{show(r.n)}</b></div>
            <div className="mt-1 h-3"><div className="h-full rounded-r" style={{ width: `${Math.max(0.4, (r.n / top) * 100)}%`, background: r.n === best ? '#4fd08c' : '#35718f', transition: 'width .2s' }} /></div></li>))}</ul>
      </div>
    </Figure>
  )
}

export function LimitFigure() {
  const g = useGraph('airport')
  const [cut, setCut] = useState<string | null>('SF')
  const [spare, setSpare] = useState(false)
  const extra = ['OD', 'RM'], used = (e: Edge) => (MST.includes(e.id) || (spare && extra.includes(e.id))) && e.id !== cut
  const parts = components(g, used), e = g.edges.find((x) => x.id === cut)
  const total = sum(g, MST) + (spare ? sum(g, extra) : 0)
  return (
    <Figure say={<p>{cut && e ? <><b>{e.u}–{e.v} tombe en panne.</b> {parts.length > 1 ? `${listed(parts)} ne peuvent plus communiquer.` : 'Une autre chaîne relie encore toutes les installations.'}</> : spare ? 'Avec les deux câbles de secours, aucune panne isolée ne peut couper ce réseau.' : 'Cliquez sur un câble vert pour le mettre en panne.'} <span className="text-soft">Coût de ce réseau : {total}.</span></p>}
      controls={<><button className="btn" aria-pressed={spare} onClick={() => setSpare(!spare)}>Ajouter deux câbles de secours ({sum(g, extra)})</button><button className="btn btn-quiet" disabled={!cut} onClick={() => setCut(null)}>Réparer</button></>}>
      <GraphView graph={g} className={fill} groups={parts.length > 1 ? groupsOf(parts) : null} onEdge={(id) => (MST.includes(id) || (spare && extra.includes(id))) && setCut(cut === id ? null : id)}
        edges={paint(g, (x) => (x.id === cut ? 'rejected' : MST.includes(x.id) ? 'tree' : spare && extra.includes(x.id) ? 'mark' : 'idle'))} />
    </Figure>
  )
}
