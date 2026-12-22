import { useMemo, type ReactNode } from 'react'
import { SPEEDS, useKeys, usePlayback, useTrace } from '../app/player'
import { setCompare, simulate, useApp, useGraph } from '../app/store'
import type { AlgorithmId, Graph, Trace } from '../engine/types'
import { GraphView } from '../graph/GraphView'
import { lookOf } from '../graph/look'
import { GraphPicker } from '../simulator/Pickers'
import { Narration } from '../simulator/Transport'
import { NAMES, SERIES } from '../ui/chart'
import { Icon } from '../ui/icons'
import { count, num } from '../ui/text'
import { ScalingChart } from './ScalingChart'

const label = (g: Graph, id: string) => { const e = g.edges.find((x) => x.id === id); return e ? `${e.u}–${e.v}` : id }
const start = (g: Graph) => g.vertices[0]?.id ?? ''

function Side({ side, graph, trace, at, error }: { side: { algorithm: AlgorithmId; graph: string }; graph: Graph; trace: Trace | null; at: number; error: string | null }) {
  const step = trace ? trace.steps[trace.keys[Math.min(at, trace.keys.length - 1)]] : undefined
  const look = useMemo(() => lookOf(graph, step, side.algorithm), [graph, step, side.algorithm])
  return (
    <section className="flex min-h-0 min-w-0 flex-col" aria-label={NAMES[side.algorithm]}>
      <div className="stage-grid relative min-h-[270px] flex-1">
        <GraphView graph={graph} edges={look.edges} vertices={look.vertices} groups={look.groups} fitKey={side.graph} className="h-full" pad={[16, 12, 12]} />
        {error && <p className="absolute inset-x-6 top-1/3 rounded-md border border-reject bg-page p-4 text-center">{error}</p>}
      </div>
      <div className="min-h-[92px] border-t border-line bg-panel px-3 py-2.5 wide:px-4"><Narration step={step} compact /></div>
    </section>
  )
}

export default function ComparePage() {
  const c = useApp((s) => s.compare)
  const algorithms = useApp((s) => s.algorithms)
  const graphL = useGraph(c.left.graph), graphR = useGraph(c.right.graph)
  const L = useTrace(c.left.algorithm, graphL, start(graphL)), R = useTrace(c.right.algorithm, graphR, start(graphR))
  const length = Math.max(L.trace?.keys.length ?? 1, R.trace?.keys.length ?? 1)
  const at = Math.min(c.at, length - 1), ready = !!L.trace && !!R.trace
  const same = c.left.graph === c.right.graph, standIn = algorithms.prim.standIn && algorithms.kruskal.standIn

  usePlayback(c.playing && ready, 2200 / c.speed, at, () => setCompare({ at: at + 1, playing: at + 1 < length - 1 }))
  const toggle = () => setCompare(at >= length - 1 ? { at: 0, playing: true } : { playing: !c.playing })
  useKeys({ ArrowRight: () => setCompare({ at: Math.min(at + 1, length - 1), playing: false }), ArrowLeft: () => setCompare({ at: Math.max(at - 1, 0), playing: false }), ' ': toggle })

  const swap = (side: 'left' | 'right', patch: Partial<typeof c.left>) => setCompare({ [side]: { ...c[side], ...patch }, at: 0, playing: false })
  const both = (graph: string) => setCompare({ left: { ...c.left, graph }, right: { ...c.right, graph }, at: 0, playing: false })

  return (
    <div className="h-full overflow-auto">
      <div className="flex min-h-full flex-col wide:h-full wide:min-h-[560px]">
        <div className="grid shrink-0 grid-cols-1 border-b border-line bg-panel sm:grid-cols-2">
          {(['left', 'right'] as const).map((s) => (
            <div key={s} className={`flex items-center gap-2 px-3 py-2 wide:px-4 ${s === 'right' ? 'border-line max-sm:border-t sm:border-l' : ''}`}>
              <span className="h-7 w-1.5 rounded" style={{ background: SERIES[c[s].algorithm] }} />
              <div className="seg" role="group" aria-label={`Algorithme ${s === 'left' ? 'à gauche' : 'à droite'}`}>{(['prim', 'kruskal'] as const).map((a) => <button key={a} aria-pressed={c[s].algorithm === a} onClick={() => swap(s, { algorithm: a })}>{NAMES[a]}</button>)}</div>
              <GraphPicker className="min-w-0" label={`Graphe ${s === 'left' ? 'à gauche' : 'à droite'}`} value={c[s].graph} onChange={(g) => swap(s, { graph: g })} />
            </div>
          ))}
        </div>
        <div className="grid min-h-0 flex-1 grid-cols-1 sm:grid-cols-2 [&>section+section]:border-line max-sm:[&>section+section]:border-t sm:[&>section+section]:border-l">
          <Side side={c.left} graph={graphL} trace={L.trace} at={at} error={L.error} />
          <Side side={c.right} graph={graphR} trace={R.trace} at={at} error={R.error} />
        </div>
        <div className="sticky bottom-0 z-10 flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-t border-edge bg-panel px-3 py-2.5 wide:px-4">
          <div className="flex gap-1.5">
            <button className="btn btn-icon" onClick={() => setCompare({ at: 0, playing: false })} disabled={at === 0} aria-label="Revenir au début"><Icon name="restart" /></button>
            <button className="btn btn-icon" onClick={() => setCompare({ at: at - 1, playing: false })} disabled={at === 0} aria-label="Étape précédente"><Icon name="prev" /></button>
            <button className="btn btn-main sm:min-w-[112px]" aria-label={c.playing ? 'Pause' : 'Lecture'} disabled={!ready} onClick={toggle}><Icon name={c.playing ? 'pause' : 'play'} size={18} /><span className="max-sm:hidden">{c.playing ? 'Pause' : 'Lecture'}</span></button>
            <button className="btn btn-icon" onClick={() => setCompare({ at: at + 1, playing: false })} disabled={at >= length - 1} aria-label="Étape suivante"><Icon name="next" /></button>
          </div>
          <span className="text-[14px] text-soft">Décision <b className="text-ink tabular-nums">{at + 1}</b> sur {length}</span>
          <input type="range" className="min-w-[160px] flex-1" min={0} max={length - 1} value={at} onChange={(e) => setCompare({ at: Number(e.target.value), playing: false })} aria-label="Position dans les deux exécutions" />
          <select className="field" aria-label="Vitesse de l’animation" value={c.speed} onChange={(e) => setCompare({ speed: Number(e.target.value) })}>{SPEEDS.slice(0, 4).map((s) => <option key={s} value={s}>Vitesse ×{num(s)}</option>)}</select>
        </div>
      </div>

      {L.trace && R.trace && (
        <div className="mx-auto max-w-[1180px] space-y-12 px-4 py-10 wide:px-8">
          <Verdict left={L.trace} right={R.trace} graphL={graphL} graphR={graphR} same={same} onTies={() => { both('ties'); document.querySelector('main .overflow-auto')?.scrollTo({ top: 0, behavior: 'smooth' }) }} />
          <Table left={L.trace} right={R.trace} graphL={graphL} graphR={graphR} standIn={standIn} />
          <section className="grid gap-x-12 gap-y-6 wide:grid-cols-[minmax(0,1fr)_340px]">
            <div><h2 className="text-[24px]">Comment le travail augmente avec la taille du réseau</h2><div className="mt-4"><ScalingChart /></div></div>
            <div className="prose-tight self-center text-[#cbd8e7]">
              {standIn ? <>
                <p>La version de Prim utilisée ici parcourt, à chaque tour, tous les câbles des installations déjà reliées. C’est facile à suivre, mais le travail augmente comme V · E.</p>
                <p>Kruskal trie les arêtes une seule fois, puis n’a besoin que de deux recherches par arête. Sa courbe reste donc beaucoup plus basse.</p>
              </> : <p>Les deux courbes ont été mesurées pendant l’exécution de prim.py et de kruskal.py. Leur pente dépend des structures de données de ces fichiers.</p>}
              <p>Cela vaut pour ces deux fichiers, pas pour les algorithmes en général. Avec une file de priorité, Prim s’exécute aussi en O(E log V). Sur un graphe dense, où presque toutes les paires sont reliées, Prim avec un tableau prend O(V²), ce qui est mieux que de trier toutes les arêtes.</p>
            </div>
          </section>
          <section className="grid gap-8 sm:grid-cols-2">
            <div className="border-t-2 pt-4" style={{ borderColor: SERIES.prim }}><h2 className="text-[20px]">Choisir Prim quand</h2><ul className="mt-2 list-disc space-y-1.5 pl-5 text-[#cbd8e7]"><li>la plupart des paires de sommets sont reliées, donc E est proche de V²</li><li>le graphe est enregistré sous forme de listes ou de matrice d’adjacence</li><li>le réseau doit s’étendre à partir d’un seul endroit et être utilisable à chaque étape</li></ul></div>
            <div className="border-t-2 pt-4" style={{ borderColor: SERIES.kruskal }}><h2 className="text-[20px]">Choisir Kruskal quand</h2><ul className="mt-2 list-disc space-y-1.5 pl-5 text-[#cbd8e7]"><li>il y a peu d’arêtes par sommet</li><li>les arêtes sont données dans une seule liste, ou déjà triées</li><li>le graphe n’est peut-être pas connexe : Kruskal renvoie alors un arbre de poids minimal pour chaque composante</li></ul></div>
          </section>
        </div>
      )}
    </div>
  )
}

function Verdict({ left, right, graphL, graphR, same, onTies }: { left: Trace; right: Trace; graphL: Graph; graphR: Graph; same: boolean; onTies: () => void }) {
  const a = new Set(left.result.tree), only = { l: left.result.tree.filter((e) => !right.result.tree.includes(e)), r: right.result.tree.filter((e) => !a.has(e)) }
  const ways = left.algorithm !== right.algorithm, sameOrder = left.result.tree.join() === right.result.tree.join()
  let title: string, text: ReactNode
  if (!same) {
    title = `Coût total : ${left.result.total} à gauche, ${right.result.total} à droite`
    text = 'Vous comparez deux graphes différents. Choisissez le même graphe des deux côtés pour comparer les algorithmes.'
  } else if (!left.result.spanning || !right.result.spanning) {
    title = 'Ce graphe n’a pas d’arbre couvrant'
    text = <>Il n’est pas connexe. Prim reste dans la composante de son sommet de départ{ways && <> et renvoie {count((left.algorithm === 'prim' ? left : right).result.tree.length, 'arête')}</>}. Kruskal renvoie un arbre de poids minimal pour chaque composante : c’est une forêt couvrante de poids minimal.</>
  } else if (!only.l.length) {
    title = `${ways ? 'Les deux algorithmes trouvent' : 'Les deux exécutions donnent'} le même arbre, de coût total ${left.result.total}`
    text = <>{!ways ? 'C’est le même algorithme des deux côtés, donc les arêtes arrivent aussi dans le même ordre.' : sameOrder ? `Sur ce graphe, ils ajoutent les mêmes ${left.result.tree.length} arêtes, et même dans le même ordre.` : `Ils ajoutent les arêtes dans un ordre différent, mais aboutissent aux mêmes ${left.result.tree.length} arêtes.`} Quand tous les coûts sont différents, il n’existe qu’un seul arbre couvrant de poids minimal, donc tout algorithme correct le trouve. {ways && <button className="text-cyan underline underline-offset-[3px]" onClick={onTies}>Essayez un graphe avec des coûts égaux</button>}{ways && ' pour voir deux arbres optimaux différents.'}</>
  } else {
    title = `Deux arbres différents, le même coût total de ${left.result.total}`
    text = <>Seulement à gauche : {only.l.map((e) => label(graphL, e)).join(', ')}. Seulement à droite : {only.r.map((e) => label(graphR, e)).join(', ')}. Les deux réponses sont correctes. Quand plusieurs arêtes ont le même coût, un graphe peut avoir plusieurs arbres couvrants de poids minimal. L’ordre dans lequel un algorithme rencontre les arêtes de même coût décide de celui qu’il renvoie.</>
  }
  return <section><h2 className="text-[26px] wide:text-[30px]">{title}</h2><p className="mt-3 max-w-[72ch] text-[16px] text-[#cbd8e7]">{text}</p></section>
}

function Table({ left, right, graphL, graphR, standIn }: { left: Trace; right: Trace; graphL: Graph; graphR: Graph; standIn: boolean }) {
  const T = { prim: {
    strategy: 'Fait grandir un seul arbre. Chaque tour ajoute l’arête la moins chère qui en sort.', structures: 'Une liste des sommets reliés et les listes d’adjacence du graphe.',
    time: <>O(E log V) avec une file de priorité, O(V²) avec un tableau.{standIn && ' Ce fichier parcourt toutes les arêtes à chaque tour : O(V · E).'}</>, space: 'O(V) en plus du graphe',
  }, kruskal: {
    strategy: 'Réunit plusieurs petits arbres. Prend les arêtes de la moins chère à la plus chère et saute celles qui créeraient un cycle.', structures: 'Les arêtes triées, et Union-Find avec parent et rank.',
    time: 'O(E log E) pour le tri, ce qui revient à O(E log V). Union-Find n’ajoute presque rien.', space: 'O(V) pour Union-Find, O(E) pour la liste triée',
  } }
  const order = (t: Trace, g: Graph) => <span className="flex flex-wrap gap-1">{t.result.tree.map((id, i) => <span key={id} className="rounded border border-line bg-stage px-1.5 text-[13px] leading-6"><span className="text-dim">{i + 1}.</span> <b>{label(g, id)}</b> {g.edges.find((e) => e.id === id)?.w}</span>)}</span>
  const seen = (t: Trace) => (t.algorithm === 'prim' ? `${num(t.counts.edges)}, car les mêmes arêtes sont parcourues à nouveau à chaque tour` : `${num(t.counts.edges)}, chaque arête au plus une fois`)
  const compared = (t: Trace) => (t.counts.comparisons === null ? 'non compté' : `${num(t.counts.comparisons)}${t.algorithm === 'kruskal' ? ', toutes à l’intérieur de sorted()' : ''}`)
  const rows: [string, ReactNode, ReactNode][] = [
    ['Stratégie', T[left.algorithm].strategy, T[right.algorithm].strategy],
    ['Arêtes dans l’ordre de sélection', order(left, graphL), order(right, graphR)],
    ['Coût total', <b className="text-[18px]">{left.result.total}</b>, <b className="text-[18px]">{right.result.total}</b>],
    ['Arêtes examinées', seen(left), seen(right)],
    ['Comparaisons de deux coûts', compared(left), compared(right)],
    ['Lignes Python exécutées', num(left.counts.lines), num(right.counts.lines)],
    ['Structures de données', T[left.algorithm].structures, T[right.algorithm].structures],
    ['Temps', T[left.algorithm].time, T[right.algorithm].time],
    ['Mémoire supplémentaire', T[left.algorithm].space, T[right.algorithm].space],
  ]
  return (
    <section>
      <h2 className="text-[24px]">Côte à côte</h2>
      <table className="mt-4 w-full table-fixed text-left align-top text-[15px] max-sm:block max-sm:[&_tbody]:block max-sm:[&_thead]:block max-sm:[&_tr]:grid max-sm:[&_tr]:grid-cols-2 max-sm:[&_tr]:gap-x-4">
        <thead><tr><th className="w-[19%] max-sm:hidden" />{[left, right].map((t, i) => <th key={i} className="pb-2 pr-4 text-[17px]"><span className="mr-2 inline-block h-4 w-1.5 rounded-sm align-[-2px]" style={{ background: SERIES[t.algorithm] }} />{NAMES[t.algorithm]} <button className="text-[14px] font-normal text-cyan underline underline-offset-[3px] sm:ml-2" onClick={() => simulate({ algorithm: t.algorithm, graph: useApp.getState().compare[i ? 'right' : 'left'].graph })}>voir le code s’exécuter</button></th>)}</tr></thead>
        <tbody>{rows.map(([name, a, b]) => <tr key={name} className="border-t border-line align-top"><th className="py-2.5 pr-4 font-normal text-soft max-sm:col-span-2 max-sm:pb-0">{name}</th><td className="py-2.5 sm:pr-5">{a}</td><td className="py-2.5 sm:pr-2">{b}</td></tr>)}</tbody>
      </table>
    </section>
  )
}
