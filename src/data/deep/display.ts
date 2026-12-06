import type { ItemKind } from '../../model/catalogue.ts'
import type { WikiSource } from '../../model/chain.ts'
import { chainMeta } from '../chain-meta.ts'
import { causeColors } from '../palette.ts'
import type { SpreadKey } from './questions.ts'

/** What the pages show of one thing of the catalogue: public/deep/catalogue.json, written by `npm run futures`. */
export type ShownThing = {
  id: string
  kind: ItemKind
  name: string
  group: string | null
  article: WikiSource | null
  lead: string | null
  places: string[]
  figure: number | null
  /** Jev's chance that it is already so in 2025 (technologies, wars, breakdowns), else null. */
  today: number | null
  /** Already so in 2025: what can happen is its end. A technology already in use has no chance by 2100. */
  ongoing: boolean
  by2100: { with: number; without: number } | null
  /** The share of the dealt futures in which it happens (or ends). */
  happened: number
  /** The language model that proposed it, when no list of Wikipedia holds it. */
  proposedBy: string | null
  /** For local news: good or bad for the people of its country. */
  tone?: 'good' | 'bad' | 'neutral'
}
export type ShownCatalogue = { date: string; futures: number; items: ShownThing[] }

export const thingKinds: Record<ItemKind, { name: string; plural: string; color: string }> = {
  technology: { name: 'Technology', plural: 'Technologies', color: '#2f6fdb' },
  disease: { name: 'Disease', plural: 'Diseases', color: '#1f9d6b' },
  eradication: { name: 'Eradication', plural: 'Eradications', color: '#0f6e4a' },
  war: { name: 'War', plural: 'Wars', color: causeColors.war },
  collapse: { name: 'Breakdown', plural: 'Breakdowns of states', color: causeColors.civil },
  tipping: { name: 'Tipping point', plural: 'Tipping points', color: causeColors.climate },
  cut: { name: 'Supply cut', plural: 'Supply cuts', color: chainMeta.materials.color },
  local: { name: 'Local news', plural: 'Local news', color: '#7a6a58' },
}

/**
 * One country's local news, fetched when the country is opened: public/deep/countries/<iso3>.json. Its own struggles
 * first, then the events asked of every country, each with Jev's chance by 2100, how often it happened in the dealt
 * futures, and the lines of Wikipedia it was judged on (a struggle's own sentences, a family's rows and sentences).
 */
export type CountryNews = { id: string; name: string; tone: 'good' | 'bad' | 'neutral'; own: boolean; with: number; without: number; happened: number; quotes: { text: string; article: string; url: string; row: boolean }[] }
export type CountryNewsFile = { iso3: string; proposedBy: string; news: CountryNews[] }

/** The colours of local news: good news for the people of a country, and bad. */
export const toneColors = { good: '#1f9d6b', bad: '#c2462e', neutral: '#8a8a8a' }

export const spreadWords: Record<SpreadKey, string> = { open: 'spreads freely', sold: 'sold abroad', allies: 'kept with its allies', kept: 'kept at home' }

export const wikiUrl = ({ source }: { source: WikiSource }): string => `https://en.wikipedia.org/w/index.php?title=${encodeURIComponent(source.article.replace(/ /g, '_'))}&oldid=${source.revision}`

/** A model's id as the pages name it. */
export const modelName = ({ id }: { id: string }): string => ({ 'openai/gpt-6-luna': 'GPT-6 Luna', 'typesafe/jev-1.14': 'Jev' })[id] ?? id
