import type { Question, Stored } from '../../model/ask.ts'
import type { Chain } from '../../model/chain.ts'
import { quoteLine, type CatalogueFile, type CatalogueItem, type CountryTies } from '../../model/catalogue.ts'
import { countriesInProse, countryLines } from '../../model/countries.ts'
import { withSiYear } from '../../model/futures.ts'
import type { OutcomeKey } from '../../model/types.ts'
import { whoIsJudged } from '../living.ts'
import { askedCountries, conflicts, countryOptions, countryRows, tables, worldCases, worldLine } from '../place-questions.ts'
import { countryCode, placeOf } from '../places.ts'
import { countryTables } from '../world/country-tables.ts'
import { fillLocal, localEventOf } from './local.ts'

/**
 * What Jev is asked about the things of the catalogue, once for all futures:
 *   - today: is it already so (a technology in routine use, a war being fought, a state broken down)?
 *   - by 2035, 2050 and 2100, with and without superintelligence: does it happen (or, if it is already so, end)?
 *   - for a technology: in which country first, and how it reaches the others;
 *   - cross effects: the chance of one thing by 2100 if another happens before 2050, and if it never does.
 * Every question carries only the quotes about the things it names, so the request stays small (Jev reads worse
 * with unrelated text). The questions that depend on "today" are asked once today is answered.
 */

export const deepYears = [2035, 2050, 2100]
export type DeepRegime = 'with' | 'without'
export const deepRegimes: DeepRegime[] = ['with', 'without']
const regimeLine: Record<DeepRegime, string> = { with: `Superintelligence exists from ${withSiYear} on.`, without: 'No superintelligence exists before 2100.' }

export const deepId = {
  today: (item: string): string => `today_${item}`,
  horizons: (item: string, regime: DeepRegime): string => `by_${item}_${regime}`,
  first: (item: string): string => `first_${item}`,
  spread: (item: string): string => `spread_${item}`,
  link: (from: string, to: string, side: 'yes' | 'no'): string => `link_${from}_${to}_${side}`,
}

/** Whether a thing is already so today, by Jev's answer; a thing Jev was not asked about is not. */
export const isOngoing = ({ stored, item }: { stored: Record<string, Stored>; item: string }): boolean => (stored[deepId.today(item)]?.value[0] ?? 0) >= 0.5
export const hasToday = (item: CatalogueItem): boolean => item.kind === 'technology' || item.kind === 'war' || item.kind === 'collapse'

const routine = 'in routine use somewhere in the world: sold or deployed at scale, beyond prototypes, trials and pilot projects'
const battle = 'their armed forces fight each other and at least 1,000 people die in battle in one year'
const breakdown = 'civil war, or its government loses control of most of its territory or people'

/** The statement that a thing happens (or, if already so, ends) by a year, and its opposite. */
export function statement({ item, ongoing, year }: { item: CatalogueItem; ongoing: boolean; year: number }): { yes: string; no: string } {
  const by = `by the end of ${year}`
  switch (item.kind) {
    case 'technology':
      return { yes: `${item.name} is ${routine}, ${by}.`, no: `${item.name} is never ${routine} before the end of ${year}.` }
    case 'disease':
      return { yes: `Worldwide, the yearly death rate from ${item.name} falls below a tenth of its 2017 rate, ${by}.`, no: `Worldwide, the yearly death rate from ${item.name} never falls below a tenth of its 2017 rate before the end of ${year}.` }
    case 'eradication':
      return { yes: `${item.name} is eradicated worldwide (no human case anywhere for at least three years), ${by}.`, no: `${item.name} is still not eradicated worldwide at the end of ${year}.` }
    case 'war':
      return ongoing
        ? { yes: `The war between ${item.name} ends ${by}: a ceasefire or peace that then holds for at least five years.`, no: `The war between ${item.name} has not ended at the end of ${year}, or every ceasefire before then broke down within five years.` }
        : { yes: `${item.name} go to war with each other ${by}: ${battle}.`, no: `${item.name} do not go to war with each other before the end of ${year}: ${battle} never happens.` }
    case 'collapse':
      return ongoing
        ? { yes: `The breakdown of ${item.name} ends ${by}: one government controls most of its territory and people, with no civil war, for at least five years.`, no: `${item.name} is still broken down at the end of ${year}: ${breakdown}.` }
        : { yes: `The state of ${item.name} breaks down ${by}: ${breakdown}.`, no: `The state of ${item.name} does not break down before the end of ${year}: no ${breakdown}.` }
    case 'tipping':
      return { yes: `The ${item.name.replace(/\s*\(.*\)$/, '')} passes its tipping point ${by}: its ${(item.name.match(/\((.*)\)$/) ?? ['', 'change'])[1]} becomes self-sustaining and can no longer be stopped, however long it takes to finish.`, no: `The ${item.name.replace(/\s*\(.*\)$/, '')} has not passed its tipping point at the end of ${year}.` }
    case 'local': {
      const local = localEventOf({ id: item.id })
      if (local === null) throw new Error(`no local event for ${item.id}`)
      const country = placeName(local.iso3)
      return { yes: fillLocal({ text: local.event.yes, country: country, year: year, by: by, before: `before the end of ${year}` }), no: fillLocal({ text: local.event.no, country: country, year: year, by: by, before: `before the end of ${year}` }) }
    }
    case 'cut':
      return { yes: `${placeName(item.places[0])} stops selling ${item.name.toLowerCase()} to most of the rest of the world for at least a year, ${by}.`, no: `${placeName(item.places[0])} never stops selling ${item.name.toLowerCase()} to most of the rest of the world for a year or more before the end of ${year}.` }
  }
}

const placeName = (iso3: string | undefined): string => (iso3 === undefined ? 'a country' : (placeOf({ iso3: iso3 })?.name ?? iso3))

/** The quoted lines about a thing: the opening of its article, then its rows; for a local event, its family's rows and sentences in its country. */
export function itemLines({ item, catalogue }: { item: CatalogueItem; catalogue?: CatalogueFile }): string[] {
  const lead = item.article === null || item.lead === null ? [] : [quoteLine({ quote: { source: item.article, text: item.lead } })]
  const local = item.kind === 'local' ? localEventOf({ id: item.id }) : null
  const family = local === null ? [] : (catalogue?.locals ?? []).filter((entry) => entry.iso3 === local.iso3 && entry.family === local.family.id).flatMap((entry) => entry.facts)
  return [...new Set([...lead, ...[...family, ...item.facts].map((quote) => quoteLine({ quote: quote }))])]
}

/** Every quoted line about a country's local events, family after family, then its own struggles. */
const localLines = ({ catalogue, iso3 }: { catalogue: CatalogueFile; iso3: string }): string[] => [
  ...new Set([
    ...(catalogue.locals ?? []).filter((entry) => entry.iso3 === iso3).flatMap((entry) => entry.facts.map((quote) => quoteLine({ quote: quote }))),
    ...catalogue.items.filter((item) => item.kind === 'local' && item.places[0] === iso3).flatMap((item) => item.facts.map((quote) => quoteLine({ quote: quote }))),
  ]),
]

const todayQuestion = ({ item }: { item: CatalogueItem }): Question => {
  const ask: Record<string, { yes: string; no: string }> = {
    technology: { yes: `As of 2025, ${item.name} is already ${routine}.`, no: `As of 2025, ${item.name} is not yet ${routine}.` },
    war: { yes: `As of 2025, ${item.name} are at war with each other: ${battle}.`, no: `As of 2025, ${item.name} are not at war with each other.` },
    collapse: { yes: `As of 2025, the state of ${item.name} has broken down: ${breakdown}.`, no: `As of 2025, the state of ${item.name} has not broken down.` },
  }
  return { id: deepId.today(item.id), kind: 'noul', chains: [], quotes: itemLines({ item: item }), assume: [], ask: ask[item.kind].yes, askNot: ask[item.kind].no }
}

/** The countries a technology could start in: the largest research spenders, and any country its own lines name. */
export function firstOptions({ item, ties }: { item: CatalogueItem; ties: CountryTies[] }): string[] {
  const spenders = [...ties].filter((entry) => entry.research !== null).sort((a, b) => (b.research ?? 0) - (a.research ?? 0)).slice(0, 10).map((entry) => entry.iso3)
  const named = countriesInProse({ text: [item.lead ?? '', ...item.facts.map((quote) => quote.text)].join(' '), iso3Of: (name) => countryCode({ name: name }) }).filter((iso3) => ties.some((entry) => entry.iso3 === iso3))
  return [...new Set([...spenders, ...named])]
}

export const spreadOptions = [
  { id: 'open', text: 'It spreads freely: within ten years most countries use it, because the knowledge is published, copied or given away.' },
  { id: 'sold', text: 'It is sold: within ten years most countries that can pay for it use it, buying it from the country that has it.' },
  { id: 'allies', text: 'It stays with that country and its allies for more than ten years: others are kept from it by export bans or secrecy.' },
  { id: 'kept', text: 'It stays in that one country for more than ten years.' },
] as const
export type SpreadKey = (typeof spreadOptions)[number]['id']

export type DeepLink = { from: string; to: string }

/**
 * The cross effects asked about, chosen by rule from what ties the countries: a war can break either side's state,
 * stop what either side sells, and draw either side into its other wars; a state's breakdown can start its wars,
 * spread to its neighbours and stop what it sells. A thing already so today is not a trigger (every future has it).
 */
export function deepLinks({ catalogue, ongoing }: { catalogue: CatalogueFile; ongoing: Set<string> }): DeepLink[] {
  const items = catalogue.items.filter((item) => !ongoing.has(item.id))
  const wars = items.filter((item) => item.kind === 'war')
  const cuts = items.filter((item) => item.kind === 'cut')
  const collapse = new Map(items.filter((item) => item.kind === 'collapse').map((item) => [item.places[0], item]))
  const links: DeepLink[] = []
  const add = (from: CatalogueItem | undefined, to: CatalogueItem | undefined): void => {
    if (from !== undefined && to !== undefined && from.id !== to.id && !links.some((link) => link.from === from.id && link.to === to.id)) links.push({ from: from.id, to: to.id })
  }
  for (const war of wars) {
    for (const side of war.places) {
      add(war, collapse.get(side))
      for (const cut of cuts.filter((entry) => entry.places[0] === side)) add(war, cut)
      for (const other of wars.filter((entry) => entry.id !== war.id && entry.places.includes(side))) add(war, other)
      add(collapse.get(side), war)
    }
  }
  for (const ties of catalogue.countries) {
    const broken = collapse.get(ties.iso3)
    for (const neighbour of ties.neighbours) add(broken, collapse.get(neighbour.iso3))
    for (const cut of cuts.filter((entry) => entry.places[0] === ties.iso3)) add(broken, cut)
  }
  // A country's local events, good and bad, change when its state breaks down or it goes to war; those marked
  // `breaks` (a debt crisis, a famine, a coup) can break its state.
  for (const local of items.filter((item) => item.kind === 'local')) {
    const iso3 = local.places[0]
    add(collapse.get(iso3), local)
    for (const war of wars.filter((entry) => entry.places.includes(iso3))) add(war, local)
    if (localEventOf({ id: local.id })?.event.breaks === true) add(local, collapse.get(iso3))
  }
  return links
}

export const localSeriesId = (iso3: string, family: string, regime: DeepRegime): string => `local_${iso3}_${family}_${regime}`
export const localLinkId = (from: string, iso3: string, side: 'yes' | 'no'): string => `linkset_${from}_${iso3}_${side}`

/**
 * How the local events are asked, in groups that share one request: a family's events in one country, by each
 * date; and every local event of a country that a war or a breakdown can change, given that it happens or not.
 */
export function localGroups({ catalogue, links }: { catalogue: CatalogueFile; links: DeepLink[] }): {
  families: { iso3: string; family: string; items: CatalogueItem[] }[]
  triggers: { from: CatalogueItem; iso3: string; items: CatalogueItem[] }[]
} {
  const byId = new Map(catalogue.items.map((item) => [item.id, item]))
  const locals = catalogue.items.filter((item) => item.kind === 'local')
  const families = new Map<string, { iso3: string; family: string; items: CatalogueItem[] }>()
  for (const item of locals) {
    const key = `${item.places[0]}|${item.group}`
    families.set(key, { iso3: item.places[0], family: item.group ?? '', items: [...(families.get(key)?.items ?? []), item] })
  }
  const triggers = new Map<string, { from: CatalogueItem; iso3: string; items: CatalogueItem[] }>()
  for (const link of links) {
    const from = byId.get(link.from)
    const to = byId.get(link.to)
    if (from === undefined || to === undefined || to.kind !== 'local' || from.kind === 'local') continue
    const key = `${from.id}|${to.places[0]}`
    triggers.set(key, { from: from, iso3: to.places[0], items: [...(triggers.get(key)?.items ?? []), to] })
  }
  return { families: [...families.values()], triggers: [...triggers.values()] }
}

/**
 * The stored answers with each local event's own: its chances by each date, from its family's request, and its
 * chance by 2100 given a war or a breakdown or not, from its country's request. What the simulation reads.
 */
export function expandLocal({ stored, catalogue, links }: { stored: Record<string, Stored>; catalogue: CatalogueFile; links: DeepLink[] }): Record<string, Stored> {
  const expanded: Record<string, Stored> = { ...stored }
  const slice = ({ answer, id, at, width }: { answer: Stored; id: string; at: number; width: number }): Stored => ({
    id: id,
    value: answer.value.slice(at * width, (at + 1) * width),
    forms: answer.forms.map((form) => ({ name: form.name, value: form.value.slice(at * width, (at + 1) * width) })),
    spread: answer.spread,
    facts: answer.facts,
  })
  const groups = localGroups({ catalogue: catalogue, links: links })
  for (const group of groups.families) {
    for (const regime of deepRegimes) {
      const answer = stored[localSeriesId(group.iso3, group.family, regime)]
      if (answer === undefined || answer.value.length !== group.items.length * deepYears.length) continue
      group.items.forEach((item, at) => (expanded[deepId.horizons(item.id, regime)] = slice({ answer: answer, id: deepId.horizons(item.id, regime), at: at, width: deepYears.length })))
    }
  }
  for (const group of groups.triggers) {
    for (const side of ['yes', 'no'] as const) {
      const answer = stored[localLinkId(group.from.id, group.iso3, side)]
      if (answer === undefined || answer.value.length !== group.items.length) continue
      group.items.forEach((item, at) => (expanded[deepId.link(group.from.id, item.id, side)] = slice({ answer: answer, id: deepId.link(group.from.id, item.id, side), at: at, width: 1 })))
    }
  }
  return expanded
}

const happensLine = ({ item }: { item: CatalogueItem }): { yes: string; no: string } => {
  const local = item.kind === 'local' ? localEventOf({ id: item.id }) : null
  if (local !== null) {
    const country = placeName(local.iso3)
    return { yes: fillLocal({ text: local.event.yes, country: country, year: 2049, by: 'before 2050', before: 'before 2050' }), no: fillLocal({ text: local.event.no, country: country, year: 2099, by: 'before 2100', before: 'before 2100' }) }
  }
  const before = statement({ item: item, ongoing: false, year: 2049 })
  return { yes: `${before.yes.replace(/,? by the end of 2049/, ' before 2050')}`, no: `${before.no.replace(/before the end of 2049|at the end of 2049/, 'before 2100').replace(/,? by the end of 2049/, ' before 2100')}` }
}

/** Every question about the deep futures; the ones that depend on today's answers only once those are stored. */
export function deepQuestions({ catalogue, chains, stored }: { catalogue: CatalogueFile; chains: Chain[]; stored: Record<string, Stored> }): Question[] {
  const byId = new Map(catalogue.items.map((item) => [item.id, item]))
  const questions: Question[] = [...catalogue.items.filter(hasToday).map((item) => todayQuestion({ item: item })), ...countryGrids({ chains: chains })]
  const known = (item: CatalogueItem): boolean => !hasToday(item) || stored[deepId.today(item.id)] !== undefined
  const ongoing = new Set(catalogue.items.filter((item) => known(item) && isOngoing({ stored: stored, item: item.id })).map((item) => item.id))
  for (const item of catalogue.items) {
    if (!known(item) || item.kind === 'local') continue
    // A technology already in routine use is no event of the future.
    if (item.kind === 'technology' && ongoing.has(item.id)) continue
    const lines = itemLines({ item: item })
    for (const regime of deepRegimes) {
      questions.push({ id: deepId.horizons(item.id, regime), kind: 'horizons', chains: [], quotes: lines, assume: [regimeLine[regime]], ask: '', horizons: deepYears.map((year) => statement({ item: item, ongoing: ongoing.has(item.id), year: year })) })
    }
    if (item.kind !== 'technology') continue
    const options = firstOptions({ item: item, ties: catalogue.countries })
    const research = catalogue.countries.filter((ties) => options.includes(ties.iso3)).flatMap((ties) => ties.facts.filter((quote) => quote.header?.startsWith('Country | R&D') ?? false).map((quote) => quoteLine({ quote: quote })))
    questions.push({
      id: deepId.first(item.id),
      kind: 'choice',
      chains: [],
      quotes: [...lines, ...research],
      assume: [`${item.name} comes into routine use before 2100.`],
      ask: `In which country does ${item.name} first come into routine use (sold or deployed at scale, beyond prototypes, trials and pilot projects)?`,
      options: [...options.map((iso3) => ({ id: iso3, text: placeName(iso3) })), { id: 'elsewhere', text: 'Another country' }],
    })
    questions.push({
      id: deepId.spread(item.id),
      kind: 'choice',
      chains: [],
      quotes: lines,
      assume: [`${item.name} comes into routine use in one country before 2100.`],
      ask: `Once ${item.name} is in routine use in one country, how does it reach the other countries?`,
      options: spreadOptions.map((option) => ({ id: option.id, text: option.text })),
    })
  }
  if (catalogue.items.some((item) => !known(item))) return questions
  const links = deepLinks({ catalogue: catalogue, ongoing: ongoing })
  const groups = localGroups({ catalogue: catalogue, links: links })
  for (const group of groups.families) {
    const lines = [...new Set(group.items.flatMap((item) => itemLines({ item: item, catalogue: catalogue })))]
    for (const regime of deepRegimes) {
      questions.push({
        id: localSeriesId(group.iso3, group.family, regime),
        kind: 'series',
        chains: [],
        quotes: lines,
        assume: [regimeLine[regime]],
        ask: '',
        series: group.items.map((item) => ({ id: item.id, horizons: deepYears.map((year) => statement({ item: item, ongoing: false, year: year })) })),
      })
    }
  }
  for (const group of groups.triggers) {
    const trigger = happensLine({ item: group.from })
    for (const side of ['yes', 'no'] as const) {
      questions.push({
        id: localLinkId(group.from.id, group.iso3, side),
        kind: 'series',
        chains: [],
        quotes: [...new Set([...itemLines({ item: group.from }), ...localLines({ catalogue: catalogue, iso3: group.iso3 })])],
        assume: [trigger[side]],
        ask: '',
        series: group.items.map((item) => ({ id: item.id, horizons: [statement({ item: item, ongoing: false, year: 2100 })] })),
      })
    }
  }
  for (const link of links) {
    const from = byId.get(link.from)
    const to = byId.get(link.to)
    // A local event changed by a war or a breakdown is asked with the others of its country, above.
    if (from === undefined || to === undefined || (to.kind === 'local' && from.kind !== 'local')) continue
    const trigger = happensLine({ item: from })
    const target = statement({ item: to, ongoing: false, year: 2100 })
    for (const side of ['yes', 'no'] as const) {
      questions.push({ id: deepId.link(from.id, to.id, side), kind: 'noul', chains: [], quotes: [...new Set([...itemLines({ item: from, catalogue: catalogue }), ...itemLines({ item: to, catalogue: catalogue })])], assume: [trigger[side]], ask: target.yes, askNot: target.no })
    }
  }
  return questions
}

/**
 * How a woman of the low or middle class lives in each country in 2100: given how the world as a whole ends; whether
 * a catastrophe of at least 1% of humanity ruined the country, it fought a war or broke down, it only suffered the
 * consequences of what happened elsewhere (refugees, lost trade, fallout or disease crossing its borders), or it was
 * spared; and whether it got the century's new technologies early or late. Two requests per country, early and
 * late, twenty cases each.
 */
export const hitLevels = ['ruined', 'war', 'touched', 'spared'] as const
export type DeepHit = (typeof hitLevels)[number]
export const accessLevels = ['early', 'late'] as const
export type Access = (typeof accessLevels)[number]
export const deepCountryId = (iso3: string, access: Access): string => `country_${iso3}_${access}`
export const deepCaseId = (world: OutcomeKey, hit: DeepHit): string => `${world}_${hit}`

const hitLine = ({ hit, name }: { hit: DeepHit; name: string }): string => {
  const catastrophe = 'a catastrophe that kills or lastingly ruins the lives of at least 1% of humanity'
  if (hit === 'ruined') return `Between 2026 and 2100, ${catastrophe} starts in ${name} or strikes it among the hardest.`
  if (hit === 'war') return `Between 2026 and 2100, ${name} fights a war in which at least 1,000 people die in battle in a year, or its state breaks down (civil war, or its government loses control of most of its territory or people). No catastrophe of at least 1% of humanity strikes it among the hardest.`
  if (hit === 'touched') return `Between 2026 and 2100, ${name} fights no war and its state holds, but it suffers the consequences of wars and catastrophes elsewhere: refugees, lost trade and supplies, fallout or disease crossing its borders.`
  return `Between 2026 and 2100, ${name} fights no war, its state holds, and the wars and catastrophes elsewhere barely reach it.`
}
const accessLine = ({ access, name }: { access: Access; name: string }): string =>
  access === 'early'
    ? `${name} gets most of the century's new technologies (in medicine, energy, food, computing) within ten years of their first use anywhere, because they are shared, sold to it or made there.`
    : `${name} gets most of the century's new technologies (in medicine, energy, food, computing) more than ten years after their first use, or never, because they are kept from it or it cannot pay for them.`

export function countryGrids({ chains }: { chains: Chain[] }): Question[] {
  return askedCountries.flatMap(({ iso3, name }) => {
    const lines = countryLines({ iso3: iso3, name: name, rows: countryRows, specs: countryTables, tables: tables, chains: chains, conflicts: conflicts })
    return accessLevels.map((access) => ({
      id: deepCountryId(iso3, access),
      kind: 'grid' as const,
      chains: [],
      quotes: lines.facts,
      computed: lines.computed,
      assume: [accessLine({ access: access, name: name })],
      ask: `Take ${whoIsJudged}. How does she live in ${name} at that time? Count all that shapes her life: money, health, safety, her rights and freedom, her children's prospects, and the dangers around her.`,
      options: countryOptions(),
      cases: worldCases.flatMap((world) =>
        hitLevels.map((hit) => ({
          id: deepCaseId(world, hit),
          text: `Take as given: in 2100, across the world as a whole, ${worldLine[world]}. ${hitLine({ hit: hit, name: name })} Count where ${name} is heading, as the trends in the facts show (growth, figures rising or falling over the years), not only where it stands. The time is 2100.`,
        })),
      ),
    }))
  })
}
