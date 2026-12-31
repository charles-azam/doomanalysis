import { owedTo, type Book } from '../../model/century/book.ts'
import { hungerOf, inWords, lossOf, people, slowDeadOf } from '../../model/century/measure.ts'
import type { Century, Happening } from '../../model/century/setup.ts'
import { blank, gradeOf, grades } from '../../model/century/grades.ts'

/** A year in which more than ten million people were killed: how many, their share of everyone alive the year before, and the share of its people each country lost, per thousand, in the order of the engine. */
export type Toll = { year: number; dead: number; share: number; lost: number[] }
/** A war that killed more than ten million over its years, without any one of them standing out: its first and last year, and its dead. */
export type LongWar = { from: number; to: number; dead: number; places: string[] }
const many = 1e7

/** What ended a war between two states: its end, or nuclear weapons. The end of a later fight between the two, which may never have been a war and killed a few, is not its own. */
export function endOf({ run, war }: { run: Century; war: Happening }): Happening | undefined {
  const pair = [...war.places].sort().join()
  return run.events.find((other) => other.n > war.n && (other.type === 'interstate-end' || other.type === 'nuclear-use') && other.because.includes(war.n) && [...other.places].sort().join() === pair)
}

/** The great years of death in a century, with the figures its book gives. */
export function tollsOf({ run, book }: { run: Century; book?: Book }): Toll[] {
  const n = run.ids.length, { pop, killed } = run.series
  return run.world.flatMap((now, k) => {
    const dead = run.ids.reduce((sum, _, i) => sum + killed[k * n + i], 0)
    if (k === 0 || dead <= many) return []
    // Where one event killed nearly all of them, the year goes by its figure, so that the chart, the film and the text give the same one.
    const own = run.events.filter((event) => event.year === now.year && event.type !== 'epidemic').map((event) => deadOf({ event: event, run: run, book: book })).find((count) => count > 0.9 * dead && count < 1.1 * dead)
    return [{ year: now.year, dead: Math.round(own ?? dead), share: Math.min(1, dead / run.world[k - 1].pop), lost: run.ids.map((_, i) => Math.round((1000 * killed[k * n + i]) / Math.max(1, pop[k * n + i] + killed[k * n + i]))) }]
  })
}

/** The long wars of a century, between states and inside them. The years that have a mark of their own are not counted again. */
export function longWarsOf({ run, tolls }: { run: Century; tolls: Toll[] }): LongWar[] {
  const n = run.ids.length, last = (run.stopped ?? run.to + 1) - 1, marked = new Set(tolls.map((toll) => toll.year))
  const famines = run.events.filter((event) => event.type === 'famine').map((event) => ({ iso3: event.places[0], ...hungerOf({ century: run, event: event }) }))
  const starved = (iso3: string, year: number): number => famines.reduce((sum, famine) => sum + (famine.iso3 === iso3 && year >= famine.from && year <= famine.to ? famine.yearly : 0), 0)
  const lostIn = ({ places, from, to }: { places: string[]; from: number; to: number }): number => {
    let dead = 0
    for (let year = from; year <= to; year++) if (!marked.has(year)) for (const iso3 of places) dead += Math.max(0, run.series.killed[(year - run.from) * n + run.ids.indexOf(iso3)] - starved(iso3, year))
    return dead
  }
  const between = run.events.filter((event) => event.type === 'interstate-war' || event.type === 'interstate-rise').map((event): LongWar => {
    const end = endOf({ run: run, war: event })
    const to = end?.year ?? last
    return { from: event.year, to: to, places: event.places.slice(0, 2), dead: Math.min(end?.type === 'interstate-end' ? (end.size ?? Infinity) : Infinity, lostIn({ places: event.places.slice(0, 2), from: event.year, to: to })) }
  })
  const inside = run.ids.flatMap((iso3, i): LongWar[] => {
    const wars: LongWar[] = []
    for (let year = run.from + 1, from = 0; year <= last + 1; year++) {
      const fights = year <= last && run.series.civil[(year - run.from) * n + i] === 2
      if (fights && from === 0) from = year
      if (!fights && from > 0) { wars.push({ from: from, to: year - 1, places: [iso3], dead: Array.from({ length: year - from }, (_, k) => from + k).reduce((sum, when) => sum + (marked.has(when) ? 0 : run.series.fallen[(when - run.from) * n + i]), 0) }); from = 0 }
    }
    return wars
  })
  return [...between, ...inside].filter((war) => war.dead > many).sort((a, b) => b.dead - a.dead)
    // Two entries of one war are one war.
    .filter((war, k, all) => !all.slice(0, k).some((other) => other.from <= war.to && war.from <= other.to && other.places.some((iso3) => war.places.includes(iso3))))
}

/** A count as a sentence gives it: 12 million, or twelve million. */
function written({ count }: { count: number }): RegExp {
  const said = people(count), [, whole, unit] = /^(\d+) (billion|million)$/.exec(said) ?? []
  return new RegExp(`(?<![\\w.,-])(${[said.replace('.', '\\.'), ...(whole === undefined ? [] : [`${inWords(Number(whole))} ${unit}`])].join('|')})(?![\\w-])`, 'i')
}
/**
 * The people an event killed, where the record counts them: for a war between states, a famine and a slow epidemic, in all its years. For the rest it is the figure of the text:
 * the dead of the whole year (lossOf) where the text gives that one, as the program does, and else the event's own count, by which the written histories go. The globe, the chart and the text then never differ.
 */
export function deadOf({ event, run, book }: { event: Happening; run: Century; book?: Book }): number {
  if (['nuclear-use', 'pandemic', 'hazard', 'ruin'].includes(event.type) || (event.type === 'ai' && event.about === 'escape')) {
    const year = lossOf({ century: run, event: event }), own = event.size ?? 0
    if (book === undefined || own === 0 || people(year) === people(own)) return year
    const telling = [book.opening, ...book.chapters.flatMap((chapter) => [chapter.title, chapter.inWhich, ...chapter.paragraphs, ...chapter.elsewhere]), ...book.closing].filter((text) => text.includes(`{${event.n}}`) || text.includes(`{~${event.n}}`)).join(' ')
    return telling === '' || written({ count: year }).test(telling) ? year : own
  }
  if (event.type === 'famine') return hungerOf({ century: run, event: event }).dead
  if (event.type === 'epidemic') return slowDeadOf({ century: run, event: event })
  if (event.type !== 'interstate-war' && event.type !== 'interstate-rise') return 0
  const end = endOf({ run: run, war: event })
  return end?.type === 'interstate-end' ? (end.size ?? 0) : 0
}

/**
 * The people who die of an event: those it killed, and those killed within two years by what it led to directly. The bombs of a war are an event of their own, and
 * without the war they do not fall. A catastrophe is counted with all the dead of its year, so no year is counted twice.
 */
export function tollOf({ event, run, book }: { event: Happening; run: Century; book?: Book }): number {
  const years = new Map<number, number>()
  for (const one of [event, ...run.events.filter((other) => other.because.includes(event.n) && other.year - event.year <= 2)]) years.set(one.year, Math.max(years.get(one.year) ?? 0, deadOf({ event: one, run: run, book: book })))
  return [...years.values()].reduce((sum, dead) => sum + dead, 0)
}

/** Wars inside a country, whose dead the record keeps only as those killed in the country in a year. */
const civil = new Set<string>(['war-start', 'conflict-rise', 'conflict-start', 'clash'])
/** The people a ring on the globe stands for: the event's own dead, or for fighting inside a country those killed there in that year. News that killed nobody has none. */
export function felledBy({ event, run, dead }: { event: Happening; run: Century; /** Its own dead (deadOf). */ dead: number }): number {
  if (dead > 0 || !civil.has(event.type)) return Math.round(dead)
  return Math.round(event.places.reduce((sum, iso3) => sum + run.series.killed[(event.year - run.from) * run.ids.length + run.ids.indexOf(iso3)], 0))
}
/** The radius of the ring for so many dead, as a part of the globe's: its area goes with their number, and the ring of ten million stands in the legend. A billion would cover most of the disc. */
export const reachOf = ({ dead }: { dead: number }): number => Math.min(0.95, 0.07 * Math.sqrt(dead / 1e7))
/** A country in a year in which it lost more than two in a thousand of its people to violence, hunger, sickness or a disaster: the years since 2025, its place in the order of the engine, and how many of a thousand. */
export type Struck = [at: number, country: number, lost: number]
export function struckIn({ run }: { run: Century }): Struck[] {
  const n = run.ids.length, { pop, killed } = run.series, until = run.stopped === null ? run.to : run.stopped
  return Array.from({ length: (until - run.from) * n }, (_, k) => k + n).flatMap((row): Struck[] => { const lost = (1000 * killed[row]) / Math.max(1, pop[row] + killed[row]); return lost < 2 ? [] : [[Math.floor(row / n), row % n, Math.round(lost)]] })
}

/** How many fewer people a century kills without an event. Where all the rest moves the sum by less than one in fifty, it is the event's own dead: the two figures are then one. */
export const sparedBy = ({ spared, own }: { spared: number; own: number }): number => (Math.abs(spared - own) <= 0.02 * own ? own : spared)
/** The lives that taking an event out changes, where the event is the reason and not the luck of the years after it (owedTo): the people who are not killed, or else the people there are at the end. */
export function livesOf({ own, spared, alive }: { /** The people whom the event killed. */ own: number; spared: number; alive: number }): { count: number; text: 'fewer killed' | 'more alive in 2100'; /** Beside those not killed, how many more there are at the end. */ more: number | null } | null {
  const fewer = owedTo({ own: own, change: sparedBy({ spared: spared, own: own }) }), more = owedTo({ own: own, change: alive })
  return fewer !== null ? { count: fewer, text: 'fewer killed', more: more } : more !== null ? { count: more, text: 'more alive in 2100', more: null } : null
}

/** 352 million, 4.8 billion: for a sentence. */
export const crowd = ({ count }: { count: number }): string => (count >= 1e9 ? `${(count / 1e9).toFixed(1)} billion` : count >= 1e6 ? `${Math.round(count / 1e6)} million` : `${Math.max(1, Math.round(count / 1000)).toLocaleString('en-US')} thousand`)
/** The people a year killed, out of all who lived in it where they were a billion or more: 9.0 of 9.4 billion. What is left is the people alive at its end. */
export const killedOf = ({ dead, left }: { dead: number; /** The people alive at the end of the year. */ left: number }): string => (dead >= 1e9 ? `${(dead / 1e9).toFixed(1)} of ${((dead + left) / 1e9).toFixed(1)} billion` : crowd({ count: dead }))
/** A colour gone dark by a share from 0 to 1. */
export function darker({ color, by }: { color: string; by: number }): string {
  const value = Number.parseInt(color.slice(1), 16)
  return `#${[16, 8, 0].map((shift) => Math.round(((value >> shift) & 255) * (1 - by) + 17 * by).toString(16).padStart(2, '0')).join('')}`
}

/** How much darker a country is after a year that killed so many in a thousand of its people, and from where on it is drawn so. */
const shade = ({ lost, since }: { lost: number; since: number }): number => (0.22 + 1.25 * Math.sqrt(lost / 1000)) / (1 + since), seen = 0.12
/** Whether any country is drawn darker in a year than its life score would have it. */
export const darkIn = ({ struck, year, stops }: { struck: Struck[]; year: number; stops: number | null }): boolean => (stops === null || year < stops) && struck.some(([at, , lost]) => { const since = year - 2025 - at; return since >= 0 && since < 3 && shade({ lost: lost, since: since }) > seen })
/** The colour of every country in one year, in the order of the engine: that of its life score, darkened for as long as many of its people are killed and a little for two years after. From the year in which a record stops they are all black. */
export function coloursIn({ shades, struck, count, year, stops }: { /** The life scores as the page has them (telling.ts). */ shades: Uint8Array; struck: Struck[]; count: number; year: number; stops: number | null }): { color: string; lost: number; war: boolean }[] {
  if (stops !== null && year >= stops) return Array.from({ length: count }, () => ({ color: blank, lost: 0, war: false }))
  const row = (year - 2025) * count, dark = new Map<number, number>()
  for (const [at, i, lost] of struck) { const since = year - 2025 - at; if (since >= 0 && since < 3) dark.set(i, Math.max(dark.get(i) ?? 0, shade({ lost: lost, since: since }))) }
  return Array.from({ length: count }, (_, i) => {
    const byte = shades[row + i], lost = dark.get(i) ?? 0
    if (byte === 127) return { color: blank, lost: 0, war: false }
    const { color } = grades[gradeOf({ share: (byte & 127) / 100 })]
    return { color: lost > seen ? darker({ color: color, by: Math.min(0.92, lost) }) : color, lost: lost, war: byte >= 128 }
  })
}

/** A number that stands over a mark: its words, and whether they are set to the left of it, to the right or on it. */
export type Label = { text: string; side: 'left' | 'right' | 'on' }
/** The marks that have room for their number, the largest first, so that no two numbers touch: single years by their year, long wars by their middle. A number stands beside its mark where it would otherwise hang over another one. */
export function labelled({ marks }: { marks: { /** Its year, and where that lies from 0 to 100. */ at: number; x: number; dead: number; text: string }[] }): Map<number, Label> {
  const kept = new Map<number, Label>(), taken: [number, number][] = []
  for (const { at, x: centre, text } of [...marks].sort((a, b) => b.dead - a.dead)) {
    if (kept.has(at)) continue
    // In hundredths of the chart: a letter on a small phone, the step from the mark to a number beside it, and the least room between two numbers.
    const wide = text.length * 1.75, step = 1.2, apart = 2
    const spots = ([['on', centre - wide / 2], ['right', centre + step], ['left', centre - wide - step]] as const)
      .filter(([, from]) => from >= 0 && from + wide <= 100 && taken.every(([start, end]) => from >= end + apart || from + wide <= start - apart))
    const spot = spots.find(([, from]) => marks.every((mark) => mark.at === at || mark.x < from - 1 || mark.x > from + wide + 1)) ?? spots[0]
    if (!spot) continue
    kept.set(at, { text: text, side: spot[0] })
    taken.push([spot[1], spot[1] + wide])
  }
  return kept
}
