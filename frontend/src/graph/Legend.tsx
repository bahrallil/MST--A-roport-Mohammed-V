import { WeightPlate } from './Plates'

const ITEMS = [
  { state: 'tree', text: 'dans l’arbre' },
  { state: 'look', text: 'examinée' },
  { state: 'frontier', text: 'candidate' },
  { state: 'rejected', text: 'crée un cycle' },
] as const

export function Legend({ only }: { only?: readonly string[] }) {
  return (
    <ul className="flex flex-wrap gap-x-1.5 gap-y-1 rounded-md border border-line bg-page/90 px-2 py-1.5 text-[13px] text-soft max-sm:hidden [@media(max-height:34rem)]:hidden" aria-label="Couleurs des arêtes">
      {ITEMS.filter((i) => !only || only.includes(i.state)).map((i) => (
        <li key={i.state} className="flex items-center gap-1.5"><span className="inline-flex origin-left scale-[.82]"><WeightPlate weight={5} look={{ state: i.state }} /></span><span className="-ml-1">{i.text}</span></li>
      ))}
    </ul>
  )
}
