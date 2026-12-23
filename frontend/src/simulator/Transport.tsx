import { ahead, back, KEY_WORDS, last, origin, place, SPEEDS } from '../app/player'
import type { Detail } from '../app/store'
import type { Step, Trace } from '../engine/types'
import { Icon } from '../ui/icons'
import { num } from '../ui/text'

const TONE = { plain: 'border border-edge bg-raised text-ink', look: 'bg-look text-[#191004]', tree: 'bg-tree text-[#04210f]', reject: 'bg-[#c53a48] text-white' }

/** The sentence that explains the current step, and the cost so far. */
export function Narration({ step, compact }: { step: Step | undefined; compact?: boolean }) {
  const k = step?.key && KEY_WORDS[step.key]
  return (
    <div className={`gap-4 sm:flex sm:flex-row-reverse sm:items-start sm:justify-between ${compact ? 'text-[14px]' : 'text-[15px] sm:text-[16px] wide:text-[17px]'}`}>
      {/* on a phone, the sentence continues below the cost */}
      <p className="shrink-0 whitespace-nowrap text-[14px] text-soft max-sm:float-right max-sm:ml-3">{compact ? 'Coût' : <>Coût<span className="max-sm:sr-only"> total</span></>} <b className="ml-1 align-[-2px] text-[22px] leading-none text-ink tabular-nums">{step?.state.total ?? 0}</b></p>
      <p className="min-w-0 leading-[1.5]" aria-live="polite">
        <span className={`mr-2.5 inline-block rounded px-2 text-[13px] font-bold leading-6 ${TONE[k ? k.tone : 'plain']}`}>{k ? k.text : step ? `Ligne ${step.line}` : 'Prêt'}</span>
        {step?.say}
      </p>
    </div>
  )
}

/** Ticks on the timeline, one per decision that matters. */
function Ticks({ trace }: { trace: Trace }) {
  const end = last(trace) || 1
  return (
    <div className="pointer-events-none absolute inset-x-[9px] top-0 h-full" aria-hidden="true">
      {trace.steps.filter((s) => s.key === 'select' || s.key === 'reject').map((s) => (
        <span key={s.index} className={`absolute top-0 w-[3px] rounded-sm ${s.key === 'select' ? 'h-[9px] bg-tree' : 'h-[6px] bg-reject'}`} style={{ left: `calc(${(s.index / end) * 100}% - 1.5px)` }} />
      ))}
    </div>
  )
}

interface Props {
  trace: Trace | null
  at: number
  detail: Detail
  playing: boolean
  speed: number
  onSeek: (at: number) => void
  onPlay: (playing: boolean) => void
  onSpeed: (speed: number) => void
  onDetail?: (detail: Detail) => void
}

export function Transport({ trace, at, detail, playing, speed, onSeek, onPlay, onSpeed, onDetail }: Props) {
  const [n, of] = trace ? place(trace, at, detail) : [0, 0]
  const atEnd = !trace || at >= last(trace)
  const atStart = !trace || at <= origin(trace, detail)
  return (
    <div className="transport flex flex-wrap items-center justify-between gap-x-4 gap-y-2 max-sm:gap-x-2">
      <div className="flex items-center gap-1.5">
        <button className="btn btn-icon" disabled={atStart} onClick={() => trace && (onPlay(false), onSeek(origin(trace, detail)))} aria-label="Revenir au début" title="Revenir au début"><Icon name="restart" /></button>
        <button className="btn btn-icon" disabled={atStart} onClick={() => trace && (onPlay(false), onSeek(back(trace, at, detail)))} aria-label="Étape précédente" title="Étape précédente"><Icon name="prev" /></button>
        <button className="btn btn-main sm:min-w-[112px]" aria-label={playing ? 'Pause' : 'Lecture'} disabled={!trace} onClick={() => { if (atEnd && trace) onSeek(origin(trace, detail)); onPlay(!playing) }}>
          <Icon name={playing ? 'pause' : 'play'} size={18} /><span className="max-sm:hidden">{playing ? 'Pause' : 'Lecture'}</span>
        </button>
        <button className="btn btn-icon" disabled={atEnd} onClick={() => trace && (onPlay(false), onSeek(ahead(trace, at, detail)))} aria-label="Étape suivante" title="Étape suivante"><Icon name="next" /></button>
      </div>
      <div className="order-last flex min-w-full flex-1 items-center gap-3 sm:order-none sm:min-w-[220px]">
        <span className="w-[134px] shrink-0 whitespace-nowrap text-[14px] tabular-nums text-soft">Étape <b className="text-ink">{n}</b> sur {of}</span>
        <div className="relative flex-1 pt-1">
          {trace && <Ticks trace={trace} />}
          <input type="range" min={0} max={trace ? last(trace) : 1} value={at} disabled={!trace} aria-label="Position dans l’exécution"
            aria-valuetext={`Étape ${n} sur ${of}`}
            onChange={(e) => {
              if (!trace) return
              const want = Number(e.target.value)
              onPlay(false)
              onSeek(detail === 'lines' ? want : trace.keys.reduce((a, b) => (Math.abs(b - want) < Math.abs(a - want) ? b : a)))
            }} />
        </div>
      </div>
      <div className="flex items-center gap-2 max-sm:text-[14px]">
        {onDetail && (
          <div className="seg" role="group" aria-label="Niveau de détail">
            <button className="max-sm:px-2.5!" aria-pressed={detail === 'decisions'} onClick={() => onDetail('decisions')}>Décisions</button>
            <button className="max-sm:px-2.5!" aria-pressed={detail === 'lines'} onClick={() => onDetail('lines')} aria-label="Ligne par ligne"><span className="max-lg:hidden">Ligne par ligne</span><span className="lg:hidden">Lignes</span></button>
          </div>
        )}
        <select className="field max-[430px]:hidden" aria-label="Vitesse de l’animation" value={speed} onChange={(e) => onSpeed(Number(e.target.value))}>
          {SPEEDS.map((s) => <option key={s} value={s}>Vitesse ×{num(s)}</option>)}
        </select>
      </div>
    </div>
  )
}
