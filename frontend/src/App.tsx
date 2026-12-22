import { domAnimation, LazyMotion, MotionConfig } from 'motion/react'
import { lazy, Suspense, useEffect, useState } from 'react'
import { go, useApp, VIEW_NAMES, VIEWS, type View } from './app/store'
import { PresentBar } from './present/PresentBar'
import { startTalk } from './present/stops'
import { SimulatorPage } from './simulator/SimulatorPage'
import { Boundary } from './ui/Boundary'
import { Icon } from './ui/icons'

const AirportPage = lazy(() => import('./airport/AirportPage'))
const LabPage = lazy(() => import('./lab/LabPage'))
const LearnPage = lazy(() => import('./learn/LearnPage'))
const ComparePage = lazy(() => import('./compare/ComparePage'))
const ChallengePage = lazy(() => import('./challenge/ChallengePage'))

/** Drawn like a taxiway location sign: yellow on black, "you are here". */
function Brand() {
  return (
    <button onClick={() => go('airport')} className="flex items-center gap-2.5 rounded" aria-label="MST Explorer, aller à l’aéroport">
      <span className="rounded-[5px] border-2 border-look bg-black px-1.5 py-0.5 text-[17px] font-bold leading-none text-look">MST</span>
      <span className="text-[17px] font-bold max-[400px]:hidden">Explorer</span>
    </button>
  )
}

function Header() {
  const view = useApp((s) => s.view)
  const [open, setOpen] = useState(false)
  return (
    <header className="relative z-40 flex h-[52px] shrink-0 items-center gap-5 border-b border-line bg-page px-3 wide:px-4">
      <Brand />
      <nav className="hidden flex-1 gap-1 lg:flex" aria-label="Navigation principale">
        {VIEWS.map((v) => (
          <button key={v} onClick={() => go(v)} aria-current={v === view ? 'page' : undefined}
            className="relative h-[52px] px-3 text-[15px] text-soft hover:text-ink aria-[current=page]:text-ink aria-[current=page]:after:absolute aria-[current=page]:after:inset-x-3 aria-[current=page]:after:bottom-0 aria-[current=page]:after:h-[3px] aria-[current=page]:after:bg-cyan">
            {VIEW_NAMES[v]}
          </button>
        ))}
      </nav>
      <span className="flex-1 text-[15px] text-soft lg:hidden">{VIEW_NAMES[view]}</span>
      <button className="btn max-lg:hidden" onClick={startTalk}><Icon name="screen" size={18} />Présenter</button>
      <button className="btn lg:hidden" onClick={() => setOpen(!open)} aria-expanded={open}><Icon name={open ? 'cross' : 'menu'} />Menu</button>
      {open && (
        <nav className="absolute inset-x-0 top-[52px] grid border-b border-edge bg-panel p-2 shadow-2xl lg:hidden" aria-label="Navigation principale">
          {VIEWS.map((v: View) => <button key={v} onClick={() => { go(v); setOpen(false) }} aria-current={v === view ? 'page' : undefined} className="min-h-[46px] rounded px-4 text-left text-[17px] hover:bg-raised aria-[current=page]:bg-raised">{VIEW_NAMES[v]}</button>)}
          <button onClick={() => { startTalk(); setOpen(false) }} className="mt-1 flex min-h-[46px] items-center gap-2 border-t border-line px-4 text-left text-[17px] text-cyan"><Icon name="screen" size={18} />Lancer la présentation</button>
        </nav>
      )}
    </header>
  )
}

const wait = <p className="absolute inset-0 grid place-items-center text-soft">Chargement</p>

function Broken() {
  return (
    <div className="absolute inset-0 grid place-items-center bg-page p-6 text-center">
      <div>
        <h1 className="text-[22px]">Cette page a cessé de fonctionner</h1>
        <p className="mt-2 text-soft">Les autres pages ne sont pas touchées.</p>
        <button className="btn btn-main mt-4" onClick={() => location.reload()}>Recharger l’application</button>
      </div>
    </div>
  )
}

export function App() {
  const view = useApp((s) => s.view)
  const presenting = useApp((s) => s.present.on)
  const [visited, setVisited] = useState(view === 'airport')
  useEffect(() => { if (view === 'airport') setVisited(true) }, [view])
  return (
   <LazyMotion features={domAnimation} strict><MotionConfig reducedMotion="user">
    <div className="flex h-full flex-col">
      {presenting ? <PresentBar /> : <Header />}
      <main className="relative min-h-0 flex-1">
        {/* once built, the 3D scene stays in memory so that coming back is instant */}
        {(view === 'airport' || visited) && (
          <Boundary fallback={view === 'airport' ? <Broken /> : null}>
            <Suspense fallback={wait}><div className={view === 'airport' ? '' : 'invisible'}><AirportPage awake={view === 'airport'} /></div></Suspense>
          </Boundary>
        )}
        {view !== 'airport' && (
          <Boundary key={view} fallback={<Broken />}>
            <Suspense fallback={wait}>
              {view === 'simulator' && <SimulatorPage />}
              {view === 'lab' && <LabPage />}
              {view === 'learn' && <LearnPage />}
              {view === 'compare' && <ComparePage />}
              {view === 'challenge' && <ChallengePage />}
            </Suspense>
          </Boundary>
        )}
      </main>
    </div>
   </MotionConfig></LazyMotion>
  )
}
