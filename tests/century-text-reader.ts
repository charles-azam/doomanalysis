import { parentPort, workerData } from 'node:worker_threads'
import { people, write, type Book } from '../src/model/century/book.ts'
import { century } from '../src/model/century/engine.ts'
import { loadFacts, loadSetup, loadWords } from '../src/model/century/load.ts'
import { hungerOf, killedIn, lossOf } from '../src/model/century/measure.ts'
import { settled, staying } from '../src/model/century/local.ts'
import { endingOf, noteOf } from '../src/model/century/notes.ts'
import { seatOf } from '../src/model/century/offices.ts'
import { formsOf, ownWords, townOf } from '../src/model/century/pare.ts'
import { arcsOf, chiefOf, gravesOf, greatFrom, labelledFrom, oneWave, planOf, type Arc } from '../src/model/century/plan.ts'
import type { Century, Happening } from '../src/model/century/setup.ts'
import { sentencesOf } from '../src/model/century/teller.ts'
import { tellingOf } from '../src/model/century/telling-code.ts'
import { land } from '../src/model/century/truth.ts'
import { whyFight } from '../src/model/century/why-fight.ts'

/**
 * Reads assembled histories and looks for what a reader would stumble over: a false claim about their own world, a toll given twice, a great war without
 * a cause, a passage told twice, a joke beside the dead. The record is counted here anew, without the code that wrote the sentences.
 * `century-text.test.ts` runs several of these side by side.
 */

const setup = loadSetup({ from: 2025 }), words = loadWords(), facts = loadFacts({ file: 'world' })
const marksIn = (text: string): number[] => [...text.matchAll(/\{(\d+)\}/g)].map((found) => Number(found[1]))
const bare = (text: string): string => text.replace(/\{\d+\}/g, '')
const longer = (text: string, count: number): boolean => text.split(' ').length > count
/** A version of the general file as a pattern: what the program fills in may be anything. */
const shapeOf = (text: string): RegExp => new RegExp(`^${text.split(/\{[a-z]+\}/).map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.+?')}$`)
const names = Object.values(words.names)
/** What each country's war was over is a clause of its own, and a second war over the same thing has to name it again. */
const overs = [...Object.values(words.local).flatMap((telling) => Object.values(telling.divides).map((divide) => divide.over)), ...names].filter((text) => longer(text, 3))
const withoutOver = (text: string): string => overs.reduce((rest, over) => rest.replaceAll(over, '…'), text)
/** What can only be said of a war that nobody won. */
const drawn = /nearly where it had been|maps were not changed|armies where they stood|border was where it had been|both capitals announced a victory|Nothing was settled|neither side had won/i
const armed = new Set(['USA', 'RUS', 'CHN', 'GBR', 'FRA', 'IND', 'PAK', 'ISR', 'PRK'])
const toll = /\babout [\d.,]+(?: thousand| million| billion)? (?:people|dead|lives|deaths|names|soldiers)|\b(?:dead|toll|dead came|count of the dead)[^.]* (?:at|to|numbered) about [\d.,]+/i
const cheerful = ['title desks', 'title robots', 'title slump', 'title rises', 'title quiet'] as const
const merry = new Set(cheerful.flatMap((occasion) => words.general[occasion]).map((text) => text.toLowerCase()))
/** What the country files say of a quarrel between two countries, as patterns. */
const quarrelsOf = (a: string, b: string): RegExp[] => [words.local[a]?.rivals[b], words.local[b]?.rivals[a]].flatMap((entry) => (entry ? [entry.war, ...(entry.more ?? []).map((more) => more.war)] : [])).map((text) => new RegExp(shapeOf(sentencesOf({ text: text }).at(-1)!).source.slice(1, -1)))
const span = (from: number, to: number): number[] => Array.from({ length: Math.max(0, to - from + 1) }, (_, k) => from + k)

/** What a passage says from the sentence on that a mark stands behind. */
export function fromMark({ text, n }: { text: string; n: number }): string {
  const at = text.indexOf(`{${n}}`), before = text.slice(0, Math.max(0, at - 1))
  return at < 0 ? '' : text.slice(1 + Math.max(...['. ', '? ', '! ', '” ', '} '].map((end) => before.lastIndexOf(end))))
}
export function faultsOf({ book, record }: { book: Book; record: Century }): string[] {
  const faults: string[] = [], until = record.stopped ?? record.to, count = record.ids.length
  const say = (condition: boolean, fault: string): void => { if (condition) faults.push(`future ${record.seed}: ${fault}`) }
  const paragraphs = book.chapters.flatMap((chapter) => chapter.paragraphs.map((text, k) => ({ text: text, ...chapter.set![k], from: chapter.from, to: chapter.to })))
  const texts = [book.opening, ...paragraphs.map(({ text }) => text), ...book.closing], rest = book.chapters.flatMap((chapter) => chapter.elsewhere)
  const at = (year: number, iso3: string): number => (year - record.from) * count + record.ids.indexOf(iso3)

  // The passages that say more than the others: on the event of the title, and on the three deadliest. Each goes on to what became of it.
  const telling = tellingOf({ code: book.telling }), plan = planOf({ century: record, words: words, telling: telling }), items = plan.chapters.flatMap((chapter) => chapter.items).filter(({ role }) => role !== 'line' && role !== 'office')
  const chief = chiefOf({ plan: plan })?.id, deadliest = new Set([...items].sort((a, b) => b.dead - a.dead).slice(0, 3).map(({ id }) => id))
  /** Every sentence in which the reason of a fight between two states can be given, and where it goes back to an earlier one of the two, those of that one. */
  const reasonsOf = (event: Happening): string[] => {
    const said = new Set<string>()
    if (!words.strife || event.places.length !== 2) return []
    for (;;) {
      const why = whyFight({ run: record, event: event, setup: words.strife, words: words, said: said })
      if (why === null || said.has(why.text)) return [...said, ...(why?.kind === 'again' && why.of !== undefined && why.of < event.n ? reasonsOf(record.events[why.of]) : [])]
      said.add(why.text)
    }
  }
  /** The countries beside two others. What is said of the border of one of them is said of a third. */
  const neighbours = (places: string[]): string[] => places.flatMap((iso3) => words.borders[iso3] ?? []).filter((iso3) => !places.includes(iso3))
  /** Whether a text holds the reason that the record gives for a fight between two states. Its years may stand in the margin. */
  const reasoned = ({ event, text }: { event: Happening; text: string }): boolean => reasonsOf(event).some((reason) => bare(reason).split(/,? ?(?:in|since|before|until)? ?\b20\d\d\b/).filter((part) => longer(part.trim(), 2)).every((part) => bare(text).includes(part.replace(/[.,]$/, '').trim())))

  // Whole sentences, with every gap filled and no headline among them.
  for (const text of [...texts, ...rest, book.title, ...book.chapters.flatMap((chapter) => [chapter.title, chapter.inWhich]).filter(Boolean)]) say(/undefined|NaN|\bnull\b|\{[a-z]|  | ,|(?<!\.)\.\.(?!\.)|’’/.test(text) || !/^[\p{Lu}\d“‘$]/u.test(text), `broken: ${text}`)
  for (const sentence of texts.flatMap((text) => sentencesOf({ text: text }))) {
    const plain = names.reduce((rest, name) => rest.replaceAll(name, ''), sentence).split(' ').filter((word) => /^\p{L}{5,}/u.test(word))
    say(plain.length >= 6 && plain.filter((word) => /^\p{Lu}/u.test(word)).length > plain.length * 0.95, `a headline: ${sentence}`)
  }
  for (const text of texts) say(/\d\.0 (million|billion)/.test(text), `a number too fine: ${bare(text)}`)

  // Nothing twice: no sentence, and no run of fourteen words. A teller may have a phrase of its own that comes back, as a caller on the telephone has.
  const phrases = Object.values(words.local[seatOf({ seed: record.seed, telling: telling }).iso3].office!.lines).flat().flatMap(({ text }) => sentencesOf({ text: text.replace(', {year}', '').replace('the edition of {year}', 'this edition') })), refrains = new Set(phrases.filter((phrase, k) => phrases.indexOf(phrase) !== k))
  const said = new Set<string>(), runs = new Set<string>()
  for (const text of texts) {
    for (const sentence of sentencesOf({ text: text }).filter((entry) => longer(entry, 3) && !refrains.has(entry))) { say(said.has(sentence), `twice: ${sentence}`); said.add(sentence) }
    const all = withoutOver(bare(text)).split(/\s+/), own = all.slice(13).map((_, k) => all.slice(k, k + 14).join(' '))
    say(own.some((entry) => runs.has(entry)), `nearly twice: ${own.find((entry) => runs.has(entry))}`)
    for (const entry of own) runs.add(entry)
  }

  // A history is short: the thread of its office and about six events, of which no more than two are famines. The others stand in the list.
  const length = texts.reduce((sum, text) => sum + bare(text).split(/\s+/).length, 0)
  const large = new Set(paragraphs.filter(({ id }) => /^(grave|war|event):/.test(id)).map(({ id }) => id))
  say(record.stopped === null && large.size < 3, `it tells only ${large.size} events`)
  say(large.size > 12, `it tells ${large.size} events`)
  const hunger = [...large].filter((id) => /:famine:/.test(id))
  say(hunger.length > 4 || hunger.filter((id) => id !== chief && !deadliest.has(id)).length > 2, 'it tells more than two famines')
  for (const chapter of book.chapters) {
    let year = chapter.from
    for (const entry of chapter.set!) { say(entry.year < year || entry.year > chapter.to, `${entry.id} stands out of its order`); year = entry.year }
  }

  // No chapter is called after a year, and no two have one title.
  for (const chapter of book.chapters) {
    say(/\b(20\d\d|2100)\b/.test(chapter.title) || names.some((name) => chapter.title.toLowerCase() === name.toLowerCase()), `a chapter is called “${chapter.title}”`)
    say(book.chapters.some((other) => other.from < chapter.from && other.title.toLowerCase() === chapter.title.toLowerCase()) || chapter.title.toLowerCase() === book.title.toLowerCase(), `“${chapter.title}” is a title twice`)
  }

  // A title and the line under it name only what the chapter tells.
  for (const chapter of book.chapters) for (const label of [chapter.title, chapter.inWhich]) {
    const own = [...chapter.paragraphs, ...chapter.set!.map(({ year }) => String(year)), book.opening, ...chapter.paragraphs.flatMap(marksIn).flatMap((n) => record.events[n]!.places.map((iso3) => words.names[iso3]))].join(' ').toLowerCase()
    for (const name of [...names.filter((entry) => entry.length > 4 && label.toLowerCase().includes(entry.toLowerCase())), ...(label.match(/\b2\d{3}\b/g) ?? [])]) say(!own.includes(name.toLowerCase()), `“${label}” is about nothing in the ${chapter.from}s`)
  }

  // The dead: the numbers of the page, each once.
  const graves = gravesOf({ century: record, events: record.events }), tolled = new Set<Happening['type']>(['pandemic', 'hazard', 'famine', 'nuclear-use', 'ruin'])
  say(length > 1700, `it has ${length} words`)
  for (const grave of graves) {
    const own = paragraphs.filter(({ id }) => id === `grave:${grave.event.key}`)
    if (own.length === 0) continue
    say(!own.some(({ text }) => text.includes(people(grave.dead))), `${grave.event.key} is told without its ${people(grave.dead)} dead`)
    if (grave.tier !== 'few' && grave.cause !== 'war') { const page = killedIn({ century: record, year: grave.event.year }); say(page < grave.dead * 0.9, `the page counts ${people(page)} dead in ${grave.event.year}, the text ${people(grave.dead)}`) }
  }
  const counted = new Map<number, number>()
  for (const { text } of paragraphs) for (const sentence of text.split(/(?<=[.!?][”’]?(?:\{\d+\})*) (?=\p{Lu})/u)) if (toll.test(bare(sentence))) for (const n of new Set(marksIn(sentence))) if (tolled.has(record.events[n].type)) counted.set(n, (counted.get(n) ?? 0) + 1)
  for (const [n, times] of counted) say(times > 1, `the dead of ${record.events[n].key} are counted ${times} times`)
  // Epidemics a few years apart are told in one passage.
  const sick = record.events.filter((event) => event.type === 'pandemic' && event.year !== record.stopped).map((event) => ({ event: event, id: paragraphs.find(({ text, kind }) => kind !== 'return' && sentencesOf({ text: text }).length > 0 && marksIn(text).includes(event.n))?.id }))
  sick.slice(1).forEach(({ event, id }, k) => say(event.year - sick[k].event.year <= oneWave && sick[k].event.year !== record.stopped && id !== sick[k].id, `the epidemics of ${sick[k].event.year} and ${event.year} are told apart`))

  // What is not told stands in the list, once: nothing heavy is hidden, and nothing is counted in both places.
  // Behind a war stands its reason, with the mark of what it goes back to.
  const listed = rest.map((line) => line.split(/(?<=\}) (?=\p{Lu})/u)[0]).flatMap(marksIn).map((n) => record.events[n]), others = rest.find((line) => /\bother (thing|wars)/.test(line)) !== undefined
  say(rest.length > 11 || (rest.length > 10 && !others), `the list has ${rest.length} lines`)
  say(new Set(rest).size !== rest.length || new Set(listed).size !== listed.length, 'a line stands twice in the list')
  for (const event of listed) say(large.has(`grave:${event.key}`) || large.has(`war:${event.key}`) || large.has(`event:${event.key}`), `${event.key} is told and listed`)
  // What is in neither place is in the count at the end of a full list, and it is no famine of three million.
  for (const event of record.events.filter((entry) => entry.year <= until && (entry.type === 'pandemic' || entry.type === 'nuclear-use' || entry.type === 'takeover' || (entry.type === 'famine' && lossOf({ century: record, event: entry }) >= (rest.length === 11 && others ? 3e6 : 3e5))))) {
    const place = event.type === 'famine' ? words.names[event.places[0]] : null
    say(!paragraphs.some(({ text }) => marksIn(text).includes(event.n)) && !rest.some((line) => (place === null ? marksIn(line).includes(event.n) : /famine/.test(line) && line.includes(place))), `${event.key} is neither told nor listed`)
  }

  // Every war of a million dead is told, once, or listed. In a century so full that its list is, one under three million can stand in the count at its end, as a famine does. Told, it says what it was about.
  const arcs = arcsOf({ events: record.events.filter((event) => event.year <= until), stopped: record.stopped }), wars = arcs.filter((arc) => !arc.known)
  const shaken = (year: number, iso3: string): boolean => record.events.some((event) => event.year === year && ['pandemic', 'hazard', 'nuclear-use', 'ai', 'ruin'].includes(event.type) && (event.places.length === 0 || event.places.includes(iso3) || (event.size ?? 0) >= 1e6))
  const famines = record.events.filter((event) => event.type === 'famine').map((event) => ({ iso3: event.places[0], ...hungerOf({ century: record, event: event }) }))
  const starved = (year: number, iso3: string): number => famines.reduce((sum, famine) => sum + (famine.iso3 === iso3 && year >= famine.from && year <= famine.to ? famine.yearly : 0), 0)
  const tollOf = (arc: Arc): number => {
    if (arc.between) return [arc, ...arc.allies].reduce((sum, side) => sum + (side.end?.size ?? 0), 0)
    const years = span(arc.war.year, arc.end?.year ?? arc.cool?.year ?? until), clear = years.filter((year) => !shaken(year, arc.places[0]) && record.series.interstate[at(year, arc.places[0])] !== 2)
    return clear.length === 0 ? 0 : clear.reduce((sum, year) => sum + Math.max(0, record.series.killed[at(year, arc.places[0])] - starved(year, arc.places[0])), 0) * years.length / clear.length
  }
  /** The dead of a war as a history may round them: the years in which something else killed too are shared out by another rule there. */
  const near = (dead: number): string[] => Array.from({ length: 15 }, (_, k) => people(dead * (0.93 + 0.01 * k)))
  /** The sentences that say of a war that nobody knows its reason. */
  const silence = [...words.general['why nobody knows'], ...words.general['why silent']].map((version) => new RegExp(shapeOf(version).source.slice(1, -1)))
  // A government put in office by another state is a cause of a war inside.
  for (const arc of wars.filter((entry) => tollOf(entry) >= 1.1 * greatFrom && entry.war.year !== record.stopped && ![entry, ...entry.allies].some((side) => side.struck))) {
    const own = [...Map.groupBy(paragraphs, ({ id }) => id).values()].map((parts) => parts.map((part) => part.text).join(' ')).filter((text) => marksIn(text).includes(arc.war.n) && near(tollOf(arc)).some((dead) => text.includes(dead))), text = own.join(' ')
    // A war that comes back over the same quarrel has given its reason where it was first told.
    const before = arc.between ? '' : paragraphs.filter((entry) => marksIn(entry.text).some((n) => { const event = record.events[n]; return event.n < arc.war.n && event.places[0] === arc.places[0] && event.about === arc.war.about && /^(war-start|conflict-)/.test(event.type) })).map((entry) => entry.text).join(' ')
    say(own.length > 1 || (own.length === 0 && !(rest.length === 11 && others && tollOf(arc) < 3e6) && !rest.some((line) => /\bwars?\b/.test(line) && arc.places.every((iso3) => line.includes(words.names[iso3])))), `the war ${arc.war.key} with ${people(tollOf(arc))} dead is told ${own.length} times`)
    const files = arc.between ? quarrelsOf(arc.places[0], arc.places[1]) : [shapeOf(words.local[arc.places[0]]?.divides[arc.war.about ?? '']?.over ?? '-')].map((shape) => new RegExp(shape.source.slice(1, -1), 'i'))
    say(own.length === 1 && ![...files, ...silence].some((file) => file.test(bare(`${text} ${before}`))) && !(arc.between && reasoned({ event: arc.war, text: text })) && !marksIn(text).some((n) => record.events[n].type === 'clash' || (!arc.between && record.events[n].detail === 'ousted' && record.events[n].places.includes(arc.places[0]))), `${arc.war.key} has ${people(tollOf(arc))} dead and no cause: ${bare(text)}`)
  }
  // Weight before charm. What has to be told is told: each nuclear weapon, all that killed ten million, each country taken by a few with machines, the deadliest epidemic, and the year
  // of the machines at the desks. What a history has no room for stands in its list.
  const within = (event: Happening): boolean => event.year <= until && event.year !== record.stopped, isTold = (event: Happening): boolean => paragraphs.some(({ id, text }) => /^(grave|war|event):/.test(id) && marksIn(text).includes(event.n))
  for (const event of record.events.filter(within)) {
    const brought = event.type === 'interstate-end' && (event.detail === 'ousted' || event.detail === 'taken')
    if (event.type === 'nuclear-use' || event.type === 'takeover' || (event.type === 'ai' && event.about === 'remote-work')) say(!isTold(event) && !rest.some((line) => marksIn(line).includes(event.n)) && !others, `${event.key} is neither told nor listed`)
    if (brought) say(!isTold(event) && !rest.some((line) => marksIn(line).includes(event.n) || event.places.every((iso3) => line.includes(words.names[iso3]))) && !others, `${event.key} brought down a government and is neither told nor listed`)
  }
  // The country of the teller comes first: how it was governed, its famines, its wars, whoever brought down its government, and the treaty it had waited for. Two of these are told, if there are two.
  const teller = seatOf({ seed: record.seed, telling: telling }), here = (event: Happening): boolean => within(event) && event.places.includes(teller.iso3) && event.detail !== 'known', spokenOf = (event: Happening): boolean => paragraphs.some(({ id, text }) => /^(grave|war|event|line):/.test(id) && marksIn(text).includes(event.n))
  // A war that begins in the last year on record has no place but the list.
  const domestic = record.events.filter((event) => here(event) && (['coup', 'uprising', 'democracy-falls', 'democracy-rises', 'famine', 'takeover', 'nuclear-use'].includes(event.type) || (event.type === 'interstate-end' && event.detail === 'ousted') || (event.type === 'thread' && teller.treaty && event.about === `${teller.iso3}:${teller.treaty}`))).map((event) => ({ key: event.key, told: spokenOf(event) }))
    .concat(arcs.filter((entry) => !entry.known && within(entry.war) && entry.war.year < record.to && [entry, ...entry.allies].some(({ places }) => places.includes(teller.iso3))).map((arc) => ({ key: arc.war.key, told: [arc.war, ...[arc, ...arc.allies].flatMap(({ struck }) => (struck ? [struck] : []))].some((event) => paragraphs.some(({ text }) => marksIn(text).includes(event.n))) })))
  say(domestic.filter(({ told }) => told).length < Math.min(2, domestic.length), `${domestic.filter(({ told }) => !told).map(({ key }) => key).join(', ')} happened at home and is not told`)
  const abroad = arcs.filter((arc) => large.has(`war:${arc.war.key}`) && !deadliest.has(`war:${arc.war.key}`) && `war:${arc.war.key}` !== chief && [arc, ...arc.allies].every(({ places }) => !places.includes(teller.iso3)) && [arc, ...arc.allies].some(({ end }) => end?.detail === 'ousted') && tollOf(arc) < labelledFrom)
  say(abroad.length > 1, `it tells of ${abroad.length} governments put in office abroad: ${abroad.map((arc) => arc.war.key).join(', ')}`)
  // A small thing at the office stands alone only in a decade in which nothing untold killed a hundred million, but for an epidemic that is told with the next.
  for (const chapter of book.chapters) if (!chapter.set!.some(({ id }) => /^(grave|war|event):/.test(id))) for (const event of record.events.filter((entry) => within(entry) && entry.year >= chapter.from && entry.year <= chapter.to && !isTold(entry))) say((['pandemic', 'hazard'].includes(event.type) && lossOf({ century: record, event: event }) >= 1e8) || (event.type === 'famine' && hungerOf({ century: record, event: event }).dead >= 1e8), `the ${chapter.from}s hold a small scene alone, and the list ${event.key}`)
  // What was done every autumn, or still, had been done for some years.
  for (const { text } of paragraphs) if (/every autumn|still being visited/.test(text)) for (const clash of marksIn(text).map((n) => record.events[n]).filter(({ type }) => type === 'clash')) say(marksIn(text).some((n) => record.events[n].type === 'interstate-war' && record.events[n].year >= clash.year && record.events[n].year - clash.year < 5), `a custom of less than five years: ${bare(text)}`)
  for (const grave of graves) if (within(grave.event) && grave.dead >= labelledFrom && grave.cause !== 'war') say(!isTold(grave.event) && !rest.some((line) => marksIn(line).includes(grave.event.n)), `${grave.event.key} killed ${people(grave.dead)} and is neither told nor listed`)
  for (const grave of graves.filter((entry) => entry.cause === 'nuclear' && entry.tier !== 'end')) {
    const text = paragraphs.filter(({ id }) => id === `grave:${grave.event.key}`).map((entry) => entry.text).join(' ')
    if (!text) continue
    // An ally’s war is about what the first two had quarrelled over.
    const files = [grave.event, ...marksIn(text).map((n) => record.events[n])].filter(({ places }) => places.length === 2).flatMap(({ places: [a, b] }) => quarrelsOf(a, b)).concat(silence, grave.event.places.flatMap((iso3) => Object.values(words.local[iso3]?.rivals ?? {})).flatMap(({ bombs = [] }) => bombs.map(({ text: [, last] }) => shapeOf(last))).map((shape) => new RegExp(shape.source.slice(1, -1))))
    say(!files.some((file) => file.test(bare(text))) && ![grave.event, ...grave.event.because.map((n) => record.events[n])].some((event) => event.places.length === 2 && reasoned({ event: event, text: text })) && !marksIn(text).some((n) => record.events[n].type === 'clash'), `${grave.event.key} has no cause: ${bare(text)}`)
    // A state without nuclear weapons fires none.
    const owners = grave.event.places.filter((iso3) => armed.has(iso3)), allied = wars.some((arc) => [arc, ...arc.allies].some((side) => side.struck === grave.event) && arc.allies.length > 0)
    say(owners.length === 1 && !allied && /Neither side had decided|nuclear exchange|answer was answered|fired what they had/.test(text), `${grave.event.key}: only ${owners} had such weapons: ${bare(text)}`)
  }

  // An end has a beginning, and a passage stands in its own years: what it names comes from the record.
  for (const { text, id, kind, year: stood, to } of paragraphs) {
    const events = paragraphs.filter((entry) => entry.id === id).flatMap((entry) => marksIn(entry.text)).map((n) => record.events[n])
    say(events.some((event) => event === undefined), `${id} cites nothing`)
    // What a great event led to is told with it, and so is the end of a government whose beginning gave the book its title.
    const follows = (event: Happening): boolean => id === chief || (deadliest.has(id) && events.some((cause) => cause.n < event.n && event.because.includes(cause.n)))
    say(events.some((event) => event.year > to && !follows(event) && !['conflict-end', 'interstate-end', 'conflict-cool', 'pandemic', 'war-start', 'conflict-rise', 'interstate-war', 'interstate-rise', /* The nuclear weapons of one war stand in one passage. */ ...(id.startsWith('grave:nuclear') ? ['nuclear-use'] : []), ...(id.includes('takeover') ? ['coup', 'uprising', 'democracy-rises'] : [])].includes(event.type)), `${id} is told too early`)
    if (id.startsWith('office:') || kind === 'return') continue
    const known = new Set([stood, until, record.from, ...events.flatMap((event) => { const hunger = event.type === 'famine' ? hungerOf({ century: record, event: event }) : null, arc = arcs.find((entry) => [entry, ...entry.allies].some((side) => side.war === event || side.end === event)); return [event.year, ...reasonsOf(event).flatMap((reason) => (reason.match(/\b20\d\d\b/g) ?? []).map(Number)), ...(hunger ? [hunger.to] : []), ...(arc ? [arc.war.year, arc.end?.year, arc.cool?.year, ...arc.allies.map((side) => side.end?.year)] : [])] }), ...(id.includes('famine') ? arcs.filter((arc) => events.some((event) => event.places[0] === arc.places[0])).map((arc) => arc.war.year) : [])])
    if (events.some((event) => ['thread', 'technology', 'scheduled', 'scheduled-off', 'hazard'].includes(event.type))) continue
    // A scene from the years after a war that was lost has a year of its own, and a quarrel older than the record is said to be “since before 2026”.
    const clear = events.flatMap(({ places }) => places).flatMap((iso3) => words.local[iso3]?.held?.after ?? []).reduce((rest, line) => rest.replace(new RegExp(shapeOf(line).source.slice(1, -1)), ''), bare(text).replaceAll('before 2026', ''))
    for (const [year] of clear.matchAll(/\b(20[2-9]\d|2100)\b/g)) say(!known.has(Number(year)), `${id} speaks of ${year}, which nothing in it stands for: ${bare(text)}`)
  }

  // A chapter of a million dead has a sober title.
  for (const chapter of book.chapters) {
    const own = paragraphs.filter((entry) => entry.from === chapter.from && /^(grave|war|event):/.test(entry.id)), dead = (from: number): boolean => own.some(({ text, id }) => (id.startsWith('grave:') && id.includes('nuclear')) || record.events.some((event) => id.endsWith(`:${event.key}`) && tolled.has(event.type) && lossOf({ century: record, event: event }) >= from) || arcs.some((arc) => marksIn(text)[0] === arc.war.n && tollOf(arc) >= from))
    say(dead(1.1 * greatFrom) && merry.has(chapter.title.toLowerCase()), `a million dead stand under “${chapter.title}”`)
  }

  // Free elections end where they ended, and a parliament that meets as usual had been elected.
  for (const { text, id } of paragraphs) for (const event of marksIn(text).map((n) => record.events[n])) {
    if (event.type === 'democracy-falls') say(/Free elections ended|Voting stopped mattering|opposition was shut out/.test(text) && event.size! > 0.35, `${id}: ${words.names[event.places[0]]} still votes at ${event.size}: ${bare(text)}`)
    if (event.type === 'democracy-falls') say(/Free elections ended|Voting stopped mattering|opposition was shut out/.test(text) && record.series.libdem[at(event.year - 1, event.places[0])] < 0.25, `${id}: nobody in ${words.names[event.places[0]]} had had a vote that mattered: ${bare(text)}`)
    if (event.type === 'democracy-rises') say(/won free elections|vote a government out/.test(text) && event.size! < 0.4, `${id}: ${words.names[event.places[0]]} does not vote freely at ${event.size}: ${bare(text)}`)
    if (event.type === 'takeover') say(/The parliament of|lost its democracy/.test(text) && record.series.libdem[at(event.year - 1, event.places[0])] < 0.4, `${id}: ${event.places[0]} had no such parliament`)
  }

  // The office: in every decade that the record finishes, and on the first page and the last. What it says is so.
  const seat = seatOf({ seed: record.seed, telling: telling }), office = words.local[seat.iso3].office!, town = townOf(office.name), own = ownWords({ lines: Object.values(office.lines).flatMap((all) => all.map(({ text }) => text)), town: town })
  /** A line as it can stand in the book: with the year and the town, or without what the margin and the passage before it have said. */
  const anyOf = (text: string): RegExp => new RegExp(`(?:${formsOf({ text: text, town: town, own: own }).map((form) => shapeOf(form).source.slice(1, -1)).join('|')})`)
  const lines = Object.entries(office.lines).flatMap(([part, all]) => all.map((line) => ({ part: part, titles: line.titles, shape: anyOf(line.text) })))
  const spoken = paragraphs.flatMap((paragraph) => lines.filter(({ shape }) => shape.test(paragraph.text)).map((line) => ({ ...line, ...paragraph })))
  say(book.by !== office.name, `it is signed ${book.by}`)
  const silent = book.chapters.filter((chapter) => chapter.to !== record.stopped && !chapter.set!.some(({ id }) => id.startsWith('office:')))
  say(silent.length > 1, `the office is silent in ${silent.map((chapter) => chapter.from).join(', ')}`)
  say(!lines.some(({ part, shape }) => part.startsWith('end ') && shape.test(book.closing.at(-1)!)), 'the office does not close the book')
  say(!lines.some(({ part, shape }) => part === 'opening' && shape.test(book.opening)), 'the office does not open the book')
  say(new Set(spoken.map(({ shape }) => shape.source)).size !== spoken.length, 'the office says something twice')
  for (const { part, text, shape, year: stood } of spoken) {
    // Its own words, without what is said in front of them of a war that began in an earlier chapter.
    const own = shape.exec(bare(text))![0]
    const year = Number(/\b(20\d\d|2100)\b/.exec(own)?.[1] ?? stood), war = record.series.civil[at(year, seat.iso3)] === 2 || record.series.interstate[at(year, seat.iso3)] === 2
    say(['war', 'again', 'still', 'abroad'].includes(part) && !war, `the office is at war in ${year}, and ${seat.iso3} is not`)
    say(part === 'peace' && record.series.civil[at(year, seat.iso3)] !== 0, `the office has peace in ${year}, and ${seat.iso3} has not`)
    say(['peace', 'more', 'fewer', 'plain', 'robots', 'heat', 'slump'].includes(part) && war, `the office is at peace in ${year}, and ${seat.iso3} is not: ${bare(text)}`)
  }
  // No title comes from what the office said of mass death.
  for (const { part, titles } of spoken) if (['strike', 'dark', 'epidemic', 'lean', 'hungry', 'after'].includes(part)) say([book.title.replace(/, (20\d\d|2100)$/, ''), ...book.chapters.map(({ title }) => title)].some((title) => titles.some((text) => text.toLowerCase() === title.toLowerCase()) && !spoken.some((other) => other.part !== part && other.titles.some((text) => text.toLowerCase() === title.toLowerCase()))), `a title from the words on ${part}`)
  const base = book.title.replace(/, (20\d\d|2100)$/, '')
  say(![...spoken, ...lines.filter(({ part, shape }) => ((part === 'opening' || part === 'stake' || part === 'stake more') && shape.test(book.opening)) || (part.startsWith('end ') && shape.test(book.closing.at(-1)!)))].some(({ titles }) => titles.includes(base)), `“${book.title}” is about nothing in the book`)
  const steps = (book.chapters.some((chapter) => chapter.paragraphs.some((text) => (office.lines['thread more'] ?? []).some((line) => anyOf(line.text).test(text)))) ? office.lines['thread more']! : (office.lines.thread ?? [])).map((line) => anyOf(line.text)), followed = paragraphs.flatMap(({ text }) => steps.flatMap((shape, step) => (shape.test(text) ? [step] : [])))
  say(followed.some((step, k) => k > 0 && step <= followed[k - 1]), `the office tells its story in the order ${followed.join(', ')}`)
  // The first page is about a place, its work and what is at stake there. It gives away nothing of what is to come.
  say(/\d (million|billion)|per cent|in a hundred|life expectancy|a head\b|\$\d|degrees/i.test(book.opening.replace('The water has thirty-eight degrees.', '')), `the opening counts the world: ${book.opening}`)
  say([...book.opening.matchAll(/\b(20[2-9]\d|2100)\b/g)].some(([year]) => Number(year) > record.from) || marksIn(book.opening).length > 0, `the opening tells what is to come: ${book.opening}`)
  say(![...(office.lines.stake ?? []), ...(office.lines['stake more'] ?? [])].some((line) => book.opening.includes(line.text)), 'the opening does not say what is at stake')

  // Two countries that do not touch have no border, no front and no road between them.
  const files = new Set(Object.values(words.local).flatMap((telling) => Object.values(telling.rivals).flatMap((rival) => [rival.war, rival.peace, ...Object.values(rival.ends ?? {}).flat(), ...(rival.more ?? []).flatMap((more) => [more.war, more.peace])])).flatMap((text) => sentencesOf({ text: text })))
  for (const { text, id } of paragraphs) {
    const event = record.events[marksIn(text)[0]]
    if (!id.startsWith('office:') && event?.places.length === 2 && /^interstate-/.test(event.type) && !words.borders[event.places[0]]?.includes(event.places[1])) for (const sentence of sentencesOf({ text: text })) say(land.test(sentence) && ![...files].some((file) => sentence.includes(file) || file.includes(sentence.replace(/^In \d{4},? /, ''))) && !record.events[marksIn(text)[0]].detail?.includes('ally') && /border|front|patrol|hill|river/.test(sentence) && !neighbours(event.places).some((iso3) => sentence.includes(words.names[iso3])), `${id} puts a border between two countries that have none: ${sentence}`)
  }

  // The office lives through a catastrophe after the reader has heard of it.
  paragraphs.forEach(({ id, year }, k) => { if (/^office:.*:dark$/.test(id)) say(!paragraphs.slice(0, k).some((earlier) => earlier.id.startsWith('grave:') && earlier.year === year), `${id} comes before the catastrophe that it is about`) })
  // A war that one side won is told as won, and no land changes hands in it.
  for (const { text, id } of paragraphs) for (const event of marksIn(text).map((n) => record.events[n])) {
    const ending = endingOf({ event: event })
    if (ending === null || ending.winner === null || !/^(war|line)/.test(id) || event.type !== 'interstate-end') continue
    const own = arcs.find((arc) => arc.end === event)
    if (own && id.endsWith(own.war.key)) say(drawn.test(text), `${id} leaves open a war that ${ending.winner} won: ${bare(text)}`)
    say((event.actors ?? []).length > 0 && staying.test(fromMark({ text: text, n: event.n })), `${id} leaves in office those whom the defeat of ${event.year} broke: ${bare(text)}`)
    say(settled.test(sentencesOf({ text: text }).filter((sentence) => sentence.includes(String(event.year))).join(' ')), `${id} moves a border: ${bare(text)}`)
  }
  // Once Beijing governs Taiwan, the history has said so, and what is told of the island knows it.
  const island = record.events.find((event) => endingOf({ event: event })?.how === 'taken' && event.year <= until), told = new Set(paragraphs.flatMap(({ text }) => marksIn(text)))
  if (island) {
    say(!told.has(island.n) && !rest.some((line) => line.includes('Beijing governs Taiwan')), `nobody is told that Beijing took Taiwan in ${island.year}`)
    for (const { text, id, year } of paragraphs) say(year > island.year && !marksIn(text).includes(island.n) && /Taipei|president of Taiwan|Taiwan’s (president|parliament|voters|election)|embassy of Taiwan/.test(text), `${id} forgets who governs Taiwan: ${bare(text)}`)
  }

  // The note of a turning point says how likely it was and what led to it.
  for (const event of [...told].map((n) => record.events[n]).filter((entry) => ['nuclear-use', 'ai', 'ruin', 'takeover', 'warming'].includes(entry.type) || entry.about === 'engineered' || (entry.type === 'slump' && entry.places.length === 0))) {
    const note = noteOf({ event: event, century: record, words: words })
    say(!note.fact || facts[note.fact.id] === undefined || !facts[note.fact.id].source, `the note of ${event.key} has no source`)
    say(note.because.length === 0, `the note of ${event.key} has no cause`)
  }
  return faults
}

const longest = [...names].sort((a, b) => b.length - a.length)
/** A sentence with its years, numbers and countries taken out: what two books have in common when they are read one after the other. */
const mouldOf = (text: string): string => longest.reduce((rest, name) => rest.replaceAll(name, '@').replaceAll(`${name[0].toUpperCase()}${name.slice(1)}`, '@'), bare(text)).replace(/\$?\d[\d.,]*( (million|billion))?/g, '#').replace(/\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)-\w+\b/g, '#').trim()
export type Report = { seed: number; title: string; faults: string[]; words: number; sentences: string[]; shapes: string[]; heads: string[] }
if (parentPort) {
  const { from, step, books } = workerData as { from: number; step: number; books: number }
  for (let seed = from; seed <= books; seed += step) {
    const record = century({ setup: setup, seed: seed, to: 2100 }), book = write({ century: record, words: words }), faults = faultsOf({ book: book, record: record })
    // One book in twenty is written again: the same number has the same book.
    if (seed % 20 === 0 && JSON.stringify(book) !== JSON.stringify(write({ century: record, words: words }))) faults.push(`future ${seed}: two books for the same number`)
    const all = [book.opening, ...book.chapters.flatMap((chapter) => chapter.paragraphs), ...book.closing], told = all.flatMap((text) => sentencesOf({ text: text }))
    parentPort.postMessage({ seed: seed, title: book.title, faults: faults, words: all.reduce((sum, text) => sum + bare(text).split(/\s+/).length, 0), sentences: told.filter((sentence) => longer(sentence, 6)), shapes: told.map(mouldOf), heads: book.chapters.map((chapter) => mouldOf(chapter.title)) } satisfies Report)
  }
}
