import type { Dossier } from './dossier.ts'
import type { Strife } from './life-record.ts'
import { versionsOf, type General, type Telling, type WorldTelling } from './local.ts'
import { dealtTo } from './offices.ts'
import type { Happening } from './setup.ts'
import type { Hazard, Scheduled, Technology } from './world-files.ts'

/** The words a page needs to tell a century: what each entry of the record is called and how a historian reports it. */
export type Told = { title: string; headline: string; aside: string; kind?: string
  /** Other words for the same thing. */
  others?: string[]
  /** Words for the second time it happens in a century, the third and so on. */
  again?: string[]
  /** Of a date in the calendar that was not kept: what was to have happened. */
  off?: string }
export type Words = {
  names: Record<string, string>
  /** The countries each one touches: a war without a common border ends at no border. */
  borders: Record<string, string[]>
  /** `state` marks those who give orders and do not march: ministries, armies, foreign troops. `outside` marks those who hold no office: they cannot fill the prisons. `band` says what a group is whose name alone says nothing to a stranger. */
  actors: Record<string, { name: string; short: string; state?: true; outside?: true; band?: string }>
  /** Titles alone; how a divide's war or a country's own story is told is in `local`. */
  /** `since`: the year from which its file dates a quarrel, where that lies before the record. */
  divides: Record<string, { title: string; since?: number }>
  threads: Record<string, { title: string; kind: string }>
  technologies: Record<string, Told>
  hazards: Record<string, Told>
  scheduled: Record<string, Told>
  general: General
  /** How the line under a title names an event, and the sentence that gives its odds: data/century/telling/subjects.json. */
  subjects: Record<string, { lines: string[]; odds: string }>
  /** The pairs of countries whose files say what they would go to war about: “EGY,ETH”. */
  quarrels: string[]
  /** What those quarrels are over, to stand behind the word “over”, by the two countries: “COM-FRA”, in the order of the alphabet. From data/century/telling/quarrels.json. */
  over?: Record<string, string>
  /** What says why two states fight (why-fight.ts): their quarrels as the country files grade them, and who lies next to whom. */
  strife?: Strife
  /** Which of its titles and lines each future takes, a character for each: data/century/telling/titles.json. */
  titled?: { titles: string; subjects: string }
  /** Sentences written for the events of each country. In a browser they are fetched for the countries a page tells of. */
  local: Record<string, Telling>
}
/** The fact of today an entry grows from, and where it was read. One file for each country, one for the world. */
export type Fact = { today: string; source: { title: string; url: string } | null; precedent?: { year: number; what: string } }
export type Facts = Record<string, Fact>

/** What touches a country only through a land of its own overseas: the borders of French Guiana. */
const overseas = new Set(['BRA,FRA', 'FRA,SUR'])
/** Names as they stand in a sentence. */
const inSentence: Record<string, string> = {
  USA: 'the United States', GBR: 'the United Kingdom', NLD: 'the Netherlands', PHL: 'the Philippines', ARE: 'the Emirates', CAF: 'the Central African Republic', DOM: 'the Dominican Republic', COD: 'the Democratic Republic of Congo', COG: 'the Republic of Congo',
  GMB: 'the Gambia', BHS: 'the Bahamas', MDV: 'the Maldives', COM: 'the Comoros', SLB: 'the Solomon Islands', CIV: 'Côte d’Ivoire', KGZ: 'Kyrgyzstan', BRN: 'Brunei', TUR: 'Turkey', CZE: 'Czechia', SVK: 'Slovakia', LAO: 'Laos', PSE: 'Palestine',
}
export function wordsOf({ files, names, borders, technologies, hazards, scheduled, local, general, subjects, world, off }: { subjects: Words['subjects']; files: Dossier[]; names: Record<string, string>; borders: Record<string, string[]>; technologies: Technology[]; hazards: Hazard[]; scheduled: Scheduled[]; local: Record<string, Telling>; general: General; world: WorldTelling; off: WorldTelling }): Words {
  // Where a sentence was written for the telling, it takes the place of the headline and the aside of the research file.
  const told = ({ entry, title, kind }: { entry: { id: string; headline: string; aside: string }; title: string; kind: string }): Told => {
    const { first: [first, ...others], again } = versionsOf({ told: world[entry.id] })
    return first === undefined ? { title: title, headline: entry.headline, aside: entry.aside, kind: kind } : { title: title, headline: first, aside: '', kind: kind, ...(others.length > 0 ? { others: others } : {}), ...(again.length > 0 ? { again: again } : {}) }
  }
  const words: Words = { names: { ...names, ...Object.fromEntries(Object.entries(inSentence).filter(([iso3]) => names[iso3] !== undefined)) }, borders: Object.fromEntries(Object.entries(borders).map(([iso3, near]) => [iso3, near.filter((other) => !overseas.has([iso3, other].sort().join()))])), actors: {}, divides: {}, threads: {}, technologies: {}, hazards: {}, scheduled: {}, general: general, subjects: subjects, local: local, quarrels: [...new Set(Object.entries(local).flatMap(([iso3, { rivals }]) => Object.keys(rivals).map((other) => [iso3, other].sort().join())))].sort() }
  for (const file of files) {
    for (const actor of file.actors) words.actors[actor.id] = { name: actor.name, short: local[file.iso3]?.actors[actor.id] ?? actor.short, ...(['institution', 'army', 'foreign force'].includes(actor.kind) ? { state: true as const } : ['armed group', 'criminal group', 'community organisation', 'movement', 'union or business', 'religious body'].includes(actor.kind) ? { outside: true as const } : {}), ...(['armed group', 'criminal group', 'movement'].includes(actor.kind) ? { band: actor.kind } : {}) }
    for (const divide of file.divides) words.divides[divide.id] = { title: divide.title, ...(typeof divide.since === 'number' && divide.since < 2025 ? { since: divide.since } : {}) }
    for (const thread of file.threads) words.threads[thread.id] = { title: thread.title, kind: thread.kind }
  }
  for (const entry of technologies) words.technologies[entry.id] = told({ entry: entry, title: entry.name, kind: entry.area })
  for (const entry of hazards) words.hazards[entry.id] = told({ entry: entry, title: entry.name, kind: entry.kind })
  for (const entry of scheduled) words.scheduled[entry.id] = { ...told({ entry: entry, title: entry.title, kind: entry.kind }), ...(off[entry.id] ? { off: versionsOf({ told: off[entry.id] }).first[0] } : {}) }
  return words
}
/** The sentences that fit a technology, a danger or a date. What comes back within a century has other words each time, those of its turn first. */
export function fitting({ told, event }: { told: Told; event: Happening }): string[] {
  const others = told.others ?? [], later = [...(told.again ?? []), ...others]
  // A great disaster without a name of its own: each country begins at another place of the list, and goes on from there.
  if (told.headline.includes('{place}')) {
    const all = [told.headline, ...others], turn = ([...(event.places[0] ?? '')].reduce((sum, letter) => 26 * sum + letter.charCodeAt(0), 0) + (event.nth ?? 1) - 1) % all.length
    return [...all.slice(turn), ...all.slice(0, turn)]
  }
  if (event.nth === undefined || later.length === 0) return [told.headline, ...others]
  const turn = (event.nth - 2) % later.length
  return [...later.slice(turn), ...later.slice(0, turn)]
}
/** The sentences about an invention or a date that belong to an office. Most have none, and then it does not tell of it. */
export function dealt({ told, event, office }: { told: Told; event: Happening; office: number }): string[] {
  const first = [told.headline, ...(told.others ?? [])], again = told.again ?? [], own = (list: string[], from: number): string[] => list.filter((_, k) => dealtTo({ id: event.about ?? '', at: from + k }) === office)
  return event.nth === undefined || again.length === 0 ? own(first, 0) : own(again, first.length)
}
/** How one of them is told where nothing else has been told before. A great disaster without a name of its own takes that of its country. */
export function toldOf({ words, event, plain = false }: { words: Words; event: Happening; /** As the files have it, without choosing the sentence for its turn. */ plain?: boolean }): Told | undefined {
  const id = event.about ?? '', told = event.type === 'technology' ? words.technologies[id] : event.type === 'hazard' || event.type === 'pandemic' ? words.hazards[id] : words.scheduled[id]
  return told && (plain ? told : { ...told, headline: placedIn({ text: fitting({ told: told, event: event })[0], words: words, event: event }) })
}
export const placedIn = ({ text, words, event }: { text: string; words: Words; event: Happening }): string => text.replaceAll('{place}', words.names[event.places[0]] ?? 'the country')
/** How a disaster is told to someone who has met none like it. */
export const disasterTold = ({ words, event }: { words: Words; event: Happening }): Told | undefined => { const told = words.hazards[event.about ?? '']; return told?.headline.includes('{place}') ? toldOf({ words: words, event: event }) : told }
/** Whether the files of two countries say what they would fight about. A plan is made before the files are read. */
export const quarrelOf = ({ words, places }: { words: Words; places: string[] }): boolean => words.quarrels.includes([...places].sort().join())
/** What the two country files say of a war between their countries, and of the peace after it. */
export function quarrelsOf({ words, places }: { words: Words; places: string[] }): { war: string; peace: string }[] {
  const [a, b] = [...places].sort(), found = [words.local[a]?.rivals[b], words.local[b]?.rivals[a]].filter((entry) => entry !== undefined)
  return [...found, ...found.flatMap((entry) => entry.more ?? [])]
}
/** The sentences of a country. A story that nobody has written yet is left out: its headline in the research file is no sentence of a history. */
export function localOf({ file, telling }: { file: Dossier; telling: Telling | null }): Telling {
  const threads = Object.fromEntries(file.threads.map((thread) => [thread.id, telling?.threads[thread.id]]).filter((entry): entry is [string, string] => entry[1] !== undefined))
  return telling ? { ...telling, actors: {}, threads: threads } : { iso3: file.iso3, actors: {}, divides: {}, coup: [], uprising: [], falls: [], rises: [], slump: [], rivals: {}, threads: threads }
}
export function countryFacts({ file }: { file: Dossier }): Facts {
  const source = (at: number | undefined): Fact['source'] => {
    const found = at === undefined ? undefined : file.sources[at]
    return found ? { title: `${found.title}, ${found.publisher}`, url: found.url } : null
  }
  const facts: Facts = {}
  for (const divide of file.divides) {
    const precedent = [...divide.precedents].sort((a, b) => b.year - a.year)[0]
    facts[divide.id] = { today: divide.about, source: source(divide.sources[0]), ...(precedent ? { precedent: { year: precedent.year, what: precedent.what } } : {}) }
  }
  for (const thread of file.threads) facts[thread.id] = { today: thread.today, source: source(thread.sources[0]) }
  for (const rival of file.rivals) facts[`with:${rival.iso3}`] = { today: rival.about, source: source(rival.source) }
  return facts
}
export function worldFacts({ technologies, hazards, scheduled }: { technologies: Technology[]; hazards: Hazard[]; scheduled: Scheduled[] }): Facts {
  const facts: Facts = {}
  for (const entry of technologies) facts[entry.id] = { today: entry.today, source: entry.sources[0] ? { title: `${entry.sources[0].title}, ${entry.sources[0].publisher}`, url: entry.sources[0].url } : null }
  for (const entry of hazards) facts[entry.id] = { today: entry.published, source: entry.sources[0] ? { title: `${entry.sources[0].title}, ${entry.sources[0].publisher}`, url: entry.sources[0].url } : null }
  for (const entry of scheduled) facts[entry.id] = { today: entry.title, source: { title: `${entry.source.title}, ${entry.source.publisher}`, url: entry.source.url } }
  return facts
}
