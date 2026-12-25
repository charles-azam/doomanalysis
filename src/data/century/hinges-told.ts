import { digitsOf, people, seldom, shownOf, spared, type Case, type Mark, type Pair, type Step } from '../../components/century/hinges-case.ts'
import { between, endedBy, wayTo } from '../../model/century/hinge-steps.ts'
import type { Moment } from '../../model/century/hinges-file.ts'
import { people as dead } from '../../model/century/measure.ts'
import { labelOf } from '../../model/century/notes.ts'
import type { Century, Happening } from '../../model/century/setup.ts'
import type { Words } from '../../model/century/words.ts'

/** What a case of /century/hinges/ says: the steps from the event to what came of it in one history, and what comes instead in the other. Every name, year and number is read from the two runs. */

const capital = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1)
export const listed = (names: readonly string[]): string => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`)
const crowd = (count: number): string => people({ millions: count / 1e6 }).join(' ')
/** Deaths in one event that are worth a mark on the chart and a sentence of their own. */
const great = 2e8
export const greatDeath = (event: Happening): boolean => (event.size ?? 0) >= great && (['nuclear-use', 'pandemic', 'ruin', 'hazard'].includes(event.type) || (event.type === 'ai' && event.about === 'escape'))
const fight = (event: Happening): boolean => event.type === 'interstate-war' || event.type === 'interstate-rise'
const pairOfTwo = (event: Happening): string => [...event.places].sort().join()
const counts = ['no', 'one', 'two', 'three', 'four', 'five'], times = (count: number, one: string): string => `${counts[count] ?? count} ${one}${count === 1 ? '' : 's'}`

export function caseOf({ moment, run, without, pair, words }: { moment: Moment; run: Century; without: Century; pair: Pair; words: Words }): Case {
  const name = (iso3: string): string => words.names[iso3] ?? iso3
  const root = run.events.find((event) => event.key === moment.removed[0])!
  const alive = { here: pair.alive.here.at(-1)!, there: pair.alive.there.at(-1)! }, digits = digitsOf(alive), shown = shownOf({ pair: pair, from: run.from })

  /** An event as a sentence without its year, which stands beside it. */
  const what = ({ event, again = false }: { event: Happening; /** Its two countries have fought in this account before. */ again?: boolean }): string => {
    const [a, b] = event.places.map(name)
    switch (event.type) {
      case 'ruin': return `an AI system${a ? ` in ${a}` : ''} escapes the people who run it, and nobody can stop it`
      case 'ai': return event.about === 'escape' ? `an AI system${a ? ` in ${a}` : ''} escapes the people who run it, and is stopped too late` : labelOf({ event: event, words: words })
      case 'nuclear-use': return `${a} and ${b} use ${event.detail === 'few' ? 'a few nuclear weapons' : event.detail === 'general' ? 'more than a thousand nuclear weapons' : 'nuclear weapons'}`
      case 'pandemic': return event.about === 'engineered' ? 'a disease made by people spreads over the world' : 'a new disease spreads over the world'
      case 'interstate-war': return event.detail === 'ally' ? `${a} goes to war with ${b} to defend ${event.about ? name(event.about) : 'an ally'}` : event.detail === 'alarm' ? `${a} and ${b} are ${event.reason?.kind === 'crisis' ? 'in a crisis, and' : 'at peace, but'} each believes that the other is about to strike` : `${a} and ${b} go to war${again ? ' again' : ''}`
      case 'interstate-rise': return `the fighting between ${a} and ${b} becomes a war`
      case 'clash': return `soldiers of ${a} and ${b} fire on each other`
      case 'war-start': case 'conflict-rise': return `a civil war begins in ${a}`
      case 'conflict-start': return `fighting begins inside ${a}`
      case 'coup': return `soldiers take power in ${a}`
      case 'uprising': return `an uprising brings down the government of ${a}`
      case 'slump': return a ? `${a} falls into a deep slump` : 'every economy of the world falters at once'
      case 'famine': return `a famine begins in ${a}`
      default: return labelOf({ event: event, words: words })
    }
  }
  /** The people that a year took, from the two figures as they are printed. */
  const lost = ({ year, of }: { year: number; of: Century }): string => people({ millions: spared({ here: of.world[year - of.from].pop / 1e6, there: of.world[year - 1 - of.from].pop / 1e6, digits: 1 }) }).join('\u00a0')
  /** The dead of a year, said with its last great death. In the year that the case opens on, the figure above the globes says it. */
  const toll = ({ event, of }: { event: Happening; of: Century }): string => (greatDeath(event) && event.year !== shown.year ? ` ${lost({ year: event.year, of: of })} people die.` : '')
  /** The events of one year as sentences. An ally that comes in stands behind the war it comes into, and two countries named just before are not named again. */
  const told = ({ events, of, before = [] }: { events: Happening[]; of: Century; before?: Happening[] }): string => {
    const fought = new Set(before.filter(fight).map(pairOfTwo)), lines: string[] = []
    // The living are counted once a year, behind the last great death of it.
    const counted = events.findLast(greatDeath), left = (event: Happening): string => (event === counted ? toll({ event: event, of: of }) : '')
    for (const [at, event] of events.entries()) {
      const last = events[at - 1], joins = event.type === 'interstate-war' && event.detail === 'ally' && last !== undefined && fight(last) && last.places.includes(event.places[1]) && last.places.includes(event.about ?? '')
      const known = event.type === 'nuclear-use' && last !== undefined && fight(last) && pairOfTwo(last) === pairOfTwo(event)
      if (joins) lines[lines.length - 1] = `${lines[lines.length - 1].slice(0, -1)}, and ${name(event.places[0])} comes in to defend ${name(event.about!)}.`
      else if (known) lines.push(`They use ${event.detail === 'few' ? 'a few nuclear weapons' : event.detail === 'general' ? 'more than a thousand nuclear weapons' : 'nuclear weapons'} on each other.${left(event)}`)
      else lines.push(`${capital(what({ event: event, again: fight(event) && fought.has(pairOfTwo(event)) }))}.${left(event)}`)
      if (fight(event)) fought.add(pairOfTwo(event))
    }
    return lines.join(' ')
  }
  const byYear = ({ events, of, before = [] }: { events: Happening[]; of: Century; before?: Happening[] }): Step[] => [...new Set(events.map((event) => event.year))].map((year) => ({ year: year, text: told({ events: events.filter((event) => event.year === year), of: of, before: [...before, ...events.filter((event) => event.year < year)] }) }))

  const mine = new Set(run.events.map((event) => event.key)), theirs = new Set(without.events.map((event) => event.key))
  /** The great deaths of the first three years that hold one. */
  const firstYears = (events: Happening[]): Happening[] => { const years = [...new Set(events.map((event) => event.year))].slice(0, 3); return events.filter((event) => years.includes(event.year)) }
  const led = firstYears(run.events.filter((event) => event.key !== root.key && !theirs.has(event.key) && greatDeath(event))), terrible = without.events.filter((event) => !mine.has(event.key) && greatDeath(event))
  /** The first great death that only one history holds, and the way to it from the event. */
  const first = led[0], way = first === undefined ? null : wayTo({ run: run, from: root, to: first })
  /** Where that one comes in the very year of the event, the next one of a later year, and the way to it. */
  const later = first?.year === root.year ? led.find((event) => event.year > root.year) : undefined, onward = later === undefined ? null : wayTo({ run: run, from: root, to: later })
  const steps = [...new Set([way, onward].flatMap((line) => (line === null ? [] : between({ run: run, other: theirs, way: line }))))].filter((event) => !led.includes(event)).sort((a, b) => a.year - b.year || a.n - b.n)
  const ended = terrible[0] === undefined ? null : endedBy({ run: run, without: without, root: root, result: terrible[0] })
  const invention = root.type === 'technology' ? words.technologies[root.about ?? ''] : undefined
  const stops = pair.stops, text = (millions: number): string => people({ millions: millions, digits: digits }).join(' ')
  const lived = { here: pair.life.here.at(-1)!, there: pair.life.there.at(-1)! }, longer = invention !== undefined && lived.here - lived.there >= 0.15
  const killed = !greatDeath(root) && ['nuclear-use', 'pandemic', 'hazard', 'ai'].includes(root.type) && (root.size ?? 0) >= 1e4 ? `about ${dead(root.size!)} people` : ''

  // With the event: it, what stands between, what came of it, and the people of 2100 where only the other history stops before it.
  const here = byYear({ events: [root, ...[...steps, ...led].sort((a, b) => a.year - b.year || a.n - b.n)], of: run })
  here[0] = { year: root.year, text: invention ? `A historian of 2100 writes: “${invention.headline.split(/(?<=[.!?])\s/)[0]}”` : `${here[0].text}${killed && ` ${capital(killed)} die.`}${ended ? ' The war ends that year.' : ''}` }
  // Only a slump that names the event among its causes is one that the event brought.
  const slumps = invention || ended || stops.here !== null ? [] : run.events.filter((event) => event.type === 'slump' && event.places.length === 1 && event.because.includes(root.n) && !theirs.has(event.key)).map((event) => name(event.places[0]))
  if (slumps.length > 0) here[0].text += ` ${slumps.length < 4 ? `${capital(listed(slumps))} fall${slumps.length === 1 ? 's' : ''}` : `${slumps.length} countries fall`} into a slump after it.`
  if (longer) here.push({ year: 2100, text: `People live ${lived.here.toFixed(1)} years on average.` })
  else if (stops.here === null && stops.there !== null) here.push({ year: 2100, text: `${capital(text(alive.here))} people are alive.` })

  // Without it: what does not happen, in the same years, then what comes instead.
  const armed = (year: number): boolean => without.events.some((event) => event.type === 'nuclear-use' && event.year === year)
  const undone = ({ event }: { event: Happening }): string => {
    const [c, d] = event.places.map((iso3, k) => (k === 0 && /^(nuclear-use|interstate-war)$/.test(event.type) ? capital(name(iso3)) : name(iso3)))
    switch (event.type) {
      case 'ruin': case 'ai': return 'No machine escapes.'
      case 'nuclear-use': return d ? `${c} and ${d} use no nuclear weapon.` : 'No nuclear weapon is used.'
      case 'pandemic': return 'No such disease spreads.'
      case 'interstate-war': return event.detail === 'ally' ? `${c} stays out of the war.` : event.detail === 'alarm' ? (event.reason?.kind === 'crisis' ? 'The crisis passes.' : 'There is no alarm.') : `${c} and ${d} stay at peace.`
      case 'interstate-rise': return 'The fighting does not become a war.'
      case 'war-start': case 'conflict-rise': return `No civil war begins in ${c}.`
      case 'conflict-end': return `The fighting in ${c} goes on.`
      case 'technology': return 'Nobody finds it.'
      case 'hazard': return words.hazards[event.about ?? '']?.kind === 'pandemic' ? 'No such disease spreads.' : 'It does not happen.'
      case 'slump': return c ? `The economy of ${c} stands still for a year and does not shrink.` : 'It is a year like others.'
      default: return 'It does not happen.'
    }
  }
  const there: Step[] = [{ year: root.year, text: `${undone({ event: root })}${ended ? ` The war between ${pairOfTwo(ended) === pairOfTwo(root) ? 'them' : listed(ended.places.map(name))} goes on.` : ''}` }]
  const add = ({ year, line }: { year: number; line: string }): void => { const at = there.find((step) => step.year === year); if (at) at.text += ` ${line}`; else there.push({ year: year, text: line }) }
  // The first war on the way that does not begin, and the great death that does not come.
  const peace = steps.find((event) => fight(event) && event.detail !== 'ally' && event.year > root.year && !without.events.some((other) => fight(other) && pairOfTwo(other) === pairOfTwo(event) && Math.abs(other.year - event.year) <= 2))
  if (peace) add({ year: peace.year, line: undone({ event: { ...peace, type: 'interstate-war' } }) })
  // Two states at peace use no weapon on each other, and nobody needs to be told.
  const calm = first !== undefined && [root, ...(peace ? [peace] : [])].some((event) => fight(event) && event.detail !== 'ally' && event.detail !== 'alarm' && pairOfTwo(event) === pairOfTwo(first))
  if (first && !calm && !(first.type === 'nuclear-use' && armed(first.year)) && (first.type !== 'nuclear-use' || root.type !== 'nuclear-use')) add({ year: first.year, line: undone({ event: first }) })
  // What comes in the very year of the event stands in one line with it.
  for (const step of byYear({ events: firstYears(terrible), of: without, before: ended ? [ended] : [] })) add({ year: step.year, line: step.year === root.year ? `The same year ${step.text}` : step.text })
  if (stops.there === null) there.push({ year: 2100, text: longer ? `People live ${lived.there.toFixed(1)} years, and ${text(alive.there)} are alive, not ${text(alive.here)}.` : `${capital(text(alive.there))} people are alive${stops.here !== null ? '' : text(alive.there) === text(alive.here) ? ', as with it' : `, not ${text(alive.here)}`}.` })

  there.sort((c, d) => c.year - d.year)

  // Why, in a few words for the list, and in a sentence where nothing in the record leads from the one to the other.
  const tied = first === undefined ? ended !== null || terrible.length === 0 : way !== null, far = first ?? terrible[0], doom = far?.type === 'nuclear-use' ? 'nuclear war' : far?.type === 'ruin' || far?.type === 'ai' ? 'an AI that nobody can stop' : 'a pandemic'
  const wars = new Set(steps.filter((event) => fight(event) && event.year > root.year).map((event) => event.year)).size
  const span = shown.measure === 'years' ? shown : lived, gap = Number(span.here.toFixed(1)) - Number(span.there.toFixed(1))
  const why = ended ? `It ended a war that would have killed ${lost({ year: terrible[0].year, of: without })} people.`
    : greatDeath(root) ? `${lost({ year: root.year, of: run })} people die of it.`
    : first !== undefined ? (first.year === root.year ? `Nuclear weapons are used that same year, and ${lost({ year: first.year, of: run })} people die.` : tied ? `${wars > 0 ? `${capital(times(wars, 'war'))} later, in ${first.year}` : `In ${first.year}`}, it ends in ${doom}.` : `By luck alone, ${doom} follows in ${first.year}.`)
    : terrible.length > 0 ? `By luck alone, ${doom} comes without it in ${terrible[0].year}.`
    : invention || shown.measure === 'years' ? (Math.abs(gap) < 0.1 ? '' : `A life is ${Math.abs(gap).toFixed(1)} years ${gap > 0 ? 'longer' : 'shorter'} with it.`)
    : killed && `${capital(killed)} die of it.`
  const chance = !tied ? far! : later !== undefined && onward === null ? later : null
  const loose = chance === null ? '' : `No event leads from ${root.year} to ${chance.year}. Every change moves the chances of the years after it a little, and in ${chance.year} one of them fell the other way.`

  /** The great deaths after the first, where the same century seldom ends as this one did. */
  const again = [...new Set(led.filter((event) => event.year > (first ?? root).year).map((event) => event.year))], { average } = moment
  const luck = !seldom(moment) || average === undefined ? '' : `${again.length === 0 ? '' : `${capital(doom)} comes again in ${listed(again.map(String))}. `}Of ${average.replays} runs with other luck, ${average.again} ended like this.`

  // What both histories go through, before the event or after it: a year a clause.
  const common = run.events.filter((event) => greatDeath(event) && event.key !== root.key && theirs.has(event.key))
  const shared = [{ name: 'Before that', of: common.filter((event) => event.year <= root.year) }, { name: 'Later', of: common.filter((event) => event.year > root.year) }].flatMap(({ name: when, of }) => (of.length === 0 ? [] : [`${when}, in both histories: ${[...new Set(of.map((event) => event.year))].map((year) => `in ${year} ${[...new Set(of.filter((event) => event.year === year).map((event) => what({ event: event })))].join(', ')}, and ${lost({ year: year, of: run })} people die`).join('; ')}.`])).join(' ')

  const mark = ({ event, side }: { event: Happening; side: Mark['side'] }): Mark => ({ side: side, year: event.year, text: event.type === 'nuclear-use' ? 'nuclear war' : event.type === 'pandemic' ? 'pandemic' : event.type === 'hazard' ? 'disaster' : 'escaped AI' })
  return {
    ...moment, steps: { here: here, there: there }, why: why, luck: luck, loose: loose, turns: ended !== null, alive: alive, shown: shown, shared: shared, whole: stops.here === null && stops.there === null,
    title: root.type === 'ruin' ? 'A machine escapes control and almost everyone dies' : root.type === 'ai' ? 'A machine escapes control and is stopped too late' : capital(moment.label.replace(/\bfertilizer/g, 'fertiliser')),
    marks: [...run.events.filter((event) => greatDeath(event) && (event.key === root.key || !theirs.has(event.key))).map((event) => mark({ event: event, side: 'here' })), ...terrible.map((event) => mark({ event: event, side: 'there' })), ...common.map((event) => mark({ event: event, side: 'both' }))],
  }
}
