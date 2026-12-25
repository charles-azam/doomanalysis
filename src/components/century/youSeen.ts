import { sentencesIn, shapesOf, type Life, type Seen } from '../../model/century/life.ts'

/** What a reader has met in the lives dealt so far, kept in this browser only: the sentences as short marks, each as it stood and as somebody remembers it, and how many lives. The oldest marks are forgotten first. */
const key = 'century-seen', most = 6000
function markOf(sentence: string): string {
  let mark = 5381
  for (let k = 0; k < sentence.length; k++) mark = (Math.imul(mark, 33) ^ sentence.charCodeAt(k)) >>> 0
  return mark.toString(36)
}
/** The count comes first, then the marks. */
function read(): { lives: number; marks: string[] } {
  const [head = '', ...rest] = (localStorage.getItem(key) ?? '').split(' ').filter((mark) => mark !== '')
  return head.startsWith('n') && /^n\d+$/.test(head) ? { lives: Number(head.slice(1)), marks: rest } : { lives: 0, marks: head === '' ? [] : [head, ...rest] }
}
export function seenBefore(): Seen {
  const { lives, marks } = read(), known = new Set(marks)
  return { lives: lives, has: (sentence) => known.has(markOf(sentence)) }
}
/** Keeps what a life said. Where only a part of it was shown, that part is named. */
export function keepSeen({ life, shown }: { life: Life; /** The moments that were on the page, by their event numbers. */ shown?: Set<number> }): void {
  const part: Life = shown === undefined ? life : { ...life, quiet: null, moments: life.moments.filter((moment) => shown.has(moment.n)) }
  const { lives, marks } = read(), fresh = new Set([...sentencesIn({ life: part }), ...shapesOf({ life: part })].map(markOf))
  localStorage.setItem(key, [`n${lives + 1}`, ...[...marks.filter((mark) => !fresh.has(mark)), ...fresh].slice(-most)].join(' '))
}
export const forgetSeen = (): void => localStorage.removeItem(key)
