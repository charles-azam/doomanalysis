import type { Dossier } from './dossier.ts'
import { closes, endings, moments, seats, stockOf, type Moment, type Office } from './offices.ts'

/**
 * How the events of one country are told in 2100: sentences written in advance for everything the engine may decide there.
 * They say how a thing happens, never whether: the engine alone decides that. `{year}` stands for the year.
 */
export type Telling = {
  iso3: string
  /** Every actor as it stands in the middle of a sentence: "the ELN", "National Salvation", "the armed forces". */
  actors: Record<string, string>
  divides: Record<string, {
    /** The title of a chapter that this war opens. */
    title: string
    /** Completes "went to war over …". */
    over: string
    /** The civil war, begun twice in different ways. */
    war: string[]
    /** Fighting that is not yet a war. */
    fight: string
    /** The settlement, when one is signed. */
    peace: string
    /** The end without a signature. */
    fades: string
  }>
  coup: string[]
  uprising: string[]
  falls: string[]
  rises: string[]
  slump: string[]
  /** A war with each rival, and the peace after it. */
  /** `more`: other beginnings of a war that comes back in many futures, each with the peace that belongs to it. */
  /** `ends`: how it ended where one side won, seen from this country. It won (`won`) or lost (`lost`), put its own people in office in the other's capital (`ousts`) or had that done to it (`ousted`).
   * A line that says that those who lost still govern stands under `wonStays` or `lostStays`: it is left out where the defeat broke an organisation. */
  /** `bombs`: whole accounts of one to three nuclear weapons used between the two, and of the end of it. */
  rivals: Record<string, { war: string; peace: string; more?: { war: string; peace: string }[]; ends?: Partial<Record<(typeof outcomes)[number], string[]>>; bombs?: Bomb[] }>
  /** Taiwan alone: what is said of it once Beijing governs it. The end of the war in a sentence, two ways of coming back to it, the last page, and why its chips are missing. */
  held?: { plainly: string[]; after: string[]; last: string[]; short: string[] }
  threads: Record<string, string>
  /** What a famine is like there, whatever brought it. A country that goes hungry in many futures has several. */
  hunger?: string[]
  /** A famine and its dead, told from the rivers, roads, harvests and markets of the country, each with the title of a chapter. {by} is when it was over: “before the year was out”, “by the end of” a year. */
  famine?: { text: string; title: string }[]
  /** Where a small office of this country tells whole histories: what it says of each moment, with the titles that go with it. */
  office?: Office
}
/**
 * How a few nuclear weapons were used between two countries: where, what became of the place, what each government said, and how it stopped. Told whole, since thirty thousand
 * dead and a million have no sentence in common. `from`: out of a peace, or in a war that the history has told by then. `calm`: it says that nothing was wrong between the two, so that
 * it is not told of a crisis. `sizes`: for how many dead it was written.
 */
export type Bomb = { from: 'peace' | 'war'; calm?: true; sizes: Size[]; text: string[] }
export const sizes = ['small', 'some', 'many'] as const
export type Size = (typeof sizes)[number]
export const sizeOf = ({ dead }: { dead: number }): Size => (dead < 1.6e5 ? 'small' : dead < 7.8e5 ? 'some' : 'many')
/** What a war between two states can have been for one of them, where it was not left undecided. `taken` is Taiwan under Beijing. */
export const outcomes = ['won', 'wonStays', 'lost', 'lostStays', 'ousts', 'ousted', 'taken'] as const
/** Words that say that the rulers of a state that lost are still there. */
export const staying = /\b(stayed|remained|left in office|kept (its|their) (government|offices)|(did|does) not (fall|resign)|still the government|same (people|men|as before)|had begun it|dissolve itself)\b/
/** Sentences for what belongs to no country, and for countries where nothing better is written. Lists of alternatives, each with its own gaps to fill. */
export const generalGaps = {
  // A war inside a country: how it began, what it was over, how it ended, its dead, and the other wars over the same thing.
  'lead war': ['place', 'over', 'year'], 'lead war again': ['place', 'year'], 'lead between again': ['a', 'b', 'year'], 'lead war bare': ['place', 'year'], ended: ['when'], 'how agreement': ['when'], 'how ceasefire': ['when'], 'how government victory': ['when'], 'how rebel victory': ['when'],
  'how self-rule': ['when'], 'how low activity': ['when'], cooled: ['cool'], 'goes on': ['last'], 'war long': ['war', 'years'], toll: ['dead'], 'toll so far': ['dead'],
  // A war between two states.
  'lead between': ['a', 'b', 'year'], 'lead between clash': ['a', 'b', 'then'], 'lead between shots': ['a', 'b'], 'war seen': ['c'], 'ally joins': ['a', 'b', 'c'], 'ally joins Taiwan': ['a', 'b', 'c'], won: ['winner', 'loser', 'when'], ousted: ['winner', 'loser', 'when'], truce: ['when'], 'ally ousted': ['winner', 'loser', 'when', 'end'], 'why fell shots': ['then'], 'why fell truce': ['then'], 'known war': ['a', 'b', 'year'], 'known civil': ['place', 'year'], 'war over': ['place'], 'why silent': [],
  // A war at home that began in an earlier chapter than that in which the office first speaks of it.
  'since war': ['place', 'over', 'year'], 'since war again': ['place', 'year'], 'since between': ['a', 'b', 'year'], 'since known': ['place'], 'since known between': ['a', 'b'],
  // Catastrophes. “Alone”: of the two states at war only {a} had such weapons.
  'nuclear few': ['year', 'a', 'b', 'dead'], 'nuclear few alone': ['year', 'a', 'b', 'dead'], 'nuclear few before': ['a', 'b', 'dead', 'then'], 'nuclear few again': ['a', 'b', 'dead', 'then'], 'nuclear few after': [], 'nuclear begins': ['a', 'b', 'year'], 'nuclear begins alone': ['a', 'b', 'year'], 'nuclear winter': [], 'nuclear toll': ['dead', 'one', 'worst'], 'nuclear later': [],
  // Around a single weapon: what was feared before it, how the war stopped, and what a country next door did.
  'nuclear fear': [], 'nuclear fear alone': ['a', 'b'], 'nuclear why': [], 'nuclear why alone': ['a', 'b'], 'nuclear stops': [], 'nuclear answers': ['c'],
  'escape begins': ['year'], 'escape months': [], 'escape toll': ['dead', 'one', 'worst'], 'escape later': [],
  'plague begins': ['year'], 'plague toll': ['dead'], 'plague months': [], 'plague near': ['then', 'dead'], 'plague before': ['then', 'dead'], 'plagues near': ['spans'], 'made begins': ['year'], 'made question': [], 'plague later': [], 'hunger months': [],
  'months hundred': [], 'toll hundred': ['dead', 'one', 'worst'], 'later hundred': [], 'months billion': [], 'toll billion': ['dead', 'one', 'worst'], 'later billion': [],
  'end plague': ['year'], 'end war': ['year', 'a', 'b'], 'end machines': ['year'], 'end last': ['dead', 'one'], 'end plague months': [], 'end war months': [], 'end machines months': [],
  'famine unended': [], famine: ['year', 'end', 'years', 'place', 'dead'], 'famine year': ['year', 'place', 'dead'], 'famine open': ['year', 'last', 'place', 'dead'], 'hazard toll': ['dead'],
  // One sentence, where nothing better is written.
  'line epidemic': ['year', 'dead'], 'line won': ['winner', 'loser'], 'line ousted': ['winner', 'loser'], 'line brought down': ['winner', 'loser', 'year'], 'line coup': ['year', 'place'], 'line uprising': ['year', 'place'], 'line falls': ['year', 'place'], 'line rises': ['year', 'place'], 'line slump': ['year'], 'line shortage': ['year', 'good', 'price', 'place'],
  // The world.
  harvest: ['year', 'place', 'price'], 'world slump': ['year'], takeover: ['year', 'place'],
  // A country taken by a few with machines: what a neighbour did, and how it ended, if it did.
  'seized seen': ['c'], 'seized uprising': ['end'], 'seized rises': ['end'], 'seized coup': ['end'], 'seized ousted': ['end', 'winner'], 'seized still': ['last'],
  'warming 2': ['year'], 'warming 3': ['year'], 'warming 4': ['year'], desks: ['year'], robots: ['year'],
  // Causes.
  'why slump war': ['then'], 'why slump coup': ['then'], 'why slump other': ['then'], 'why shortage war': ['good', 'then'], 'why shortage other': ['good', 'then'], 'why coup war': ['then'], 'why war next door': ['next'], 'why plague': ['then'], 'why clash': ['then'], 'why nobody knows': [],
  'why protest': ['who', 'then'], 'why repress': ['then', 'who'], 'why falls': ['then'], 'why ousted war': ['next', 'then'], 'why shortage slump': ['good', 'then'], 'why warming harvest': ['degrees', 'then'], 'why war famine': ['then'], 'why shortage famine': ['then'],
  'why hazard famine': ['then'], 'installed gone': ['next', 'then'], 'installed still': ['next', 'then'],
  // The passage on the event that the line under the title names has more than the others: a scene, a cause with the years between, what it led to and how long it lasted. {what} is a clause (steps.ts), and in ‘came short’ goods and their countries.
  'scene ousted': ['winner', 'loser'], 'scene coup': ['place'], 'scene uprising': ['place'], 'scene falls': ['place'], 'scene rises': ['place'], 'scene war': ['place'], 'scene between': ['a', 'b'], 'scene famine': ['place'], 'scene takeover': ['place'], 'scene treaty': [],
  led: ['long', 'what'], 'came short': ['when', 'what'], 'came shots': ['when', 'a', 'b'], 'came again': ['when', 'a', 'b'], 'came inside': ['when', 'place', 'what'], 'came slump': ['when', 'place'], 'over coup': ['end', 'what'], 'over falls': ['end', 'what'], 'over rises': ['end', 'what'], 'over uprising': ['end', 'what'], 'over ousted': ['end', 'what', 'winner'],
  'still coup': ['last'], 'still falls': ['last', 'place'], 'still rises': ['last', 'place'], 'still ousted': ['last', 'winner', 'loser'], 'plague where': ['place', 'dead', 'one'], 'plague cost': ['price'],
  // The last page of a book written by hand.
  'closing end': ['people', 'output', 'was', 'warmer', 'from', 'year'], 'closing cold': ['people', 'output', 'was', 'from', 'year'], 'closing broken': ['year', 'people', 'were', 'from'],
  // Titles of chapters. None of them is a year.
  'title quiet': [], 'title pandemic': [], 'title interstate': ['a', 'b'], 'title war': ['place'], 'title shortage': ['good'], 'title harvest': [], 'title coup': ['place'], 'title falls': ['place'], 'title rises': ['place'], 'title uprising': ['place'], 'title slump': [],
  'title hazard': [], 'title famine': ['place'], 'title warming': [], 'title desks': [], 'title robots': [], 'title escape': [], 'title takeover': ['place'], 'title nuclear': [], 'title ruin': [], 'title after': [], 'title ousted': ['winner', 'loser'], 'title taken': [],
} as const satisfies Record<string, readonly string[]>
export type Occasion = keyof typeof generalGaps
export type General = Record<Occasion, string[]>
/** Technologies, hazards and dates in the calendar, each told in the past tense. For a date that was not kept, what was to have happened. */
/** One sentence or several for an entry. For what comes back within a century, `again` holds those for the second time and later. */
export type WorldTelling = Record<string, string | string[] | { first: string[]; again: string[] }>
/** The sentences for the first time a thing happens, and those for the times after it. */
export function versionsOf({ told }: { told: WorldTelling[string] | undefined }): { first: string[]; again: string[] } {
  return told === undefined ? { first: [], again: [] } : typeof told === 'string' || Array.isArray(told) ? { first: [told].flat(), again: [] } : told
}

const sentence = (text: unknown): text is string => typeof text === 'string' && /^[\p{Lu}\d“‘{'"]/u.test(text) && (/[.!?”’"]$/.test(text) || text.endsWith('{lived}'))
const words = (text: string): number => text.split(/\s+/).length
const sentencesIn = (text: string): string[] => text.split(/(?<=[.!?][”’]?) (?=[\p{Lu}“‘])/u)
/** What no sentence may hold: a year, a dash, or the tics of a machine. */
/** Land that changes hands, which no war between states does here. */
export const settled = /\b(annex\w*|new border|border (?:had )?moved|(?:ceded|gave up|handed over|lost) (?:the |its )?(?:province|region|land|territory|islands)|redr[ae]wn?)\b/i
const banned = /—|–\s|\b(19|20|21)\d\d\b|\bironically\b|\btapestry\b|\btestament to\b|\bdelve|\bit is worth noting\b|\bneedless to say\b/i

export function tellingFaults({ telling, dossier }: { telling: Telling; dossier: Dossier }): string[] {
  const found: string[] = []
  const say = (ok: boolean, message: string): void => void (ok || found.push(message))
  const told = ({ text, where, most, least = 5, gaps = ['year'] }: { text: unknown; where: string; most: number; least?: number; gaps?: string[] }): void => {
    say(sentence(text), `${where}: a full sentence with its full stop`)
    if (typeof text !== 'string') return
    say(words(text) <= most && words(text) >= least, `${where}: ${words(text)} words, between ${least} and ${most} wanted`)
    say(!banned.test(text), `${where}: a year (write {year}), a dash or a worn phrase: ${banned.exec(text)?.[0] ?? ''}`)
    say([...text.matchAll(/\{(\w*)\}/g)].every((gap) => gaps.includes(gap[1])), `${where}: only ${gaps.map((gap) => `{${gap}}`).join(', ')} can stand in braces`)
  }
  const phrase = ({ text, where, most }: { text: unknown; where: string; most: number }): void => say(typeof text === 'string' && text.trim() === text && text.length > 0 && text.length <= most && !/[.!?;:{}]$/.test(text), `${where}: a phrase of at most ${most} characters without a full stop`)
  const several = ({ list, where, count, most }: { list: unknown; where: string; count: number; most: number }): void => {
    say(Array.isArray(list) && list.length >= count, `${where}: ${count} versions at least`)
    for (const [at, text] of (Array.isArray(list) ? list : []).entries()) told({ text: text, where: `${where} ${at + 1}`, most: most })
  }
  say(telling.iso3 === dossier.iso3, 'iso3')
  for (const actor of dossier.actors) phrase({ text: telling.actors?.[actor.id], where: `actor ${actor.id}`, most: 60 })
  for (const divide of dossier.divides) {
    const own = telling.divides?.[divide.id], where = `divide ${divide.id}`
    if (!own) { found.push(`${where}: missing`); continue }
    phrase({ text: own.title, where: `${where} title`, most: 42 })
    phrase({ text: own.over, where: `${where} over`, most: 110 })
    several({ list: own.war, where: `${where} war`, count: 2, most: 62 })
    told({ text: own.fight, where: `${where} fight`, most: 40 })
    told({ text: own.peace, where: `${where} peace`, most: 46 })
    told({ text: own.fades, where: `${where} fades`, most: 34 })
  }
  several({ list: telling.coup, where: 'coup', count: 2, most: 44 })
  several({ list: telling.uprising, where: 'uprising', count: 2, most: 44 })
  several({ list: telling.falls, where: 'falls', count: 2, most: 44 })
  several({ list: telling.rises, where: 'rises', count: 2, most: 44 })
  several({ list: telling.slump, where: 'slump', count: 2, most: 40 })
  for (const rival of dossier.rivals) {
    told({ text: telling.rivals?.[rival.iso3]?.war, where: `rival ${rival.iso3} war`, most: 60 })
    told({ text: telling.rivals?.[rival.iso3]?.peace, where: `rival ${rival.iso3} peace`, most: 36 })
    for (const other of telling.rivals?.[rival.iso3]?.more ?? []) { told({ text: other.war, where: `rival ${rival.iso3} more war`, most: 60 }); told({ text: other.peace, where: `rival ${rival.iso3} more peace`, most: 36 }) }
  }
  for (const [iso3, { ends = {} }] of Object.entries(telling.rivals ?? {})) for (const [how, texts] of Object.entries(ends)) for (const [k, text] of texts.entries()) {
    say((outcomes as readonly string[]).includes(how) && (how !== 'taken' || [iso3, telling.iso3].sort().join() === 'CHN,TWN'), `rival ${iso3}: no war ends as “${how}”`)
    told({ text: text, where: `rival ${iso3} ${how} ${k + 1}`, most: 60 })
    say(text.includes('{year}') && !settled.test(text), `rival ${iso3} ${how} ${k + 1}: it says its year, and no land changes hands`)
    if (how.startsWith('won') || how.startsWith('lost')) say(how.endsWith('Stays') === staying.test(text), `rival ${iso3} ${how} ${k + 1}: a line belongs under “Stays” if and only if it says that those who lost still govern`)
  }
  for (const [iso3, { bombs = [] }] of Object.entries(telling.rivals ?? {})) for (const [k, bomb] of bombs.entries()) {
    const where = `rival ${iso3} bomb ${k + 1}`
    say(bomb.text.length === 2 && bomb.sizes.length > 0 && bomb.sizes.every((size) => sizes.includes(size)), `${where}: two paragraphs, and for how many dead`)
    for (const text of bomb.text) told({ text: text, where: where, most: 95, least: 25, gaps: ['year', 'dead'] })
    // The dead end their paragraph. What comes after them begins another one, and is sober.
    say(/\{dead\}/.test(sentencesIn(bomb.text[0]).slice(-2).join(' ')) && bomb.text[0].includes('{year}') && !bomb.text[1].includes('{'), `${where}: the first paragraph says the year and ends on the dead`)
  }
  if (telling.held) for (const [part, gaps] of [['plainly', ['year']], ['after', ['year', 'years', 'age', 'end']], ['last', ['last', 'end']], ['short', ['then']]] as const) for (const [k, text] of telling.held[part].entries()) told({ text: text, where: `held ${part} ${k + 1}`, most: 50, gaps: [...gaps] })
  for (const [k, text] of (telling.hunger ?? []).entries()) told({ text: text, where: `hunger ${k + 1}`, most: 60, least: 20 })
  for (const [k, { text, title }] of (telling.famine ?? []).entries()) {
    told({ text: text, where: `famine ${k + 1}`, most: 60, least: 18, gaps: ['dead', 'by'] })
    say(['{dead}', '{by}'].every((gap) => text.split(gap).length === 2) && sentencesIn(text.replaceAll('{by}', 'By then')).length <= 3, `famine ${k + 1}: three sentences at most, with the dead and the end once each`)
    phrase({ text: title, where: `famine ${k + 1} title`, most: 44 })
  }
  for (const thread of dossier.threads) told({ text: telling.threads?.[thread.id], where: `thread ${thread.id}`, most: 48 })
  // An office tells a whole history: it needs every moment, a title for each, and only gaps that the record can fill.
  const seat = seats.find((entry) => entry.iso3 === telling.iso3), office = telling.office
  say((seat === undefined) === (office === undefined), 'office: a file has one if and only if its country is among the seats')
  if (seat && office) {
    const gapsOf: Partial<Record<string, string[]>> = { opening: ['from', 'n'], abroad: ['other'], ousted: ['other'], far: ['war'], hungry: ['place'], seized: ['place'], still: ['long', 'nth'], after: ['then', 'long', 'n'], epidemic: ['n'], more: ['n', 'was'], fewer: ['n', 'was'], 'end good': ['last', 'n', 'from'], 'end war': ['last', 'n', 'from'], 'end grave': ['last', 'n', 'from'], 'end broken': ['last', 'n', 'from'] }
    phrase({ text: office.name, where: 'office name', most: 60 })
    const counts = [['opening', 2], ['stake', 1], ['stake more', 1], ['thread more', 5], ...(Object.keys(moments) as Moment[]).map((moment) => [moment, stockOf({ seat: seat, moment: moment })]), ...endings.map((part) => [part, part === 'end good' ? 2 : 1])] as [keyof Office['lines'], number][]
    for (const [part, count] of counts) {
      const lines = office.lines[part] ?? [], where = `office ${part}`
      say(part.startsWith('stake') || part.startsWith('thread') ? lines.length === count : lines.length >= count, `${where}: ${lines.length} versions, ${count} wanted`)
      say(lines.length < 2 || part === 'again' || lines.some((line) => !line.after), `${where}: every version goes on from another line`)
      if (part === 'end good') say(lines.every(({ kind }) => kind !== undefined && closes.includes(kind)) && new Set(lines.map(({ kind }) => kind)).size === lines.length, `${where}: each says how it ends, and no two in the same way`)
      for (const [k, { text, titles, after, when, kind }] of lines.entries()) {
        say(when === undefined || (part.startsWith('thread') && (when.from ?? 0) < (when.to ?? 2100) && (when.since === undefined || (when.since[0] <= k && when.since[1] <= when.since[2]))), `${where} ${k + 1}: the years in which a step can be told`)
        const [, before = '', nth = ''] = after === undefined ? [] : (/^(.+) (\d)$/.exec(after) ?? []), first = office.lines[before as keyof Office['lines']]?.[Number(nth) - 1]
        say(after === undefined || (before !== part && first !== undefined && !first.after), `${where}: goes on from “${after}”, which is no line of its own`)
        // The last page of a century that ends may break off, and so may one that ends in the middle of something.
        say((sentence(text) || (part === 'end broken' || kind === 'midway') && sentence(`${text}.`)) && !banned.test(text), `${where}: “${text}” is not a clean full sentence`)
        say(words(text) <= 90, `${where}: ${words(text)} words, 90 at most`)
        for (const gap of text.matchAll(/\{(\w*)\}/g)) say((gap[1] === 'year' && !part.startsWith('stake')) || (gapsOf[part] ?? []).includes(gap[1]) || (seat.heir !== undefined && ['he', 'his', 'him'].includes(gap[1])), `${where}: {${gap[1]}} cannot be filled`)
        if (part === 'thread' || part === 'thread more') say(text.includes('{year}'), `${where}: a step says its year, by which it is found again when a century is told anew`)
        say(titles.length > 0 || part.startsWith('end '), `${where}: a title goes with it`)
        for (const title of titles) say(title.length <= 46 && !/[.;:]$/.test(title), `${where}: “${title}” is no title`)
      }
    }
  }
  const known = new Set([...dossier.actors, ...dossier.threads, ...dossier.divides].map((entry) => entry.id))
  for (const id of [...Object.keys(telling.actors ?? {}), ...Object.keys(telling.divides ?? {}), ...Object.keys(telling.threads ?? {})]) say(known.has(id), `${id} is not in the country file`)
  return found
}
/** Words for what people have or earn. The record of an economy holds what it produces for each person: households get about half of it, and the middle person far less. */
const purse = /\bincomes?\b|\bearn(s|ed)?\b|\bwages?\b|\blive[ds]? on\b|average (person|worker) (had|has|grew|came)|\bricher (by|each)\b/i
export function generalFaults({ general }: { general: General }): string[] {
  const found: string[] = []
  for (const [occasion, gaps] of Object.entries(generalGaps) as [Occasion, readonly string[]][]) {
    const list = general[occasion]
    const least = 4
    if (!Array.isArray(list) || list.length < least) { found.push(`${occasion}: at least ${least} versions`); continue }
    if (new Set(list).size !== list.length) found.push(`${occasion}: a version stands twice`)
    const short = occasion.startsWith('title ')
    for (const text of list) {
      if (short ? /[.;:]$/.test(text) || text.length > 44 : !sentence(text)) found.push(`${occasion}: “${text}” ${short ? 'is a phrase without a full stop, and short' : 'is not a full sentence'}`)
      if (/^closing/.test(occasion) && /\{(growth|own|output|was|now)\}/.test(text) && purse.test(text)) found.push(`${occasion}: “${text}” takes what is produced for each person for what a person has`)
      if (banned.test(text)) found.push(`${occasion}: “${text}” holds ${banned.exec(text)?.[0] ?? ''}`)
      for (const gap of text.matchAll(/\{(\w*)\}/g)) if (!gaps.includes(gap[1])) found.push(`${occasion}: {${gap[1]}} cannot be filled; it knows ${gaps.join(', ') || 'none'}`)
    }
  }
  return found
}
export function worldFaults({ told, ids }: { told: WorldTelling; ids: string[] }): string[] {
  const found: string[] = []
  for (const id of ids) {
    const { first, again } = versionsOf({ told: told[id] }), texts = first.length > 0 ? [...first, ...again] : ['']
    // Only what a history comes back to later says when that was.
    for (const text of first) if (text.replaceAll('{year}', '').replaceAll(/^great-/.test(id) ? '{place}' : '{year}', '').includes('{')) found.push(`${id}: only {year} can be filled the first time, and {place} in a great disaster without a name of its own`)
    for (const text of again) for (const gap of text.matchAll(/\{(\w*)\}/g)) if (!['year', 'then', 'years'].includes(gap[1])) found.push(`${id}: {${gap[1]}} cannot be filled`)
    if (new Set(texts).size !== texts.length) found.push(`${id}: a version stands twice`)
    for (const text of texts) {
      if (!sentence(text)) found.push(`${id}: a full sentence with its full stop`)
      else if (words(text) > 60 || banned.test(text)) found.push(`${id}: ${words(text)} words of at most 60; ${banned.exec(text)?.[0] ?? ''}`)
    }
  }
  for (const id of Object.keys(told)) if (!ids.includes(id)) found.push(`${id} is not in the world files`)
  return found
}
