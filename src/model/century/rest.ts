import { slowPart } from './dangers.ts'
import { beganIn, capital, hungerOf, inWords, list, lossOf, people } from './measure.ts'
import { broughtDown, type Arc, type Item, type Plan } from './plan.ts'
import { endingOf } from './notes.ts'
import type { Century, Happening } from './setup.ts'
import { whyAtFirst } from './steps.ts'
import type { Words } from './words.ts'

/**
 * What else happened: the ten heaviest things that a told history has no passage for, a line to each place and kind, with its years and its dead, and all the others in one count. A history
 * tells about six events and hides none.
 */

/** A war between states is listed from this many dead on, a disaster too. The civil wars of a country are listed together, and so are its famines. */
const listed = 5e4, many = 2.5e5
/** So many years or spans of years stand side by side. More of them are counted. */
const beside = 3
type Line = { year: number; text: string; /** The dead, or what stands for them where nobody died. */ weight: number; /** How many things it holds, and how many people they killed. */ holds: number; dead: number }
/** So many lines a list has, beside the count of the rest. */
const lineCount = 10
/** What an event weighs in the list beside the dead of others: Beijing in Taipei as much as ten million of them, an epidemic as much as five million more than it killed, and a small thing in the country of the office as much as a large one elsewhere. */
const weighs = { island: 1e7, epidemic: 5e6, takeover: 2e6, fallen: 1e6, machines: 3e5, warming: 2e5, home: 8e5 }

/** The lines of each decade, in the order of their years. Those of the last one end with a count of everything else. */
export function restOf({ century, words, plan, items }: { century: Century; words: Words; plan: Plan; /** What the history tells. */ items: Item[] }): string[][] {
  const until = century.stopped ?? century.to, name = (iso3: string): string => words.names[iso3] ?? iso3
  const told = new Set(items.filter((item) => item.role === 'grave' || item.role === 'war' || item.role === 'event').flatMap((item) => [...item.events, ...(item.near ?? []), ...(item.bombs ?? []).map(({ event }) => event), ...(item.arc ? [item.arc.war, item.arc.end] : [])]))
  const endOf = (arc: Arc): number | null => arc.end?.year ?? (arc.cool && arc.cool.year < until - 2 ? arc.cool.year : null)
  const mark = (events: Happening[]): string => events.slice(0, beside).map((event) => `{${event.n}}`).join('')
  const span = (from: number, to: number | null): string => (to === null ? `from ${from} on` : from === to ? String(from) : `${from} to ${to}`)
  /** A war that was being fought in 2025 has no first year. */
  type Years = { from: number | null; to: number | null }
  const yearsOf = (arc: Arc): Years => ({ from: arc.known ? null : arc.war.year, to: endOf(arc) })
  const spanOf = ({ from, to }: Years): string => (from !== null ? span(from, to) : to === null ? 'the whole century' : `until ${to}`)
  /** “2031 to 2034 and 2040: famines in Chad”, or “2031 to 2090: seven famines in Chad”. */
  const headed = (all: Years[], one: string, more: string): string => {
    const spans = all.map(spanOf).filter((text, at, texts) => text !== texts[at - 1])
    return spans.length > beside ? `${spanOf({ from: all[0].from, to: all.at(-1)!.to })}: ${inWords(all.length)} ${more}` : `${list(spans)}: ${all.length > 1 ? more : one}`
  }
  const dead = (count: number, /** Of how many wars or famines together. */ of = 1): string => (count >= 1e4 ? `, about ${people(count)} dead${of > 1 ? ' in all' : ''}` : '')
  const home = plan.voice?.home ?? '', here = (places: string[]): number => (places.includes(home) ? weighs.home : 0)
  const lines: Line[] = [], add = ({ year, text, dead: count, more = 0, holds = 1 }: { year: number; text: string; dead: number; more?: number; holds?: number }): void => void lines.push({ year: year, text: capital(text), weight: count + more, holds: holds, dead: count })
  /** No war between states without its reason. */
  const reason = (event: Happening): string => { const why = whyAtFirst({ century: century, event: event, words: words }); return why ? ` ${why.text}${why.of === undefined ? '' : `{${why.of}}`}` : '' }
  let small = 0, lost = 0
  const pass = (count: number, toll: number): void => { small += count; lost += toll }
  const grouped = <T>(all: T[], of: (one: T) => string): T[][] => [...Map.groupBy(all, of).values()]

  // Wars, those of one pair of countries or inside one country together.
  const open = plan.arcs.filter((arc) => !told.has(arc.war) && arc.struck === null)
  const turned = (arc: Arc): string => [arc, ...arc.allies].map(({ end }) => {
    const ending = end ? endingOf({ event: end }) : null
    return ending === null || ending.winner === null || ending.how === 'won' ? '' : ending.how === 'taken' ? `; Beijing governs Taiwan from ${end!.year}` : `; in ${end!.year} ${name(ending.winner)} replaces the government of ${name(ending.loser)}`
  }).join('')
  for (const wars of grouped(open.filter((arc) => arc.between), (arc) => [...arc.places].sort().join())) {
    const heavy = wars.filter((arc) => plan.toll(arc) >= listed || turned(arc) !== ''), light = wars.filter((arc) => !heavy.includes(arc)), [first] = heavy
    pass(light.length, light.reduce((sum, arc) => sum + plan.toll(arc), 0))
    const all = heavy.reduce((sum, arc) => sum + plan.toll(arc), 0), turns = heavy.map(turned).join('')
    if (first) add({ year: first.known ? first.end?.year ?? century.from : first.war.year, text: `${headed(heavy.map(yearsOf), 'war', 'wars')} between ${name(first.places[0])} and ${name(first.places[1])}${dead(all, heavy.length)}${turns}.${mark(heavy.map((arc) => arc.war))}${reason(first.war)}`, dead: all, more: here(first.places) + (turns === '' ? 0 : turns.includes('Taiwan') ? weighs.island : weighs.fallen), holds: heavy.length })
  }
  for (const wars of grouped(open.filter((arc) => !arc.between), (arc) => arc.places[0])) {
    const toll = wars.reduce((sum, arc) => sum + plan.toll(arc), 0), [first] = wars
    if (toll < many && !first.places.includes(home)) { pass(wars.length, toll); continue }
    const fallen = wars.filter((arc) => arc.end?.detail === 'rebel victory').map((arc) => `; the rebels take the capital in ${arc.end!.year}`).join('')
    add({ year: first.war.year, text: `${headed(wars.map(yearsOf), 'civil war', 'civil wars')} in ${name(first.places[0])}${dead(toll, wars.length)}${fallen}.${mark(wars.map((arc) => arc.war))}`, dead: toll, more: here(first.places), holds: wars.length })
  }
  const events = century.events.filter((event) => event.year <= until && !told.has(event) && event.detail !== 'known')
  for (const famines of grouped(events.filter((event) => event.type === 'famine'), (event) => event.places[0])) {
    const all = famines.map((event) => hungerOf({ century: century, event: event })), toll = all.reduce((sum, famine) => sum + famine.dead, 0)
    if (toll < many && famines[0].places[0] !== home) { pass(famines.length, toll); continue }
    add({ year: famines[0].year, text: `${headed(all.map(({ from, to, over }) => ({ from: from, to: over ? to : null })), 'famine', 'famines')} in ${name(famines[0].places[0])}${dead(toll, famines.length)}.${mark(famines)}`, dead: toll, more: here(famines[0].places), holds: famines.length })
  }
  // How the country of the office was governed, where the history has no room for it.
  const turnsAtHome = { coup: ['coup', 'coups'], uprising: ['uprising', 'uprisings'], 'democracy-falls': ['end of free elections', 'ends of free elections'], 'democracy-rises': ['return of free elections', 'returns of free elections'] } as const
  for (const [type, [one, more]] of Object.entries(turnsAtHome)) {
    const all = events.filter((event) => event.type === type && event.places[0] === home)
    if (all.length > 0) add({ year: all[0].year, text: `${headed(all.map(({ year }) => ({ from: year, to: year })), one, more)} in ${name(home)}.${mark(all)}`, dead: 0, more: weighs.home / 2, holds: all.length })
  }
  for (const event of events) {
    const toll = ['pandemic', 'hazard', 'nuclear-use', 'ruin'].includes(event.type) || event.about === 'escape' ? lossOf({ century: century, event: event }) : 0
    const say = (text: string, { more = 0, count = toll }: { more?: number; count?: number } = {}): void => add({ year: event.year, text: `${event.year}: ${text}.${mark([event])}${['nuclear-use', 'interstate-end'].includes(event.type) ? reason(event) : ''}`, dead: count, more: more + here(event.places) })
    switch (event.type) {
      case 'pandemic': say(`an epidemic${event.about === 'engineered' ? ' made by people' : ''}${dead(toll)}`, { more: weighs.epidemic }); break
      case 'epidemic': {
        // It kills for decades: its dead are those of every year up to the end of the record.
        const { world, from } = century, share = (event.size ?? 0) / world[event.year - 1 - from].pop
        const count = Array.from({ length: until - event.year + 1 }, (_, age) => share * slowPart({ age: age }) * world[event.year + age - 1 - from].pop).reduce((sum, value) => sum + value, 0)
        say(`a slow epidemic begins${dead(count)}${count >= 1e4 ? ` by ${until}` : ''}`, { count: count })
        break
      }
      case 'hazard': {
        if (toll < listed) { pass(1, toll); break }
        // It is called by the place where it began, and its dead can lie elsewhere.
        const kind = words.hazards[event.about ?? '']?.kind ?? 'disaster', from = beganIn({ event: event }), most = event.places[0], away = from !== undefined && most !== undefined && from !== most
        say(`${({ volcano: from === undefined ? 'eruption as large as that of Tambora' : 'eruption', impact: 'asteroid' } as Record<string, string>)[kind] ?? kind}${from === undefined ? '' : ` in ${name(from)}`}${dead(toll)}${away && toll >= 1e4 ? `, most of them in ${name(most)}` : ''}`)
        break
      }
      case 'nuclear-use': { const count = event.detail === 'few' ? (event.size ?? 0) : toll; say(`nuclear weapons used between ${list(event.places.map(name))}${dead(count)}`, { count: count, more: 1e7 }); break }
      case 'ai': say(event.about === 'robots' ? 'the billionth robot' : event.about === 'escape' ? `an artificial system escapes the people who built it${dead(toll)}` : 'machines learn the work of a desk', { more: event.about === 'escape' ? 1e6 : weighs.machines }); break
      case 'takeover': say(`a small group seizes ${name(event.places[0])} with the help of machines`, { more: weighs.takeover }); break
      case 'warming': say(`${event.size === 2 ? 'two' : event.size === 3 ? 'three' : 'four'} degrees of warming`, { more: weighs.warming * (event.size ?? 2) }); break
      case 'interstate-end': { const ending = broughtDown({ event: event, arcs: plan.arcs }) ? endingOf({ event: event }) : null; if (ending?.winner) say(`${name(ending.winner)} replaces the government of ${name(ending.loser)}`, { more: weighs.fallen }) } break
      default: break
    }
  }
  const shown = [...lines].sort((a, b) => b.weight - a.weight).slice(0, lineCount).sort((a, b) => a.year - b.year)
  for (const line of lines) if (!shown.includes(line)) pass(line.holds, line.dead)
  const decades = plan.chapters.map(({ to }, at) => shown.filter(({ year }) => year <= to && (at === 0 || year > plan.chapters[at - 1].to)).map(({ text }) => text))
  if (small > 0) decades.at(-1)!.push(`${small === 1 ? 'One other thing' : `${capital(inWords(small))} other wars, famines, coups and disasters`}${dead(lost, small)}.`)
  return decades
}
