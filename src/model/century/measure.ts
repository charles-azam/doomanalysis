import { slowPart } from './dangers.ts'
import type { Century, Happening } from './setup.ts'

/** The decades a history is told in, and how much each event of a record weighs. */
export const decades: [number, number][] = [[2026, 2029], [2030, 2039], [2040, 2049], [2050, 2059], [2060, 2069], [2070, 2079], [2080, 2089], [2090, 2100]]
export const decadeNames = ['the late twenties', 'the thirties', 'the forties', 'the fifties', 'the sixties', 'the seventies', 'the eighties', 'the nineties']

/** The share of all people who have each of the four things a good life is counted by. */
export function sharesIn({ century, year }: { century: Century; year: number }): Record<'health' | 'safety' | 'comfort' | 'surroundings', number> {
  const count = century.ids.length, row = (year - century.from) * count
  const share = (name: 'health' | 'safety' | 'comfort' | 'surroundings'): number => {
    let sum = 0, all = 0
    for (let at = row; at < row + count; at++) { sum += century.series[name][at] * century.series.pop[at]; all += century.series.pop[at] }
    return sum / Math.max(1, all)
  }
  return { health: share('health'), safety: share('safety'), comfort: share('comfort'), surroundings: share('surroundings') }
}
/** People killed in a year by war, disaster, disease or hunger, in all countries: the figure the page shows beside the globe. */
export function killedIn({ century, year }: { century: Century; year: number }): number {
  const count = century.ids.length, row = (year - century.from) * count
  let sum = 0
  for (let at = row; at < row + count; at++) sum += century.series.killed[at]
  return sum
}
/** The years of a famine, and how many it killed in each of them. The record holds the first year and all the dead, who are spread evenly over one year to six: its last year is the last that still has room for them. */
export function hungerOf({ century, event }: { century: Century; event: Happening }): { from: number; to: number; yearly: number; /** How many it had killed by the end of the record. */ dead: number; /** Whether it was over by then. */ over: boolean } {
  const count = century.ids.length, home = century.ids.indexOf(event.places[0] ?? ''), size = event.size ?? 0, until = century.stopped ?? century.to
  const killed = (year: number): number => century.series.killed[(year - century.from) * count + home]
  const fits = (years: number): boolean => Array.from({ length: Math.min(years, century.to - event.year + 1) }, (_, k) => event.year + k).every((year) => killed(year) >= (size / years) * 0.98)
  const years = [6, 5, 4, 3, 2].find(fits) ?? 1, to = event.year + years - 1
  return { from: event.year, to: Math.min(to, until), yearly: size / years, dead: (size / years) * (Math.min(to, until) - event.year + 1), over: to <= until }
}
/**
 * People killed by a war inside one country, from its first year to its last. The record keeps one number for each country and year, with disasters, epidemics
 * and famines in it: the dead of a famine are taken out, and in the years when one of the others struck, the war is given what it took in its other years.
 */
export function deadIn({ century, place, from, to }: { century: Century; place: string; from: number; to: number }): number {
  const count = century.ids.length, home = century.ids.indexOf(place), last = Math.min(to, century.stopped ?? century.to)
  const other = new Set(century.events.filter((event) => (event.type === 'pandemic' || event.type === 'nuclear-use' || event.type === 'ai' || event.type === 'ruin' || event.type === 'hazard') && (event.places.length === 0 || event.places.includes(place) || (event.size ?? 0) >= 1e6)).map((event) => event.year))
  const famines = century.events.filter((event) => event.type === 'famine' && event.places[0] === place && event.year <= last && event.year > from - 6).map((event) => hungerOf({ century: century, event: event }))
  const starved = (year: number): number => famines.reduce((sum, famine) => sum + (year >= famine.from && year <= famine.to ? famine.yearly : 0), 0)
  const years = Array.from({ length: Math.max(0, last - from + 1) }, (_, k) => from + k), own = years.filter((year) => !other.has(year))
  const killed = own.reduce((sum, year) => sum + Math.max(0, century.series.killed[(year - century.from) * count + home] - starved(year)), 0)
  return own.length === 0 ? 0 : (killed / own.length) * years.length
}
/** How many died of a disaster, an epidemic, a famine or a weapon. The page counts everyone killed in the year, and the text gives the same number: no more than that, and all of it where the event explains most of it. A disaster keeps its own dead, and a famine has the dead of all its years. */
export function lossOf({ century, event }: { century: Century; event: Happening }): number {
  if (event.type === 'famine') return hungerOf({ century: century, event: event }).dead
  if (!['pandemic', 'hazard', 'nuclear-use', 'ai', 'ruin'].includes(event.type)) return 0
  const size = event.size ?? 0, all = killedIn({ century: century, year: event.year })
  if (event.type === 'hazard' && all >= size) return size
  return all >= size * 1.5 ? size : all >= size * 0.5 || event.places.length > 0 || event.type !== 'hazard' ? all : 0
}
/** How many a slow epidemic has killed by the end of the record. It kills for decades, and the engine takes the same share of the people alive at each age of it. */
export function slowDeadOf({ century, event }: { century: Century; event: Happening }): number {
  const { world, from, to, stopped } = century, until = stopped ?? to, share = (event.size ?? 0) / world[event.year - 1 - from].pop
  return Array.from({ length: Math.max(0, until - event.year + 1) }, (_, age) => share * slowPart({ age: age }) * world[event.year + age - 1 - from].pop).reduce((sum, value) => sum + value, 0)
}
/** Where a disaster began. The record names the countries in which it killed people, those with the most dead first, and the fissure is in Iceland all the same. */
export const beganIn = ({ event }: { event: Happening }): string | undefined => ({ 'laki-fissure': 'ISL', 'crete-tsunami': 'GRC' })[event.about ?? ''] ?? event.places[0]
/** How much an event weighs in a history of the world: how many people it touches and how rare its kind is. */
export function weigh({ event, century }: { event: Happening; century: Century }): number {
  const count = century.ids.length
  const size = event.places.reduce((sum, iso3) => {
    const at = century.ids.indexOf(iso3)
    return at < 0 ? sum : sum + Math.sqrt(century.series.pop[(event.year - century.from) * count + at] / 1e6)
  }, 0)
  switch (event.type) {
    case 'ruin': return 1000
    case 'nuclear-use': return 200 + 100 * Math.log10(Math.max(1, (event.size ?? 0) / 1e6))
    case 'takeover': return 120 + 4 * size
    case 'ai': return 160
    case 'pandemic': return 40 + 48 * Math.log10(Math.max(1, (event.size ?? 0) / 1e5))
    case 'interstate-war': case 'interstate-rise': return 40 + 2.2 * size
    case 'war-start': return 26 + 2 * size
    case 'conflict-rise': return 14 + 1.4 * size
    case 'warming': return 60
    case 'shortage': return 22 + 14 * Math.min(4, (event.size ?? 1) - 1)
    case 'coup': return 14 + 1.5 * size
    case 'uprising': return 26 + 1.6 * size
    case 'democracy-falls': return 9 + 1.3 * size
    case 'democracy-rises': return 6 + 1.1 * size
    case 'hazard': return 14 + 9 * Math.max(0, Math.log10(Math.max(1, event.size ?? 1)) - 2.5)
    // As a disaster of as many dead: 41 for the usual famine of three hundred thousand.
    case 'famine': return 14 + 9 * Math.max(0, Math.log10(Math.max(1, event.size ?? 1)) - 2.5)
    case 'conflict-end': return (event.detail === 'agreement' ? 12 : 5) + 0.9 * size
    // A government that another state brought is news of the size of a war, and Beijing in Taipei of the size of a century.
    case 'interstate-end': return event.detail === 'taken' ? 130 + size : event.detail === 'ousted' ? 40 + 1.8 * size : 16 + size
    case 'technology': return 24
    case 'scheduled': case 'scheduled-off': return 10
    case 'thread': return 7 + 0.4 * size
    case 'power-changes': return 3 + 0.8 * size
    case 'slump': return event.places.length === 0 ? 40 : 2 + 0.5 * size
    default: return 1
  }
}
/** The number of the last event worth telling: in a century that breaks off, the one that ends it. */
export const lastOf = ({ century }: { century: Century }): number =>
  century.stopped === null ? Infinity : Math.max(...century.events.filter((event) => event.year === century.stopped && ['nuclear-use', 'pandemic', 'ruin'].includes(event.type)).map((event) => event.n), 0) || Infinity
/** The decades a history covers, up to the year its record breaks off. */
export const decadesOf = ({ century }: { century: Century }): [number, number][] => decades.flatMap(([from, to]): [number, number][] => (century.stopped !== null && from > century.stopped ? [] : [[from, Math.min(to, century.stopped ?? to)]]))

export const capital = (text: string): string => (text ? text[0].toUpperCase() + text.slice(1) : text)
/** Joins the parts of a list. Where one of them has a comma or an "and" of its own, semicolons keep them apart. */
export function list(parts: string[]): string {
  if (parts.length < 2) return parts.join('')
  const mixed = parts.some((part) => /,|;| and /.test(part))
  return `${parts.slice(0, -1).join(mixed ? '; ' : ', ')}${mixed ? '; and' : ' and'} ${parts[parts.length - 1]}`
}
/** A short name for a sentence or a thing told, for a reader's browser to remember. */
export function markOf(text: string): string {
  let hash = 2166136261
  for (let at = 0; at < text.length; at++) hash = Math.imul(hash ^ text.charCodeAt(at), 16777619)
  return (hash >>> 0).toString(36)
}
/** A number made of a name, the same everywhere. */
export const numberOf = (text: string): number => parseInt(markOf(text).slice(-6), 36)
export function people(count: number): string {
  const tenth = (value: number): string => value.toFixed(1).replace('.0', '')
  if (count >= 1e9) return `${tenth(count / 1e9)} billion`
  if (count >= 1e6) return `${count >= 1e7 ? Math.round(count / 1e6) : tenth(count / 1e6)} million`
  if (count >= 1e4) return `${(Math.round(count / 1000) * 1000).toLocaleString('en-US')}`
  if (count >= 950) return `${(Math.round(count / 100) * 100).toLocaleString('en-US')}`
  return `${Math.max(10, Math.round(count / 10) * 10)}`
}
const small = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']
const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']
/** A number below a hundred in words. */
export const inWords = (value: number): string => (value < 0 || value > 99 ? String(value) : value < 20 ? small[value] : `${tens[Math.floor(value / 10)]}${value % 10 ? `-${small[value % 10]}` : ''}`)
const ordinals: Record<string, string> = { one: 'first', two: 'second', three: 'third', five: 'fifth', eight: 'eighth', nine: 'ninth', twelve: 'twelfth' }
/** Its place in a row: "eleventh", "twenty-first". */
export function nth(value: number): string {
  const word = inWords(value), cut = word.lastIndexOf('-') + 1, end = word.slice(cut)
  return word.slice(0, cut) + (ordinals[end] ?? (end.endsWith('y') ? `${end.slice(0, -1)}ieth` : `${end}th`))
}
/** What centuries are ranked and compared by: how people live, with everyone killed in the century counted as 0. It is the mean over the living and the killed, on the scale of `life`. */
export const withDead = ({ life, dead, people }: { life: number; dead: number; people: number }): number => (life * people) / (people + dead)
