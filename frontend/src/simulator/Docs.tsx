import * as m from 'motion/react-m'
import { useEffect, useRef } from 'react'
import type { Algorithm, Section } from '../engine/types'
import { Icon } from '../ui/icons'

/** After a colon, French continues in lower case. */
const low = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)

export function QuickNote({ section, pinned, following, onFollow, onMore }: { section: Section | undefined; pinned: boolean; following: string; onFollow: () => void; onMore: () => void }) {
  if (!section) return <p className="p-3 text-[14px] text-dim">Cliquez sur une ligne de code pour lire à quoi sert sa section.</p>
  const q = section.quick
  return (
    <div className="flex h-full flex-col px-3 py-2.5">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-[15px]">{section.title}</h3>
        <span className="shrink-0 text-[13px] text-dim">{section.first === section.last ? `ligne ${section.first}` : `lignes ${section.first} à ${section.last}`}</span>
      </div>
      {q ? (
        <p className="mt-1.5 min-h-0 flex-1 overflow-auto text-[14px] leading-[1.45] text-[#cbd8e7]">
          {q.does} {q.why} <span className="text-soft">Utilise :</span> {low(q.uses)} <span className="text-soft">Effet :</span> {low(q.changes)}
        </p>
      ) : <p className="mt-1.5 flex-1 text-[14px] text-soft">Ce fichier n’a pas encore d’explication rédigée. La phrase sous le graphe décrit quand même chaque étape.</p>}
      <div className="mt-2 flex items-center gap-2">
        <button className="btn" style={{ minHeight: 34 }} onClick={onMore} disabled={!section.detail}><Icon name="book" size={17} />Explication détaillée</button>
        {pinned && <button className="btn btn-quiet" style={{ minHeight: 34 }} onClick={onFollow}>Revenir {following}</button>}
      </div>
    </div>
  )
}

const Part = ({ title, children }: { title: string; children: string }) => (
  <div><h4 className="text-[14px] font-bold text-cyan">{title}</h4><p className="mt-0.5 text-[#cbd8e7]">{children}</p></div>
)

/** The expandable documentation: every section of the file, instruction by instruction. */
export function DocDrawer({ algorithm, section, onPick, onClose }: { algorithm: Algorithm; section: Section | undefined; onPick: (s: Section) => void; onClose: () => void }) {
  const d = section?.detail
  const nav = useRef<HTMLElement>(null)
  useEffect(() => {
    const on = nav.current?.querySelector<HTMLElement>('[aria-pressed=true]')
    if (on) nav.current!.scrollTo({ left: on.offsetLeft - nav.current!.offsetLeft - 60, behavior: 'smooth' })
  }, [section?.id])
  return (
    <m.aside initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ duration: 0.22, ease: [0.2, 0.7, 0.2, 1] }} className="absolute inset-y-0 right-0 z-30 flex w-full max-w-[560px] flex-col border-l border-edge bg-panel shadow-[-24px_0_48px_rgb(0_0_0/.45)]" aria-label="Explication détaillée"
      onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <header className="flex items-center justify-between gap-3 border-b border-line py-2 pl-4 pr-2">
        <h2 className="text-[17px]">Explication de {algorithm.file}</h2>
        <button className="btn btn-quiet btn-icon" onClick={onClose} aria-label="Fermer l’explication" autoFocus><Icon name="cross" /></button>
      </header>
      <nav ref={nav} className="flex gap-1 overflow-x-auto border-b border-line px-3 py-2" aria-label="Sections du code">
        {algorithm.sections.map((s) => (
          <button key={s.id} onClick={() => onPick(s)} aria-pressed={s.id === section?.id} className="shrink-0 rounded px-2.5 py-1.5 text-[13px] text-soft hover:bg-raised aria-pressed:bg-[#1d4258] aria-pressed:text-ink">{s.title.split(/\s*:/)[0]}</button>
        ))}
      </nav>
      <div className="min-h-0 flex-1 space-y-4 overflow-auto px-4 py-4 text-[15px]">
        <h3 className="text-[19px]">{section?.title}</h3>
        {d ? (
          <>
            <ol className="space-y-3">
              {d.steps.map(([code, text]) => (
                <li key={code}>
                  <code className="code block overflow-x-auto rounded bg-stage px-3 py-1.5 text-[#dbe7f5]">{code}</code>
                  <p className="mt-1 text-[#cbd8e7]">{text}</p>
                </li>
              ))}
            </ol>
            <Part title="Comportement de la boucle">{d.loop}</Part>
            <Part title="Conditions">{d.conditions}</Part>
            <Part title="Structures de données">{d.structures}</Part>
            <Part title="Le raisonnement mathématique">{d.math}</Part>
            <Part title="Ce que montre le graphe">{d.visual}</Part>
          </>
        ) : <p className="text-soft">Cette section n’a pas d’explication rédigée.</p>}
      </div>
    </m.aside>
  )
}
