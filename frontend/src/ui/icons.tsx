import type { SVGProps } from 'react'

const P = {
  play: 'M7 4.5v15l12-7.5z', pause: 'M7 5h3.5v14H7zM13.5 5H17v14h-3.5z',
  next: 'M9 5l7 7-7 7', prev: 'M15 5l-7 7 7 7', restart: 'M4 12a8 8 0 1 0 2.6-5.9M4 4v5h5',
  check: 'M5 12.5l4.5 4.5L19 7.5', cross: 'M6 6l12 12M18 6L6 18', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14',
  menu: 'M4 7h16M4 12h16M4 17h16', screen: 'M3 5h18v11H3zM8 20h8M12 16v4', book: 'M4 5.5C7 4 10 4.5 12 6c2-1.5 5-2 8-.5V19c-3-1.5-6-1-8 .5-2-1.5-5-2-8-.5zM12 6v13.5',
  left: 'M4 12a8 8 0 1 1 8 8M4 12l-2.5-3M4 12l3-2.5', right: 'M20 12a8 8 0 1 0-8 8M20 12l2.5-3M20 12l-3-2.5',
  undo: 'M4 9h11a5 5 0 0 1 0 10h-5M8.5 4.5L4 9l4.5 4.5', redo: 'M20 9H9a5 5 0 0 0 0 10h5M15.5 4.5L20 9l-4.5 4.5', trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13',
  move: 'M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3',
  link: 'M6 18a2.5 2.5 0 1 0 0-.01M18 6a2.5 2.5 0 1 0 0-.01M7.8 16.2L16.2 7.8', dice: 'M4 4h16v16H4zM8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01',
  plane: 'M12 2.5c1 0 1.6 1.2 1.6 3v4l7.4 4.4v2l-7.4-2.2v4.1l2.2 1.7v1.6L12 20l-3.8 1.1v-1.6l2.2-1.7v-4.1L3 15.9v-2l7.4-4.4v-4c0-1.8.6-3 1.6-3z',
  notes: 'M5 4h14v16H5zM8.5 9h7M8.5 13h7M8.5 17h4', info: 'M12 11v6M12 7.5h.01M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', clock: 'M12 7v5l3.5 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z',
} as const
export type IconName = keyof typeof P
const solid: IconName[] = ['play', 'pause', 'plane']

export function Icon({ name, size = 20, ...rest }: { name: IconName; size?: number } & SVGProps<SVGSVGElement>) {
  const filled = solid.includes(name)
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill={filled ? 'currentColor' : 'none'} stroke={filled ? 'none' : 'currentColor'}
      strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>
      <path d={P[name]} />
    </svg>
  )
}
