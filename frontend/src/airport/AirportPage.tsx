import { lazy, Suspense, useEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { TextureLoader, type Texture } from 'three'
import { flyTo, LEVELS, simulate, useApp } from '../app/store'
import { asset } from '../engine/engine'
import type { AlgorithmId } from '../engine/types'
import { GraphView } from '../graph/GraphView'
import { VertexPlate, WeightPlate } from '../graph/Plates'
import { nameSides, SHIFT, type Side } from '../graph/sides'
import { Boundary } from '../ui/Boundary'
import { Icon } from '../ui/icons'
import { count } from '../ui/text'
import { facility } from './facilities'
import { Rig } from './rig'
import type { AirportData } from './scene'
import type { Marks } from './Stage'

const Stage = lazy(() => import('./Stage'))

const NAMES = ['Aéroport', 'Installations', 'Abstraction', 'Graphe']
const levelOf = (t: number) => (t < 0.17 ? 0 : t < 0.5 ? 1 : t < 0.86 ? 2 : 3)

/** One text per level. The last level shows the bare graph, so it has none. */
const STORY: { title: string; text: ReactNode; hint?: string }[] = [
  { title: 'Comment relier un aéroport au moindre coût ?',
    text: 'Voici l’aéroport international Mohammed V de Casablanca, modélisé d’après la carte officielle. Imaginez que huit de ses installations aient besoin d’une dorsale en fibre optique commune. Quels câbles faut-il poser ?',
    hint: 'Faites glisser pour regarder autour. Utilisez la molette ou pincez pour zoomer.' },
  { title: 'Huit installations doivent pouvoir communiquer',
    text: <>Chaque installation doit être reliée aux autres, directement ou en passant par d’autres. Les <span className="text-cyan">repères bleus</span> indiquent un emplacement visible sur les cartes publiques. Les <span className="text-[#c9b8ff]">repères violets</span> sont inventés pour cet exercice.</>,
    hint: 'Sélectionnez un repère pour en savoir plus.' },
  { title: 'Ne garder que l’essentiel',
    text: 'Les bâtiments, les pistes et les distances réelles disparaissent. Pour le problème des câbles, deux choses comptent : quelles installations existent, et quelles paires on peut relier.' },
]

/** The licence of the map data asks for this line wherever the model is shown. */
const Credit = () => <a className="pointer-events-auto !text-inherit underline underline-offset-2 hover:!text-white" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© les contributeurs d’OpenStreetMap</a>

// the rig outlives the page, so coming back shows the view you left
const rig = new Rig()
if (import.meta.env.DEV || location.hostname === '127.0.0.1') (window as unknown as { rig: Rig }).rig = rig // for the screenshot script

export default function AirportPage({ awake }: { awake: boolean }) {
  const graph = useApp((s) => s.graphs.airport)
  const zoom = useApp((s) => s.zoom)
  const presenting = useApp((s) => s.present.on)
  const [files, setFiles] = useState<{ data: AirportData; ground: Texture } | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const [ready, setReady] = useState(false)
  const [flat, setFlat] = useState(false) // no WebGL
  const [level, setLevel] = useState(levelOf(rig.t))
  const [picked, setPicked] = useState<string | null>(null)
  const [edge, setEdge] = useState<string | null>(null)
  const marks = useRef<Marks>({ vertex: {}, leader: {}, edge: {}, weight: {}, tape: null, compass: null, root: null })
  const slider = useRef<HTMLInputElement>(null)
  // 0.31 pixels per unit: the size of the graph in a window 768 pixels high. A larger graph only leaves more room.
  // D stands below the camera buttons, so its name goes to the right.
  const sides = useMemo((): Record<string, Side> => ({ ...nameSides(graph, graph.vertices.map((v) => ({ x: v.x * 0.31, y: -v.y * 0.31 }))), D: 'right' }), [graph])

  useEffect(() => {
    Promise.all([
      fetch(asset('airport/airport.json')).then((r) => r.json() as Promise<AirportData>),
      new TextureLoader().loadAsync(asset('airport/ground.jpg')),
    ]).then(([data, ground]) => setFiles({ data, ground }), () => setProblem('Le modèle de l’aéroport n’a pas pu être chargé.'))
  }, [])

  const seen = useRef(zoom.nonce)
  useEffect(() => {
    if (seen.current === zoom.nonce) { if (zoom.nonce && !ready) rig.aim(zoom.to); return }
    seen.current = zoom.nonce
    setPicked(null)
    rig.fly(zoom.to, zoom.seconds ?? 1.2 + Math.abs(zoom.to - rig.t) * 5, performance.now() / 1000)
  }, [zoom, ready])

  const onLevel = (t: number) => {
    const l = levelOf(t)
    setLevel((old) => (old === l ? old : l))
    if (slider.current && document.activeElement !== slider.current) slider.current.value = String(t)
  }

  // ---------------------------------------------------------------- pointer, wheel and keys
  const box = useRef<HTMLDivElement>(null)
  const fingers = useRef(new Map<number, { x: number; y: number }>())
  const spread = useRef(0)
  useEffect(() => {
    const el = box.current!
    const wheel = (e: WheelEvent) => { e.preventDefault(); setPicked(null); rig.aim(rig.target - Math.sign(e.deltaY) * Math.min(Math.abs(e.deltaY), 120) * (e.ctrlKey ? 0.004 : 0.0007)) }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, [])
  const down = (e: PointerEvent) => {
    if ((e.target as HTMLElement).closest('button, input, a, [data-solid]')) return
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    box.current!.setPointerCapture(e.pointerId)
    spread.current = 0
    setEdge(null)
    if (level === 3) setPicked(null)
  }
  const move = (e: PointerEvent) => {
    const f = fingers.current, old = f.get(e.pointerId)
    if (!old) return
    const dx = e.clientX - old.x, dy = e.clientY - old.y
    f.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const slide = (kx: number, ky: number) => { const a = ((rig.board.tall ? 84 : 13) + rig.turn) * (Math.PI / 180); rig.pan(-(kx * Math.cos(a) + ky * Math.sin(a)), -(kx * Math.sin(a) - ky * Math.cos(a))) }
    if (f.size >= 2) {
      const [a, b] = [...f.values()], d = Math.hypot(a.x - b.x, a.y - b.y)
      if (spread.current) rig.aim(rig.target + Math.log(d / spread.current) * 0.55)
      spread.current = d
      slide(dx * 1.4, dy * 1.4)
    } else if (e.buttons === 2 || e.shiftKey || e.ctrlKey) slide(dx * 3, dy * 3)
    else rig.orbit(-dx * 0.22, -dy * 0.14)
  }
  const up = (e: PointerEvent) => { fingers.current.delete(e.pointerId); spread.current = 0 }

  const pick = (id: string) => {
    if (level === 3) { setPicked(picked === id ? null : id); setEdge(null); return }
    setPicked(id)
    const f = facility(id)
    rig.visit({ u: f.u, v: f.v - 20, r: f.view[0], tilt: f.view[1], turn: f.view[2] })
  }
  const unpick = () => { setPicked(null); rig.leave() }

  /** Hand the vertices over to the simulator exactly where they are on the screen. */
  const depart = (algorithm: AlgorithmId) => {
    const handoff: Record<string, { x: number; y: number }> = {}
    for (const [id, el] of Object.entries(marks.current.vertex)) if (el) { const r = el.getBoundingClientRect(); handoff[id] = { x: r.left, y: r.top } }
    useApp.setState({ handoff })
    simulate({ algorithm, graph: 'airport', start: 'T', detail: 'decisions' })
  }

  if (flat) return <FlatAirport />

  const chosen = picked ? facility(picked) : null
  const link = edge ? graph.edges.find((e) => e.id === edge) : null
  const label = (id: string) => graph.vertices.find((v) => v.id === id)!.label
  const bare = level === 3 && !link && !picked // nothing selected in the graph: only the buttons

  return (
    <div ref={box} className="absolute inset-0 touch-none select-none overflow-hidden bg-stage" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onContextMenu={(e) => e.preventDefault()}>
      <Suspense fallback={null}>
        {files && <Boundary fallback={null} onError={() => setFlat(true)}><Stage data={files.data} ground={files.ground} graph={graph} rig={rig} marks={marks} picked={picked} onLevel={onLevel} onReady={() => setReady(true)} awake={awake} /></Boundary>}
      </Suspense>

      {/* leader lines and cables */}
      <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
        {graph.vertices.map((v) => <line key={v.id} ref={(el) => { marks.current.leader[v.id] = el }} stroke={facility(v.id).invented ? '#c9b8ff' : '#8fdcf5'} strokeWidth="1.5" opacity="0" />)}
        {graph.edges.map((e) => <line key={e.id} ref={(el) => { marks.current.edge[e.id] = el }} stroke={edge === e.id || (picked && level === 3 && (e.u === picked || e.v === picked)) ? '#62c6e6' : '#5f80a8'} strokeWidth={edge === e.id ? 5 : 2.4} opacity="0" />)}
      </svg>
      <div className={ready ? '' : 'invisible'}>
        {graph.edges.map((e) => (
          <div key={e.id} ref={(el) => { marks.current.weight[e.id] = el }} className="absolute left-0 top-0 opacity-0">
            <button data-solid onClick={() => { setEdge(e.id); setPicked(null) }} disabled={level < 3} aria-label={`Arête ${e.u}–${e.v}, ${label(e.u)} et ${label(e.v)}, coût ${e.w}`}><WeightPlate weight={e.w} /></button>
          </div>
        ))}
        {graph.vertices.map((v) => {
          const f = facility(v.id), side = level >= 2 ? SHIFT[sides[v.id]] : 'SD'.includes(v.id) ? SHIFT.left : SHIFT.right
          return (
            <div key={v.id} ref={(el) => { marks.current.vertex[v.id] = el }} className="absolute left-0 top-0 z-10 opacity-0">
              <button data-solid onClick={() => pick(v.id)} className="absolute -translate-x-1/2 -translate-y-1/2 rounded-[7px]" aria-label={`${v.label}${f.invented ? ', emplacement inventé' : ''}`} aria-pressed={picked === v.id}>
                <span className="block" style={{ filter: level < 3 && f.invented ? 'hue-rotate(38deg) saturate(1.5)' : undefined }}><VertexPlate id={v.id} state={picked === v.id ? 'picked' : 'idle'} /></span>
              </button>
              <span className={`vertex-name pointer-events-none absolute left-0 top-0 whitespace-nowrap transition-transform duration-500 ${level < 3 ? 'text-left max-sm:hidden' : 'max-sm:hidden'}`} style={{ transform: side, margin: 0 }}>{v.label}</span>
            </div>
          )
        })}
      </div>

      {/* story */}
      <section data-solid className={`absolute bottom-3 left-3 z-20 max-w-[470px] max-sm:text-[14px] max-sm:leading-[1.45] wide:bottom-5 wide:left-5 ${bare ? '' : 'right-3 rounded-lg border border-line bg-page/92 p-4'}`} aria-live="polite">
        {chosen && level < 3 ? (
          <>
            <div className="flex items-start justify-between gap-3">
              <h1 className="flex items-center gap-3 text-[21px]"><VertexPlate id={chosen.id} />{label(chosen.id)}</h1>
              <button className="btn btn-quiet btn-icon -mr-2 -mt-1" onClick={unpick} aria-label="Fermer"><Icon name="cross" /></button>
            </div>
            <p className="mt-2 text-soft">{chosen.role}</p>
            <p className={`mt-2 border-l-2 pl-3 text-[14px] ${chosen.invented ? 'border-[#b79bff]' : 'border-cyan'}`}><b>{chosen.invented ? 'Emplacement inventé. ' : 'Emplacement tiré de cartes publiques. '}</b><span className="text-soft">{chosen.source}</span></p>
            <p className="mt-2 text-[14px] text-soft">Câbles possibles : {graph.edges.filter((e) => e.u === chosen.id || e.v === chosen.id).map((e) => `${label(e.u === chosen.id ? e.v : e.u)} (${e.w})`).join(', ')}.</p>
          </>
        ) : level === 3 ? (
          !bare && <p className="text-[#cbd8e7]">{link ? <><b className="text-ink">{label(link.u)} – {label(link.v)} : coût {link.w}.</b> Ce nombre représente la tranchée, le câble et l’équipement. Il est inventé, comme tous les coûts de ce projet.</>
            : <><b className="text-ink">{label(picked!)} : {count(graph.edges.filter((e) => e.u === picked || e.v === picked).length, 'câble possible', 'câbles possibles')}.</b> {facility(picked!).role}</>}</p>
        ) : (
          <>
            <h1 className="text-[22px] wide:text-[26px]">{STORY[level].title}</h1>
            <p className="mt-2 text-[#cbd8e7]">{STORY[level].text}</p>
            {STORY[level].hint && !presenting && <p className="mt-2 text-[14px] text-dim max-sm:text-[13px]">{STORY[level].hint}</p>}
          </>
        )}
        <div className={`flex flex-wrap gap-2 max-sm:[&_.btn]:px-2.5 ${bare ? '' : 'mt-3'}`}>
          {chosen && level < 3 ? (
            <button className="btn" onClick={unpick}>Revoir toutes les installations</button>
          ) : level === 3 ? (
            <>
              <button className="btn btn-main" onClick={() => depart('prim')}><Icon name="play" size={16} />Lancer Prim</button>
              <button className="btn btn-main" onClick={() => depart('kruskal')}><Icon name="play" size={16} />Lancer Kruskal</button>
              <button className="btn" onClick={() => flyTo(0)}>Revenir à l’aéroport</button>
            </>
          ) : (
            <>
              <button className="btn btn-main" onClick={() => flyTo(LEVELS[level + 1])}>{['Voir les installations', 'Retirer les bâtiments', 'Voir le graphe'][level]}</button>
              {level < 2 ? <button className="btn" onClick={() => flyTo(1, 8)}>Aller au graphe</button> : <button className="btn" onClick={() => flyTo(0)}>Revenir à l’aéroport</button>}
            </>
          )}
        </div>
        {level < 3 && <p className="absolute -top-[23px] left-1 text-[13px] text-white/75 wide:hidden" style={{ textShadow: '0 1px 3px rgb(0 0 0 / .8)' }}><Credit /></p>}
      </section>

      {/* altitude tape: the zoom control */}
      <div ref={(el) => { marks.current.tape = el }} data-solid className={`tape ${level === 3 ? 'max-sm:hidden' : ''}`} style={{ '--t': rig.t } as never}>
        <div className="tape-track" />
        {LEVELS.map((p, i) => <button key={p} className="tape-stop" style={{ top: `${p * 100}%` }} aria-current={level === i ? 'step' : undefined} onClick={() => flyTo(p)}>{NAMES[i]}</button>)}
        <span className="tape-hand" />
        <input ref={slider} type="range" min="0" max="1" step="0.005" defaultValue={rig.t} aria-label="Zoom de l’aéroport au graphe" onChange={(e) => rig.aim(Number(e.target.value))} />
      </div>

      {/* camera buttons */}
      <div data-solid className="absolute right-3 top-3 z-20 flex items-center gap-1.5 wide:right-5 wide:top-4">
        {level < 3 && <span className="grid h-10 w-10 place-items-center rounded-md border border-line bg-page/85 max-[379px]:hidden" title="Nord"><svg ref={(el) => { marks.current.compass = el }} viewBox="0 0 24 24" width="26" height="26" aria-label="Boussole"><path d="M12 2l4.5 10h-9z" fill="#ef6470" /><path d="M12 22l4.5-10h-9z" fill="#a9bad0" /></svg></span>}
        {level < 3 && <><button className="btn btn-icon" onClick={() => rig.orbit(24, 0)} aria-label="Tourner à gauche"><Icon name="left" /></button><button className="btn btn-icon" onClick={() => rig.orbit(-24, 0)} aria-label="Tourner à droite"><Icon name="right" /></button></>}
        <button className="btn btn-icon" onClick={() => { setPicked(null); rig.aim(rig.target + 0.12) }} aria-label="Zoomer vers le graphe"><Icon name="plus" /></button>
        <button className="btn btn-icon" onClick={() => { setPicked(null); rig.aim(rig.target - 0.12) }} aria-label="Dézoomer vers l’aéroport"><Icon name="minus" /></button>
        {level > 0 && <button className="btn" onClick={() => flyTo(0)}>Vue d’ensemble</button>}
      </div>

      <p className="pointer-events-none absolute bottom-1.5 right-3 z-10 max-w-[calc(100%-530px)] text-right text-[13px] leading-tight text-white/75 max-wide:hidden" style={{ textShadow: '0 1px 3px rgb(0 0 0 / .8)' }}>
        {level < 3 ? <>Modèle pédagogique, d’après la carte officielle et les données <Credit />. Hauteurs estimées.</> : 'Tous les coûts et tous les câbles sont inventés.'}
      </p>

      {(!ready || problem) && (
        <div className="absolute inset-0 z-30 grid place-items-center bg-stage">
          <p className="text-soft">{problem ?? (files ? 'Construction de l’aéroport' : 'Chargement de l’aéroport')}</p>
        </div>
      )}
    </div>
  )
}

/** For browsers without WebGL: the same exercise, starting at its last level. */
function FlatAirport() {
  const graph = useApp((s) => s.graphs.airport)
  return (
    <div className="absolute inset-0 flex flex-col bg-stage">
      <div className="min-h-0 flex-1"><GraphView graph={graph} className="h-full" pad={[24, 16, 16]} /></div>
      <section className="m-3 max-w-[560px] rounded-lg border border-line bg-page p-4 wide:m-5">
        <p className="text-[14px] text-soft">L’aéroport en 3D a besoin de WebGL, qui n’est pas disponible dans ce navigateur. Tout le reste fonctionne.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {(['prim', 'kruskal'] as const).map((a) => <button key={a} className="btn btn-main" onClick={() => simulate({ algorithm: a, graph: 'airport', start: 'T', detail: 'decisions' })}><Icon name="play" size={16} />Lancer {a === 'prim' ? 'Prim' : 'Kruskal'}</button>)}
        </div>
      </section>
    </div>
  )
}
