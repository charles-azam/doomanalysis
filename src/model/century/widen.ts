import type { Score } from './replay.ts'

/**
 * How much wider or narrower each range of the world must be to hold what it says, learned from the starts in the past: one factor for each line, on the distance from the middle to each end.
 * A range can hold the last year and miss most of the way there, so every year between a start and 2025 is a case. The factors are rough: the starts overlap, so the years are far fewer cases than their number.
 * The starts of 1980 and 1985 had no earlier start to learn the widths of their own ranges from (tune.ts). Their ranges are not of the kind that is drawn from 2025 on, so they teach no factor: `ready` leaves them out.
 * The starts end where the futures begin, so nothing here knows what comes after 2025. How such factors do on years they never saw is told by `blind`.
 */

/**
 * Amounts that are always above zero miss by a share of themselves: twice too high is as far as half. Their distances are taken in logarithms.
 * `plain` is for what has no such floor or stops at a limit: years of life, which move by years and never double, degrees, shares, and changes in per cent, which can fall below zero.
 */
export type Scale = 'log' | 'plain'
export type Bounds = readonly [low: number, middle: number, high: number]
/** One line of the world: how many of its years lay inside the 80% range, and the factor its past asks for. */
export type Stretch = { id: string; name: string; years: number; inside: number; factor: number }
type Line = Pick<Score['paths'][number], 'id' | 'name' | 'low' | 'middle' | 'high' | 'truth'>
export type Past = Pick<Score, 'from'> & { paths: readonly Line[] }
type Case = { id: string; truth: number; range: Bounds }

/** The share of the truths that an 80% range should hold. */
const wanted = 0.8
/** The totals and lines that count fighting. Violence and the rest are never counted together: too narrow for one and too wide for the other add up to a share that looks right. */
const fights = new Set(['conflicts', 'countries', 'now', 'war', 'coups', 'states', 'stateWars', 'conflict'])
export const groups = ['violence', 'rest'] as const
export type Group = (typeof groups)[number]
export const groupOf = ({ id }: { id: string }): Group => (fights.has(id) ? 'violence' : 'rest')
/** How carbon warms the world was itself read off the warming of these years (IPCC 2021). A range that holds them proves nothing, so it is not narrowed. */
const known = new Set(['warming'])

export function widen({ range: [low, middle, high], factor, scale }: { range: Bounds; factor: number; scale: Scale }): [low: number, middle: number, high: number] {
  if (scale === 'log' && low > 0) return [middle * (low / middle) ** factor, middle, middle * (high / middle) ** factor]
  // A count whose range reaches zero has no logarithm there: its distances stay plain and it stops at zero.
  const end = middle - factor * (middle - low)
  return [scale === 'log' ? Math.max(0, end) : end, middle, middle + factor * (high - middle)]
}
export const scaleOf = ({ id }: { id: string }): Scale => (id === 'life' || id === 'clean' || id === 'warming' || id === 'democracy' ? 'plain' : 'log')

/** Every year of one line, or of all, after each start and up to a last year. The states of the first year are a part of all countries and count once. */
const casesOf = ({ starts, id, until = Infinity }: { starts: readonly Past[]; id?: string; until?: number }): Case[] => starts.flatMap((start) => start.paths.filter((path) => path.id !== 'states' && (id === undefined || path.id === id)).flatMap((path) =>
  path.truth.flatMap((truth, k): Case[] => (k === 0 || start.from + k > until ? [] : [{ id: path.id, truth: truth, range: [path.low[k], path.middle[k], path.high[k]] }]))))
const linesOf = ({ starts }: { starts: readonly Past[] }): Line[] => [...new Map(starts.flatMap((start) => start.paths.map((path) => [path.id, path] as const))).values()].filter((path) => path.id !== 'states')
const heldBy = ({ cases, factor }: { cases: readonly Case[]; factor: number }): number => cases.filter(({ id, truth, range }) => { const wide = widen({ range: range, factor: factor, scale: scaleOf({ id: id }) }); return truth >= wide[0] && truth <= wide[2] }).length
/**
 * The smallest factor, to a hundredth, that holds eight truths in ten. A range that held more asks for less than 1 and gets half of it, as a ratio: the years are few separate cases, and on starts it had not seen
 * the whole step left the range of life expectancy with six years in ten. Never over 10: a truth of zero below a range that starts at one is out of reach of any factor.
 */
function learned({ cases }: { cases: readonly Case[] }): number {
  if (cases.length === 0) return 1
  let hundredths = 5
  while (hundredths < 1000 && heldBy({ cases: cases, factor: hundredths / 100 }) < wanted * cases.length) hundredths++
  return hundredths >= 100 ? hundredths / 100 : cases.every(({ id }) => known.has(id)) ? 1 : Math.round(100 * Math.sqrt(hundredths / 100)) / 100
}
/** The starts whose ranges were already stretched by what an earlier start missed. */
export const ready = <Start extends { from: number }>({ starts }: { starts: readonly Start[] }): Start[] => starts.filter((start) => start.from >= 1990)
export const stretches = ({ starts }: { starts: readonly Past[] }): Stretch[] => linesOf({ starts: starts }).map(({ id, name }) => {
  const cases = casesOf({ starts: starts, id: id })
  return { id: id, name: name, years: cases.length, inside: heldBy({ cases: cases, factor: 1 }), factor: learned({ cases: cases }) }
})

export type Unseen = { years: number; before: number; after: number; alike: number }
/**
 * How the factors do on years they never saw: each start from the second that is `ready` takes the factors that the ready starts before it had asked for by its own first year. Counted apart for violence and for the rest.
 * `alike` is the version not used: one factor for all lines.
 */
export function blind({ starts }: { starts: readonly Past[] }): { from: number[] } & Record<Group, Unseen> {
  const [, ...tested] = ready({ starts: [...starts].sort((a, b) => a.from - b.from) })
  const rows = tested.flatMap((start) => {
    const earlier = ready({ starts: starts }).filter((entry) => entry.from < start.from), all = learned({ cases: casesOf({ starts: earlier, until: start.from }) })
    return linesOf({ starts: [start] }).map(({ id }) => {
      const cases = casesOf({ starts: [start], id: id }), factor = learned({ cases: casesOf({ starts: earlier, id: id, until: start.from }) })
      return { group: groupOf({ id: id }), years: cases.length, before: heldBy({ cases: cases, factor: 1 }), after: heldBy({ cases: cases, factor: factor }), alike: heldBy({ cases: cases, factor: all }) }
    })
  })
  const of = (group: Group): Unseen => rows.filter((row) => row.group === group).reduce((all, row) => ({ years: all.years + row.years, before: all.before + row.before, after: all.after + row.after, alike: all.alike + row.alike }), { years: 0, before: 0, after: 0, alike: 0 })
  return { from: tested.map((start) => start.from), violence: of('violence'), rest: of('rest') }
}
/** A range of one line of the futures, as wide as the starts in the past ask for. `whole` keeps counts whole. */
export function asked({ range, id, starts, whole = false }: { range: Bounds; id: string; starts: readonly Past[]; whole?: boolean }): { range: Bounds; factor: number } {
  const factor = stretches({ starts: ready({ starts: starts }) }).find((row) => row.id === id)?.factor ?? 1, wide = widen({ range: range, factor: factor, scale: scaleOf({ id: id }) })
  return { range: whole ? [Math.round(wide[0]), Math.round(wide[1]), Math.round(wide[2])] : wide, factor: factor }
}
