import type { Question } from '../../model/ask.ts'
import { quoteLine, type CatalogueFile, type CatalogueItem, type CountryTies, type Quote } from '../../model/catalogue.ts'
import type { EventId } from '../../model/futures.ts'
import type { RootCause } from '../../model/types.ts'
import { askedCountries } from '../place-questions.ts'
import { placeOf } from '../places.ts'
import { causeText } from '../questions.ts'
import { itemLines, spreadOptions, type SpreadKey } from './questions.ts'

/**
 * How a war, a breakdown, a supply cut or a catastrophe in one future reaches the countries tied to where it
 * happens: code lists the countries (its places' neighbours, allies and leading trade partners; for a catastrophe
 * of at least 10% of humanity, every country) and Jev judges each one, with the history of that future so far.
 */

export type ReachHit = 'ruined' | 'war' | 'touched' | 'spared'
export const hitOrder: ReachHit[] = ['ruined', 'war', 'touched', 'spared']

/** What happened, in words a request can take as given. */
export type Told =
  | { type: 'item'; item: CatalogueItem; year: number; ends: boolean; first: string | null; spread: SpreadKey | null }
  | { type: 'step'; step: EventId | 'si'; year: number }
  | { type: 'catastrophe'; cause: RootCause; level: number; year: number; places: string[]; scene: string | null; occasion: CatalogueItem | null }

const nameOf = (iso3: string): string => placeOf({ iso3: iso3 })?.name ?? iso3
const levelText = ['', 'up to 1%', '1% to 10%', '10% to 50%', 'more than half', 'all or nearly all']

/** One line of a future's history. */
export function toldLine({ told }: { told: Told }): string {
  const year = told.year
  if (told.type === 'step') {
    if (told.step === 'si') return `In ${year}, superintelligence exists: AI that outperforms the best humans at virtually every cognitive task.`
    if (told.step === 'robots') return `In ${year}, more than one billion humanoid robots are in service.`
    if (told.step === 'energy') return `In ${year}, the world uses more than three times as much energy per person as in 2025, most of it from sources that emit no carbon dioxide.`
    return `In ${year}, world production of leading-edge chips stops for more than a year.`
  }
  if (told.type === 'catastrophe') {
    const where = told.occasion !== null ? ` (${told.occasion.kind === 'war' ? `the war between ${told.occasion.name}` : `the breakdown of ${told.occasion.name}`})` : told.scene !== null ? ` (${told.scene})` : ''
    return `In ${year}, a catastrophe that kills or lastingly ruins the lives of ${levelText[told.level]} of humanity begins with ${causeText[told.cause].phrase}${where}.`
  }
  const { item } = told
  switch (item.kind) {
    case 'technology': {
      const how = told.spread === null ? '' : ` ${spreadOptions.find((option) => option.id === told.spread)?.text ?? ''}`
      return `In ${year}, ${item.name} comes into routine use (sold or deployed at scale), first in ${told.first === null ? 'a country not named here' : nameOf(told.first)}.${how}`
    }
    case 'disease':
      return `By ${year}, the yearly death rate from ${item.name} has fallen below a tenth of its 2017 rate, worldwide.`
    case 'eradication':
      return `In ${year}, ${item.name} is eradicated worldwide.`
    case 'war':
      return told.ends ? `In ${year}, the war between ${item.name} ends, and the peace holds.` : `In ${year}, ${item.name} go to war with each other: their armed forces fight and at least 1,000 people die in battle in a year.`
    case 'collapse':
      return told.ends ? `In ${year}, the breakdown of ${item.name} ends: one government controls most of its territory and people again.` : `In ${year}, the state of ${item.name} breaks down: civil war, or its government loses control of most of its territory or people.`
    case 'tipping':
      return `In ${year}, the ${item.name.replace(/\s*\(.*\)$/, '')} passes its tipping point.`
    case 'cut':
      return `In ${year}, ${nameOf(item.places[0])} stops selling ${item.name.toLowerCase()} to most of the rest of the world.`
    case 'local':
      return `In ${year}: ${item.name}.`
  }
}

/** The countries a thing can reach: its places' neighbours (longest border first), allies and leading trade partners. */
export function tiedCountries({ catalogue, places, limit }: { catalogue: CatalogueFile; places: string[]; limit: number }): string[] {
  const asked = new Set(askedCountries.map((country) => country.iso3))
  const ties = catalogue.countries.filter((entry) => places.includes(entry.iso3))
  const neighbours = ties.flatMap((entry) => entry.neighbours).sort((a, b) => b.km - a.km).map((entry) => entry.iso3)
  const allies = catalogue.alliances.filter((alliance) => alliance.members.some((member) => places.includes(member))).flatMap((alliance) => alliance.members)
  const partners = [
    ...ties.flatMap((entry) => [...entry.exportTo, ...entry.importFrom]),
    ...catalogue.countries.filter((entry) => entry.importFrom.some((iso3) => places.includes(iso3)) || entry.exportTo.some((iso3) => places.includes(iso3))).map((entry) => entry.iso3),
  ]
  return [...new Set([...neighbours, ...allies, ...partners])].filter((iso3) => asked.has(iso3) && !places.includes(iso3)).slice(0, limit)
}

/** The options a country can be given for a thing: how hard it can be hit depends on what the thing is. */
export function reachOptions({ told }: { told: Told }): { id: ReachHit; text: string }[] {
  const ruined = { id: 'ruined' as const, text: 'It is struck among the hardest: a large share of its people are killed or lastingly lose decent living conditions.' }
  const touched = { id: 'touched' as const, text: 'It suffers the consequences without being struck among the hardest: refugees, lost trade and supplies, fallout or disease crossing its borders.' }
  const spared = { id: 'spared' as const, text: 'It is barely reached.' }
  if (told.type === 'catastrophe') return told.cause === 'war' ? [ruined, { id: 'war', text: 'Its armed forces fight in the war, but it is not struck among the hardest.' }, touched, spared] : [ruined, touched, spared]
  if (told.type === 'item' && told.item.kind === 'war') return [{ id: 'war', text: 'It is drawn into the war: its armed forces fight in it.' }, touched, spared]
  if (told.type === 'item' && told.item.kind === 'collapse') return [{ id: 'war', text: 'It is drawn into the fighting, or its own state breaks down too.' }, touched, spared]
  return [{ id: 'touched', text: 'Its industry or its people suffer from the cut: what it makes or buys becomes scarce or much dearer.' }, spared]
}

/** The places a told thing happens in. */
export const toldPlaces = ({ told }: { told: Told }): string[] => (told.type === 'item' ? told.item.places : told.type === 'catastrophe' ? told.places : [])

/** Countries per request: a request with too many questions is read less carefully. */
export const reachChunk = 20

/**
 * The requests that judge how one thing reaches the countries listed. The state carries the thing's own lines, the
 * ties of its places and of each country asked about (borders, trade partners), the alliances that join them, and
 * the history of the future up to then.
 */
export function reachQuestions({ id, told, history, countries, catalogue }: { id: string; told: Told; history: Told[]; countries: string[]; catalogue: CatalogueFile }): Question[] {
  const places = toldPlaces({ told: told })
  const own = told.type === 'item' ? itemLines({ item: told.item }) : told.type === 'catastrophe' && told.occasion !== null ? itemLines({ item: told.occasion }) : []
  const options = reachOptions({ told: told })
  const chunks = Array.from({ length: Math.ceil(countries.length / reachChunk) }, (_, index) => countries.slice(index * reachChunk, (index + 1) * reachChunk))
  return chunks.map((chunk, index) => {
    // The places' rows say whom they border and trade with. A country asked about adds its trade row only where it
    // names one of the places, and its warheads; not its own long row of borders.
    const tradesWithPlaces = (entry: CountryTies): boolean => [...entry.exportTo, ...entry.importFrom].some((iso3) => places.includes(iso3))
    const kept = (entry: CountryTies, quote: Quote): boolean => {
      if (quote.header?.startsWith('Country | R&D')) return false
      if (places.includes(entry.iso3)) return true
      if (quote.source.article === 'List of countries and territories by number of land borders') return false
      return quote.source.article !== 'List of countries by leading trade partners' || tradesWithPlaces(entry)
    }
    const ties = catalogue.countries
      .filter((entry) => places.includes(entry.iso3) || chunk.includes(entry.iso3))
      .flatMap((entry) => entry.facts.filter((quote) => kept(entry, quote)).map((quote) => quoteLine({ quote: quote })))
    const alliances = catalogue.alliances
      .filter((alliance) => alliance.members.some((member) => places.includes(member)) && alliance.members.some((member) => chunk.includes(member)))
      .map((alliance) => `${alliance.name} joins ${alliance.members.map(nameOf).join(', ')} (Wikipedia, "List of military alliances").`)
    return {
      id: `${id}_${index + 1}`,
      kind: 'grid' as const,
      chains: [],
      quotes: [...new Set([...own, ...ties])],
      computed: alliances,
      assume: [...history.map((entry) => toldLine({ told: entry })), toldLine({ told: told })],
      ask: '',
      note: 'For each country below: judge only the last event taken as given, over the years that follow it to 2100.',
      options: options,
      cases: chunk.map((iso3) => ({ id: iso3, text: `How does it reach ${nameOf(iso3)}?` })),
    }
  })
}
