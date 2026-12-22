import type { CSSProperties } from 'react'
import { Icon } from '../ui/icons'
import type { EdgeLook, VertexState } from './look'

export function VertexPlate({ id, state = 'idle', root, colour }: { id: string; state?: VertexState; root?: string; colour?: string }) {
  const ring: CSSProperties | undefined = colour ? { boxShadow: `0 0 0 3px ${colour}${state === 'here' ? '' : 'cc'}` } : undefined
  return (
    <span className="vertex" data-state={state} style={{ ...ring, fontSize: id.length > 2 ? 12 : id.length > 1 ? 14 : undefined }}>
      {id}
      {root && <span className="vertex-root" style={{ background: colour }}>{root}</span>}
    </span>
  )
}

export function WeightPlate({ weight, look }: { weight: number | string; look?: EdgeLook }) {
  const state = look?.state ?? 'idle'
  return (
    <span className="weight" data-state={state} style={look?.focus ? { boxShadow: '0 0 0 3px rgb(246 189 65 / .75)' } : undefined}>
      {state === 'tree' && <Icon name="check" strokeWidth={3.4} />}
      {state === 'rejected' && <Icon name="cross" strokeWidth={3.4} />}
      {weight}
      {state === 'best' && <span style={{ fontWeight: 400, fontSize: 12 }}>min</span>}
    </span>
  )
}
