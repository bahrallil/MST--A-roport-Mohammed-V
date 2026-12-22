/** French number format, with an ordinary no-break space between the thousands. */
export const num = (n: number) => n.toLocaleString('fr').replace(/\u202f/g, '\u00a0')

/** « 1 sommet », « 8 sommets »: in French, 0 and 1 take the singular. */
export const count = (n: number, one: string, many = `${one}s`) => `${num(n)}\u00a0${n > 1 ? many : one}`

/** The plural ending that goes with a number. */
export const s = (n: number) => (n > 1 ? 's' : '')
