import { py } from '../engine/replay'
import type { CondPart, Step } from '../engine/types'

const Verdict = ({ value }: { value: boolean | null }) =>
  value === null ? <span className="text-dim">non évalué</span>
    : <b className={value ? 'text-tree' : 'text-[#ff8b95]'}>{value ? 'True' : 'False'}</b>

const clip = (s: string) => (s.length > 34 ? `${s.slice(0, 33)}…` : s)

/** The comparison with the actual values filled in, for example  3 < 4. */
function filled(part: CondPart): string | null {
  if (!part.sides || part.value === null) return null
  return part.sides.map((v, i) => (i ? `${part.ops![i - 1]} ` : '') + clip(py(v))).join(' ')
}

export function Condition({ step }: { step: Step | undefined }) {
  const c = step?.cond
  return (
    <div className="min-h-[92px] border-b border-line px-3 py-2">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-[13px] font-normal text-soft">{c ? `Condition de la ligne ${step!.line}` : 'Condition'}</h3>
        {c && <span className="text-[15px]"><Verdict value={c.value} /></span>}
      </div>
      {c ? (
        <ul className="mt-1 space-y-1 font-mono text-[13px] leading-snug">
          {c.parts.map((p, i) => (
            <li key={i}>
              {c.parts.length > 1 && i > 0 && <span className="text-[#8fb9f6]">{c.joiner} </span>}
              <span className="text-soft">{p.text}</span>
              <div className="flex justify-between gap-3 pl-3">
                <span className="text-ink">{filled(p) ?? (p.value === null ? 'non évalué, le résultat est déjà connu' : '')}</span>
                {c.parts.length > 1 && p.value !== null && <Verdict value={p.value} />}
              </div>
            </li>
          ))}
        </ul>
      ) : <p className="mt-1 text-[13px] text-dim">Cette ligne ne teste rien.</p>}
    </div>
  )
}

export function Where({ step }: { step: Step | undefined }) {
  if (!step) return null
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-[13px]">
      <span className="rounded bg-[#4a3a12] px-2 py-0.5 text-[#ffe4a6]">ligne {step.line}</span>
      {step.stack.length > 1 && <span className="rounded border border-edge px-2 py-0.5 font-mono text-cyan">{step.stack.map((f) => f.fn).join(' › ')}</span>}
      {step.loops.map((l) => (
        <span key={l[0]} className="rounded border border-edge px-2 py-0.5 text-soft">
          <span className="mr-1.5 font-mono">{l[1] === 'while' ? 'while' : `for ${l[2]}`}:</span>tour {Math.max(1, l[3])}{l[4] ? ` sur ${l[4]}` : ''}
        </span>
      ))}
    </div>
  )
}
