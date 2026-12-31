/** The colours of the world map: classes with round edges, the same in every year, so that a colour keeps its meaning as time runs. */
export type Sense = /** More of it is a better life. */ 'better' | /** More of it is a worse one. */ 'worse' | /** Neither: the darker, the more. */ 'more'
export type Step = { /** The lowest figure of the class; the first class has none. */ from: number; color: string }
/** From the worst life to the best: the colours of the globe of the front page. */
const lives = ['#a8322c', '#e39a6a', '#efe0b9', '#8db8ea', '#2f6fbf']
/** From little to much. Each is darker than the one before by the same amount, and stays apart from it for a reader who does not see red or green. */
const amounts = ['#fbf2b8', '#cbe281', '#87ce7f', '#4ab488', '#14938d', '#1a6e8d', '#20487a', '#162351']
/** On either side of zero, from the largest loss to the largest gain. */
const signed = { below: ['#693a10', '#9c601d', '#ca9246', '#ebcd95'], above: ['#93d9dc', '#40b1b4', '#107c90', '#1a4075'] }
export const noFigure = '#e6e6e0'

/** The round number next to a figure: 1, 2 or 5 times a power of ten. */
export function round({ value }: { value: number }): number {
  if (value === 0) return 0
  const size = 10 ** Math.floor(Math.log10(Math.abs(value))), head = Math.abs(value) / size
  return Math.sign(value) * Number(((head < 1.5 ? 1 : head < 3.5 ? 2 : head < 7.5 ? 5 : 10) * size).toPrecision(1))
}
/** The round edges, each at least twice the one before, that leave the figures of one class as few times apart as they can be. `weight` is how much more a large figure counts than a small one. */
function multiplesOf({ sorted, count, weight }: { sorted: readonly number[]; count: number; weight: number }): number[] {
  const figures = sorted.filter((value) => value > 0), top = figures[figures.length - 1], lowest = Math.floor(Math.log10(figures[0]))
  const rounds = Array.from({ length: Math.floor(Math.log10(top)) - lowest + 1 }, (_, at) => lowest + at)
    .flatMap((power) => [1, 2, 3, 5].map((head) => Number(`${head}e${power}`))).filter((edge) => edge > figures[0] && edge < top)
  // Running sums give the spread of any run of figures at once. How many times apart two figures are is the distance between their logarithms.
  const sums = [[0, 0, 0]]
  for (const value of figures) {
    const counted = (value / top) ** weight, size = Math.log(value), [all, first, second] = sums[sums.length - 1]
    sums.push([all + counted, first + counted * size, second + counted * size * size])
  }
  const spread = (from: number, to: number): number => { const [all, first, second] = sums[to].map((sum, at) => sum - sums[from][at]); return all > 0 ? second - (first * first) / all : 0 }
  const start = rounds.map((edge) => figures.findIndex((value) => value >= edge))
  type Cut = { cost: number; edges: number[] }
  const none: Cut = { cost: Number.POSITIVE_INFINITY, edges: [] }, better = (best: Cut, cut: Cut): Cut => (cut.cost < best.cost ? cut : best)
  // The best cuts that end on each edge, with one edge more at every turn.
  let cuts: Cut[] = rounds.map((edge, at) => ({ cost: spread(0, start[at]), edges: [edge] }))
  for (let edges = 2; edges <= count; edges++) {
    cuts = rounds.map((edge, at) => rounds.slice(0, at).map((before, k) => (edge < 2 * before ? none : { cost: cuts[k].cost + spread(start[k], start[at]), edges: [...cuts[k].edges, edge] })).reduce(better, none))
  }
  return cuts.map((cut, at) => ({ cost: cut.cost + spread(start[at], figures.length), edges: cut.edges })).reduce(better, none).edges
}
/** The edges of the classes: even steps where the figures lie close together, multiples where the largest are many times the others, and the same edges on both sides of zero where some lie below it.
 * A rate has up to five classes. An amount has up to eight, most of them for the large countries: China is thousands of times Tonga, and has to stay apart from France. */
export function edgesOf({ values, rate }: { values: readonly number[]; rate: boolean }): number[] {
  const upward = (a: number, b: number): number => a - b, sorted = [...values].sort(upward), weight = rate ? 0.4 : 0.7
  const place = (list: readonly number[], share: number): number => list[Math.min(list.length - 1, Math.floor(share * list.length))]
  const farApart = (list: readonly number[]): boolean => place(list, 0.9) > 3 * place(list, 0.5)
  // An edge with every figure on one side of it tells nothing.
  const useful = (edges: number[]): number[] => [...new Set(edges)].sort(upward).filter((edge) => sorted[0] < edge && edge < sorted[sorted.length - 1])
  if (place(sorted, 0.08) < 0) {
    const sizes = sorted.map(Math.abs).sort(upward)
    const edges = farApart(sizes) ? multiplesOf({ sorted: sizes, count: rate ? 2 : 3, weight: weight }) : [0.5, 0.85].map((share) => round({ value: place(sizes, share) }))
    return useful([...edges.map((edge) => -edge), 0, ...edges])
  }
  if (farApart(sorted)) {
    const times = sorted[sorted.length - 1] / place(sorted.filter((value) => value > 0), 0.5)
    return multiplesOf({ sorted: sorted, count: rate ? 4 : Math.min(7, Math.max(4, 2 + Math.round(Math.log(times) / Math.log(3)))), weight: weight })
  }
  const low = Math.max(0, place(sorted, 0.12)), step = round({ value: (place(sorted, 0.9) - low) / 3 }) || 1, near = Math.max(step, Math.round(low / step) * step)
  // The last class starts below the top of the figures: towns hold 100% of the people of a city state, and nobody has more.
  const first = near > step && near + 3 * step >= place(sorted, 0.98) ? near - step : near
  return useful([0, 1, 2, 3].map((k) => Number((first + k * step).toPrecision(6))))
}
export function stepsOf({ edges, sense }: { edges: readonly number[]; sense: Sense }): Step[] {
  const many = edges.length + 1, zero = edges.indexOf(0)
  const spaced = ({ colors, at, of }: { colors: readonly string[]; at: number; of: number }): string => colors[of === 1 ? Math.floor(colors.length / 2) : Math.round((at * (colors.length - 1)) / (of - 1))]
  const colorAt = (at: number): string => {
    if (sense !== 'more') return spaced({ colors: sense === 'better' ? lives : [...lives].reverse(), at: at, of: many })
    if (zero === -1) return spaced({ colors: amounts, at: at, of: many })
    // The same distance from zero has the same depth on both sides.
    const deep = Math.max(zero + 1, many - zero - 1)
    return at <= zero ? spaced({ colors: signed.below, at: deep - 1 - (zero - at), of: deep }) : spaced({ colors: signed.above, at: at - zero - 1, of: deep })
  }
  return [Number.NEGATIVE_INFINITY, ...edges].map((from, at) => ({ from: from, color: colorAt(at) }))
}
export const colorIn = ({ steps, value }: { steps: readonly Step[]; value: number | null | undefined }): string => (value == null ? noFigure : steps.findLast((step) => value >= step.from)!.color)
