/**
 * How a passage of a written history is set. In its text a line break begins a new line, a line break and a tab a line in the other voice (a reply, a note under
 * a letter, whoever answers a call), and an empty line after the first line sets that one apart: where and when a letter was written. No word is needed for it,
 * so whatever counts, checks or corrects the words reads them as before.
 */
export type Line = { voice: 'head' | 'own' | 'other'; text: string }

/** A part that was struck out or put in (revise.ts), cut where a line ends, so that each line holds its own. */
const byLine = (content: string): string => content.replace(/\[([-+])([^]*?)\1\]/g, (_, sign: string, inner: string) => inner.split(/(\s*\n\s*)/).map((part, k) => (k % 2 === 1 || part === '' ? part : `[${sign}${part}${sign}]`)).join(''))
export function linesOf({ content }: { content: string }): Line[] {
  const parts = byLine(content).split(/( *\n[\n\t ]*)/)
  return parts.flatMap((text, k): Line[] => {
    if (k % 2 === 1 || text.trim() === '') return []
    const before = parts[k - 1] ?? '', after = parts[k + 1] ?? ''
    return [{ voice: k === 0 && /\n\n/.test(after) ? 'head' : before.includes('\t') ? 'other' : 'own', text: text }]
  })
}
/** The words of a text in one line, for a place that has no room for its setting. */
export const inOneLine = (content: string): string => content.replace(/\s*\n\s*/g, ' ')
