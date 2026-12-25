import { conditions, threadKinds, tones, type Calendar, type Condition, type Rules, type Source } from './dossier.ts'

/** What the engine knows of the world beyond the countries. Each file lives in src/data/century/world/ and is written by a research agent. */

/** A thing already in the calendar of the century: a comet, an expiring treaty, a lease, an eclipse. */
export type Scheduled = {
  id: string
  year: number
  title: string
  /** What is due, in the past tense, as a historian would report that it came. */
  headline: string
  aside: string
  kind: (typeof threadKinds)[number]
  places: string[]
  /** 'sky' comes whatever happens. 'law' and 'plan' can fail: `stops` says what prevents it. */
  certainty: 'sky' | 'law' | 'plan'
  stops: Condition[]
  /** The games it is one of: where it is called off, nobody wins a medal in them. */
  cycle?: Calendar
  /** A goal or a building site, which can be late with nothing to stop it. */
  slips?: true
  source: Source
} & Pick<Rules, 'once' | 'after' | 'before' | 'quits'>

/** A technology, a cure or a discovery. */
export type Technology = {
  id: string
  name: string
  area: 'energy' | 'materials' | 'health' | 'biology' | 'computing' | 'robotics' | 'space' | 'transport' | 'food' | 'environment'
  /** What counts as arrived: something a reader could check. */
  arrived: string
  today: string
  stage: 'idea' | 'laboratory' | 'prototype' | 'approval' | 'first sales' | 'spreading'
  bottleneck: 'science' | 'engineering' | 'approval' | 'factories' | 'cost' | 'infrastructure' | 'politics'
  /** Years by which it has arrived with a chance of 10, 50 and 90 in a hundred, if AI helps no more than in 2026. 2200 means not this century. */
  years: { p10: number; p50: number; p90: number }
  /** How much of the remaining road is thinking that better AI could shorten, 0 to 1. The rest is trials, building and permits. */
  thinking: number
  leaders: string[]
  after: string[]
  /** What it changes in the simulated world, as yearly or one-off effects. Leave out what it does not touch. Of those on health only medicines new in kind count (`acting`). `energyCost` and `food` are noted and not read (`effectsRead`). */
  effects: { cleanPower?: number; energyCost?: number; childDeaths?: number; lifeExpectancy?: number; growth?: number; food?: number; carbonRemoval?: number }
  headline: string
  aside: string
  sources: Source[]
}

/** A named natural danger with a published chance. */
export type Hazard = {
  id: string
  name: string
  kind: 'earthquake' | 'volcano' | 'flood' | 'storm' | 'pandemic' | 'solar storm' | 'impact' | 'tsunami' | 'landslide'
  places: string[]
  /** The published chance and the years it covers, and the yearly chance worked out from it. */
  published: string
  yearly: number
  /** Years that pass at least between two of them, from the record. Without it an earthquake, an eruption, a landslide or a tsunami comes once in a century at most, and anything else as chance has it. */
  rest?: number
  /** Entries after which it can no longer happen. */
  before?: string[]
  /** Deaths if it happens: a low, middle and high figure, from the past or from published scenarios. */
  deaths: { low: number; middle: number; high: number }
  /** The share of the first country's yearly output lost. */
  damage: number
  /** One of the three that stand for every great disaster without a name of its own: `yearly` and `deaths` are those of the whole world on record, and disasters.json holds the chance and the sizes for each country. */
  general?: true
  headline: string
  aside: string
  sources: Source[]
}

/** A number of the engine taken from published work. */
export type Parameter = { id: string; value: number; low: number; high: number; unit: string; meaning: string; how: string; source: Source }

const areas = ['energy', 'materials', 'health', 'biology', 'computing', 'robotics', 'space', 'transport', 'food', 'environment']
const stages = ['idea', 'laboratory', 'prototype', 'approval', 'first sales', 'spreading']
const bottlenecks = ['science', 'engineering', 'approval', 'factories', 'cost', 'infrastructure', 'politics']
const hazardKinds = ['earthquake', 'volcano', 'flood', 'storm', 'pandemic', 'solar storm', 'impact', 'tsunami', 'landslide']
/** The effects of a technology that the engine reads. */
export const effectsRead = ['cleanPower', 'childDeaths', 'lifeExpectancy', 'growth', 'carbonRemoval'] as const
/** Cheaper energy and more food are noted in the files and change nothing: no source of theirs gives the size, and the engine knows shocks to the prices of nine goods, not how dear energy or food is. */
export const effectsTold = ['energyCost', 'food'] as const
const effectKeys: string[] = [...effectsRead, ...effectsTold]
/** Medicines of a kind that no year on record holds. */
export const newInKind = ['ageing-medicine', 'cell-rejuvenation']
/** The effects of a technology that the engine adds. Vaccines, cures and the like came all through the decades on which the fall of child deaths and the gain in life expectancy are fitted: their next ones are in that pace already, so they are told and add nothing to it. */
export function acting({ technology }: { technology: Pick<Technology, 'id' | 'effects'> }): Technology['effects'] {
  if (newInKind.includes(technology.id)) return technology.effects
  const { childDeaths: _, lifeExpectancy: __, ...rest } = technology.effects
  return rest
}

type Kind = 'scheduled' | 'technology' | 'hazards' | 'parameters'
/** Everything wrong with a world file, in plain words. */
export function worldProblems({ kind, entries }: { kind: Kind; entries: unknown[] }): string[] {
  const found: string[] = []
  const seen = new Set<string>()
  const good = (source: Source | undefined): boolean => source !== undefined && typeof source.title === 'string' && /^https?:\/\/\S+\.\S+/.test(source.url ?? '')
  const words = (value: unknown, least: number): boolean => typeof value === 'string' && value.trim().length >= least
  const places = (value: unknown): boolean => Array.isArray(value) && value.every((entry) => /^[A-Z]{3}$/.test(String(entry)))
  entries.forEach((raw, at) => {
    const id = (raw as { id?: string }).id ?? `number ${at}`
    const say = (ok: boolean, message: string): void => void (ok || found.push(`${id}: ${message}`))
    say(/^[a-z0-9-]+(-[A-Z]{3})?$/.test(id) && !seen.has(id), 'the id must be lower case with dashes, with the code of a country at the end or none, and used once')
    seen.add(id)
    if (kind === 'scheduled') {
      const entry = raw as Scheduled
      say(entry.year >= 2027 && entry.year <= 2100, 'year between 2027 and 2100')
      say(words(entry.title, 4) && words(entry.headline, 10) && words(entry.aside, 10), 'title, headline, aside')
      say((threadKinds as readonly string[]).includes(entry.kind) && places(entry.places) && ['sky', 'law', 'plan'].includes(entry.certainty), 'kind, places or certainty')
      say((entry.stops ?? []).every((stop) => (conditions as readonly string[]).includes(stop)), 'unknown condition')
      say(good(entry.source) && (entry.slips === undefined || entry.certainty === 'plan'), 'source, or a date that slips and is no plan')
    } else if (kind === 'technology') {
      const entry = raw as Technology
      say(areas.includes(entry.area) && stages.includes(entry.stage) && bottlenecks.includes(entry.bottleneck), 'area, stage or bottleneck')
      say(words(entry.arrived, 20) && words(entry.today, 20) && words(entry.headline, 10) && words(entry.aside, 10), 'arrived, today, headline, aside')
      say(entry.years?.p10 >= 2026 && entry.years.p10 <= entry.years.p50 && entry.years.p50 <= entry.years.p90 && entry.years.p90 <= 2200, 'years must rise, from 2026 to 2200')
      say(entry.thinking >= 0 && entry.thinking <= 1 && places(entry.leaders) && Array.isArray(entry.after), 'thinking, leaders or after')
      say(Object.keys(entry.effects ?? {}).every((key) => effectKeys.includes(key)), 'unknown effect')
      say((entry.sources ?? []).length > 0 && entry.sources.every(good), 'sources')
    } else if (kind === 'hazards') {
      const entry = raw as Hazard
      say(hazardKinds.includes(entry.kind) && places(entry.places) && words(entry.published, 15), 'kind, places or published')
      say(entry.yearly > 0 && entry.yearly < (entry.general ? 1 : 0.2) && entry.deaths?.low <= entry.deaths?.middle && entry.deaths?.middle <= entry.deaths?.high && entry.damage >= 0 && entry.damage <= 1 && (entry.rest === undefined || entry.rest > 0), 'yearly, deaths, damage or rest')
      say(words(entry.headline, 10) && words(entry.aside, 10) && (entry.sources ?? []).length > 0 && entry.sources.every(good), 'headline, aside or sources')
    } else {
      const entry = raw as Parameter
      say(entry.low <= entry.value && entry.value <= entry.high && words(entry.meaning, 15) && words(entry.how, 10) && good(entry.source), 'low, value, high, meaning, how or source')
    }
    const tone = (raw as { tone?: string }).tone
    say(tone === undefined || (tones as readonly string[]).includes(tone), 'tone')
  })
  return found
}
