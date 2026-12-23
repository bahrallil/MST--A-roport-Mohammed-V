import { useEffect, useState } from 'react'
import { useApp, type GraphKey } from '../app/store'
import { onPythonStatus, pythonStatus } from '../engine/engine'
import type { Trace } from '../engine/types'
import { count } from '../ui/text'

export const PRESET_ORDER = ['airport', 'ties', 'split', 'warmup', 'pointers', 'dense', 'runway', 'trench', 'detour']

export function GraphPicker({ value, onChange, label = 'Graphe', className = '' }: { value: GraphKey; onChange: (key: GraphKey, first: string) => void; label?: string; className?: string }) {
  const graphs = useApp((s) => s.graphs)
  const lab = useApp((s) => s.lab)
  const pick = (key: string) => onChange(key, (key === 'lab' ? lab : graphs[key]).vertices[0]?.id ?? '')
  return (
    <select className={`field max-w-[210px] ${className}`} value={value} onChange={(e) => pick(e.target.value)} aria-label={label}>
      <optgroup label="Exemples">{PRESET_ORDER.filter((k) => graphs[k] && !graphs[k].of).map((k) => <option key={k} value={k}>{graphs[k].title}</option>)}</optgroup>
      <optgroup label="Et si… à l’aéroport">{PRESET_ORDER.filter((k) => graphs[k]?.of).map((k) => <option key={k} value={k}>{graphs[k].title}</option>)}</optgroup>
      <optgroup label="Le vôtre"><option value="lab">Graphe de l’éditeur ({count(lab.vertices.length, 'sommet')})</option></optgroup>
    </select>
  )
}

/** Where this run came from: honest about recordings and about the Python version. */
export function RunInfo({ trace }: { trace: Trace }) {
  const where = { recorded: `Exécution enregistrée de ${trace.file}`, server: `Exécution de ${trace.file} sur cet ordinateur`, browser: `Exécution de ${trace.file} dans ce navigateur` }[trace.source]
  return (
    <p className="border-t border-line px-3 py-2 text-[13px] leading-snug text-dim">
      {where}, avec Python {trace.python} : {count(trace.counts.lines, 'ligne exécutée', 'lignes exécutées')}.
    </p>
  )
}

export function usePythonStatus() {
  const [status, set] = useState(pythonStatus())
  useEffect(() => onPythonStatus(set), [])
  return status
}
