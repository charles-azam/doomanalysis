import { shareOver, topOf } from './deadly.ts'
import { countedAs } from './life-fights.ts'
import { fightsOf } from './life-record.ts'
import { sentencesOf } from './life-words.ts'
import { labelOf, noteOf } from './notes.ts'
import { countedIn, ofHundred, type Odds } from './odds.ts'
import type { Century, EventType, Happening, Setup } from './setup.ts'
import type { Words } from './words.ts'
import { whyFight } from './why-fight.ts'

/** What stands behind a moment of a life: the reason first, then how likely it was, then the sums. */
export type Cause = { n: number; year: number; label: string; because: Cause[] }

/** What moves nothing after it in the engine. Where one of these stands among the causes of an event it is company and no reason, and is not told as one. */
const idle = new Set<EventType>(['election', 'power-changes', 'thread', 'milestone', 'scheduled', 'scheduled-off'])
export function causesOf({ event, century, words, depth }: { event: Happening; century: Century; words: Words; depth: number }): Cause[] {
  const seen = new Set([event.n])
  const behind = (effect: Happening, left: number): Cause[] => effect.because.flatMap((n) => {
    const cause = century.events[n]
    if (!cause || seen.has(n) || idle.has(cause.type)) return []
    seen.add(n)
    return [{ n: n, year: cause.year, label: labelOf({ event: cause, words: words }), because: left > 1 ? behind(cause, left - 1) : [] }]
  })
  return behind(event, depth)
}
/** The fight of a country that an event belongs to, where it was going on before the record begins: which fights are counted as that one. */
function counted({ event, century, setup, words }: { event: Happening; century: Century; setup: Setup; words: Words }): string {
  if (!['conflict-rise', 'conflict-cool', 'conflict-end'].includes(event.type)) return ''
  const iso3 = event.places[0], fight = fightsOf({ century: century, setup: setup, iso3: iso3 }).find((one) => one.foe === null && one.events.some(({ n }) => n === event.n))
  return fight?.began === null ? countedAs({ iso3: iso3, setup: setup, words: words }) : ''
}
/** Where no earlier event led to one, the reason in a few words, and whether it was drawn by chance. Where one did, only what else has to be known. */
export function groundOf({ event, century, words, setup, led }: { event: Happening; century: Century; words: Words; setup: Setup; /** Whether an earlier event led to it. */ led: boolean }): string {
  const fights = counted({ event: event, century: century, setup: setup, words: words })
  if (led) return fights
  const grounds = noteOf({ event: event, century: century, words: words }).because.filter((ground) => ground.n < 0).map((ground) => ground.label)
  if (grounds.length > 0) return `${grounds.join('. ')}.`
  const title = words.divides[event.about ?? '']?.title
  switch (event.type) {
    case 'technology': {
      const years = setup.technologies.find((technology) => technology.id === event.about)?.years
      return `Work on it was already under way in 2026. The year was drawn by chance${years ? `: eight times in ten it was expected between ${years.p10} and ${years.p90}` : ''}.`
    }
    case 'scheduled': return 'It was already in the calendar in 2026.'
    case 'thread': {
      const thread = setup.casts[(event.about ?? '').slice(0, 3)]?.threads.find((entry) => entry.id === event.about)
      return thread === undefined ? 'It was drawn by chance.' : `Whether it would happen was drawn by chance: ${Math.round(thread.chance * 100)} in 100${thread.needs.length > 0 ? ', if nothing stood in its way' : ''}, in a year from ${thread.earliest} to ${thread.latest}.`
    }
    case 'conflict-start': case 'war-start': return `${title === undefined ? 'No earlier event led to it.' : `It grew from a quarrel older than 2025: ${title}.`} Whether and when it came to shooting was drawn by chance, from how often that happens in countries like this one.`
    case 'conflict-rise': return `${fights === '' ? '' : `${fights} `}Every year such fighting has some chance of growing into a war, and it was drawn in this one.`
    case 'conflict-cool': return `${fights === '' ? '' : `${fights} `}Every year a war has some chance of growing smaller, and it was drawn in this one.`
    case 'conflict-end': return `${fights === '' ? '' : `${fights} `}Every year fighting has some chance of ending, and it was drawn in this one.`
    case 'interstate-war': case 'interstate-rise': case 'clash': {
      const why = whyFight({ run: century, event: event, setup: setup, words: words })
      return `${why === null ? 'The two states had no quarrel that we know of, and nothing earlier in this future explains it. Few fights are like that.' : why.text} Whether and when it came to shooting was drawn by chance.`
    }
    case 'hazard': return 'No event led to it. It could have come in any year, and this one was drawn by chance.'
    default: return 'No earlier event led to it. It was drawn by chance, from how often it happens in countries like this one.'
  }
}
/** Once in so many years, for a yearly chance. */
const onceIn = (yearly: number): string => { const years = 1 / yearly; return years < 1.5 ? 'about once a year' : `about once in ${Number(years.toPrecision(2)).toLocaleString('en-US')} years` }
/** How often a danger of nature comes, in words, for whoever does not want the sums: one as deadly as this, in this country. Empty for everything else. */
export function rateOf({ event, setup, century, words }: { event: Happening; setup: Setup; century: Century; words: Words }): string {
  const hazard = event.type === 'hazard' || event.type === 'pandemic' ? setup.hazards.find((entry) => entry.id === event.about) : undefined
  if (!hazard || hazard.yearly <= 0) return ''
  const place = words.names[event.places[0] ?? ''] ?? ''
  if (hazard.general) {
    // The same line as in the engine: how often such a disaster is counted in a country, by its income, its people and its record, and how the dead of those on record are spread.
    const kind = hazard.id.slice(6) as keyof Setup['disasters']['kinds'], { base, income, people, places } = setup.disasters.kinds[kind]
    const at = (event.year - 1 - century.from) * century.ids.length + century.ids.indexOf(event.places[0]), pop = century.series.pop[at], [share, low, high] = setup.disasters.least
    if (!(pop > 0)) return ''
    const often = 1 / (1 + Math.exp(-(base + income * (Math.log(century.series.gdp[at]) - 9) + people * (Math.log(pop) - 16) + (places[event.places[0]] ?? 0)))), least = Math.min(high, Math.max(low, share * pop))
    const sort = setup.disasters.kinds[kind], top = topOf({ kind: sort, worst: setup.disasters.worst, people: pop, least: least })
    const deadly = shareOver({ kind: sort, top: top, times: Math.min(0.999 * top, ((event.size ?? 0) * 0.999) / least) })
    return often * deadly < 1e-5 ? `In ${place} a ${kind} as deadly as this one is expected less than once in 100,000 years.` : `In ${place} a ${kind} as deadly as this one is expected ${onceIn(often * deadly)}.`
  }
  const often = onceIn(hazard.yearly)
  if (hazard.kind === 'pandemic') return `An epidemic of this size is expected ${often}.`
  return `One like it is expected ${often}, and its dead were drawn by chance: from ${Math.round(hazard.deaths.low).toLocaleString('en-US')} to ${Math.round(hazard.deaths.high).toLocaleString('en-US')}, eight times in ten.`
}

/** A sum as it is printed, and whether its parts give what stands behind the equals sign. */
const sums = /(?<![\d.^])(\d[\d,]*(?:\.\d+)?)%? ?([−+×÷]) ?(\d[\d,]*(?:\.\d+)?)%? = (\d[\d,]*(?:\.\d+)?)(%?)/g
export function sumsHold({ text }: { text: string }): boolean {
  const value = (printed: string): number => Number(printed.replaceAll(',', ''))
  return [...text.matchAll(sums)].every(([, first, sign, second, result, cent]) => {
    const [a, b, c] = [value(first), value(second), value(result)]
    // Differences are of the numbers as printed. A product or a quotient may be rounded in its last figure.
    if (sign === '−' || sign === '+') return Math.abs((sign === '−' ? a - b : a + b) - c) < 1e-9 * Math.max(1, a)
    const exact = (sign === '×' ? a * b : a / b), last = 0.5001 * 10 ** -(result.split('.')[1]?.length ?? 0)
    return Math.abs(exact - c) <= last || (cent === '%' && Math.abs(exact * 100 - c) <= last)
  })
}
/** A text of the files without the sentences whose printed sum is off by a rounding. The source keeps the whole of it. */
export const soundOf = ({ text }: { text: string }): string => (sumsHold({ text: text }) ? text : sentencesOf({ text: text }).filter((sentence) => sumsHold({ text: sentence })).join(' '))

/** Below this share of the futures an event at home is said to be rare, beside the event itself. */
export const rareBelow = 0.02
export function rareOf({ kind, place, odds }: { kind: string | null; place: string; odds: Odds | null }): string {
  if (kind === null || odds === null || kind === 'peace treaty') return ''
  const share = odds.ever[kind]?.at(-1), does = countedIn({ odds: odds }).find((entry) => entry.kind === kind)?.does
  if (share === undefined || !does || share >= rareBelow) return ''
  return `${place[0].toUpperCase()}${place.slice(1)} ${does} by ${odds.years.at(-1)} in ${ofHundred({ share: Math.max(share, 0.0001) })}.`
}
