import { useState } from 'react'
import { useApp } from '../app/store'
import type { AlgorithmId } from '../engine/types'
import { compact, NAMES, SERIES, ticks, useWidth } from '../ui/chart'
import { count, num } from '../ui/text'

const BOTH: AlgorithmId[] = ['prim', 'kruskal']

/** Measured by tools/record.py: the two files are run on random graphs and their work is counted. */
export function ScalingChart() {
  const measured = useApp((s) => s.facts.measured)
  const [kind, setKind] = useState<'sparse' | 'dense'>('sparse')
  const [what, setWhat] = useState<'comparisons' | 'lines'>('comparisons')
  const [at, setAt] = useState<number | null>(null)
  const [box, width] = useWidth<HTMLDivElement>()
  const rows = measured.filter((r) => r.kind === kind)
  const H = 300, L = 46, R = 74, T = 12, B = 48, w = Math.max(width, 280)
  const maxX = rows.at(-1)!.n, maxY = Math.max(...rows.flatMap((r) => [r.prim[what], r.kruskal[what]]))
  const yt = ticks(maxY), top = Math.max(maxY, yt.at(-1)!) * 1.03
  const X = (n: number) => L + (n / maxX) * (w - L - R), Y = (v: number) => T + (1 - v / top) * (H - T - B)
  const row = at === null ? null : rows[at]
  const word = what === 'comparisons' ? 'comparaisons de deux poids' : 'lignes Python exécutées'

  return (
    <figure>
      <div className="flex flex-wrap gap-2">
        <div className="seg" role="group" aria-label="Mesure"><button aria-pressed={what === 'comparisons'} onClick={() => setWhat('comparisons')}>Comparaisons de poids</button><button aria-pressed={what === 'lines'} onClick={() => setWhat('lines')}>Lignes exécutées</button></div>
        <div className="seg" role="group" aria-label="Type de graphe"><button aria-pressed={kind === 'sparse'} onClick={() => setKind('sparse')}>3 arêtes par sommet</button><button aria-pressed={kind === 'dense'} onClick={() => setKind('dense')}>Graphe complet</button></div>
      </div>
      <div ref={box} className="relative mt-4" style={{ height: H }}>
        {width > 0 && (
          <svg width={w} height={H} className="block touch-pan-y" role="img" aria-label={`Nombre de ${word} en fonction du nombre de sommets. Pour ${maxX} sommets : Prim ${num(rows.at(-1)!.prim[what])}, Kruskal ${num(rows.at(-1)!.kruskal[what])}.`}
            onPointerMove={(e) => { const x = e.clientX - e.currentTarget.getBoundingClientRect().left; setAt(rows.reduce((b, r, i) => (Math.abs(X(r.n) - x) < Math.abs(X(rows[b].n) - x) ? i : b), 0)) }} onPointerLeave={() => setAt(null)}>
            {yt.map((t) => <g key={t}><line x1={L} x2={w - R} y1={Y(t)} y2={Y(t)} stroke="#20354f" /><text x={L - 8} y={Y(t) + 4} textAnchor="end" fontSize="13" fill="#a9bad0">{compact(t, maxY)}</text></g>)}
            {[0, maxX / 4, maxX / 2, (maxX * 3) / 4, maxX].map((n) => <text key={n} x={X(n)} y={H - 27} textAnchor="middle" fontSize="13" fill="#a9bad0">{n}</text>)}
            <text x={X(maxX / 2)} y={H - 6} textAnchor="middle" fontSize="13" fill="#a9bad0">Nombre de sommets du graphe</text>
            {row && <line x1={X(row.n)} x2={X(row.n)} y1={T} y2={H - B} stroke="#7f95b1" />}
            {BOTH.map((a) => (
              <g key={a}>
                <path d={rows.map((r, i) => `${i ? 'L' : 'M'}${X(r.n)},${Y(r[a][what])}`).join('')} fill="none" stroke={SERIES[a]} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
                {rows.map((r, i) => <circle key={r.n} cx={X(r.n)} cy={Y(r[a][what])} r={at === i ? 6 : 4} fill={SERIES[a]} stroke="#101e33" strokeWidth="2" />)}
                <text x={w - R + 12} y={Y(rows.at(-1)![a][what]) + 5} fontSize="14" fontWeight="700" fill="#e6edf6">{NAMES[a]}</text>
              </g>
            ))}
          </svg>
        )}
        {row && (
          <div className="pointer-events-none absolute top-2 z-10 rounded-md border border-edge bg-page px-3 py-2 text-[14px] shadow-xl" style={X(row.n) > w * 0.55 ? { right: w - X(row.n) + 14 } : { left: X(row.n) + 14 }}>
            <p className="text-soft">{count(row.n, 'sommet')}, {count(row.m, 'arête')}</p>
            {BOTH.map((a) => <p key={a} className="flex items-center gap-2"><span className="h-[3px] w-4 rounded" style={{ background: SERIES[a] }} /><b className="tabular-nums">{num(row[a][what])}</b><span className="text-soft">{NAMES[a]}</span></p>)}
          </div>
        )}
      </div>
      <figcaption className="mt-1 text-[14px] text-soft">
        Nombre de {word}, mesuré pendant l’exécution des deux fichiers Python sur des graphes connexes aléatoires (médiane de cinq graphes par taille).
        {what === 'lines' && ' Le travail interne de la fonction sorted() de Python n’est pas visible ici, ce qui avantage Kruskal.'}
      </figcaption>
      <details className="mt-2 text-[14px]">
        <summary className="cursor-pointer text-cyan">Afficher les valeurs</summary>
        <table className="mt-2 w-full max-w-md text-right tabular-nums">
          <thead><tr className="text-soft"><th className="py-1 font-normal">Sommets</th><th className="font-normal">Arêtes</th><th className="font-normal">Prim</th><th className="font-normal">Kruskal</th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r.n} className="border-t border-line"><td className="py-1">{num(r.n)}</td><td>{num(r.m)}</td><td>{num(r.prim[what])}</td><td>{num(r.kruskal[what])}</td></tr>)}</tbody>
        </table>
      </details>
    </figure>
  )
}
