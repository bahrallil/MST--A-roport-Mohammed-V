import type { ReactNode } from 'react'

const TOKEN = /(#.*$)|("""[\s\S]*?"""|"""|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|\b(def|return|for|in|while|if|elif|else|not|and|or|is|None|True|False|break|continue|lambda|import|from|as|class|pass|raise|try|except|finally|with|yield|global|nonlocal|assert|del)\b|\b(len|sorted|float|int|range|set|list|dict|tuple|min|max|sum|print|enumerate|zip|append|add|pop|heappush|heappop)\b(?=\()|\b(\d+(?:\.\d+)?)\b/g

/** A small Python highlighter. `inText` marks lines inside a docstring. */
export function tokens(line: string, inText: boolean): ReactNode[] {
  if (inText) return [<span key="t" className="com">{line}</span>]
  const out: ReactNode[] = []
  let at = 0
  const name = /^(\s*def\s+)(\w+)/.exec(line)
  for (const m of line.matchAll(TOKEN)) {
    if (m.index > at) out.push(line.slice(at, m.index))
    const cls = m[1] ? 'com' : m[2] ? 'str' : m[3] ? 'kw' : m[4] ? 'bi' : 'num'
    out.push(<span key={m.index} className={cls}>{m[0]}</span>)
    at = m.index + m[0].length
    if (name && m[0] === 'def') {
      out.push(line.slice(at, name[1].length), <span key="fn" className="fn">{name[2]}</span>)
      at = name[0].length
    }
  }
  out.push(line.slice(at))
  return out
}

/** Which lines belong to a triple-quoted text. */
export function docLines(source: string): boolean[] {
  let open = false
  return source.split('\n').map((line) => {
    const marks = line.split('"""').length - 1
    const inside = open || marks > 0
    if (marks % 2 === 1) open = !open
    return inside
  })
}
