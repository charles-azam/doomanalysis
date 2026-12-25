import { century } from './engine.ts'
import type { Century, Happening, Setup } from './setup.ts'

/**
 * A century less some of what is in it. An event has a key, and the engine leaves it out. A war that was being fought when the record begins has no event:
 * it is part of what a century starts from. Its key is `open:` and the country it is fought in, or the two states that fight it: `open:NGA`, `open:RUS-UKR`.
 * Without it the century starts as if the shooting had stopped before 2025: the quarrel is still there, and so is what the war had cost by then.
 */
const mark = 'open:'
export const isOpen = (key: string): boolean => key.startsWith(mark)
export const openKey = ({ iso3, foe }: { iso3: string; /** The other state, or null for a war inside the country. */ foe: string | null }): string => `${mark}${foe === null ? iso3 : [iso3, foe].sort().join('-')}`
/** The event with this key, or what stands for a war that has none. */
export function eventOf({ run, key }: { run: Century; key: string }): Happening | undefined {
  if (!isOpen(key)) return run.events.find((event) => event.key === key)
  const places = key.slice(mark.length).split('-'), level = places.length === 1 ? run.series.civil : run.series.interstate
  const levels = places.map((iso3) => level[run.ids.indexOf(iso3)] ?? 0)
  return levels.every((at) => at > 0) ? { n: -1, year: run.from, type: places.length === 1 ? 'conflict-start' : 'interstate-war', detail: Math.min(...levels) === 2 ? 'war' : 'fighting', key: key, places: places, because: [] } : undefined
}

const made = new WeakMap<Setup, Map<string, Setup>>()
/** What a century starts from without these wars. */
export function setupWithout({ setup, removed }: { setup: Setup; removed: string[] }): Setup {
  const keys = removed.filter(isOpen).sort(), id = keys.join('|')
  if (keys.length === 0) return setup
  const kept = made.get(setup) ?? new Map<string, Setup>(), known = kept.get(id)
  made.set(setup, kept)
  if (known) return known
  const gone = keys.map((key) => key.slice(mark.length)), within = new Set(gone.filter((id) => !id.includes('-'))), pairs = new Set(gone.filter((id) => id.includes('-')))
  const year = String(setup.start.year), fighting = Object.fromEntries(Object.entries(setup.pairs.fighting[year] ?? {}).filter(([pair]) => !pairs.has(pair)))
  const between = (iso3: string): number => Math.max(0, ...Object.entries(fighting).filter(([pair]) => pair.split('-').includes(iso3)).map(([, level]) => level)), states = new Set([...pairs].flatMap((pair) => pair.split('-')))
  /** A quarrel over which nobody shoots, and which is not getting worse. */
  const quiet = <T extends { rung: number; trend: number }>(quarrel: T): T => ({ ...quarrel, rung: Math.min(3, quarrel.rung), trend: Math.min(0, quarrel.trend) })
  const casts = { ...setup.casts }
  for (const iso3 of new Set([...within, ...states])) if (casts[iso3] !== undefined) casts[iso3] = {
    ...casts[iso3], divides: casts[iso3].divides.map((divide) => (within.has(iso3) && divide.rung >= 4 && !divide.away ? quiet(divide) : divide)),
    rivals: casts[iso3].rivals.map((rival) => (pairs.has([iso3, rival.iso3].sort().join('-')) ? quiet(rival) : rival)),
  }
  const without: Setup = {
    ...setup, casts: casts, pairs: { ...setup.pairs, fighting: { ...setup.pairs.fighting, [year]: fighting } },
    start: { ...setup.start, countries: setup.start.countries.map((entry) => ({ ...entry, ...(within.has(entry.iso3) ? { civil: 0, fronts: 0, lasted: 0, warYears: 0, peak: 0, battle: 0 } : {}), ...(states.has(entry.iso3) ? { interstate: Math.min(entry.interstate, between(entry.iso3)) } : {}) })) },
    ...(setup.seen === undefined ? {} : { seen: { ...setup.seen, inside: Object.fromEntries(Object.entries(setup.seen.inside).filter(([iso3]) => !within.has(iso3))), between: Object.fromEntries(Object.entries(setup.seen.between).filter(([pair]) => !pairs.has(pair))) } }),
  }
  kept.set(id, without)
  return without
}
export const centuryWithout = ({ setup, seed, removed, scales }: { setup: Setup; seed: number; removed: string[]; /** Of the whole century: only what the events led to changes. */ scales?: Float32Array }): Century =>
  century({ setup: setupWithout({ setup: setup, removed: removed }), seed: seed, to: 2100, removed: new Set(removed.filter((key) => !isOpen(key))), ...(scales === undefined ? {} : { scales: scales }) })
