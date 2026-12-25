/** How the futures end, in five parts: the chart of the front page and the picture of a shared link. A future whose life in 2100 is better than today may have come there through a catastrophe, and is counted apart. */
export type Futures = { futures: number; ending: string[]; /** Everybody killed by 2100, in tens of thousands. */ dead: number[] }
export type EndPart = { id: 'great' | 'better' | 'after' | 'worse' | 'ended'; name: string; gloss: string; color: string; /** A dark mark inside the square: a catastrophe on the way. */ marked: boolean; count: number }

/** A catastrophe is a future in which violence, disease and disasters kill over 100 million people. Three quarters as many died in the Second World War. */
export const catastrophe = 10_000
const parts: Omit<EndPart, 'count'>[] = [
  { id: 'great', name: 'Life is great on average', gloss: 'a life score over 80 of 100', color: '#2f6fbf', marked: false },
  { id: 'better', name: 'Better than today', gloss: 'today the score is 56', color: '#8db8ea', marked: false },
  { id: 'after', name: 'Better, but only after a catastrophe', gloss: 'over 100 million people killed on the way', color: '#8db8ea', marked: true },
  { id: 'worse', name: 'Worse or much poorer than today', gloss: '', color: '#e39a6a', marked: false },
  { id: 'ended', name: 'Civilisation ends', gloss: 'more than half of humanity dies in a year, or machines take over', color: '#161513', marked: false },
]
function partOf({ ending, dead }: { ending: string; dead: number }): EndPart['id'] {
  if (ending === 'war' || ending === 'machines' || ending === 'plague') return 'ended'
  if (ending === 'decline' || ending === 'collapse' || ending === 'ruin') return 'worse'
  return dead > catastrophe ? 'after' : ending === 'abundance' ? 'great' : 'better'
}
export function endParts({ futures }: { futures: Futures }): EndPart[] {
  const counts = new Map<string, number>()
  futures.ending.forEach((ending, at) => { const part = partOf({ ending: ending, dead: futures.dead[at] }); counts.set(part, (counts.get(part) ?? 0) + 1) })
  return parts.map((part) => ({ ...part, count: counts.get(part.id) ?? 0 }))
}
/** The squares of each part, `all` in total: whole squares first, then the largest remainders. */
export function squaresOf({ parts: counted, all }: { parts: EndPart[]; all: number }): number[] {
  const total = counted.reduce((sum, part) => sum + part.count, 0), exact = counted.map((part) => (part.count * all) / total), squares = exact.map(Math.floor)
  const order = exact.map((value, at) => at).sort((a, b) => exact[b] - squares[b] - (exact[a] - squares[a]))
  for (let left = all - squares.reduce((sum, value) => sum + value, 0), k = 0; left > 0; left--, k++) squares[order[k]]++
  return squares
}
