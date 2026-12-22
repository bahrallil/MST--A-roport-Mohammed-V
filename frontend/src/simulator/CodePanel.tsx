import { useEffect, useMemo, useRef } from 'react'
import { py } from '../engine/replay'
import type { Algorithm, Section, Step } from '../engine/types'
import { docLines, tokens } from './highlight'

const short = (s: string) => (s.length > 26 ? `${s.slice(0, 25)}…` : s)

/** What to print after the active line: the outcome of a test, a turn of a loop, or new values. */
export function Outcome({ step }: { step: Step }) {
  if (step.phase === 'call') return <span className="text-[#c9b8ff]">appelle {step.call}()</span>
  if (step.cond) {
    return <b className={step.cond.value ? 'text-tree' : 'text-[#ff8b95]'}>{step.cond.value ? 'True' : 'False'}</b>
  }
  if (step.loopEvent === 'end') return <span className="text-dim">plus d’élément</span>
  if (step.phase === 'return' && step.returned !== undefined && step.returned !== null) return <span className="text-[#c9b8ff]">renvoie {short(py(step.returned))}</span>
  const depth = step.stack.length - 1
  const own = [...step.changed].filter((c) => c.startsWith(`${depth}:`)).map((c) => c.slice(String(depth).length + 1))
  const shown = own.filter((n) => py(step.stack[depth].vars[n]).length <= 18).slice(0, 3)
  if (!shown.length) return null
  return <span className="text-[#f9d48a]">{shown.map((n) => `${n} = ${py(step.stack[depth].vars[n])}`).join(', ')}</span>
}

export function CodePanel({ algorithm, step, section, onPick }: { algorithm: Algorithm; step: Step | undefined; section: Section | undefined; onPick: (line: number) => void }) {
  const lines = useMemo(() => algorithm.source.replace(/\n$/, '').split('\n'), [algorithm.source])
  const doc = useMemo(() => docLines(algorithm.source), [algorithm.source])
  const box = useRef<HTMLDivElement>(null)
  const active = step?.line ?? -1
  const callers = step ? step.stack.length > 1 : false

  useEffect(() => {
    const el = box.current, row = el?.querySelector<HTMLElement>(`[data-line="${active}"]`)
    if (!el || !row) return
    const top = row.offsetTop, h = el.clientHeight
    if (top < el.scrollTop + 48 || top > el.scrollTop + h - 72) el.scrollTo({ top: top - h / 2 + 10, behavior: 'smooth' })
  }, [active, algorithm.id])

  return (
    <div ref={box} className="code relative h-full overflow-auto py-2" style={{ fontSize: 'clamp(12.5px, .95vw, 15px)' }} tabIndex={0} aria-label={`Code source de ${algorithm.file}`}>
      <div className="min-w-max">
        {lines.map((text, i) => {
          const n = i + 1, on = n === active, inSection = section && n >= section.first && n <= section.last
          return (
            <div key={n} data-line={n} onClick={() => onPick(n)} aria-current={on ? 'step' : undefined}
              className={`flex cursor-pointer ${on ? 'bg-[#4a3a12]' : inSection ? 'bg-[#16294380]' : ''} hover:bg-[#1c3350]`}>
              <span className={`w-10 shrink-0 select-none pr-3 text-right ${on ? 'font-bold text-look' : 'text-[#7f95b1]'}`}>{n}</span>
              <span className="whitespace-pre">{tokens(text, doc[i])}</span>
              {on && step && <span className="sticky right-0 ml-auto whitespace-pre bg-[#4a3a12] pl-5 pr-3"><Outcome step={step} /></span>}
            </div>
          )
        })}
      </div>
      {callers && <span className="sr-only">Pile d’appels : {step!.stack.map((f) => f.fn).join(', ')}</span>}
    </div>
  )
}
