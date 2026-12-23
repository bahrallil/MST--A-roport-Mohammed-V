import { AnimatePresence } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { ahead, back, DELAY, last, origin, usePlayback, useTrace } from '../app/player'
import { go, setSim, useApp, useGraph } from '../app/store'
import type { AlgorithmId, Section } from '../engine/types'
import { GraphView } from '../graph/GraphView'
import { Legend } from '../graph/Legend'
import { lookOf } from '../graph/look'
import { Icon } from '../ui/icons'
import { GraphPicker, RunInfo } from './Pickers'
import { CodePanel } from './CodePanel'
import { Condition, Where } from './Condition'
import { DocDrawer, QuickNote } from './Docs'
import { Narration, Transport } from './Transport'
import { Variables } from './Variables'

<<<<<<< HEAD
const INPUTS: Record<AlgorithmId, string[]> = { prim: ['dep', 'n'], kruskal: ['vertices', 'edges'] }
=======
const INPUTS: Record<AlgorithmId, string[]> = { prim: ['graph', 'start'], kruskal: ['vertices', 'edges'] }
>>>>>>> 0f4734fcef84a25f519a4869ca86900340b9cde5

export function SimulatorPage() {
  const sim = useApp((s) => s.sim)
  const algorithm = useApp((s) => s.algorithms[s.sim.algorithm])
  const graph = useGraph(sim.graph)
  const { trace, error, loading } = useTrace(sim.algorithm, graph, sim.start)
  const [pinned, setPinned] = useState<Section | null>(null)
  const [docs, setDocs] = useState(false)
  const [tab, setTab] = useState<'code' | 'variables' | 'notes'>('code')
  const arriving = useMemo(() => useApp.getState().handoff !== null, [])

  const at = trace ? Math.min(Math.max(sim.at, origin(trace, sim.detail)), last(trace)) : 0
  const step = trace?.steps[at]
  const look = useMemo(() => lookOf(graph, step, sim.algorithm), [graph, step, sim.algorithm])
  const running = algorithm.sections.filter((s) => step && step.line >= s.first && step.line <= s.last).at(-1)
  const section = pinned ?? running

  useEffect(() => setPinned(null), [sim.algorithm])
  usePlayback(sim.playing && !!trace, DELAY[sim.detail] / sim.speed, at, () => {
    const next = ahead(trace!, at, sim.detail)
    setSim({ at: next, playing: next < last(trace!) })
  })

  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if (!trace || e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest('input, select, textarea')) return
      if (e.key === 'ArrowRight') setSim({ at: ahead(trace, at, sim.detail), playing: false })
      else if (e.key === 'ArrowLeft') setSim({ at: back(trace, at, sim.detail), playing: false })
      else if (e.key === ' ' && !(e.target as HTMLElement).closest('button')) setSim(at >= last(trace) ? { at: origin(trace, sim.detail), playing: true } : { playing: !sim.playing })
      else return
      e.preventDefault()
    }
    addEventListener('keydown', keys)
    return () => removeEventListener('keydown', keys)
  }, [trace, at, sim.detail, sim.playing])

  const pick = (line: number) => {
    const s = algorithm.sections.filter((x) => line >= x.first && line <= x.last).at(-1)
    if (s) { setPinned(s); setTab((t) => (t === 'code' ? t : 'notes')) }
  }
  const show = (name: typeof tab) => (tab === name ? 'flex' : 'hidden wide:flex')

  return (
    <div className="relative flex h-full flex-col">
      <div className="relative grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,54fr)_minmax(0,46fr)] side:grid-cols-[minmax(0,11fr)_minmax(0,9fr)] side:grid-rows-1 wide:grid-cols-[minmax(0,34fr)_minmax(0,42fr)_minmax(270px,24fr)] wide:grid-rows-1">
        {/* 3. graph: first on small screens */}
        <section className="stage-grid relative order-first min-h-0 wide:order-2" aria-label="Graphe">
          <GraphView free graph={graph} edges={look.edges} vertices={look.vertices} groups={look.groups} arriving={arriving} fitKey={sim.graph} className="h-full" pad={[60, 12, 52]} />
          <div className="absolute inset-x-0 top-0 flex items-center gap-2 p-2.5">
            <div className="seg shrink-0" role="group" aria-label="Algorithme">
              {(['prim', 'kruskal'] as const).map((a) => <button key={a} aria-pressed={sim.algorithm === a} onClick={() => setSim({ algorithm: a, at: 0, playing: false })}>{a === 'prim' ? 'Prim' : 'Kruskal'}</button>)}
            </div>
            <GraphPicker className="min-w-0 max-sm:flex-1" value={sim.graph} onChange={(graphKey, first) => setSim({ graph: graphKey, start: first, at: 0, playing: false })} />
            {sim.algorithm === 'prim' && (
              <label className="flex items-center gap-1.5 text-[14px] text-soft"><span className="max-sm:sr-only">depuis</span>
                <select className="field" value={sim.start} onChange={(e) => setSim({ start: e.target.value, at: 0, playing: false })} aria-label="Sommet de départ">
                  {graph.vertices.map((v) => <option key={v.id} value={v.id}>{v.id}</option>)}
                </select>
              </label>
            )}
          </div>
          <div className="pointer-events-none absolute bottom-0 left-0 p-2.5"><Legend only={sim.algorithm === 'prim' ? undefined : ['tree', 'look', 'rejected']} /></div>
          {loading && !trace && <p className="absolute inset-0 grid place-items-center text-soft">Exécution de {algorithm.file}</p>}
          {error && <p className="absolute inset-x-6 top-1/3 mx-auto max-w-md rounded-md border border-reject bg-page p-4 text-center">{error}</p>}
        </section>

        {/* 1. the instruction */}
        <div className="flex min-h-0 flex-col border-line max-wide:border-t side:border-l side:border-t-0 wide:order-1 wide:border-r">
          <div className="flex border-b border-line text-[14px] wide:hidden" role="tablist">
            {(['code', 'variables', 'notes'] as const).map((t) => <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className="min-h-[40px] flex-1 border-b-2 border-transparent text-soft aria-selected:border-cyan aria-selected:text-ink">{{ code: 'Code', variables: 'Variables', notes: 'Explication' }[t]}</button>)}
          </div>
          <section className={`${show('code')} min-h-0 flex-1 flex-col bg-stage`} aria-label="Code source">
            <header className="flex items-center justify-between gap-2 border-b border-line px-3 py-1.5">
              <h2 className="font-mono text-[14px] font-normal">{algorithm.file}</h2>
              {algorithm.standIn && <span className="rounded border border-look/60 px-1.5 text-[13px] text-[#fbd88a]" title="Votre propre fichier n’était pas disponible. Placez-le dans backend/algorithms pour remplacer celui-ci.">fichier provisoire</span>}
            </header>
            <div className="min-h-0 flex-1"><CodePanel algorithm={algorithm} step={step} section={section} onPick={pick} /></div>
            <div className="border-t border-line px-3 py-2"><Where step={step} /></div>
          </section>
          <section className={`${show('notes')} min-h-0 shrink-0 flex-col border-line bg-panel max-wide:flex-1 wide:h-[clamp(176px,33vh,262px)] wide:border-t`} aria-label="Explication rapide">
            <QuickNote section={section} pinned={!!pinned && pinned.id !== running?.id} following={step ? `à la ligne ${step.line}` : 'au code'} onFollow={() => setPinned(null)} onMore={() => setDocs(true)} />
          </section>
          <section className={`${tab === 'variables' ? 'flex' : 'hidden'} min-h-0 flex-1 flex-col overflow-auto bg-panel wide:hidden`} aria-label="Variables">
            <Condition step={step} />
            {step && <Variables graph={graph} step={step} look={look} inputs={INPUTS[sim.algorithm]} names={algorithm.names} />}
          </section>
        </div>

        {/* 2. the variables */}
        <section className="order-3 hidden min-h-0 flex-col border-l border-line bg-panel wide:flex" aria-label="Variables">
          <Condition step={step} />
          <div className="min-h-0 flex-1 overflow-auto">{step && <Variables graph={graph} step={step} look={look} inputs={INPUTS[sim.algorithm]} names={algorithm.names} />}</div>
          {trace && <RunInfo trace={trace} />}
        </section>
        <AnimatePresence>{docs && <DocDrawer key="docs" algorithm={algorithm} section={section} onPick={setPinned} onClose={() => setDocs(false)} />}</AnimatePresence>
      </div>

      {/* 4. the explanation, and the controls */}
      <footer className="space-y-2.5 border-t border-edge bg-panel px-3 py-2.5 wide:px-4">
        <div className="min-h-[52px] max-sm:min-h-[94px]"><Narration step={step} /></div>
        <Transport trace={trace} at={at} detail={sim.detail} playing={sim.playing} speed={sim.speed}
          onSeek={(n) => setSim({ at: n })} onPlay={(playing) => setSim({ playing })} onSpeed={(speed) => setSim({ speed })}
          onDetail={(detail) => setSim({ detail, at: detail === 'decisions' && trace ? trace.keys.findLast((k) => k <= at) ?? trace.keys[0] : at })} />
      </footer>
      {sim.graph === 'lab' && !graph.vertices.length && <button className="btn btn-main absolute left-1/2 top-1/2" onClick={() => go('lab')}><Icon name="plus" />Créer un graphe</button>}
    </div>
  )
}
