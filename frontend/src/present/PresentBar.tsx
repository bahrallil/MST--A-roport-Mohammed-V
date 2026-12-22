import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { useEffect, useState } from 'react'
import { useApp } from '../app/store'
import { Icon } from '../ui/icons'
import { num } from '../ui/text'
import { endTalk, openStop, STOPS, TALK } from './stops'

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

/** Takes the place of the header during the talk, so every page keeps its full height. */
export function PresentBar() {
  const { stop, startedAt, notes } = useApp((s) => s.present)
  const [now, setNow] = useState(Date.now())
  const [full, setFull] = useState(!!document.fullscreenElement)
  const toggleNotes = () => useApp.setState((s) => ({ present: { ...s.present, notes: !s.present.notes } }))

  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), 1000)
    const screen = () => setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', screen)
    return () => { clearInterval(tick); document.removeEventListener('fullscreenchange', screen) }
  }, [])
  useEffect(() => {
    // Page Up and Page Down are what wireless presenters send
    const keys = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key === 'PageDown') { if (stop < STOPS.length - 1) openStop(stop + 1) }
      else if (e.key === 'PageUp') { if (stop > 0) openStop(stop - 1) }
      else if (e.key.toLowerCase() === 'n' && !(e.target as HTMLElement).closest('input, select')) toggleNotes()
      else return
      e.preventDefault()
    }
    addEventListener('keydown', keys)
    return () => removeEventListener('keydown', keys)
  }, [stop])

  const elapsed = startedAt ? (now - startedAt) / 1000 : 0
  const planned = STOPS.slice(0, stop + 1).reduce((s, x) => s + x.minutes, 0) * 60
  const late = elapsed > planned

  return (
    <header className="relative z-40 flex h-[52px] shrink-0 items-center gap-2 border-b border-line bg-page px-2 wide:px-3">
      <ol className="hidden min-w-0 flex-1 lg:flex">
        {STOPS.map((s, i) => (
          <li key={s.short}>
            <button onClick={() => openStop(i)} aria-current={i === stop ? 'step' : undefined}
              title={s.short} className="relative flex h-[52px] items-center gap-1.5 px-2 text-[15px] text-soft hover:text-ink aria-[current=step]:text-ink aria-[current=step]:after:absolute aria-[current=step]:after:inset-x-2 aria-[current=step]:after:bottom-0 aria-[current=step]:after:h-[3px] aria-[current=step]:after:bg-look min-[1331px]:px-2.5">
              <span className={`text-[13px] ${i === stop ? 'text-look' : 'text-dim'}`}>{i + 1}</span>{/* nine names need a wide window */}<span className={i === stop ? '' : 'max-[1269px]:sr-only'}>{s.short}</span>
            </button>
          </li>
        ))}
      </ol>
      <p className="min-w-0 flex-1 truncate pl-1 lg:hidden"><span className="text-soft">{stop + 1}/{STOPS.length}</span> <b>{STOPS[stop].short}</b></p>
      <button onClick={() => useApp.setState((s) => ({ present: { ...s.present, startedAt: Date.now() } }))} title={`Temps prévu jusqu’à la fin de cette partie : ${clock(planned)}. Cliquez pour remettre le chronomètre à zéro.`}
        className={`hidden whitespace-nowrap rounded px-2 py-1 tabular-nums hover:bg-raised sm:block ${late ? 'text-look' : 'text-soft'}`} aria-label={`${clock(elapsed)} sur ${TALK} minutes. Remettre le chronomètre à zéro`}>
        <b className="text-[17px]">{clock(elapsed)}</b> <span className="text-[14px]">sur {TALK}:00</span>
      </button>
      <button className="btn btn-quiet max-sm:btn-icon" onClick={toggleNotes} aria-pressed={notes} title="Notes de l’orateur (N)"><Icon name="notes" size={18} /><span className="max-sm:hidden">Notes</span></button>
      {document.fullscreenEnabled && <button className="btn btn-quiet btn-icon max-lg:hidden" onClick={() => (full ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}))} aria-label={full ? 'Quitter le plein écran' : 'Plein écran'} title={full ? 'Quitter le plein écran' : 'Plein écran'}><Icon name="screen" size={18} /></button>}
      <button className="btn btn-icon" disabled={stop === 0} onClick={() => openStop(stop - 1)} aria-label="Partie précédente" title="Partie précédente (Page préc.)"><Icon name="prev" /></button>
      <button className="btn btn-main btn-icon" disabled={stop === STOPS.length - 1} onClick={() => openStop(stop + 1)} aria-label="Partie suivante" title="Partie suivante (Page suiv.)"><Icon name="next" /></button>
      <button className="btn btn-quiet" onClick={endTalk}>Quitter</button>
      <AnimatePresence>
        {notes && (
          <m.aside key="notes" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.16 }}
            className={`absolute top-[60px] w-[min(420px,calc(100vw-24px))] ${STOPS[stop].side === 'right' ? 'right-3' : 'left-3'} rounded-lg border border-edge bg-page p-4 shadow-2xl`} aria-label="Notes de l’orateur">
            <h2 className="flex items-baseline justify-between gap-3 text-[17px]">{stop + 1}. {STOPS[stop].short}<span className="text-[14px] font-normal text-soft">{num(STOPS[stop].minutes)} min</span></h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[15px] text-[#cbd8e7]">{STOPS[stop].notes.map((t) => <li key={t}>{t}</li>)}</ul>
          </m.aside>
        )}
      </AnimatePresence>
    </header>
  )
}
