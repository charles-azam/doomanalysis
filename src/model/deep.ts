import type { Stored } from './ask.ts'
import type { CatalogueFile, ItemKind } from './catalogue.ts'
import { drawFuture, firstYear, generator, lastYear, linkMultiplier, monotone, rate, spread, withSiYear, type Future, type Horizon, type LinkEnd, type Model, type Regime } from './futures.ts'
import type { RootCause } from './types.ts'

/**
 * Deep futures: the things of the catalogue (a technology coming into use, a disease beaten, a war, a state breaking
 * down, a tipping point passed, a supply cut) happening year by year on top of a future of the skeleton.
 *
 * Each thing has a yearly chance, from Jev's chances that it happens by 2035, 2050 and 2100, with and without
 * superintelligence; a future uses the chances "with" from the year after superintelligence arrives. A cross effect
 * multiplies the yearly chance of its target from the year after its trigger, by the ratio of the yearly rates Jev
 * gave with and without the trigger; of several triggers that have happened, only the strongest raise and the
 * strongest lowering count. A catastrophe of the skeleton caused by war or by civil war, of level 2 or
 * more, happens through a thing of the catalogue (its occasion): a war or a state breaking down, drawn among those
 * that can be that big, by Jev's chance of each. Then the yearly chances are scaled, as in the skeleton, until each
 * thing happens as often over many futures as Jev said: cross effects and occasions decide what happens together,
 * not how often.
 */

export type DeepItem = {
  id: string
  kind: ItemKind
  /** Already so in 2025 (a war being fought, a state broken down): what can happen is its end. */
  ongoing: boolean
  places: string[]
  horizons: Record<Regime, Horizon[]>
  hazards: Record<Regime, number[]>
  /** For a technology: the countries it can first come into use in (null for one not listed) and Jev's chance of each. */
  first: { options: (string | null)[]; shares: number[] } | null
  /** For a technology: Jev's chances that it spreads freely, is sold, stays with allies, stays in one country. */
  spread: number[] | null
  /** The people of its places, and how many of them hold nuclear weapons: what decides how big a catastrophe it can be. */
  population: number
  nuclear: number
}
export type DeepLink = { from: number; to: number; multiplier: number; ifYes: number; ifNo: number }
/** `apart`: for each thing, the things that tell the opposite story in the same country (by index), kept `apartYears` apart. */
export type DeepModel = { items: DeepItem[]; links: DeepLink[]; humanity: number; apart: number[][] }
/** Opposite news of one country (malaria deaths falling tenfold, malaria resurging) happen at least this many years apart. */
export const apartYears = 5

export type DeepInputs = {
  catalogue: CatalogueFile
  stored: Record<string, Stored>
  population: Map<string, number>
  ids: {
    today: (item: string) => string
    horizons: (item: string, regime: Regime) => string
    first: (item: string) => string
    spread: (item: string) => string
    link: (from: string, to: string, side: 'yes' | 'no') => string
  }
  years: number[]
  /** The options of each technology's first-country question, in the order asked (null for "another country"). */
  firstOptions: (item: string) => (string | null)[]
  links: { from: string; to: string }[]
  /** Pairs of things that tell opposite stories in one country. */
  apart: [string, string][]
}

const regimes: Regime[] = ['with', 'without']

/** The model of the deep futures, before scaling: every thing Jev answered about, and every cross effect. */
export function deepModel({ inputs }: { inputs: DeepInputs }): DeepModel {
  const { catalogue, stored, ids, population } = inputs
  const warheads = new Map(catalogue.countries.map((ties) => [ties.iso3, ties.warheads ?? 0]))
  const items: DeepItem[] = []
  for (const item of catalogue.items) {
    const ongoing = (stored[ids.today(item.id)]?.value[0] ?? 0) >= 0.5
    if (item.kind === 'technology' && ongoing) continue
    const answers = regimes.map((regime) => stored[ids.horizons(item.id, regime)])
    if (answers.some((answer) => answer === undefined || answer.value.length !== inputs.years.length)) continue
    const horizons = Object.fromEntries(regimes.map((regime, index) => [regime, monotone({ horizons: inputs.years.map((year, at) => ({ year: year, chance: (answers[index] as Stored).value[at] })) })])) as Record<Regime, Horizon[]>
    const rises = item.kind === 'tipping'
    const firstAnswer = stored[ids.first(item.id)]
    const spreadAnswer = stored[ids.spread(item.id)]
    items.push({
      id: item.id,
      kind: item.kind,
      ongoing: ongoing,
      places: item.places,
      horizons: horizons,
      hazards: { with: spread({ horizons: horizons.with, rises: rises }), without: spread({ horizons: horizons.without, rises: rises }) },
      first: item.kind === 'technology' && firstAnswer !== undefined ? { options: inputs.firstOptions(item.id), shares: firstAnswer.value } : null,
      spread: item.kind === 'technology' && spreadAnswer !== undefined ? spreadAnswer.value : null,
      population: item.places.reduce((sum, iso3) => sum + (population.get(iso3) ?? 0), 0),
      nuclear: item.places.filter((iso3) => (warheads.get(iso3) ?? 0) > 0).length,
    })
  }
  const index = new Map(items.map((item, at) => [item.id, at]))
  const links: DeepLink[] = inputs.links.flatMap((link) => {
    const from = index.get(link.from)
    const to = index.get(link.to)
    const yes = stored[ids.link(link.from, link.to, 'yes')]?.value[0]
    const no = stored[ids.link(link.from, link.to, 'no')]?.value[0]
    if (from === undefined || to === undefined || yes === undefined || no === undefined) return []
    return [{ from: from, to: to, multiplier: linkMultiplier({ ifYes: yes, ifNo: no }), ifYes: yes, ifNo: no }]
  })
  const apart: number[][] = items.map(() => [])
  for (const [first, second] of inputs.apart) {
    const a = index.get(first)
    const b = index.get(second)
    if (a === undefined || b === undefined) continue
    apart[a].push(b)
    apart[b].push(a)
  }
  return { items: items, links: links, humanity: [...population.values()].reduce((a, b) => a + b, 0), apart: apart }
}

/** The share of humanity each danger level starts at. */
const levelShare = [0, 0, 0.01, 0.1, 0.5, 1]

/**
 * Whether a thing can be the occasion of a catastrophe of this cause and level. A war of level 2 (at least 1% of
 * humanity) needs at least that many people among its two sides; a war of level 3 or more (at least 10%) needs
 * nuclear weapons on both sides. A state breaking down needs at least that share of humanity inside it.
 */
export function canBeOccasion({ item, cause, level, humanity }: { item: DeepItem; cause: RootCause; level: number; humanity: number }): boolean {
  if (cause === 'war') return item.kind === 'war' && (level >= 3 ? item.nuclear >= 2 : item.population >= levelShare[level] * humanity)
  if (cause === 'civil') return item.kind === 'collapse' && item.population >= levelShare[level] * humanity
  return false
}

export type DeepEvent = {
  year: number
  /** The thing of the catalogue, by its index in the model, or null for a step of the skeleton. */
  item: number | null
  /** A step of the skeleton: superintelligence, robots, energy, chips, or a cause reaching a level. */
  skeleton: { kind: LinkEnd; level: number } | null
  /** For a thing already so in 2025: this is its end. */
  ends: boolean
  /** The events before it that made it likelier (a cross effect), or, for a catastrophe, the event of its occasion. */
  after: number[]
  /** For a catastrophe of war or civil war: the war or breakdown it happens through, by its index in the model. */
  occasion: number | null
}

export type DeepRun = { future: Future; events: DeepEvent[]; happened: Int16Array }

const pick = ({ weights, draw }: { weights: number[]; draw: number }): number => {
  const total = weights.reduce((sum, weight) => sum + weight, 0)
  let left = draw * total
  for (let index = 0; index < weights.length; index++) {
    left -= weights[index]
    if (left < 0) return index
  }
  return weights.length - 1
}

/** Every thing's yearly chances in one flat array per world, read in the inner loop of a future. */
export type DeepFlat = { with: Float64Array; without: Float64Array; span: number }
export function flatHazards({ deep }: { deep: DeepModel }): DeepFlat {
  const span = lastYear - firstYear + 1
  const flat = (regime: Regime): Float64Array => {
    const values = new Float64Array(deep.items.length * span)
    deep.items.forEach((item, index) => item.hazards[regime].forEach((hazard, at) => (values[index * span + at] = hazard)))
    return values
  }
  return { with: flat('with'), without: flat('without'), span: span }
}

/** The stream of draws of the deep things of a future, apart from the skeleton's. */
export const deepStream = ({ seed }: { seed: number }): (() => number) => generator({ seed: seed * 104729 + 7 })

/**
 * One deep future. `forcedSi` fixes when superintelligence arrives (null for never), only to scale the chances.
 * `happened` holds, for each thing, the year it happened (0 if it did not).
 */
export function runDeep({ skeleton, deep, outgoing, seed, forcedSi, flat }: { skeleton: Model; deep: DeepModel; outgoing: DeepLink[][]; seed: number; forcedSi?: number | null; flat?: DeepFlat }): DeepRun {
  const hazards = flat ?? flatHazards({ deep: deep })
  const future = drawFuture({ model: skeleton, seed: seed, forcedSi: forcedSi })
  const random = deepStream({ seed: seed })
  const count = deep.items.length
  const bars = new Float64Array(count)
  for (let index = 0; index < count; index++) bars[index] = rate({ chance: random() })
  const occasionDraws = future.events.map(() => random())
  const sums = new Float64Array(count)
  // Jev judged each cross effect alone ("the chance of B if A happens"). When several triggers of one thing have
  // happened, only the strongest raise and the strongest lowering count: multiplied together, ten wars of the
  // United States made a war with Canada happen in half the futures where Jev said at most one in eight.
  const raise = new Float64Array(count).fill(1)
  const lower = new Float64Array(count).fill(1)
  const happened = new Int16Array(count)
  // A thing whose opposite just happened in the same country waits: its chances do not add up until this year is past.
  const quietUntil = new Int16Array(count)
  const eventOf = new Int32Array(count).fill(-1)
  const events: DeepEvent[] = []
  const boosted = new Map<number, number[]>()
  const siYear = future.siYear

  const fire = (index: number): void => {
    for (const link of outgoing[index]) {
      if (link.multiplier > 1) {
        raise[link.to] = Math.max(raise[link.to], link.multiplier)
        boosted.set(link.to, [...(boosted.get(link.to) ?? []), eventOf[index]])
      } else lower[link.to] = Math.min(lower[link.to], link.multiplier)
    }
  }
  const skeletonEvents = future.events.map((event, at) => ({ event: event, draw: occasionDraws[at] }))
  for (let year = firstYear; year <= lastYear; year++) {
    const regime: Regime = siYear !== null && siYear < year ? 'with' : 'without'
    const fired: number[] = []
    for (const { event, draw } of skeletonEvents) {
      if (event.year !== year) continue
      const at = events.length
      events.push({ year: year, item: null, skeleton: { kind: event.kind, level: event.level }, ends: false, after: [], occasion: null })
      if (event.level < 1 || (event.kind !== 'war' && event.kind !== 'civil')) continue
      const cause = event.kind as RootCause
      const eligible = deep.items.map((item, index) => ({ item: item, index: index })).filter(({ item }) => canBeOccasion({ item: item, cause: cause, level: event.level, humanity: deep.humanity }))
      // A war or breakdown under way (already so in 2025 and not ended, or begun in the last ten years) grows into
      // the catastrophe; otherwise, from level 2, a new one starts, drawn by Jev's chance that it happens. A level 1
      // with none under way keeps no occasion: it would make small wars start more often than Jev said.
      const under = eligible.filter(({ item, index }) => (item.ongoing ? happened[index] === 0 : happened[index] !== 0 && year - happened[index] <= 10))
      const fresh = event.level < 2 ? [] : eligible.filter(({ item, index }) => !item.ongoing && happened[index] === 0)
      // When every war that could be that big was already fought, it is fought again between the same sides.
      const again = event.level < 2 ? [] : eligible.filter(({ item, index }) => !item.ongoing && happened[index] !== 0)
      const pool = under.length > 0 ? under : fresh.length > 0 ? fresh : again
      if (pool.length === 0) continue
      const chosen = pool[pick({ weights: pool === fresh ? fresh.map(({ item }) => item.horizons[regime].at(-1)?.chance ?? 0) : pool.map(() => 1), draw: draw })]
      // A war that starts here is told before the catastrophe it grows into.
      if (!chosen.item.ongoing && happened[chosen.index] === 0) {
        happened[chosen.index] = year
        eventOf[chosen.index] = at
        events.splice(at, 0, { year: year, item: chosen.index, skeleton: null, ends: false, after: [], occasion: null })
        fired.push(chosen.index)
      }
      const grown = events[events.length - 1]
      grown.occasion = chosen.index
      grown.after = eventOf[chosen.index] >= 0 && !chosen.item.ongoing ? [eventOf[chosen.index]] : []
    }
    const yearly = hazards[regime]
    const offset = year - firstYear
    for (let index = 0; index < count; index++) {
      if (happened[index] !== 0 || year <= quietUntil[index]) continue
      sums[index] += yearly[index * hazards.span + offset] * raise[index] * lower[index]
      if (sums[index] < bars[index]) continue
      happened[index] = year
      for (const other of deep.apart[index] ?? []) quietUntil[other] = Math.max(quietUntil[other], year + apartYears - 1)
      eventOf[index] = events.length
      events.push({ year: year, item: index, skeleton: null, ends: deep.items[index].ongoing, after: [...new Set(boosted.get(index) ?? [])], occasion: null })
      fired.push(index)
    }
    for (const index of fired) fire(index)
  }
  return { future: future, events: events, happened: happened }
}

export const outgoingLinks = ({ deep }: { deep: DeepModel }): DeepLink[][] => {
  const outgoing: DeepLink[][] = deep.items.map(() => [])
  for (const link of deep.links) outgoing[link.from].push(link)
  return outgoing
}

/** For each thing and horizon, the share of futures in which it happened by then. */
function simulatedChances({ skeleton, deep, futures, forcedSi }: { skeleton: Model; deep: DeepModel; futures: number; forcedSi?: number | null }): number[][] {
  const outgoing = outgoingLinks({ deep: deep })
  const flat = flatHazards({ deep: deep })
  const years = deep.items[0]?.horizons.without.map((horizon) => horizon.year) ?? []
  const counts = deep.items.map(() => years.map(() => 0))
  for (let seed = 1; seed <= futures; seed++) {
    const { happened } = runDeep({ skeleton: skeleton, deep: deep, outgoing: outgoing, seed: seed, forcedSi: forcedSi, flat: flat })
    for (let index = 0; index < happened.length; index++) {
      const year = happened[index]
      if (year !== 0) years.forEach((horizon, at) => (counts[index][at] += year <= horizon ? 1 : 0))
    }
  }
  return counts.map((row) => row.map((count) => count / futures))
}

/**
 * Scales the yearly chances until simulated futures give back Jev's chances: first with superintelligence never
 * arriving, then with it arriving in `withSiYear` (from the year after it on), as the skeleton is scaled.
 */
export function scaleDeep({ skeleton, deep, futures, rounds }: { skeleton: Model; deep: DeepModel; futures: number; rounds: number }): DeepModel {
  const scaled: DeepModel = { ...deep, items: deep.items.map((item) => ({ ...item, hazards: { with: [...item.hazards.with], without: [...item.hazards.without] } })) }
  for (const regime of ['without', 'with'] as Regime[]) {
    if (regime === 'with') {
      // Jev's chances with superintelligence are given for it existing from 2035. A future where it comes sooner uses
      // them from the year after it comes; up to 2035 they take the scaling of the world without it, year by year,
      // which corrects for what the cross effects and occasions add.
      scaled.items.forEach((item, index) => {
        const before = deep.items[index].hazards.without
        for (let year = firstYear; year <= withSiYear; year++) {
          const at = year - firstYear
          if (before[at] > 0) item.hazards.with[at] = deep.items[index].hazards.with[at] * (item.hazards.without[at] / before[at])
        }
      })
    }
    for (let round = 0; round < rounds; round++) {
      const simulated = simulatedChances({ skeleton: skeleton, deep: scaled, futures: futures, forcedSi: regime === 'with' ? withSiYear : null })
      scaled.items.forEach((item, index) => {
        // Each stretch of years is scaled so that the simulated chance by its end meets Jev's, counting from
        // where the simulation stands at its start.
        let from = regime === 'with' ? withSiYear + 1 : firstYear
        let got = 0
        item.horizons[regime].forEach((horizon, at) => {
          const target = rate({ chance: horizon.chance }) - got
          const reached = rate({ chance: simulated[index][at] }) - got
          got = rate({ chance: simulated[index][at] })
          if (horizon.year < from) return
          // Never zero: a chance set to zero stays zero in every later round, even when the stretch before it
          // has come down and Jev's chance by the end of this one is no longer met.
          const factor = target <= 0 ? 0.25 : reached <= 0 ? 2 : Math.min(4, Math.max(0.25, target / reached))
          for (let year = from; year <= horizon.year; year++) item.hazards[regime][year - firstYear] *= factor
          from = horizon.year + 1
        })
      })
    }
  }
  for (const item of scaled.items) for (const regime of regimes) item.hazards[regime] = item.hazards[regime].map((hazard) => Number(hazard.toPrecision(5)))
  return scaled
}

export type DeepReproduced = { id: string; regime: Regime; year: number; answer: number; simulated: number }

/**
 * How closely simulated futures give back each of Jev's chances. A chance "with superintelligence" by 2035 is left
 * out: superintelligence is assumed from 2035, so the years up to then are those of the world without it.
 */
export function reproduceDeep({ skeleton, deep, futures }: { skeleton: Model; deep: DeepModel; futures: number }): DeepReproduced[] {
  return (['without', 'with'] as Regime[]).flatMap((regime) => {
    const simulated = simulatedChances({ skeleton: skeleton, deep: deep, futures: futures, forcedSi: regime === 'with' ? withSiYear : null })
    return deep.items.flatMap((item, index) =>
      item.horizons[regime].flatMap((horizon, at) => (regime === 'with' && horizon.year <= withSiYear ? [] : [{ id: item.id, regime: regime, year: horizon.year, answer: horizon.chance, simulated: simulated[index][at] }])),
    )
  })
}

