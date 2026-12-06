import type { OutcomeKey, RootCause } from './types.ts'

/**
 * The simulation of futures, 2026 to 2100.
 *
 * Inputs are the answers of the decision model: the chance that superintelligence arrives by three dates, for each
 * cause the chances of its worst level by 2100 with and without superintelligence, a few dated events, and links
 * ("if a pandemic kills 1% of humanity, a war is this much more likely").
 *
 * Each of these becomes a yearly chance. A link multiplies the yearly chance of its target from the year after its
 * trigger. The yearly chances are then scaled so that, over all simulated futures, each thing happens exactly as
 * often as the model answered: the links decide what happens together, not how often each thing happens.
 * That is what keeps a link from being counted twice.
 *
 * A future is drawn from one number, its seed, so future 48,213 is the same for everyone.
 */

export const firstYear = 2026
export const lastYear = 2100
const yearCount = lastYear - firstYear + 1
/** The year superintelligence is assumed to exist from when a question says "with superintelligence". */
export const withSiYear = 2035

export const causeIds: RootCause[] = ['climate', 'resources', 'war', 'civil', 'disease', 'ai', 'natural']
export type EventId = 'robots' | 'energy' | 'chips'
export const eventIds: EventId[] = ['robots', 'energy', 'chips']
export type Regime = 'with' | 'without'
/** What a link can start from or act on: a cause (it fires when the cause reaches level 2), an event, or superintelligence. */
export type LinkEnd = RootCause | EventId | 'si'
/** Living standards in 2100 when the worst catastrophe stayed under level 4, worst first. */
export const standardKeys: OutcomeKey[] = ['collapse', 'decline', 'stagnation', 'better', 'abundance']
export type Calm = 'calm' | 'level2' | 'level3'

export type Horizon = { year: number; chance: number }
export type Answers = {
  /** The chance that superintelligence has arrived by the end of each year. */
  si: Horizon[]
  /** For each cause, the chance that its worst level by 2100 is 0, 1, 2, 3, 4, 5. */
  levels: Record<RootCause, Record<Regime, number[]>>
  /** Dated yes/no events: the chance each has happened by the end of each year. */
  events: Record<EventId, Record<Regime, Horizon[]>>
  /** Living standards in 2100, in the order of `standardKeys`, by the worst level the future went through. */
  standards: Record<Regime, Record<Calm, number[]>>
  /** The chance of the target by 2100 if the trigger happens, and if it does not. */
  links: { from: LinkEnd; to: LinkEnd; ifYes: number; ifNo: number }[]
}

/** One yearly chance curve per regime, before links. */
type Process = { id: string; target: LinkEnd; level: number; hazards: Record<Regime, number[]>; horizons: Record<Regime, Horizon[]> }
export type Model = { processes: Process[]; links: { from: LinkEnd; to: LinkEnd; multiplier: number }[]; standards: Answers['standards'] }

export type FutureEvent = { year: number; kind: LinkEnd; level: number }
export type Future = {
  seed: number
  events: FutureEvent[]
  siYear: number | null
  /** The worst level any cause reached, the cause that reached it first, and the cause at the start of that chain. */
  worst: number
  worstCause: RootCause | null
  root: RootCause | null
  outcome: OutcomeKey
}

/** The yearly rate that adds up to a chance (the cumulative hazard). */
export const rate = ({ chance }: { chance: number }): number => -Math.log(1 - Math.min(Math.max(chance, 0), 0.999999))
const clamp = ({ value, low, high }: { value: number; low: number; high: number }): number => Math.min(high, Math.max(low, value))

/** A small seeded generator (mulberry32): the same seed always gives the same numbers. */
export function generator({ seed }: { seed: number }): () => number {
  let state = (seed * 0x9e3779b1) >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state)
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296
  }
}

/** Climate and resource damage grows as the century goes on; everything else has the same chance every year. */
const rising = new Set<LinkEnd>(['climate', 'resources'])

/** Yearly chances that add up to each horizon's chance, spread evenly (or rising) inside each stretch of years. */
export function spread({ horizons, rises }: { horizons: Horizon[]; rises: boolean }): number[] {
  const hazards = new Array<number>(yearCount).fill(0)
  let from = firstYear
  let before = 0
  for (const horizon of horizons) {
    const total = Math.max(0, rate({ chance: horizon.chance }) - before)
    const years = Array.from({ length: horizon.year - from + 1 }, (_, index) => from + index)
    const weights = years.map((year) => (rises ? year - firstYear + 1 : 1))
    const sum = weights.reduce((a, b) => a + b, 0)
    years.forEach((year, index) => (hazards[year - firstYear] = (total * weights[index]) / sum))
    before = Math.max(before, rate({ chance: horizon.chance }))
    from = horizon.year + 1
  }
  for (let year = from; year <= lastYear; year++) hazards[year - firstYear] = hazards[from - 1 - firstYear] ?? 0
  return hazards
}

/** Chances that never fall as the horizon moves out. */
export const monotone = ({ horizons }: { horizons: Horizon[] }): Horizon[] => {
  let floor = 0
  return [...horizons].sort((a, b) => a.year - b.year).map((horizon) => ({ year: horizon.year, chance: (floor = Math.max(floor, horizon.chance)) }))
}

function processes({ answers }: { answers: Answers }): Process[] {
  const si = monotone({ horizons: answers.si })
  const list: Process[] = [{ id: 'si', target: 'si', level: 0, hazards: { with: spread({ horizons: si, rises: false }), without: spread({ horizons: si, rises: false }) }, horizons: { with: si, without: si } }]
  for (const event of eventIds) {
    const horizons = { with: monotone({ horizons: answers.events[event].with }), without: monotone({ horizons: answers.events[event].without }) }
    list.push({ id: event, target: event, level: 0, hazards: { with: spread({ horizons: horizons.with, rises: rising.has(event) }), without: spread({ horizons: horizons.without, rises: rising.has(event) }) }, horizons: horizons })
  }
  for (const cause of causeIds) {
    for (let level = 1; level <= 5; level++) {
      const reach = (regime: Regime): Horizon[] => [{ year: lastYear, chance: answers.levels[cause][regime].slice(level).reduce((a, b) => a + b, 0) }]
      const horizons = { with: reach('with'), without: reach('without') }
      list.push({ id: `${cause}:${level}`, target: cause, level: level, hazards: { with: spread({ horizons: horizons.with, rises: rising.has(cause) }), without: spread({ horizons: horizons.without, rises: rising.has(cause) }) }, horizons: horizons })
    }
  }
  return list
}

type Run = { happened: (number | null)[]; future: Future }

/**
 * One future. `forcedSi` fixes when superintelligence arrives (null for never) and is used only to scale the
 * yearly chances; a published future lets it arrive by its own chance.
 */
function run({ model, seed, forcedSi }: { model: Model; seed: number; forcedSi?: number | null }): Run {
  const random = generator({ seed: seed })
  // One draw per thing that can happen. Robots and energy abundance share the draw that sets living standards,
  // so the futures that end in abundance are among those where both came through.
  const progress = random()
  const draws = new Map<LinkEnd, number>([['si', random()], ['chips', random()], ['robots', 1 - progress], ['energy', 1 - progress]])
  for (const cause of causeIds) draws.set(cause, random())
  const bars = model.processes.map((process) => rate({ chance: draws.get(process.target) as number }))
  const sums = new Array<number>(model.processes.length).fill(0)
  const happened = new Array<number | null>(model.processes.length).fill(null)
  const fired = new Map<LinkEnd, number>()
  const levels = new Map<RootCause, number>()
  const events: FutureEvent[] = []
  let siYear: number | null = forcedSi === undefined ? null : forcedSi
  if (forcedSi !== undefined && forcedSi !== null) fired.set('si', forcedSi)

  for (let year = firstYear; year <= lastYear; year++) {
    const regime: Regime = siYear !== null && siYear < year ? 'with' : 'without'
    const factor = new Map<LinkEnd, number>()
    for (const link of model.links) {
      const at = fired.get(link.from)
      if (at !== undefined && at < year) factor.set(link.to, (factor.get(link.to) ?? 1) * link.multiplier)
    }
    const reached = new Map<RootCause, number>()
    model.processes.forEach((process, index) => {
      if (happened[index] !== null) return
      if (process.target === 'si' && forcedSi !== undefined) return
      sums[index] += process.hazards[regime][year - firstYear] * (factor.get(process.target) ?? 1)
      if (sums[index] < bars[index]) return
      happened[index] = year
      if (process.level === 0) {
        events.push({ year: year, kind: process.target, level: 0 })
        if (process.target === 'si') siYear = year
        else fired.set(process.target, year)
      } else reached.set(process.target as RootCause, Math.max(reached.get(process.target as RootCause) ?? 0, process.level))
    })
    if (siYear === year && forcedSi === undefined) fired.set('si', year)
    for (const [cause, level] of reached) {
      if (level <= (levels.get(cause) ?? 0)) continue
      levels.set(cause, level)
      events.push({ year: year, kind: cause, level: level })
      if (level >= 2 && !fired.has(cause)) fired.set(cause, year)
    }
  }

  // The worst level, the first cause to reach it, and the cause at the start of the chain that led there.
  let worst = 0
  let worstCause: RootCause | null = null
  let worstYear = lastYear + 1
  for (const event of events) {
    if (event.level === 0) continue
    if (event.level > worst || (event.level === worst && event.year < worstYear)) {
      worst = event.level
      worstCause = event.kind as RootCause
      worstYear = event.year
    }
  }
  const origin = (end: LinkEnd, before: number, seen: LinkEnd[]): RootCause | null => {
    const upstream = model.links
      .filter((link) => link.to === end && link.multiplier > 1 && link.from !== 'si' && !seen.includes(link.from))
      .map((link) => ({ from: link.from, at: fired.get(link.from) }))
      .filter((entry): entry is { from: LinkEnd; at: number } => entry.at !== undefined && entry.at < before)
      .sort((a, b) => a.at - b.at)[0]
    if (upstream !== undefined) return origin(upstream.from, upstream.at, [...seen, end]) ?? (causeIds.includes(end as RootCause) ? (end as RootCause) : null)
    return causeIds.includes(end as RootCause) ? (end as RootCause) : null
  }
  const root = worstCause === null || worst < 2 ? worstCause : origin(worstCause, worstYear, [])

  let outcome: OutcomeKey
  if (worst >= 5) outcome = 'doom'
  else if (worst === 4) outcome = 'collapse'
  else {
    // Living standards: the answer with superintelligence counts in proportion to how long it has existed,
    // and nobody reaches abundance without a billion robots.
    const weight = siYear === null ? 0 : clamp({ value: (lastYear - siYear) / (lastYear - withSiYear), low: 0, high: 1 })
    const calm: Calm = worst <= 1 ? 'calm' : worst === 2 ? 'level2' : 'level3'
    const normal = (shares: number[]): number[] => shares.map((share) => share / shares.reduce((a, b) => a + b, 0))
    const withSi = normal(model.standards.with[calm])
    const withoutSi = normal(model.standards.without[calm])
    let below = 0
    outcome = 'abundance'
    for (let index = 0; index < standardKeys.length; index++) {
      below += weight * withSi[index] + (1 - weight) * withoutSi[index]
      if (progress < below) {
        outcome = standardKeys[index]
        break
      }
    }
    if (outcome === 'abundance' && !fired.has('robots')) outcome = 'better'
  }
  events.sort((a, b) => a.year - b.year)
  return { happened: happened, future: { seed: seed, events: events, siYear: siYear, worst: worst, worstCause: worstCause, root: root, outcome: outcome } }
}

/** The future with this seed; `forcedSi` fixes when superintelligence arrives (null for never), to scale chances that hang on it. */
export const drawFuture = ({ model, seed, forcedSi }: { model: Model; seed: number; forcedSi?: number | null }): Future => run({ model: model, seed: seed, forcedSi: forcedSi }).future

/** How much a link multiplies its target's yearly chance: the ratio of the yearly rates when the trigger happens and when it does not. */
export const linkMultiplier = ({ ifYes, ifNo }: { ifYes: number; ifNo: number }): number => clamp({ value: rate({ chance: ifYes }) / Math.max(rate({ chance: ifNo }), 1e-9), low: 0.05, high: 20 })

/**
 * Builds the model from the answers, then scales its yearly chances until simulated futures reproduce each answer:
 * first with superintelligence never arriving, then with it arriving in `withSiYear`, then its own arrival.
 */
export function buildModel({ answers, futures, rounds }: { answers: Answers; futures: number; rounds: number }): Model {
  const model: Model = {
    processes: processes({ answers: answers }),
    links: answers.links.map((link) => ({ from: link.from, to: link.to, multiplier: linkMultiplier({ ifYes: link.ifYes, ifNo: link.ifNo }) })),
    standards: answers.standards,
  }
  const scale = ({ stage }: { stage: 'without' | 'with' | 'si' }): void => {
    const regime: Regime = stage === 'with' ? 'with' : 'without'
    const forcedSi = stage === 'without' ? null : stage === 'with' ? withSiYear : undefined
    for (let round = 0; round < rounds; round++) {
      const counts = model.processes.map((process) => process.horizons[regime].map(() => 0))
      for (let seed = 1; seed <= futures; seed++) {
        const { happened } = run({ model: model, seed: seed, forcedSi: forcedSi })
        model.processes.forEach((process, index) => {
          const year = happened[index]
          if (year !== null) process.horizons[regime].forEach((horizon, at) => (counts[index][at] += year <= horizon.year ? 1 : 0))
        })
      }
      model.processes.forEach((process, index) => {
        if ((process.target === 'si') !== (stage === 'si')) return
        let from = stage === 'with' ? Math.max(firstYear, withSiYear + 1) : firstYear
        let wanted = 0
        let got = 0
        process.horizons[regime].forEach((horizon, at) => {
          const target = rate({ chance: horizon.chance }) - wanted
          const simulated = rate({ chance: counts[index][at] / futures }) - got
          wanted = rate({ chance: horizon.chance })
          got = rate({ chance: counts[index][at] / futures })
          if (horizon.year < from) return
          const factor = target <= 0 ? 0 : simulated <= 0 ? 2 : clamp({ value: target / simulated, low: 0.25, high: 4 })
          for (let year = from; year <= horizon.year; year++) process.hazards[regime][year - firstYear] *= factor
          if (stage === 'si') for (let year = from; year <= horizon.year; year++) process.hazards.with[year - firstYear] = process.hazards.without[year - firstYear]
          from = horizon.year + 1
        })
      })
    }
  }
  scale({ stage: 'without' })
  scale({ stage: 'with' })
  scale({ stage: 'si' })
  for (const process of model.processes) for (const regime of ['with', 'without'] as Regime[]) process.hazards[regime] = process.hazards[regime].map((hazard) => Number(hazard.toPrecision(5)))
  return model
}

export type Reproduced = { id: string; regime: Regime | 'own'; year: number; answer: number; simulated: number }

/** How well simulated futures reproduce each answer the model was built from. */
export function reproduce({ model, futures }: { model: Model; futures: number }): Reproduced[] {
  const rows: Reproduced[] = []
  for (const stage of ['without', 'with', 'own'] as const) {
    const regime: Regime = stage === 'with' ? 'with' : 'without'
    const forcedSi = stage === 'without' ? null : stage === 'with' ? withSiYear : undefined
    const counts = model.processes.map((process) => process.horizons[regime].map(() => 0))
    for (let seed = 1; seed <= futures; seed++) {
      const { happened } = run({ model: model, seed: seed, forcedSi: forcedSi })
      model.processes.forEach((process, index) => {
        const year = happened[index]
        if (year !== null) process.horizons[regime].forEach((horizon, at) => (counts[index][at] += year <= horizon.year ? 1 : 0))
      })
    }
    model.processes.forEach((process, index) => {
      if ((process.target === 'si') !== (stage === 'own')) return
      process.horizons[regime].forEach((horizon, at) => rows.push({ id: process.id, regime: stage, year: horizon.year, answer: horizon.chance, simulated: counts[index][at] / futures }))
    })
  }
  return rows
}

/** What `npm run simulate` writes and the pages read. `model` is null until the decision model has answered. */
export type ModelFile = { date: string | null; judge: string; mock: boolean; futures: number; model: Model | null; summary: Summary | null; reproduced: Reproduced[] }

export type Summary = {
  futures: number
  outcomes: Record<OutcomeKey, number>
  /** The share of futures whose worst level is at least 1, 2, 3, 4, 5 (index 0 is level 1). */
  atLeast: number[]
  /** For levels 2 to 5, the share of all futures by root cause (index 0 is level 2 and worse). */
  byCause: Record<RootCause, number>[]
  si: number
  /** The same shares among the futures where superintelligence arrived, and where it did not. */
  withSi: { outcomes: Record<OutcomeKey, number>; atLeast: number[] }
  withoutSi: { outcomes: Record<OutcomeKey, number>; atLeast: number[] }
  /** By year: the share of futures where superintelligence has arrived, and where the worst level so far is at least 2, 3, 4, 5. */
  timeline: { year: number; si: number; atLeast: number[] }[]
  /** How often each dated event happens. */
  events: Record<EventId, number>
}

const outcomeKeys: OutcomeKey[] = ['abundance', 'better', 'stagnation', 'decline', 'collapse', 'doom']

/** Draws futures 1 to `futures` and counts what happens in them. */
export function summarize({ model, futures }: { model: Model; futures: number }): Summary {
  const tally = (): { count: number; outcomes: Record<OutcomeKey, number>; atLeast: number[] } => ({ count: 0, outcomes: Object.fromEntries(outcomeKeys.map((key) => [key, 0])) as Record<OutcomeKey, number>, atLeast: [0, 0, 0, 0, 0] })
  const all = tally()
  const withSi = tally()
  const withoutSi = tally()
  const byCause = [2, 3, 4, 5].map(() => Object.fromEntries(causeIds.map((cause) => [cause, 0])) as Record<RootCause, number>)
  const timeline = Array.from({ length: yearCount }, (_, index) => ({ year: firstYear + index, si: 0, atLeast: [0, 0, 0, 0] }))
  const events = Object.fromEntries(eventIds.map((event) => [event, 0])) as Record<EventId, number>
  let si = 0
  for (let seed = 1; seed <= futures; seed++) {
    const future = drawFuture({ model: model, seed: seed })
    for (const group of [all, future.siYear === null ? withoutSi : withSi]) {
      group.count += 1
      group.outcomes[future.outcome] += 1
      for (let level = 1; level <= future.worst; level++) group.atLeast[level - 1] += 1
    }
    if (future.siYear !== null) {
      si += 1
      for (let year = future.siYear; year <= lastYear; year++) timeline[year - firstYear].si += 1
    }
    if (future.root !== null) for (let level = 2; level <= future.worst; level++) byCause[level - 2][future.root] += 1
    const reachedIn = [0, 0, 0, 0].map(() => lastYear + 1)
    for (const event of future.events) {
      if (event.level === 0 && event.kind !== 'si') events[event.kind as EventId] += 1
      for (let level = 2; level <= event.level; level++) reachedIn[level - 2] = Math.min(reachedIn[level - 2], event.year)
    }
    reachedIn.forEach((year, at) => {
      for (let later = year; later <= lastYear; later++) timeline[later - firstYear].atLeast[at] += 1
    })
  }
  const share = (group: ReturnType<typeof tally>) => ({ outcomes: Object.fromEntries(outcomeKeys.map((key) => [key, group.outcomes[key] / Math.max(1, group.count)])) as Record<OutcomeKey, number>, atLeast: group.atLeast.map((count) => count / Math.max(1, group.count)) })
  return {
    futures: futures,
    ...share(all),
    byCause: byCause.map((counts) => Object.fromEntries(causeIds.map((cause) => [cause, counts[cause] / futures])) as Record<RootCause, number>),
    si: si / futures,
    withSi: share(withSi),
    withoutSi: share(withoutSi),
    timeline: timeline.map((point) => ({ year: point.year, si: point.si / futures, atLeast: point.atLeast.map((count) => count / futures) })),
    events: Object.fromEntries(eventIds.map((event) => [event, events[event] / futures])) as Record<EventId, number>,
  }
}
