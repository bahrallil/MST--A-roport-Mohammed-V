import { useMemo, useState, type ReactNode } from 'react'
import { create } from 'zustand'
import { useTrace } from '../app/player'
import { go, simulate, useApp } from '../app/store'
import type { AlgorithmId, Edge, Graph, Trace } from '../engine/types'
import { randomGraph } from '../graph/analyze'
import { GraphView } from '../graph/GraphView'
import type { EdgeLook, VertexState } from '../graph/look'
import { NAMES } from '../ui/chart'
import { Icon } from '../ui/icons'
import { count } from '../ui/text'
import { QUESTIONS } from './questions'

interface Reply { right: boolean; title: string; text: string }
interface Game { mode: 'predict' | 'quiz'; algorithm: AlgorithmId; graph: string; random: Graph | null; done: number; missed: boolean[]; reply: Reply | null; hint: boolean; question: number; answers: (number | null)[] }
const fresh = { done: 0, missed: [], reply: null, hint: false }
/** Kept outside the page, so a game survives a visit to a lesson. */
const useGame = create<Game>()(() => ({ mode: 'predict', algorithm: 'prim', graph: 'airport', random: null, ...fresh, question: 0, answers: QUESTIONS.map(() => null) }))
const set = useGame.setState
const PLAYABLE = ['airport', 'warmup', 'ties', 'dense']

export default function ChallengePage() {
  const mode = useGame((s) => s.mode)
  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 flex-wrap items-center gap-x-5 gap-y-2 border-b border-line bg-panel px-3 py-2 wide:px-4">
        <div className="seg" role="group" aria-label="Type de défi">
          <button aria-pressed={mode === 'predict'} onClick={() => set({ mode: 'predict' })}>Prévoir l’arête suivante</button>
          <button aria-pressed={mode === 'quiz'} onClick={() => set({ mode: 'quiz' })}>Quiz</button>
        </div>
        {mode === 'predict' && <Setup />}
      </div>
      {mode === 'predict' ? <Predict /> : <Quiz />}
    </div>
  )
}

function Setup() {
  const { algorithm, graph } = useGame(), graphs = useApp((s) => s.graphs)
  const choose = (key: string) => set({ graph: key, random: key === 'random' ? randomGraph(7, 0.6, 15) : null, ...fresh })
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="seg" role="group" aria-label="Algorithme">{(['prim', 'kruskal'] as const).map((a) => <button key={a} aria-pressed={algorithm === a} onClick={() => set({ algorithm: a, ...fresh })}>{NAMES[a]}</button>)}</div>
      <select className="field max-w-[210px]" aria-label="Graphe" value={graph} onChange={(e) => choose(e.target.value)}>
        {PLAYABLE.map((k) => <option key={k} value={k}>{graphs[k].title}</option>)}
        <option value="random">Graphe aléatoire</option>
      </select>
      {graph === 'random' && <button className="btn" onClick={() => choose('random')}><Icon name="dice" size={18} />Nouveau graphe</button>}
    </div>
  )
}

/** What the recorded run had decided before it took edge number `n`, and the step that takes it. */
function moment(trace: Trace, n: number) {
  const begin = trace.steps.find((s) => s.state.tree.length === n) ?? trace.steps[trace.steps.length - 1]
  const taken = trace.steps.find((s) => s.state.tree.length > n) ?? null
  // groups as they were when the program first looked at that edge, so before it merges them
  const meets = taken && trace.steps.find((s) => s.index >= begin.index && s.state.look === trace.result.tree[n])
  return { begin, taken, groups: (meets ?? trace.steps[trace.steps.length - 1]).state.groups }
}

function Predict() {
  const game = useGame(), preset = useApp((s) => s.graphs[game.graph])
  const graph = game.random ?? preset, first = graph.vertices[0].id
  const { trace, error } = useTrace(game.algorithm, graph, first)
  const [shake, setShake] = useState<string | null>(null)
  const prim = game.algorithm === 'prim', goal = graph.vertices.length - 1
  const now = useMemo(() => (trace ? moment(trace, Math.min(game.done, trace.result.tree.length)) : null), [trace, game.done])
  const over = !!trace && game.done >= trace.result.tree.length
  const next = trace && !over ? graph.edges.find((e) => e.id === trace.result.tree[game.done])! : null
  const name = (id: string) => { const { label } = graph.vertices.find((v) => v.id === id)!; return label === id ? `le sommet ${id}` : `le sommet ${id} (${label})` }
  const pair = (e: Edge) => `${e.u}–${e.v}`

  const tree = now?.begin.state.tree ?? []
  const ends = new Set(graph.edges.filter((e) => tree.includes(e.id)).flatMap((e) => [e.u, e.v]))
  const visited = graph.vertices.map((v) => v.id).filter((id) => id === first || ends.has(id))
  const groups = !prim && now?.groups ? Object.fromEntries(graph.vertices.map((v, i) => [v.id, now.groups![i]])) : null
  const gone = prim ? [] : now?.begin.state.rejected ?? []
  const candidates = now ? graph.edges.filter((e) => visited.includes(e.u) !== visited.includes(e.v)).map((e) => e.id) : []

  const edges: Record<string, EdgeLook> = Object.fromEntries(graph.edges.map((e) => [e.id, {
    state: tree.includes(e.id) ? 'tree' : gone.includes(e.id) ? 'rejected' : shake === e.id ? 'look' : prim && game.hint && candidates.includes(e.id) ? 'frontier' : 'idle',
  }]))
  const vertices: Record<string, VertexState> = Object.fromEntries(graph.vertices.map((v) => [v.id, prim && visited.includes(v.id) ? 'tree' : 'idle']))

  const answer = (id: string) => {
    if (!trace || !now || !next) return
    const e = graph.edges.find((x) => x.id === id)!
    const inside = prim ? visited.includes(e.u) && visited.includes(e.v) : groups?.[e.u] === groups?.[e.v]
    const open = prim ? candidates.includes(id) : !inside
    const same = id === next.id, tie = !same && open && !tree.includes(id) && !gone.includes(id) && e.w === next.w
    if (same || tie) {
      const skipped = prim ? [] : now.taken!.state.rejected.filter((r) => !gone.includes(r)).map((r) => graph.edges.find((x) => x.id === r)!)
      const why = prim ? `${pair(next)} coûte ${next.w}, et aucune autre arête qui sort de l’arbre n’est moins chère. Elle relie ${name(visited.includes(next.u) ? next.v : next.u)}.`
        : `${skipped.length ? `Kruskal a d’abord rejeté ${skipped.map((x) => `${pair(x)} (${x.w})`).join(' et ')}, car ${skipped.length > 1 ? 'elles créeraient' : 'elle créerait'} un cycle. ` : ''}${pair(next)} coûte ${next.w}, et il ne reste aucune arête moins chère entre deux composantes.`
      set({ done: game.done + 1, hint: false, missed: [...game.missed.slice(0, game.done), game.missed[game.done] ?? false],
        reply: { right: true, title: same ? 'Exact' : 'Ce choix est correct aussi', text: same ? why : `${pair(e)} coûte aussi ${e.w} et donnerait un arbre de même coût total. Ce programme prend ${pair(next)}, car il rencontre cette arête en premier.` } })
      setShake(null)
      return
    }
    const text = tree.includes(id) ? `${pair(e)} est déjà dans l’arbre.`
      : gone.includes(id) ? `${pair(e)} a déjà été rejetée, car elle créerait un cycle.`
      : prim ? (inside ? `Les sommets ${e.u} et ${e.v} sont déjà tous les deux dans l’arbre, donc ${pair(e)} créerait un cycle.`
        : !open ? `Prim ne peut pas encore atteindre ${pair(e)}. Ni ${e.u} ni ${e.v} n’est dans l’arbre.`
        : `${pair(e)} est candidate, mais elle coûte ${e.w}. Une arête moins chère sort de l’arbre.`)
      : inside ? `Les sommets ${e.u} et ${e.v} sont dans la même composante, donc ${pair(e)} créerait un cycle. Kruskal va la rejeter.`
        : `${pair(e)} coûte ${e.w}. Une arête moins chère entre deux composantes passe avant.`
    const missed = [...game.missed]
    missed[game.done] = true
    setShake(id)
    set({ missed, reply: { right: false, title: 'Pas celle-ci', text } })
  }

  const good = Array.from({ length: game.done }, (_, i) => !game.missed[i]).filter(Boolean).length
  return (
    <div className="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)_auto] side:grid-cols-[minmax(0,1fr)_320px] side:grid-rows-1 wide:grid-cols-[minmax(0,1fr)_380px] wide:grid-rows-1">
      <div className="stage-grid relative min-h-0">
        <div className="absolute inset-0"><GraphView free graph={graph} edges={edges} vertices={vertices} groups={groups} fitKey={game.random ? graph.edges.map((e) => e.id + e.w).join() : game.graph} className="h-full" onEdge={answer} pad={[20, 20, 20]} /></div>
        {error && <p className="absolute inset-x-6 top-1/3 rounded-md border border-reject bg-page p-4 text-center">{error}</p>}
      </div>
      <aside className="flex flex-col gap-4 overflow-auto border-line bg-panel p-4 max-wide:max-h-[46vh] max-wide:border-t side:max-h-none side:border-l side:border-t-0 wide:border-l wide:p-5">
        <div aria-live="polite" className="space-y-4">
          <h1 className="text-[20px] wide:text-[23px]">{over ? `Terminé, avec un coût total de ${trace!.result.total}` : prim ? 'Quelle arête Prim ajoute-t-il ensuite ?' : 'Quelle arête Kruskal retient-il ensuite ?'}</h1>
          <p className="text-soft">{over ? `Vous avez trouvé ${count(good, 'arête')} sur ${goal} du premier coup.`
            : prim ? <>Les sommets verts sont dans l’arbre : {visited.join(', ')}. Cliquez sur une arête du graphe.</>
              : <>Les sommets d’une même composante ont la même couleur. Cliquez sur une arête du graphe.</>}</p>
          {game.reply && (
            <div className={`rounded-md border-l-4 bg-stage px-4 py-3 ${game.reply.right ? 'border-tree' : 'border-reject'}`}>
              <p className="flex items-center gap-2 font-bold"><Icon name={game.reply.right ? 'check' : 'cross'} size={18} strokeWidth={3} className={game.reply.right ? 'text-tree' : 'text-reject'} />{game.reply.title}</p>
              <p className="mt-1 text-[#cbd8e7]">{game.reply.text}</p>
            </div>
          )}
          {game.hint && !over && <p className="text-[14px] text-look">{prim ? 'Les arêtes jaunes sortent de l’arbre. Prenez la moins chère.' : 'Parcourez les coûts du plus petit au plus grand et sautez chaque arête dont les extrémités ont la même couleur.'}</p>}
        </div>
        <div className="mt-auto space-y-3">
          <Marks total={goal} results={Array.from({ length: game.done }, (_, i) => !game.missed[i])} />
          <div className="flex flex-wrap gap-2">
            {!over && <button className="btn" disabled={game.hint} onClick={() => set({ hint: true })}>Donner un indice</button>}
            {over && <button className="btn btn-main" onClick={() => set({ algorithm: prim ? 'kruskal' : 'prim', ...fresh })}>Maintenant avec {prim ? 'Kruskal' : 'Prim'}</button>}
            {over && !game.random && <button className="btn" onClick={() => simulate({ algorithm: game.algorithm, graph: game.graph, start: first })}>Voir le code s’exécuter</button>}
            <button className="btn btn-quiet" disabled={!game.done && !game.reply} onClick={() => { set(fresh); setShake(null) }}>Recommencer</button>
          </div>
        </div>
      </aside>
    </div>
  )
}

/** One mark per question: solved at once, solved later, still open. */
function Marks({ total, results, onPick, at }: { total: number; results: (boolean | null)[]; onPick?: (i: number) => void; at?: number }) {
  const mark = (r: boolean | null | undefined): ReactNode => (r === true ? <Icon name="check" size={14} strokeWidth={3.4} /> : r === false ? <Icon name="cross" size={14} strokeWidth={3.4} /> : null)
  const tone = (r: boolean | null | undefined) => (r === true ? 'border-tree bg-tree text-[#04210f]' : r === false ? 'border-reject bg-[#c53a48] text-white' : 'border-edge text-soft')
  return (
    <ol className="flex flex-wrap gap-1.5">
      {Array.from({ length: total }, (_, i) => {
        const box = `grid h-7 w-7 place-items-center rounded border text-[13px] font-bold ${tone(results[i])} ${at === i ? 'outline outline-2 outline-offset-2 outline-cyan' : ''}`
        const word = results[i] === true ? 'réussie' : results[i] === false ? 'manquée' : 'à faire'
        return <li key={i}>{onPick ? <button className={box} onClick={() => onPick(i)} aria-label={`Question ${i + 1}, ${word}`}>{mark(results[i]) ?? i + 1}</button> : <span className={box} aria-label={`Arête ${i + 1}, ${word}`}>{mark(results[i]) ?? i + 1}</span>}</li>
      })}
    </ol>
  )
}

function Quiz() {
  const { question: i, answers } = useGame()
  const results = answers.map((a, k) => (a === null ? null : a === QUESTIONS[k].right)), open = results.filter((r) => r === null).length
  const q = QUESTIONS[i], mine = answers[i], answered = mine !== null
  const goNext = () => { const later = [...results.keys()].find((k) => k > i && results[k] === null) ?? results.indexOf(null); set({ question: later < 0 ? i : later }) }
  return (
    <div className="min-h-0 flex-1 overflow-auto">
      <div className="mx-auto max-w-[760px] px-4 py-8 wide:py-12">
        <Marks total={QUESTIONS.length} results={results} at={i} onPick={(k) => set({ question: k })} />
        <h1 className="mt-7 text-[23px] wide:text-[27px]">{q.ask}</h1>
        <div className="mt-6 grid gap-2.5" role="group" aria-label="Réponses">
          {q.options.map((o, k) => {
            const right = k === q.right, look = !answered ? 'border-edge bg-panel hover:border-cyan hover:bg-raised' : right ? 'border-tree bg-[#10402b]' : k === mine ? 'border-reject bg-[#431c27]' : 'border-line text-dim'
            return (
              <button key={o} disabled={answered} onClick={() => set({ answers: answers.map((a, n) => (n === i ? k : a)) })} className={`flex min-h-[52px] items-center justify-between gap-4 rounded-md border px-4 py-2.5 text-left text-[17px] ${look}`}>
                {o}{answered && right && <Icon name="check" strokeWidth={3} className="shrink-0 text-tree" />}{answered && k === mine && !right && <Icon name="cross" strokeWidth={3} className="shrink-0 text-reject" />}
              </button>
            )
          })}
        </div>
        {answered && (
          <div className="mt-6" aria-live="polite">
            <p className="text-[17px]"><b>{mine === q.right ? 'Exact. ' : 'Pas tout à fait. '}</b>{q.because}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              {open > 0 && <button className="btn btn-main" onClick={goNext}>Question suivante</button>}
              <button className="btn" onClick={() => { useApp.setState({ lesson: q.lesson }); go('learn') }}>Ouvrir le cours</button>
            </div>
          </div>
        )}
        {open === 0 && (
          <div className="mt-10 border-t border-line pt-6">
            <h2 className="text-[22px]">{count(results.filter(Boolean).length, 'bonne réponse', 'bonnes réponses')} sur {QUESTIONS.length}</h2>
            <p className="mt-1 text-soft">Sélectionnez une case rouge ci-dessus pour relire l’explication.</p>
            <button className="btn mt-4" onClick={() => set({ question: 0, answers: QUESTIONS.map(() => null) })}>Refaire le quiz</button>
          </div>
        )}
      </div>
    </div>
  )
}
