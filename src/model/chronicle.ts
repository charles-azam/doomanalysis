import type { Access, DeepHit, SpreadKey } from '../data/deep/questions.ts'
import type { LivingKey } from '../data/living.ts'
import type { ReachHit } from '../data/deep/reach.ts'
import type { DeepModel, DeepRun } from './deep.ts'
import { generator } from './futures.ts'
import type { OutcomeKey, RootCause } from './types.ts'

/**
 * One deep future as the page reads it: every event of the century with its places, and every country's fate.
 * Places and fates come from Jev's answers and from rules simple enough to say in a sentence; a country's grade in
 * 2100 is the one Jev finds likeliest for its case, never a draw.
 */

export type ChronicleEvent = {
  year: number
  /** A thing of the catalogue (its id), or a step of the skeleton: 'si', 'robots', 'energy', 'chips', or a cause. */
  id: string
  /** For a catastrophe of the skeleton: its danger level; 0 otherwise. */
  level: number
  /** For a thing already so in 2025: this is its end. */
  ends: boolean
  /** The countries it happens in (ISO alpha-3). */
  places: string[]
  /** For a technology: the country it first comes into use in (null for one Jev was not offered), and how it spreads. */
  first: string | null
  spread: SpreadKey | null
  /** For a catastrophe: where Jev's pick says it starts, or the war or breakdown it happens through (a catalogue id). */
  scene: string | null
  occasion: string | null
  /** Earlier events (their index) that made it likelier, or that it grew out of. */
  after: number[]
  /** The chance Jev gave that it happens by 2100, in the world of that year (with or without superintelligence). */
  chance: number | null
  /** The countries it reached, with Jev's chance of the hit given (the likeliest of its options). */
  reach: { iso3: string; hit: Exclude<ReachHit, 'spared'>; share: number }[]
}
export type CountryFate = {
  iso3: string
  /** Her life in 2100: the grade Jev finds likeliest for the country's case, and its chances of every grade. */
  grade: LivingKey
  odds: number[]
  hit: DeepHit
  access: Access
  /** The events that hit it, the worst first. */
  by: number[]
}
/**
 * One future as written for the pages. Its local news (a debt crisis in France, the ELN laying down its arms) is kept
 * apart, one short row per event: [year, index of the thing in /deep/catalogue.json, ...indices of the events it
 * came after]. A local event that a later event grew out of stays among the events.
 */
export type DeepFutureFile = { number: number; siYear: number | null; outcome: OutcomeKey; worst: number; root: RootCause | null; events: ChronicleEvent[]; local: number[][]; countries: CountryFate[] }

/** Splits a future's local news from its other events, renumbering what each event came after. */
export function compactLocal({ events, isLocal, indexOf }: { events: ChronicleEvent[]; isLocal: (id: string) => boolean; indexOf: (id: string) => number }): { events: ChronicleEvent[]; local: number[][]; renumber: Map<number, number> } {
  const referenced = new Set(events.flatMap((event) => (isLocal(event.id) ? [] : event.after)))
  const kept = events.map((event, index) => !isLocal(event.id) || referenced.has(index))
  const renumber = new Map<number, number>()
  kept.forEach((keep, index) => {
    if (keep) renumber.set(index, renumber.size)
  })
  const after = (list: number[]): number[] => list.flatMap((index) => (renumber.has(index) ? [renumber.get(index) as number] : []))
  return {
    events: events.flatMap((event, index) => (kept[index] ? [{ ...event, after: after(event.after) }] : [])),
    local: events.flatMap((event, index) => (kept[index] ? [] : [[event.year, indexOf(event.id), ...after(event.after)]])),
    renumber: renumber,
  }
}

export type SceneChoice = { name: string; places: string[] }

const pick = ({ weights, draw }: { weights: number[]; draw: number }): number => {
  const total = weights.reduce((sum, weight) => sum + weight, 0)
  let left = draw * total
  for (let index = 0; index < weights.length; index++) {
    left -= weights[index]
    if (left < 0) return index
  }
  return weights.length - 1
}

/** A number for a text (FNV-1a, 21 bits), the seed of draws that belong to one event of one future. */
const seedOf = (text: string): number => {
  let hash = 2166136261
  for (let at = 0; at < text.length; at++) hash = Math.imul(hash ^ text.charCodeAt(at), 16777619) >>> 0
  return hash >>> 11
}

/**
 * The events of a run, with their places: a technology's first country and how it spreads (drawn by Jev's chances),
 * a catastrophe's place (its occasion's countries, or drawn by Jev's pick of where its cause starts). Each event has
 * draws of its own, so that what else happens in the future (local news) never moves where a catastrophe starts.
 */
export function chronicle({ run, deep, scenes, spreadKeys }: { run: DeepRun; deep: DeepModel; scenes: Partial<Record<RootCause, { options: SceneChoice[]; weights: number[] }>>; spreadKeys: SpreadKey[] }): ChronicleEvent[] {
  return run.events.map((event): ChronicleEvent => {
    const key = event.item !== null ? (deep.items[event.item]?.id ?? '') : `${event.skeleton?.kind ?? ''}:${event.skeleton?.level ?? 0}:${event.year}`
    const random = generator({ seed: seedOf(`${run.future.seed}:${key}`) })
    const draws = [random(), random()]
    const regime = run.future.siYear !== null && run.future.siYear < event.year ? 'with' : 'without'
    if (event.item !== null) {
      const item = deep.items[event.item]
      const first = item.first === null ? null : (item.first.options[pick({ weights: item.first.shares, draw: draws[0] })] ?? null)
      const spread = item.spread === null ? null : (spreadKeys[pick({ weights: item.spread, draw: draws[1] })] ?? null)
      return {
        year: event.year,
        id: item.id,
        level: 0,
        ends: event.ends,
        places: item.kind === 'technology' ? (first === null ? [] : [first]) : item.places,
        first: first,
        spread: spread,
        scene: null,
        occasion: null,
        after: event.after,
        chance: item.horizons[regime].at(-1)?.chance ?? null,
        reach: [],
      }
    }
    const step = event.skeleton as { kind: string; level: number }
    const occasion = event.occasion === null ? null : deep.items[event.occasion]
    const options = scenes[step.kind as RootCause]
    const scene = occasion !== null || options === undefined || step.level < 1 || options.options.length === 0 ? null : options.options[pick({ weights: options.weights, draw: draws[0] })]
    return {
      year: event.year,
      id: step.kind,
      level: step.level,
      ends: false,
      places: occasion?.places ?? scene?.places ?? [],
      first: null,
      spread: null,
      scene: scene?.name ?? null,
      occasion: occasion?.id ?? null,
      after: event.after,
      chance: null,
      reach: [],
    }
  })
}

/**
 * Who got the century's new technologies within ten years: everyone if it spread freely; the first country and those
 * whose income is at least the median if it was sold; the first country and its allies if it stayed with them; the
 * first country alone if it was kept. A country got them early if it got at least half of those that came into use
 * before 2090. With none, a country counts as early if its income is at least the median.
 */
export function accessOf({ events, countries, allies, payers }: { events: ChronicleEvent[]; countries: string[]; allies: Map<string, Set<string>>; payers: Set<string> }): Map<string, 'early' | 'late'> {
  const technologies = events.filter((event) => event.spread !== null && event.year < 2090)
  const got = new Map(countries.map((iso3) => [iso3, 0]))
  for (const event of technologies) {
    for (const iso3 of countries) {
      const own = event.first === iso3
      const reached = event.spread === 'open' || own || (event.spread === 'sold' && payers.has(iso3)) || (event.spread === 'allies' && event.first !== null && (allies.get(event.first)?.has(iso3) ?? false))
      if (reached) got.set(iso3, (got.get(iso3) ?? 0) + 1)
    }
  }
  return new Map(countries.map((iso3) => [iso3, technologies.length === 0 ? (payers.has(iso3) ? 'early' : 'late') : (got.get(iso3) ?? 0) * 2 >= technologies.length ? 'early' : 'late']))
}

const severity: Record<DeepHit, number> = { ruined: 3, war: 2, touched: 1, spared: 0 }

/**
 * How each country was hit: ruined where a catastrophe of level 2 or more started or struck it among the hardest;
 * war where it fought a war or its state broke down (a war or breakdown under way in 2025 counts); touched where
 * Jev said the consequences reached it; spared otherwise.
 */
export function hitsOf({ events, countries, ongoing }: { events: ChronicleEvent[]; countries: string[]; ongoing: { places: string[]; ends: number | null }[] }): Map<string, { hit: DeepHit; by: number[] }> {
  const hits = new Map(countries.map((iso3) => [iso3, { hit: 'spared' as DeepHit, by: [] as number[] }]))
  const mark = (iso3: string, hit: DeepHit, index: number | null): void => {
    const known = hits.get(iso3)
    if (known === undefined) return
    if (severity[hit] > severity[known.hit]) hits.set(iso3, { hit: hit, by: index === null ? [] : [index, ...known.by] })
    else if (index !== null && severity[hit] > 0) known.by.push(index)
  }
  for (const entry of ongoing) for (const iso3 of entry.places) mark(iso3, 'war', null)
  events.forEach((event, index) => {
    if (event.ends) return
    const own: DeepHit | null = event.level >= 2 ? 'ruined' : event.occasion !== null || event.id.startsWith('war:') || event.id.startsWith('collapse:') ? 'war' : null
    if (own !== null) for (const iso3 of event.places) mark(iso3, own, index)
    for (const reached of event.reach) mark(reached.iso3, reached.hit, index)
  })
  return hits
}

/** Each country's fate: its case (world outcome, hit, access) and the grade Jev finds likeliest for it; unlivable in doom. */
export function fatesOf({ outcome, hits, access, odds, grades }: { outcome: OutcomeKey; hits: Map<string, { hit: DeepHit; by: number[] }>; access: Map<string, Access>; odds: (iso3: string, access: Access, hit: DeepHit) => number[] | null; grades: LivingKey[] }): CountryFate[] {
  return [...hits.entries()].flatMap(([iso3, { hit, by }]): CountryFate[] => {
    const reach = access.get(iso3) ?? 'late'
    if (outcome === 'doom') return [{ iso3: iso3, grade: 'unlivable', odds: grades.map((grade) => (grade === 'unlivable' ? 1 : 0)), hit: hit, access: reach, by: by }]
    const shares = odds(iso3, reach, hit)
    if (shares === null) return []
    const best = shares.reduce((top, share, index) => (share > shares[top] ? index : top), 0)
    return [{ iso3: iso3, grade: grades[best], odds: shares, hit: hit, access: reach, by: by }]
  })
}
