import { useEffect, useRef, useState } from 'react'
import { num } from './text'

/** Colours of the two algorithms in charts. Checked for colour-blind separation on the panel colour. */
export const SERIES = { prim: '#35a9c9', kruskal: '#8b5fe0' } as const
export const NAMES = { prim: 'Prim', kruskal: 'Kruskal' } as const

/** Width of an element, so charts can be drawn at their real size. */
export function useWidth<T extends HTMLElement>(): [React.RefObject<T | null>, number] {
  const ref = useRef<T>(null)
  const [w, setW] = useState(0)
  useEffect(() => {
    const ro = new ResizeObserver(() => setW(ref.current?.clientWidth ?? 0))
    if (ref.current) ro.observe(ref.current)
    return () => ro.disconnect()
  }, [])
  return [ref, w]
}

export function ticks(max: number, count = 4): number[] {
  const raw = max / count, mag = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((s) => s >= raw)!
  return Array.from({ length: Math.floor(max / step) + 1 }, (_, i) => i * step)
}
export const compact = (n: number, max: number) => (max >= 10000 ? (n ? `${num(+(n / 1000).toFixed(1))} k` : '0') : num(n))
