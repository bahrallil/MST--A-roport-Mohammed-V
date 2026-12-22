import { useEffect, useMemo, useRef, useState } from 'react'
import { setLab, simulate, useApp } from '../app/store'
import { getTrace, hasServer } from '../engine/engine'
import type { Edge, Graph, Trace } from '../engine/types'
import { components, hasCycle, neighbours, nextId, randomGraph } from '../graph/analyze'
import { GraphView } from '../graph/GraphView'
import type { EdgeLook } from '../graph/look'
import { PRESET_ORDER, usePythonStatus } from '../simulator/Pickers'
import { Icon, type IconName } from '../ui/icons'
import { s } from '../ui/text'

type Tool = 'move' | 'vertex' | 'edge' | 'delete'
const TOOLS: { id: Tool; icon: IconName; name: string; hint: string }[] = [
  { id: 'move', icon: 'move', name: 'Sélectionner', hint: 'Faites glisser un sommet pour le déplacer. Sélectionnez un sommet ou un coût pour le modifier.' },
  { id: 'vertex', icon: 'plus', name: 'Ajouter un sommet', hint: 'Cliquez sur un endroit vide pour placer un sommet.' },
  { id: 'edge', icon: 'link', name: 'Ajouter une arête', hint: 'Cliquez sur deux sommets pour les relier.' },
  { id: 'delete', icon: 'trash', name: 'Supprimer', hint: 'Cliquez sur un sommet ou sur un coût pour le supprimer.' },
]
const MAX = 12

export default function LabPage() {
  const graph = useApp((s) => s.lab)
  const graphs = useApp((s) => s.graphs)
  const [tool, setTool] = useState<Tool>('move')
  const [picked, setPicked] = useState<string | null>(null)
  const [first, setFirst] = useState<string | null>(null)
  const [tab, setTab] = useState<'list' | 'matrix'>('list')
  const [fitKey, setFitKey] = useState(0)
  const [size, setSize] = useState(7)
  const [density, setDensity] = useState(0.6)
  const [live, setLive] = useState(false)
  const past = useRef<Graph[]>([]), future = useRef<Graph[]>([])

  const lastEdit = useRef({ what: '', at: 0 })
  /** `what` names a running edit, such as dragging the cost slider: it counts as one step for Undo. */
  const change = (next: Graph, refit = false, what = '') => {
    const now = Date.now(), same = what !== '' && what === lastEdit.current.what && now - lastEdit.current.at < 1200
    lastEdit.current = { what, at: now }
    if (!same) past.current = [...past.current.slice(-60), graph]
    future.current = []
    setLab(next)
    if (refit) { setFitKey((k) => k + 1); setPicked(null); setFirst(null) }
  }
  const step = (from: typeof past, to: typeof past) => {
    lastEdit.current = { what: '', at: 0 }
    const g = from.current.pop()
    if (!g) return
    to.current.push(graph)
    setLab(g); setPicked(null); setFirst(null)
  }
  const load = (g: Graph) => change({ vertices: g.vertices, edges: g.edges }, true)

  const remove = (id: string) => {
    change({ vertices: graph.vertices.filter((v) => v.id !== id), edges: graph.edges.filter((e) => e.id !== id && e.u !== id && e.v !== id) })
    setPicked(null); setFirst(null)
  }
  const connect = (u: string, v: string) => {
    const old = graph.edges.find((e) => (e.u === u && e.v === v) || (e.u === v && e.v === u))
    if (old) return setPicked(old.id)
    const e: Edge = { id: `${u}${v}`, u, v, w: 5 }
    change({ ...graph, edges: [...graph.edges, e] })
    setPicked(e.id)
  }
  const onVertex = (id: string) => {
    if (tool === 'delete') return remove(id)
    if (tool !== 'edge') return setPicked(id)
    if (!first || first === id) return setFirst(first === id ? null : id)
    connect(first, id); setFirst(null)
  }
  const onEdge = (id: string) => (tool === 'delete' ? remove(id) : setPicked(id))
  const onEmpty = (x: number, y: number) => {
    if (tool !== 'vertex') { setPicked(null); return setFirst(null) }
    if (graph.vertices.length >= MAX) return
    const id = nextId(graph)
    change({ ...graph, vertices: [...graph.vertices, { id, label: id, x: Math.round(x), y: Math.round(y) }] })
    setPicked(id)
  }

  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, select')) return
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) step(future, past); else step(past, future) }
      else if ((e.key === 'Delete' || e.key === 'Backspace') && picked) remove(picked)
      else if (e.key === 'Escape') { setPicked(null); setFirst(null); setTool('move') }
    }
    addEventListener('keydown', keys)
    return () => removeEventListener('keydown', keys)
  })

  const parts = useMemo(() => components(graph), [graph])
  const cyclic = useMemo(() => hasCycle(graph), [graph])
  const edge = graph.edges.find((e) => e.id === picked), vertex = graph.vertices.find((v) => v.id === picked)
  const { trace, before, problem, busy } = useLiveTree(graph, live, fitKey)
  const tree = live && trace ? Object.fromEntries(trace.result.tree.map((id) => [id, { state: 'tree' } as EdgeLook])) : undefined
  const status = usePythonStatus()

  return (
    <div className="flex h-full flex-col">
      {/* toolbar */}
      <div className="flex shrink-0 items-center gap-2 overflow-x-auto border-b border-line bg-panel px-3 py-2 wide:px-4">
        <div className="flex gap-1" role="group" aria-label="Outils">
          {TOOLS.map((t) => <button key={t.id} className="btn max-sm:w-[42px] max-sm:p-0" aria-pressed={tool === t.id} onClick={() => { setTool(t.id); setFirst(null) }} title={t.hint}><Icon name={t.icon} size={18} /><span className="max-sm:sr-only">{t.name}</span></button>)}
        </div>
        <span className="mx-1 h-6 w-px shrink-0 bg-line" />
        <button className="btn btn-icon" onClick={() => step(past, future)} disabled={!past.current.length} aria-label="Annuler" title="Annuler"><Icon name="undo" size={18} /></button>
        <button className="btn btn-icon" onClick={() => step(future, past)} disabled={!future.current.length} aria-label="Rétablir" title="Rétablir"><Icon name="redo" size={18} /></button>
        <span className="mx-1 h-6 w-px shrink-0 bg-line" />
        <button className="btn" onClick={() => load(graphs.airport)}><Icon name="plane" size={17} />Charger l’aéroport</button>
        <select className="field max-w-[190px]" value="" onChange={(e) => e.target.value && load(graphs[e.target.value])} aria-label="Charger un autre exemple">
          <option value="">Autres exemples</option>
          {PRESET_ORDER.filter((k) => k !== 'airport').map((k) => <option key={k} value={k}>{graphs[k].title}</option>)}
        </select>
        <button className="btn" onClick={() => change({ vertices: [], edges: [] }, true)} disabled={!graph.vertices.length}>Tout effacer</button>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(240px,1fr)_minmax(0,1fr)] side:grid-cols-[minmax(0,1fr)_330px] side:grid-rows-1 wide:grid-cols-[minmax(0,1fr)_380px] wide:grid-rows-1">
        <section className="stage-grid relative min-h-0" aria-label="Zone de dessin">
          <GraphView free graph={graph} movable={tool === 'move'} picked={first ?? picked} edges={tree} fitKey={fitKey} className={`h-full ${tool === 'vertex' ? 'cursor-crosshair' : ''}`} pad={[matchMedia('(max-width: 1199px)').matches ? 72 : 56, 24, 24]}
            onMove={(id, x, y) => change({ ...graph, vertices: graph.vertices.map((v) => (v.id === id ? { ...v, x: Math.round(x), y: Math.round(y) } : v)) })}
            onVertex={onVertex} onEdge={onEdge} onEmpty={onEmpty} />
          <p className="pointer-events-none absolute left-3 top-3 max-w-[85%] rounded-md border border-line bg-page/90 px-3 py-1.5 text-[14px] text-soft max-sm:right-3 max-sm:max-w-none max-sm:text-[13px]">
            {first ? `Cliquez maintenant sur le sommet à relier à ${first}.` : tool === 'vertex' && graph.vertices.length >= MAX ? `La limite est de ${MAX} sommets.` : TOOLS.find((t) => t.id === tool)!.hint}
          </p>
          {!graph.vertices.length && (
            <div className="pointer-events-none absolute inset-0 grid place-items-center p-6 text-center">
              <div className="pointer-events-auto"><p className="text-[17px]">La zone de dessin est vide.</p>
                <p className="mt-3 flex flex-wrap justify-center gap-2"><button className="btn btn-main" onClick={() => setTool('vertex')}><Icon name="plus" size={18} />Placer des sommets</button><button className="btn" onClick={() => load(graphs.airport)}>Charger l’aéroport</button></p></div>
            </div>
          )}
        </section>

        <aside className="min-h-0 overflow-auto border-line bg-panel max-wide:border-t side:border-l side:border-t-0 wide:border-l">
          {/* selection */}
          {(edge || vertex) && (
            <section className="border-b border-edge bg-raised px-4 py-3" aria-label="Sélection">
              {edge && (
                <>
                  <div className="flex items-center justify-between gap-2"><h2 className="text-[16px]">Arête {edge.u}–{edge.v}</h2><button className="btn btn-quiet" onClick={() => remove(edge.id)}><Icon name="trash" size={17} />Supprimer</button></div>
                  <label className="mt-1 flex items-center gap-3"><span className="text-soft">Coût</span>
                    <input id="edge-cost" type="range" min={1} max={30} value={Math.min(30, edge.w)} onChange={(e) => change({ ...graph, edges: graph.edges.map((x) => (x.id === edge.id ? { ...x, w: Number(e.target.value) } : x)) }, false, `cost ${edge.id}`)} aria-label="Coût" />
                    <input id="edge-cost-number" type="number" min={1} max={999} value={edge.w} className="field w-[76px] text-right" aria-label="Coût en chiffres"
                      onChange={(e) => { const w = Math.round(Number(e.target.value)); if (w >= 1 && w <= 999) change({ ...graph, edges: graph.edges.map((x) => (x.id === edge.id ? { ...x, w } : x)) }, false, `cost ${edge.id}`) }} />
                  </label>
                </>
              )}
              {vertex && (
                <>
                  <div className="flex items-center justify-between gap-2"><h2 className="text-[16px]">Sommet {vertex.id}</h2><button className="btn btn-quiet" onClick={() => remove(vertex.id)}><Icon name="trash" size={17} />Supprimer</button></div>
                  <label className="mt-1 flex items-center gap-3"><span className="text-soft">Nom</span>
                    <input id="vertex-name" className="field min-w-0 flex-1" value={vertex.label} maxLength={28} onChange={(e) => change({ ...graph, vertices: graph.vertices.map((v) => (v.id === vertex.id ? { ...v, label: e.target.value || v.id } : v)) }, false, `name ${vertex.id}`)} /></label>
                </>
              )}
            </section>
          )}

          {/* facts */}
          <section className="border-b border-line px-4 py-3" aria-label="Propriétés de ce graphe">
            <div className="flex gap-6 text-soft"><p><b className="text-[26px] leading-none text-ink">{graph.vertices.length}</b> sommet{s(graph.vertices.length)}</p><p><b className="text-[26px] leading-none text-ink">{graph.edges.length}</b> arête{s(graph.edges.length)}</p></div>
            <dl className="mt-3 grid grid-cols-[92px_44px_minmax(0,1fr)] gap-x-2 gap-y-1.5 text-[14px]">
              <Fact name="Connexe" yes={parts.length <= 1} why={!graph.vertices.length ? 'il n’y a encore rien à relier' : parts.length <= 1 ? 'une chaîne relie chaque paire de sommets' : `il a ${parts.length} composantes connexes, donc aucun arbre couvrant`} />
              <Fact name="Cycles" yes={cyclic} why={cyclic ? 'au moins une chaîne revient à son point de départ' : 'il y a au plus une chaîne entre deux sommets'} />
              <Fact name="Pondéré" yes why="chaque arête porte un coût" />
              <Fact name="Non orienté" yes why="un câble fonctionne dans les deux sens" />
            </dl>
          </section>

          {/* live result */}
          <section className="border-b border-line px-4 py-3" aria-label="Arbre couvrant de poids minimal">
            <label className="flex cursor-pointer items-center gap-2.5"><input type="checkbox" className="h-[18px] w-[18px] accent-[#4fd08c]" checked={live} onChange={(e) => setLive(e.target.checked)} /><span>Afficher l’arbre couvrant de poids minimal pendant que je modifie le graphe</span></label>
            {live && (
              <p className="mt-2 text-[14px] text-soft" aria-live="polite">
                {problem ?? (busy && status === 'loading' ? 'Démarrage de Python dans ce navigateur. La première fois, il télécharge environ 12 Mo.' : !trace ? 'Exécution de kruskal.py' : (
                  <>
                    <b className="text-[20px] text-tree">{trace.result.total}</b> est le coût total minimal{trace.result.spanning ? '' : ' d’une forêt couvrante, car le graphe n’est pas connexe'}. Calculé par kruskal.py.
                    {before && <span className="mt-1 block">{before}</span>}
                  </>
                ))}
              </p>
            )}
            <div className="mt-3 flex gap-2">
              <button className="btn btn-main" disabled={!graph.vertices.length} onClick={() => simulate({ algorithm: 'prim', graph: 'lab' })}><Icon name="play" size={15} />Lancer Prim</button>
              <button className="btn btn-main" disabled={!graph.vertices.length} onClick={() => simulate({ algorithm: 'kruskal', graph: 'lab' })}><Icon name="play" size={15} />Lancer Kruskal</button>
            </div>
            {!hasServer() && status === 'idle' && <p className="mt-2 text-[13px] text-dim">Pour les graphes que vous modifiez, Python s’exécute dans votre navigateur. Le premier lancement prend quelques secondes.</p>}
          </section>

          {/* representations */}
          <section className="border-b border-line px-4 py-3">
            <div className="seg w-full text-[14px] [&>button]:flex-1 [&>button]:px-2" role="group" aria-label="Représentation"><button aria-pressed={tab === 'list'} onClick={() => setTab('list')}>Liste d’adjacence</button><button aria-pressed={tab === 'matrix'} onClick={() => setTab('matrix')}>Matrice d’adjacence</button></div>
            {tab === 'list' ? (
              <ul className="mt-3 space-y-1 font-mono text-[14px]">
                {graph.vertices.map((v) => (
                  <li key={v.id} className={`flex gap-2 rounded px-1.5 py-0.5 ${picked === v.id ? 'bg-raised' : ''}`}>
                    <button className="w-6 text-left font-bold" onClick={() => setPicked(v.id)}>{v.id}</button>
                    <span className="flex flex-wrap gap-x-3 text-soft">{neighbours(graph, v.id).map((n) => <button key={n.id} className={`hover:text-ink ${picked === n.edge ? 'text-cyan' : ''}`} onClick={() => setPicked(n.edge)}>{n.id} {n.w}</button>)}{!neighbours(graph, v.id).length && <span className="text-dim">aucun voisin</span>}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="border-collapse text-center font-mono text-[14px]">
                  <thead><tr><th className="w-7" />{graph.vertices.map((v) => <th key={v.id} className="h-7 min-w-[34px] font-bold">{v.id}</th>)}</tr></thead>
                  <tbody>{graph.vertices.map((a) => (
                    <tr key={a.id}><th className="font-bold">{a.id}</th>{graph.vertices.map((b) => {
                      const e = graph.edges.find((x) => (x.u === a.id && x.v === b.id) || (x.u === b.id && x.v === a.id))
                      if (a.id === b.id) return <td key={b.id} className="border border-line bg-stage text-dim">–</td>
                      return <td key={b.id} className="border border-line p-0"><button className={`h-[30px] w-full min-w-[34px] ${e?.id === picked && e ? 'bg-[#1d4258] text-ink' : e ? 'text-ink hover:bg-raised' : 'text-[#4d6685] hover:bg-raised'}`} onClick={() => (e ? setPicked(e.id) : connect(a.id, b.id))} aria-label={e ? `${a.id}–${b.id}, coût ${e.w}` : `Relier ${a.id} et ${b.id}`}>{e ? e.w : 0}</button></td>
                    })}</tr>
                  ))}</tbody>
                </table>
                <p className="mt-2 text-[13px] text-dim">0 signifie qu’il n’y a pas d’arête. La matrice est symétrique, car le graphe n’est pas orienté. Cliquez sur un 0 pour ajouter l’arête.</p>
              </div>
            )}
          </section>

          {/* random */}
          <section className="px-4 py-3" aria-label="Graphe aléatoire">
            <h2 className="text-[16px]">Graphe aléatoire</h2>
            <label className="mt-2 grid grid-cols-[76px_minmax(0,1fr)_28px] items-center gap-3 text-[14px]"><span className="text-soft">Sommets</span><input id="random-size" type="range" min={3} max={MAX} value={size} onChange={(e) => setSize(Number(e.target.value))} /><b className="text-right">{size}</b></label>
            <label className="grid grid-cols-[76px_minmax(0,1fr)_28px] items-center gap-3 text-[14px]"><span className="text-soft">Arêtes</span><input id="random-density" type="range" min={0} max={1} step={0.1} value={density} onChange={(e) => setDensity(Number(e.target.value))} aria-valuetext={density === 0 ? 'un arbre' : density > 0.8 ? 'beaucoup' : 'quelques-unes'} /><b className="text-right">{density === 0 ? 'min' : density > 0.8 ? 'max' : ''}</b></label>
            <button className="btn mt-2" onClick={() => load(randomGraph(size, density, 20))}><Icon name="dice" size={18} />Générer</button>
          </section>
        </aside>
      </div>
    </div>
  )
}

function Fact({ name, yes, why }: { name: string; yes: boolean; why: string }) {
  return <><dt className="text-soft">{name}</dt><dd className="font-bold">{yes ? 'Oui' : 'Non'}</dd><dd className="text-soft">{why}</dd></>
}

/** Re-runs kruskal.py shortly after every edit and says what changed. */
function useLiveTree(graph: Graph, on: boolean, drawing: number) {
  const [state, set] = useState<{ trace: Trace | null; before: string | null; problem: string | null; busy: boolean }>({ trace: null, before: null, problem: null, busy: false })
  const last = useRef<{ graph: Graph; trace: Trace } | null>(null)
  // another graph was loaded: its edges may have the same names, so forget the old tree at once
  useEffect(() => { last.current = null; set({ trace: null, before: null, problem: null, busy: false }) }, [drawing])
  const costs = JSON.stringify([graph.vertices.map((v) => v.id), graph.edges.map((e) => [e.id, e.w])])
  useEffect(() => {
    if (!on || !graph.vertices.length) return
    let current = true
    set((s) => ({ ...s, busy: true }))
    const id = setTimeout(() => {
      getTrace('kruskal', graph, '').then((trace) => {
        if (!current) return
        const old = last.current
        let before: string | null = null
        const names = (g: Graph) => g.vertices.map((v) => v.id).sort().join()
        if (old && names(old.graph) === names(graph)) {
          const name = (id: string, g: Graph) => { const e = g.edges.find((x) => x.id === id); return e ? `${e.u}–${e.v}` : id }
          const out = old.trace.result.tree.filter((e) => !trace.result.tree.includes(e)).map((e) => name(e, old.graph)), into = trace.result.tree.filter((e) => !old.trace.result.tree.includes(e)).map((e) => name(e, graph))
          const was = `Le total était de ${old.trace.result.total}.`
          if (into.length && out.length) before = `${into.join(', ')} remplace${into.length > 1 ? 'nt' : ''} ${out.join(', ')}. ${was}`
          else if (into.length) before = `${into.join(', ')} entre${into.length > 1 ? 'nt' : ''} dans l’arbre. ${was}`
          else if (out.length) before = `${out.join(', ')} ${out.length > 1 ? 'sortent' : 'sort'} de l’arbre. ${was}`
          else if (old.trace.result.total !== trace.result.total) before = `Les arêtes sont les mêmes qu’avant. ${was}`
          else before = 'Cette modification ne change pas l’arbre.'
        }
        last.current = { graph, trace }
        set({ trace, before, problem: null, busy: false })
      }, (e: Error) => current && set({ trace: null, before: null, problem: e.message, busy: false }))
    }, 180)
    return () => { current = false; clearTimeout(id) }
  }, [costs, on, drawing])
  return state
}
