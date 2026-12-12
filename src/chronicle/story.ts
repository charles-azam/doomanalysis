import type { Location } from '../atlas/format.ts'
import type packet from '../../research/astra/edition-one/packet.json'
export type Thread = keyof typeof packet.threads
export type Backdrop = (typeof packet.threads)[Thread]
export const threads: Thread[] = ['fuel', 'compute', 'harvest', 'exile', 'care', 'labour', 'water', 'grid']
export const first = 2027,
  last = 2100,
  years = last - first + 1,
  count = 2 ** threads.length
export type EventLine = {
  id: string
  thread: Thread
  variant: number
  year: number
  arc: string
  origin: string
  other: string
  headline: string
  dispatch: string
  response: string
}
export type Edition = {
  reports: Reports
  stories: Record<Thread, EventLine[][]>
  background: typeof packet.threads
  locations: Record<string, Location>
}
export type Bookmark = { film: number; year: number; country: string; thread: Thread | 'world' }
export const variantOf = ({ film, thread }: { film: number; thread: Thread }) => ((film - 1) >> threads.indexOf(thread)) & 1
export const alternate = ({ film, thread }: { film: number; thread: Thread }) => 1 + ((film - 1) ^ (1 << threads.indexOf(thread)))
export function readBookmark({
  search,
  locations,
  draw = 1,
}: {
  search: string
  locations: Edition['locations']
  draw?: number
}): Bookmark {
  const params = new URLSearchParams(search)
  const film = Number(params.get('film')),
    year = Number(params.get('year')),
    country = params.get('country')?.toUpperCase() ?? ''
  const thread = threads.find((t) => t === params.get('story')) ?? 'world'
  return {
    film: Number.isInteger(film) && film >= 1 && film <= count ? film : draw,
    year: Number.isInteger(year) && year >= first && year <= last ? year : first,
    thread,
    country: Object.hasOwn(locations, country) ? country : '',
  }
}
export function arrival({ edition, search, draw }: { edition: Edition; search: string; draw: number }): Bookmark {
  const mark = readBookmark({ search, draw, locations: edition.locations })
  if (mark.country && !new URLSearchParams(search).has('year')) {
    const firstEntry = compile({ stories: edition.stories, film: mark.film }).byPlace.get(mark.country)?.[0]
    if (firstEntry) return { ...mark, year: firstEntry.year, thread: firstEntry.thread }
  }
  return mark
}
export function permalink({ film, year, country, thread }: Bookmark) {
  const params = new URLSearchParams({ film: String(film), year: String(year), story: thread })
  if (country) params.set('country', country)
  return '/century/?' + params
}
export function inPlace({ line, iso }: { line: EventLine; iso: string }) {
  return line.origin === iso || line.other === iso
}
// Follow the report the visitor clicked, even if a later headline is playing.
export function locationStory({
  iso,
  year,
  appearances,
  displayed,
}: {
  iso: string
  year: number
  appearances: EventLine[]
  displayed: EventLine[]
}) {
  return displayed.find((line) => inPlace({ iso, line })) ?? appearances.find((line) => line.year >= year) ?? appearances.at(-1)
}

export function compile({ stories, film }: { stories: Edition['stories']; film: number }) {
  if (!Number.isInteger(film) || film < 1 || film > count) throw Error('Unknown film')
  const reels = threads.map((thread) => stories[thread][variantOf({ film, thread })])
  const frames = Array.from({ length: reels[0].length }, (_, y) => reels.map((reel) => reel[y]))
  const byPlace = new Map<string, EventLine[]>()
  const byArc = new Map<string, EventLine[]>()
  const index = (map: Map<string, EventLine[]>, key: string, line: EventLine) => {
    const rows = map.get(key) ?? []
    rows.push(line)
    map.set(key, rows)
  }
  for (const frame of frames)
    for (const line of frame) {
      index(byPlace, line.origin, line)
      if (line.other) index(byPlace, line.other, line)
      index(byArc, line.thread + '/' + line.arc, line)
    }
  return { frames, byPlace, byArc }
}
export function chapter({
  book,
  background,
  thread,
  raw,
  places,
}: {
  book: Set<string>
  background: Backdrop
  thread: Thread
  raw: string
  places: Set<string>
}) {
  const variants: EventLine[][] = [[], []]
  const lines = raw.trimEnd().split(/\r?\n/)
  if (lines.length !== 2 * years) throw Error(thread + ' must cover two full histories')
  for (const [i, row] of lines.entries()) {
    const fields = row.split('|')
    const [v, y, arc, origin, other, headline, dispatch, response] = fields
    const year = Number(y),
      variant = Number(v)
    const id = thread + '-' + v + '-' + y
    const cross = background.scope === 'international'
    if (
      fields.length !== 8 ||
      fields.some((text) => text.trim() !== text) ||
      v !== String(Math.floor(i / years)) ||
      y !== String(first + (i % years)) ||
      !arc.match(/^[a-z-]+$/) ||
      !places.has(origin) ||
      !headline ||
      !dispatch ||
      book.has(headline.toLowerCase()) ||
      (cross ? !places.has(other) || other === origin || !response : !!(other || response))
    )
      throw Error('Invalid event ' + id + ' on line ' + (i + 1))
    book.add(headline.toLowerCase())
    variants[variant].push({ id, thread, variant, year, arc, origin, other, headline, dispatch, response })
  }
  for (const reel of variants) {
    for (const iso of background.include) if (!reel.some((line) => inPlace({ line, iso }))) throw Error(thread + ' missing ' + iso)
    for (const arc of new Set(reel.map((l) => l.arc)))
      if (reel.filter((l) => l.arc === arc).length < 3) throw Error('Incomplete arc ' + thread + '/' + arc)
  }
  return variants
}

export const pairs = {
  industry: ['fuel', 'compute'],
  land: ['harvest', 'water'],
  rights: ['exile', 'care'],
  power: ['labour', 'grid'],
} as const
export type Pair = keyof typeof pairs
export const desks = Object.keys(pairs) as Pair[]
export type Report = { year: number; pair: Pair; combination: string; input: [number, number]; headline: string; dispatch: string }
export type Reports = Record<Pair, Report[]>
export function parseReports({ pair, raw, book }: { pair: Pair; raw: string; book: Set<string> }) {
  const result: Report[] = []
  const rows = raw.trimEnd().split(/\r?\n/)
  for (const combination of ['00', '01', '10', '11']) {
    for (let year = first + desks.indexOf(pair); year <= last; year += desks.length) {
      const fields = rows[result.length]?.split('|') ?? []
      const [key, y, a, b, headline, dispatch] = fields
      const input: [number, number] = [Number(a), Number(b)]
      if (
        fields.length !== 6 ||
        key !== combination ||
        String(year) !== y ||
        !headline ||
        !dispatch ||
        book.has(headline.toLowerCase()) ||
        input.some((prev) => !Number.isInteger(prev) || prev < first || prev > year) ||
        Math.max(...input) <= year - desks.length
      )
        throw Error('Invalid story link ' + pair + ' ' + combination + ' ' + year)
      result.push({ year, pair, combination, input, headline, dispatch })
      book.add(headline.toLowerCase())
    }
  }
  if (rows.length !== result.length) throw Error('Extra reports for ' + pair)
  return result
}
export function newspaper({ film, reports, frames }: { film: number; reports: Reports; frames: EventLine[][] }) {
  const headlines = desks
    .flatMap((pair) => {
      const combination = pairs[pair].map((thread) => variantOf({ film, thread })).join('')
      return reports[pair].filter((row) => row.combination === combination)
    })
    .sort((a, b) => a.year - b.year)
  return headlines.map((headline, idx) => {
    if (headline.year !== first + idx) throw Error('Issue out of order')
    const sources = pairs[headline.pair].map((thread, k) => {
      const line = frames[headline.input[k] - first][threads.indexOf(thread)]
      if (line.thread !== thread || line.year > headline.year || String(line.variant) !== headline.combination[k])
        throw Error('Wrong source variant')
      return line
    })
    return { ...headline, sources }
  })
}
