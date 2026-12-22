import { useEffect, useRef } from 'react'
import { useApp } from '../app/store'
import { Icon } from '../ui/icons'
import { LESSONS } from './lessons'

const open = (id: string) => useApp.setState({ lesson: id })

export default function LearnPage() {
  const id = useApp((s) => s.lesson)
  const presenting = useApp((s) => s.present.on) // the talk has its own navigation, so the picture gets the space
  const i = Math.max(0, LESSONS.findIndex((l) => l.id === id)), l = LESSONS[i]
  const page = useRef<HTMLDivElement>(null), nav = useRef<HTMLElement>(null)
  useEffect(() => {
    page.current?.scrollTo({ top: 0 })
    nav.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' })
  }, [id])

  return (
    <div className="flex h-full flex-col wide:flex-row">
      {!presenting && <nav ref={nav} className="shrink-0 overflow-auto border-line bg-panel max-wide:flex max-wide:border-b max-wide:px-2 wide:w-[232px] wide:border-r wide:py-3" aria-label="Leçons">
        {LESSONS.map((x) => (
          <button key={x.id} onClick={() => open(x.id)} aria-current={x.id === l.id ? 'page' : undefined}
            className="block shrink-0 whitespace-nowrap px-4 py-2 text-left text-[15px] text-soft hover:text-ink aria-[current=page]:text-ink max-wide:border-b-[3px] max-wide:border-transparent max-wide:py-3 max-wide:aria-[current=page]:border-cyan wide:w-full wide:border-l-[3px] wide:border-transparent wide:aria-[current=page]:border-cyan wide:aria-[current=page]:bg-raised">
            {x.short}
          </button>
        ))}
      </nav>}
      <div ref={page} className="min-h-0 flex-1 overflow-auto">
        <article className={`mx-auto grid gap-x-10 gap-y-6 px-4 py-6 mid:h-full mid:grid-cols-2 mid:gap-x-6 wide:h-full wide:px-8 ${presenting ? 'max-w-[1680px] wide:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] wide:py-6' : 'max-w-[1240px] wide:grid-cols-2 wide:py-8 2xl:max-w-[1560px] 2xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]'}`}>
          <div className="flex min-h-0 flex-col">
           <div className="min-h-0 flex-1 mid:overflow-auto wide:overflow-auto wide:pr-1">
            <h1 className="text-[27px] wide:text-[30px] 2xl:text-[36px]">{l.title}</h1>
            <div className="mt-4 space-y-3.5 text-[16px] leading-[1.62] text-[#cbd8e7] 2xl:text-[18px]">{l.text}</div>
            <p className="mt-6 rounded-md bg-raised px-4 py-3 text-[16px] font-bold leading-snug 2xl:text-[18px]">{l.point}</p>
           </div>
            {!presenting && <div className="flex flex-wrap gap-2 pt-5 max-wide:hidden mid:flex"><Steps i={i} /></div>}
          </div>
          <div className="min-h-0 mid:h-full wide:h-full"><l.Figure key={l.id} /></div>
          {!presenting && <div className="flex flex-wrap gap-2 mid:hidden wide:hidden"><Steps i={i} /></div>}
        </article>
      </div>
    </div>
  )
}

function Steps({ i }: { i: number }) {
  return (
    <>
      {i > 0 && <button className="btn" onClick={() => open(LESSONS[i - 1].id)}><Icon name="prev" size={17} />{LESSONS[i - 1].short}</button>}
      {i < LESSONS.length - 1 && <button className="btn btn-main" onClick={() => open(LESSONS[i + 1].id)}>{LESSONS[i + 1].short}<Icon name="next" size={17} /></button>}
    </>
  )
}
