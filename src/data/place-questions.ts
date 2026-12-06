import type { Question } from '../model/ask.ts'
import { weakestFirst, type Chain } from '../model/chain.ts'
import { countryLines, type Conflict, type CountryRow } from '../model/countries.ts'
import type { WorldTable } from '../model/tables.ts'
import type { OutcomeKey, RootCause } from '../model/types.ts'
import { outcomeOrder } from './chain-meta.ts'
import { living, livingOrder, whoIsJudged, type LivingKey } from './living.ts'
import { placeOf } from './places.ts'
import { causeText } from './questions.ts'
import { countryTables } from './world/country-tables.ts'
import countryData from './world/countries.json' with { type: 'json' }
import worldTables from './world/tables.json' with { type: 'json' }

/**
 * The questions that put places into the futures. For each cause, where the chain of events starts: a box of its
 * chains that names countries, or (for wars) one of the wars Wikipedia lists as ongoing. For each country of at
 * least a million people, how a woman of the low or middle class lives there today, and in 2100 given how the
 * world as a whole ends and whether a catastrophe struck it. Each country's question carries every row Wikipedia's
 * tables give about it: income and poverty, women's rights and health, freedom, safety, natural risk, crowding,
 * and the trends among them.
 */

export const tables = (worldTables as { tables: WorldTable[] }).tables
export const countryRows = (countryData as { rows: CountryRow[]; conflicts: Conflict[] }).rows
export const conflicts = (countryData as { rows: CountryRow[]; conflicts: Conflict[] }).conflicts

/** A place a catastrophe can start: what it is called on the page and the countries it names (ISO alpha-3). */
export type SceneOption = { id: string; text: string; name: string; places: string[] }

const nameOf = (iso3: string): string => placeOf({ iso3: iso3 })?.name ?? iso3
const listed = (codes: string[]): string => (codes.length <= 1 ? codes.map(nameOf).join('') : `${codes.slice(0, -1).map(nameOf).join(', ')} and ${nameOf(codes.at(-1) as string)}`)

/** Boxes taken from each chain for a cause with two chains, the highest-ranked first. */
const perChain = 8
const elsewhere: SceneOption = { id: 'elsewhere', text: 'Somewhere not listed here, or in a way none of these describes.', name: 'Somewhere not listed', places: [] }

/** The places each cause can start from, in the order its answer is stored. */
export function sceneOptions({ chains, cause }: { chains: Chain[]; cause: RootCause }): SceneOption[] {
  const fromChains = causeText[cause].chains.flatMap((id) => {
    const chain = chains.find((entry) => entry.id === id)
    if (chain === undefined) return []
    const boxes = weakestFirst({ chain: chain })
      .map((entry) => entry.node)
      .filter((node) => node.id !== chain.top && node.holders.some((holder) => placeOf({ iso3: holder.place }) !== undefined))
    return boxes.slice(0, causeText[cause].chains.length > 1 ? perChain : boxes.length).map((node): SceneOption => {
      const places = [...new Set(node.holders.map((holder) => holder.place).filter((iso3) => placeOf({ iso3: iso3 }) !== undefined))].slice(0, 5)
      return { id: `box:${chain.id}/${node.id}`, text: `${node.name}: ${node.what} Named on Wikipedia: ${listed(places)}.`, name: node.name, places: places }
    })
  })
  const wars =
    cause === 'war' || cause === 'civil'
      ? conflicts.map((conflict, index): SceneOption => ({ id: `war:${index}`, text: `${conflict.name}, fought in ${listed(conflict.places)}.`, name: conflict.name, places: conflict.places }))
      : []
  return [...fromChains, ...wars, elsewhere]
}

export const sceneId = (cause: RootCause): string => `scene_${cause}`

export function sceneQuestions({ chains }: { chains: Chain[] }): Question[] {
  return (Object.keys(causeText) as RootCause[]).map((cause) => ({
    id: sceneId(cause),
    kind: 'choice',
    chains: causeText[cause].chains,
    quotes:
      cause === 'war' || cause === 'civil'
        ? conflicts.map((conflict) => {
            const spec = countryTables.find((entry) => entry.id === conflict.table)
            return `Wikipedia, "${spec?.source.article ?? ''}" (${spec?.source.date ?? ''}), table row under [${spec?.header ?? ''}]: ${conflict.quote}`
          })
        : [],
    assume: [`Between 2026 and 2100 there is a catastrophe that starts with ${causeText[cause].phrase} and kills or lastingly ruins the lives of at least 1% of humanity.`],
    // A climate catastrophe starts everywhere at once (emissions): asked where it starts, Jev named the emitters. The
    // futures need the people it strikes, so for climate the question is where it strikes hardest.
    ask: cause === 'climate' ? 'Where does this catastrophe strike hardest: among these, where are the most people killed or lastingly ruined?' : 'Where does the chain of events that leads to this catastrophe start?',
    options: sceneOptions({ chains: chains, cause: cause }).map((option) => ({ id: option.id, text: option.text })),
  }))
}

/** The world outcomes a country is asked under; in a world that ends in doom, every country does. */
export const worldCases: OutcomeKey[] = outcomeOrder.filter((key) => key !== 'doom')
export const hitCases = ['struck', 'spared'] as const
export type Hit = (typeof hitCases)[number]
export const countryCaseId = (world: OutcomeKey, hit: Hit): string => `${world}_${hit}`
export const todayCase = 'today'
export const countryId = (iso3: string): string => `country_${iso3}`

export const worldLine: Record<OutcomeKey, string> = {
  abundance: 'nine people in ten live at five times the rich-world average of 2025, or better',
  better: 'most people are more than a quarter richer than in 2025',
  stagnation: 'most people live about as in 2025',
  decline: 'most people are a quarter to a half poorer than in 2025',
  collapse: 'most people are more than twice as poor as in 2025, or half of humanity was killed or lastingly ruined',
  doom: 'humanity is extinct, or has no prospect of recovery within a century',
}

/** The five grades of a woman's life, as options. */
export const countryOptions = (): { id: LivingKey; text: string }[] => livingOrder.map((key) => ({ id: key, text: living[key].text }))

/** Today first, then each world outcome with and without a catastrophe striking the country. */
export const countryCases = ({ name }: { name: string }): { id: string; text: string }[] => [
  { id: todayCase, text: 'The time is now, 2025: judge from the facts as they stand.' },
  ...worldCases.flatMap((world) =>
    hitCases.map((hit) => ({
      id: countryCaseId(world, hit),
      text: `Take as given: in 2100, across the world as a whole, ${worldLine[world]}. ${
        hit === 'struck'
          ? `Between 2026 and 2100, a catastrophe that kills or lastingly ruins the lives of at least 1% of humanity starts in ${name} or strikes it among the hardest.`
          : `Between 2026 and 2100, no catastrophe that kills or lastingly ruins the lives of at least 1% of humanity starts in ${name} or strikes it among the hardest.`
      } Count where ${name} is heading, as the trends in the facts show (growth, figures rising or falling over the years), not only where it stands. The time is 2100.`,
    })),
  ),
]

/** The countries asked about: every country of at least a million people on the map, the most populous first. */
export const smallestAsked = 1_000_000
export const askedCountries = countryRows
  .filter((row) => row.table === 'population' && (row.value ?? 0) >= smallestAsked && placeOf({ iso3: row.iso3 }) !== undefined)
  .sort((a, b) => (b.value ?? 0) - (a.value ?? 0))
  .map((row) => ({ iso3: row.iso3, name: nameOf(row.iso3), population: row.value ?? 0 }))

export function countryQuestions({ chains }: { chains: Chain[] }): Question[] {
  return askedCountries.map(({ iso3, name }) => {
    const lines = countryLines({ iso3: iso3, name: name, rows: countryRows, specs: countryTables, tables: tables, chains: chains, conflicts: conflicts })
    return {
      id: countryId(iso3),
      kind: 'grid',
      chains: [],
      quotes: lines.facts,
      computed: lines.computed,
      assume: [],
      ask: `Take ${whoIsJudged}. How does she live in ${name} at that time? Count all that shapes her life: money, health, safety, her rights and freedom, her children's prospects, and the dangers around her.`,
      options: countryOptions(),
      cases: countryCases({ name: name }),
    }
  })
}

/** Every question about places, as the judge asks them. */
export const placeQuestions = ({ chains }: { chains: Chain[] }): Question[] => [...sceneQuestions({ chains: chains }), ...countryQuestions({ chains: chains })]
