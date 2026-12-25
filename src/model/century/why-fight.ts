import { fightsOf, type Fight, type Strife } from './life-record.ts'
import type { Century, Happening } from './setup.ts'
import type { Words } from './words.ts'

/** Why two states fight, as the record of the run has it: the kind, the number of the event it rests on, and one sentence in the third person. */
export type Ground = 'quarrel' | 'again' | 'ally' | 'coup' | 'civil war' | 'uprising' | 'its own war' | 'alarm' | 'crisis' | 'border'
export type Reason = { kind: Ground; of?: number }
export type Why = { kind: Ground; text: string; /** Every way of saying it, for whoever chooses by what has been read. */ ways: string[]; /** The number of the event it rests on. */ of?: number }

/** Land borders of France in South America, an ocean away from any fighting inside France. */
const overseas = new Set(['BRA-FRA', 'FRA-SUR'])
/** The five that fight worldwide: the same five as in the engine. */
const five = new Set(['USA', 'RUS', 'CHN', 'GBR', 'FRA'])
const pairIn = (places: string[]): string => [...places].sort().join('-')
const fights = new Set<Happening['type']>(['clash', 'interstate-war', 'interstate-rise', 'interstate-end', 'nuclear-use'])
/** Which trouble of a country is told first where an event names several. */
const grounds: Partial<Record<Happening['type'], Ground>> = {
  coup: 'coup', 'coup-failed': 'coup', takeover: 'coup', 'democracy-falls': 'coup', uprising: 'uprising', 'democracy-rises': 'uprising', 'war-start': 'civil war', 'conflict-start': 'civil war', 'conflict-rise': 'civil war', 'conflict-cool': 'civil war',
  clash: 'its own war', 'interstate-war': 'its own war', 'interstate-rise': 'its own war',
}

const quarrelled = ({ setup, places }: { setup: Strife; places: string[] }): boolean => [places, [places[1], places[0]]].some(([one, other]) => setup.casts[one]?.rivals.some((rival) => rival.iso3 === other && rival.rung >= 1) === true)

/** What the engine says, or the same read from the causes of the event and the quarrels of the country files. Null where nothing is known. */
export function reasonOf({ run, event, setup }: { run: Century; event: Happening & { reason?: Reason }; setup: Strife }): Reason | null {
  if (event.reason) return event.reason
  // A fight that grew into a war is about what it was about before.
  const before = event.because.map((n) => run.events[n]).find((cause) => cause !== undefined && fights.has(cause.type) && pairIn(cause.places) === pairIn(event.places))
  const named = quarrelled({ setup: setup, places: event.places })
  if (event.type !== 'clash' && event.type !== 'interstate-war') return (before === undefined ? null : reasonOf({ run: run, event: before, setup: setup })) ?? (named ? { kind: 'quarrel' } : null)
  if (event.detail === 'ally') return { kind: 'ally', of: event.because[0] }
  if (event.detail === 'alarm') return { kind: 'alarm' }
  if (event.detail === 'known') return named ? { kind: 'quarrel' } : null
  if (before !== undefined) return { kind: 'again', of: before.n }
  if (named) return { kind: 'quarrel' }
  const causes = event.because.map((n) => run.events[n]).filter((cause) => cause !== undefined && grounds[cause.type] !== undefined)
  // A change of government says more than a fight that had gone on for years.
  const order: Ground[] = ['coup', 'uprising', 'its own war', 'civil war'], first = causes.sort((a, b) => order.indexOf(grounds[a.type]!) - order.indexOf(grounds[b.type]!) || b.year - a.year)[0]
  if (first !== undefined) return { kind: grounds[first.type]!, of: first.n }
  return setup.pairs.near.includes(pairIn(event.places)) ? { kind: 'border' } : null
}

/** One of several sentences, the same for the same event, and one that has not been said where there is one. */
const oneOf = ({ list, event, said }: { list: string[]; event: Happening; said?: ReadonlySet<string> }): string => {
  const fresh = list.filter((text) => !said?.has(text)), open = fresh.length > 0 ? fresh : list
  return open[(event.n * 7 + event.year) % open.length]
}

/**
 * One sentence that says why a state is in a war with another, from the record of the run, for whoever tells of that war: “Soldiers had taken power in Nepal in 2058, and France sent troops.”
 * It stands by itself behind a sentence that names the war. Null where the record gives no reason: say nothing then, or that nobody knew of one.
 */
export function whyFight({ run, event, setup, words, said, told }: { run: Century; event: Happening & { reason?: Reason }; setup: Strife; words: Words; /** The sentences that whoever tells it has used already. */ said?: ReadonlySet<string>; /** Everything that has been told so far: what a quarrel is over is said once. */ told?: string }): Why | null {
  const reason = reasonOf({ run: run, event: event, setup: setup })
  if (reason === null || event.places.length < 2) return null
  const name = (iso3: string): string => words.names[iso3] ?? iso3, cap = (text: string): string => text[0].toUpperCase() + text.slice(1)
  const [a, b] = event.places, of = reason.of === undefined ? undefined : run.events[reason.of], near = setup.pairs.near.includes(pairIn(event.places))
  const say = (list: string[]): Why => ({ kind: reason.kind, text: oneOf({ list: list.map(cap), event: event, said: said }), ways: list.map(cap), ...(reason.of === undefined ? {} : { of: reason.of }) })
  /** The last fight inside a state that went on in the years before. The reason names no event where it began more than five years earlier. */
  const inside = (iso3: string): Fight | undefined => fightsOf({ century: run, setup: setup, iso3: iso3 }).findLast((one) => one.foe === null && (one.began ?? 0) <= event.year && (one.over === null || one.over >= event.year - 6))
  /** The state whose trouble it is, and the other. */
  const place = of?.places.find((iso3) => event.places.includes(iso3)) ?? (reason.kind === 'civil war' ? event.places.find((iso3) => inside(iso3) !== undefined) : undefined) ?? (five.has(a) && !five.has(b) ? b : a), other = place === a ? b : a
  /** Whether fighting inside one of the two can cross into the other on foot. */
  const beside = setup.pairs.land.includes(pairIn(event.places)) && !overseas.has(pairIn(event.places))
  /** Whether the other one came from far away, as one of the five does. */
  const sent = !near && five.has(other), came = sent ? `${name(other)} sent troops` : beside ? `the shooting on the border with ${name(other)} followed` : `${name(other)} was drawn into it`
  const subject = words.over?.[pairIn(event.places)], over = subject !== undefined && told?.includes(subject) ? undefined : subject
  switch (reason.kind) {
    case 'ally': {
      const friend = event.about ?? '', foe = event.places.find((iso3) => iso3 !== friend && of?.places.includes(iso3)) ?? b, helper = event.places.find((iso3) => iso3 !== foe) ?? a
      if (friend === '') return null
      return friend === 'TWN'
        ? say([`${name(foe)} had attacked ${name(friend)}, and ${name(helper)} came to defend it.`, `${name(helper)} had never said whether it would fight for ${name(friend)}, and now it did.`])
        : say([`${name(foe)} had attacked ${name(friend)}, and ${name(helper)} was bound by treaty to defend it.`, `${name(helper)} had promised to defend ${name(friend)}, which ${name(foe)} had attacked.`, `By treaty an attack on ${name(friend)} was an attack on ${name(helper)}, and ${name(foe)} had made one.`])
    }
    case 'alarm': return say([`There had been an alarm of missiles on their way, and it was false, and it was believed.`, `A warning system had reported missiles that did not exist, and one side answered them.`,
      `A screen had shown an attack that nobody had ordered, and there were minutes to decide.`, `One side had taken a false alarm for an attack.`, `It had begun with a false warning, and nobody found the mistake in time.`, `The missiles that started it had existed only on a screen.`])
    case 'crisis': return say(over === undefined ? [`There had been a crisis between the two, with both armies made ready, and one side fired first.`, `The two had threatened each other for weeks, and one side did not wait for the other.`, `It had come out of weeks of threats.`, `Neither side had stepped back in a crisis between the two.`, `Both sides had thought that they could control the crisis between them.`]
      : [`There had been a crisis between the two over ${over}, and one side fired first.`, `The two had threatened each other for weeks over ${over}, and one side did not wait for the other.`, `It had come out of weeks of threats over ${over}.`, `Neither side had stepped back in a crisis over ${over}.`, `Both sides had thought that they could control their crisis over ${over}.`])
    case 'again': {
      const first = of === undefined ? undefined : fightsOf({ century: run, setup: setup, iso3: a }).findLast((fight) => fight.foe === b && fight.events.some(({ n }) => n === of.n)), year = first?.began ?? of?.year
      const about = over === undefined ? '' : ` over ${over}`, stop = about.includes(',') ? ',' : ''
      if (year === undefined || year >= event.year) return say([`The two had fought before${about}${stop} and nothing had been settled.`])
      return year <= run.from + 1
        ? say([`The two had been shooting at each other in ${run.from + 1} already${about === '' ? '' : `,${about}`}.`])
        : say([`${name(a)} and ${name(b)} had fought in ${year}${about}, and nothing had been settled.`, `They had fought in ${year}${about}, and had only stopped.`, ...(over === undefined ? [`${name(a)} and ${name(b)} had fought in ${year}, and neither had forgiven it.`] : [`It was about ${over} again, as in ${year}.`])])
    }
    case 'quarrel': {
      if (over === undefined) return say([subject === undefined ? `${name(a)} and ${name(b)} had been at odds since before 2026.` : 'It was the same quarrel as before.'])
      return say([`${name(a)} and ${name(b)} had been at odds since before 2026 over ${over}.`, `It was about ${over}, as it had been before 2026.`, `The two had quarrelled since before 2026 over ${over}.`])
    }
    case 'coup': case 'uprising': {
      if (of === undefined) return null
      const what: Partial<Record<Happening['type'], string>> = {
        coup: `soldiers had taken power in ${name(place)} in ${of.year}`, 'coup-failed': `soldiers had tried to take power in ${name(place)} in ${of.year}`, takeover: `a few people had taken over the state in ${name(place)} in ${of.year} with the help of AI`,
        'democracy-falls': `the government of ${name(place)} had put itself above the law in ${of.year}`, uprising: `crowds had forced a new order on ${name(place)} in ${of.year}`, 'democracy-rises': `${name(place)} had become freer in ${of.year}`,
      }
      return say([`${what[of.type] ?? `${name(place)} had changed hands in ${of.year}`}, and ${came}.`])
    }
    case 'civil war': {
      const fight = of === undefined ? inside(place) : fightsOf({ century: run, setup: setup, iso3: place }).findLast((one) => one.foe === null && one.events.some(({ n }) => n === of.n)), war = fight !== undefined && (fight.open || fight.wars.some(({ year }) => year <= event.year)), since = fight?.began ?? null
      const what = war ? 'a war' : 'fighting', ended = fight?.over ?? null, from = since === null ? 'since before 2026' : `since ${since}`
      if (fight === undefined && event.year > run.from + 6) return null
      if (ended !== null && ended < event.year) return say([`There had been ${what} inside ${name(place)} until ${ended}, and ${came}.`, `The ${war ? 'war' : 'fighting'} inside ${name(place)} had ended only in ${ended}, and ${came}.`])
      if (since !== null && since >= event.year) return say([`${what[0].toUpperCase()}${what.slice(1)} had begun inside ${name(place)} that year, and ${beside ? `it crossed the border into ${name(other)}` : came}.`])
      return say(sent ? [`There had been ${what} inside ${name(place)} ${from}, and ${name(other)} sent troops.`, `${name(other)} had sent troops into ${name(place)}, where there had been ${what} ${from}.`]
        : beside ? [`There had been ${what} inside ${name(place)} ${from}, and it crossed the border into ${name(other)}.`, `The ${war ? 'war' : 'fighting'} inside ${name(place)}, which had gone on ${from}, did not stop at the border with ${name(other)}.`]
        : [`There had been ${what} inside ${name(place)} ${from}, and ${came}.`])
    }
    case 'its own war': {
      const foe = of?.places.find((iso3) => iso3 !== place)
      if (of === undefined || foe === undefined || foe === other) return null
      const [year, war] = [of.year, of.type !== 'clash']
      return say([`${name(place)} had been ${war ? 'at war' : 'trading fire'} with ${name(foe)} since ${year}, and ${came}.`, `${name(other)} came into the ${war ? 'war' : 'fighting'} between ${name(place)} and ${name(foe)}, which had begun in ${year}.`])
    }
    case 'border': return over !== undefined ? say([`${name(a)} and ${name(b)} had an old difference over ${over}${over.includes(',') ? ',' : ''} and it had slept for years.`])
      : !setup.pairs.land.includes(pairIn(event.places)) ? say([`${name(a)} and ${name(b)} had no old quarrel, only a sea between them, and that was where the shooting began.`]) : say([`${name(a)} and ${name(b)} had no old quarrel, only a border, and that was where the shooting began.`, `Nobody could name an old quarrel between ${name(a)} and ${name(b)}: their patrols had met on the border, and one of them fired.`])
  }
}
