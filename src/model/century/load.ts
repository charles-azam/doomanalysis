import type { LostIncome, LostWork } from './agi.ts'
import type { Jobs } from './jobs.ts'
import type { Rights } from './score.ts'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { inTurn } from './by-voice.ts'
import { castOf } from './cast.ts'
import { modelFacts, type Famines } from './chances.ts'
import type { Dossier } from './dossier.ts'
import type { General, Telling, WorldTelling } from './local.ts'
import type { Cast, Disasters, Edges, Energy, Goods, Judgement, Pairs, People, Rates, Seen, Setup, Start, Tuned } from './setup.ts'
import { countryFacts, localOf, wordsOf, worldFacts, type Facts, type Words } from './words.ts'
import type { Hazard, Parameter, Scheduled, Technology } from './world-files.ts'

export const untuned: Tuned = { lean: { coup: 0, growth: 0, carbon: 0, child: 0, births: 0, life: 0, onset: 0, rise: 0, between: 0 }, nuclear: {}, jumps: 1, swing: 1, widen: { fighting: 1, war: 1, coups: 1, between: 1, growth: 1, child: 1, births: 1, life: 1, carbon: 1, democracy: 1, migration: 1, democracyWorld: 1, childWorld: 1, birthsWorld: 1, lifeWorld: 1, carbonWorld: 1 } }
// From the folder the command runs in, because a build moves this file.
const root = pathToFileURL(`${process.cwd()}/src/data/century/`)
const read = <T>(path: string): T => JSON.parse(readFileSync(new URL(path, root), 'utf8')) as T

export function countryFiles(): Dossier[] {
  return readdirSync(new URL('countries/', root)).filter((file) => file.endsWith('.json')).sort().map((file) => read<Dossier>(`countries/${file}`))
}
/** All entries of the world files whose name starts with this word. */
export function worldFile<T>({ kind }: { kind: string }): T[] {
  return readdirSync(new URL('world/', root)).filter((file) => new RegExp(`^${kind}[-.].*json$`).test(file)).sort().flatMap((file) => read<T[]>(`world/${file}`))
}

const lostOf = ({ falls, income }: { falls: LostWork; income: LostIncome }): NonNullable<Setup['lost']> => ({ work: falls, income: income })
type Judgements = { middle: Judgement; readings: Judgement[]; panels: Judgement[] }
const voicesOf = ({ judgement: { middle, readings, panels } }: { judgement: Judgements }): { judgement: Judgement; readings: Judgement[] } => ({ judgement: middle, readings: inTurn({ readings: readings, panels: panels }) })

/** What a century needs, for Node. A start before 2025 gets no country file, no knowledge of later technology or trade, and the deaths, births and temperatures of its own time. */
export function loadSetup({ from }: { from: number }): Setup {
  const ahead = from >= 2025
  const casts: Record<string, Cast> = ahead ? Object.fromEntries(countryFiles().map((dossier) => [dossier.iso3, castOf({ dossier: dossier })])) : {}
  const tuned = existsSync(new URL('tuned.json', root)) ? read<Record<string, Tuned>>('tuned.json')[String(from)] : undefined
  const start = read<Start>(`starts/${from}.json`)
  const { least, great, sets } = read<Pick<Disasters, 'least' | 'great'> & { sets: Record<string, Pick<Disasters, 'worst' | 'kinds'>> }>('disasters.json')
  const workers = read<Record<string, { origins: Setup['workers']; home: Setup['home'] }>>('workers.json')[String(from)]
  return {
    tuned: { ...untuned, ...tuned, widen: { ...untuned.widen, ...tuned?.widen } },
    start: start, rates: read<Record<string, Rates>>('rates.json')[String(from)], fund: read<Setup['fund']>('fund.json'), hosts: read<Setup['hosts']>('hosts.json'),
    energy: read<{ starts: Record<string, Energy> }>('energy.json').starts[String(from)], edges: read<Record<string, Edges>>('edges.json')[String(from)], pairs: read<Pairs>('pairs.json'), people: start.people ?? read<People>('people.json'), goods: start.temperature ? { year: from, goods: [], temperature: start.temperature, dollars: {} } : read<Goods>('goods.json'),
    disasters: { least: least, great: great, ...sets[String(from)] },
    workers: workers.origins, home: workers.home,
    casts: casts, ...(ahead ? { seen: read<Seen>('seen-2026.json'), tried: read<{ coups: NonNullable<Setup['tried']> }>('known-2026.json').coups.map(({ iso3, date, won }) => ({ iso3: iso3, date: date, won: won })), rights: read<Rights>('rights.json'), jobs: read<Jobs>('jobs.json'), lost: lostOf(read<{ falls: LostWork; income: LostIncome }>('depressions.json')) } : {}),
    technologies: ahead ? worldFile<Technology>({ kind: 'technology' }) : [], hazards: ahead ? worldFile<Hazard>({ kind: 'hazards' }) : [], scheduled: ahead ? worldFile<Scheduled>({ kind: 'scheduled' }) : [],
    ...(ahead && existsSync(new URL('judgement.json', root)) ? voicesOf({ judgement: read<Judgements>('judgement.json') }) : { judgement: null }),
    numbers: Object.fromEntries(worldFile<Parameter>({ kind: 'parameters' }).map((entry) => [entry.id, { value: entry.value, low: entry.low, high: entry.high }])),
  }
}

/** The words of the country and world files, for the pages that tell a century. */
export function loadWords(): Words {
  const start = read<Start>('starts/2025.json')
  const files = countryFiles()
  const telling = (iso3: string): Telling | null => (existsSync(new URL(`telling/${iso3}.json`, root)) ? read<Telling>(`telling/${iso3}.json`) : null)
  const written = Object.fromEntries(files.map((file) => [file.iso3, telling(file.iso3)]))
  const words = wordsOf({
    local: Object.fromEntries(Object.entries(written).filter((entry): entry is [string, Telling] => entry[1] !== null)), general: read<General>('telling/general.json'), subjects: read<Words['subjects']>('telling/subjects.json'), world: read<WorldTelling>('telling/world.json'), off: read<WorldTelling>('telling/called-off.json'), files: files,
    names: Object.fromEntries(start.countries.map((country) => [country.iso3, country.name])), borders: Object.fromEntries(start.countries.map((country) => [country.iso3, country.borders])), technologies: worldFile<Technology>({ kind: 'technology' }), hazards: worldFile<Hazard>({ kind: 'hazards' }), scheduled: worldFile<Scheduled>({ kind: 'scheduled' }),
  })
  const titled = existsSync(new URL('telling/titles.json', root)) ? { titled: read<NonNullable<Words['titled']>>('telling/titles.json') } : {}
  const over = existsSync(new URL('telling/quarrels.json', root)) ? { over: read<NonNullable<Words['over']>>('telling/quarrels.json') } : {}
  const pairs = read<Pairs>('pairs.json'), now = String(start.year)
  const strife = { casts: Object.fromEntries(files.map((file) => [file.iso3, { rivals: castOf({ dossier: file }).rivals.map(({ iso3, rung, trend }) => ({ iso3: iso3, rung: rung, trend: trend })) }])), pairs: { near: pairs.near, land: pairs.land, fighting: { [now]: pairs.fighting[now] ?? {} } } }
  return { ...words, ...titled, ...over, strife: strife, local: Object.fromEntries(files.map((file) => [file.iso3, localOf({ file: file, telling: written[file.iso3] })])) }
}
/** The facts of today behind the entries of one country file, or of the world files. */
export function loadFacts({ file }: { file: string }): Facts {
  if (file !== 'world') return countryFacts({ file: read<Dossier>(`countries/${file}.json`) })
  const { middle, readings } = read<{ middle: Judgement; readings: Judgement[] }>('judgement.json')
  return {
    ...worldFacts({ technologies: worldFile<Technology>({ kind: 'technology' }), hazards: worldFile<Hazard>({ kind: 'hazards' }), scheduled: worldFile<Scheduled>({ kind: 'scheduled' }) }),
    ...modelFacts({ judgement: middle, readings: readings.length, parameters: worldFile<Parameter>({ kind: 'parameters' }), growth: read<Record<string, Rates>>('rates.json')['2025'].growth, famines: read<Famines>('famines.json') }),
  }
}
