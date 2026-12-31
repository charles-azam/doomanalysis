// Build time only: the national figures behind the map that each page opens on.
import type { Chapter } from '../../model/atlas-sections.ts'
import { loadBook } from '../../model/earth/archive.ts'
import { carbonSource } from '../../model/earth/carbon.ts'
import { forestDisplay, forestSource } from '../../model/earth/forests.ts'
import { landIndicators, landSource } from '../../model/earth/land.ts'
import { cpc, dataPeriod, type Hazard } from '../../model/earth/exposure.ts'
import { longitudinal, type Indicator } from '../../model/earth/national.ts'
import { article } from '../../model/earth/weather.ts'
import { annualSource, waterIndicators } from '../../model/earth/water.ts'
import { ucdp } from '../../model/relations/conflict.ts'
import { records } from '../../model/relations/files.ts'
import { missionSource, type Missions } from '../../model/relations/missions.ts'
import { politicalSources, type Expert } from '../../model/relations/politics.ts'
import { energySources } from '../../model/resources/energy.ts'
import { flowUnit, fuelSources, fuelYear, startYear } from '../../model/resources/fuels.ts'
import { fleetSource } from '../../model/resources/oceans.ts'
import { affiliations, archiveRoot, faithFilter, subtotal, type Archive } from '../../model/society/affiliation.ts'
import type { CensusBook } from '../../model/society/communities.ts'
import { internationalStock, type StockBook } from '../../model/society/migration.ts'
import { absolute, withTotals, type Supplement } from '../../model/atlas-units.ts'
import type { WorldMeasure } from '../../model/world-start.ts'
import { book } from './society/books.ts'
import { firstYear, imf, sourceFor, type Economy, type Trade } from './metrics.ts'
import observations from './observations.json' with { type: 'json' }
import oceans from './resources/oceans.json' with { type: 'json' }
import hydrocarbons from './resources/hydrocarbons.json' with { type: 'json' }
import solar from './resources/solar.json' with { type: 'json' }
import totals from './totals.json' with { type: 'json' }
import imfTrade from './trade.json' with { type: 'json' }

const heat: Hazard = 'tmax35'
/** The figure of each country that has one. */
function national(read: (id: string) => number | null | undefined): Record<string, number> {
  return Object.fromEntries(
    observations.rows.flatMap(({ id }) => {
      const value = read(id)
      return value == null || !Number.isFinite(value) ? [] : [[id, value]]
    }),
  )
}
function worldBank({ code, year }: { code: string; year: number }): Pick<WorldMeasure, 'when' | 'source' | 'values'> {
  const rows = new Map(observations.rows.map((row) => [row.id, row.series as Record<string, (number | null)[]>]))
  return {
    when: String(year),
    source: { label: 'World Bank', href: sourceFor({ code }) },
    values: national((id) => rows.get(id)?.[code]?.[year - firstYear]),
  }
}
/** What a rate of the World Bank amounts to in the same year: published, or worked out as on the page of the statistics. */
function amounts({ code, year }: { code: string; year: number }): Pick<WorldMeasure, 'values'> {
  const rows = new Map((observations.rows as unknown as Economy[]).map((row) => [row.id, withTotals({ row: row, extra: (totals.values as unknown as Supplement)[row.id] }).series]))
  return { values: national((id) => rows.get(id)?.[absolute[code].code]?.[year - firstYear]) }
}
function measured({
  file,
  key,
  metric,
  year,
}: {
  file: 'water' | 'land' | 'forest'
  key: string
  metric: Indicator
  year: number
}): Pick<WorldMeasure, 'unit' | 'when' | 'values' | 'ticks'> {
  const data = loadBook(file)
  return {
    unit: metric.unit,
    when: String(year),
    ticks: metric.ticks,
    values: national((id) => longitudinal({ data: data[id], year, key, metric })),
  }
}

const starts: Partial<Record<Chapter, () => WorldMeasure>> = {
  climate: () => ({
    title: 'Rain and snow in a year',
    unit: 'mm',
    when: '1991–2020',
    source: { label: 'CRU', href: article.href },
    values: {},
  }),
  exposure: () => ({
    title: 'Days that reach 35 °C',
    unit: 'days',
    when: String(dataPeriod(heat).end),
    source: { label: 'NOAA', href: cpc },
    values: {},
    keep: { risk: heat },
  }),
  emissions: () => {
    const data = loadBook('emissions')
    return {
      title: 'CO₂ from fossil fuels and industry',
      unit: 'Mt CO₂',
      when: '2025',
      source: { label: 'Global Carbon Budget', href: carbonSource.fossil },
      ticks: [0, 1, 5, 20, 100, 500, 2500, 13000],
      values: national((id) => data[id]?.territorial?.['2025']?.[0]),
    }
  },
  water: () => ({
    title: 'Fresh water taken',
    source: { label: 'FAO AQUASTAT', href: annualSource('4550', 2023) },
    ...measured({ file: 'water', key: '4550', metric: waterIndicators['4550'], year: 2023 }),
    amount: {
      ...measured({ file: 'water', key: '4263', metric: waterIndicators['4263'], year: 2023 }),
      choice: ['% of what nature renews', 'km³ a year'],
      source: { label: 'FAO AQUASTAT', href: annualSource('4263', 2023) },
    },
  }),
  storage: () => ({
    title: 'Water that dams can hold',
    source: { label: 'FAO AQUASTAT', href: annualSource('4197', 2023) },
    ...measured({ file: 'water', key: '4197', metric: waterIndicators['4197'], year: 2023 }),
  }),
  land: () => ({
    title: 'Cropland',
    source: { label: 'FAO', href: landSource },
    ...measured({ file: 'land', key: 'cropShare', metric: landIndicators.cropShare, year: 2024 }),
    amount: {
      ...measured({ file: 'land', key: 'cropland', metric: landIndicators.cropland, year: 2024 }),
      choice: ['% of the land', 'million hectares'],
      source: { label: 'FAO', href: landSource },
    },
  }),
  forests: () => ({
    title: 'Forest',
    source: { label: 'FAO', href: forestSource('landShare') },
    ...measured({ file: 'forest', key: 'landShare', metric: forestDisplay.landShare, year: 2025 }),
    amount: {
      ...measured({ file: 'forest', key: 'area', metric: forestDisplay.area, year: 2025 }),
      choice: ['% of the land', 'million hectares'],
      source: { label: 'FAO', href: forestSource('area') },
    },
  }),
  oceans: () => {
    const catches: Record<string, Partial<Record<string, number>>> = oceans.countries
    return {
      title: 'Fish caught at sea',
      unit: 'tonnes',
      when: '2024',
      source: { label: 'FAO', href: fleetSource },
      ticks: [0, 10_000, 100_000, 500_000, 1_000_000, 3_000_000, 12_000_000],
      values: national((id) => catches[id]?.catch),
    }
  },
  minerals: () => ({
    title: 'Ores and metals sold abroad',
    unit: '%',
    ticks: [0, 1, 5, 10, 25, 50, 90],
    ...worldBank({ code: 'TX.VAL.MMTL.ZS.UN', year: 2023 }),
    amount: {
      ...amounts({ code: 'TX.VAL.MMTL.ZS.UN', year: 2023 }),
      unit: 'US$',
      choice: ['% of exports', 'dollars'],
      source: { label: 'World Bank, share × exports', href: sourceFor({ code: 'TX.VAL.MRCH.CD.WT' }) },
    },
  }),
  fuels: () => {
    const output: Record<string, (number | null)[]> = hydrocarbons.eia.oil
    return {
      title: 'Crude oil output',
      unit: flowUnit.oil,
      when: String(fuelYear),
      source: { label: 'US Energy Information Administration', href: fuelSources.browser },
      ticks: [0, 0.1, 0.5, 1, 2, 5, 14],
      values: national((id) => output[id]?.[fuelYear - startYear]),
    }
  },
  energy: () => {
    const plants: Record<string, { yield?: number | null }> = solar
    return {
      title: 'What one kilowatt of solar panels gives in a day',
      unit: 'kWh',
      when: '2020 study',
      source: { label: 'Global Solar Atlas, World Bank', href: energySources.study },
      ticks: [2, 3, 3.5, 4, 4.5, 5, 5.5],
      values: national((id) => plants[id]?.yield),
    }
  },
  population: () => ({
    title: 'Population',
    unit: 'people',
    ticks: [0, 1e6, 1e7, 5e7, 1e8, 3e8, 1.5e9],
    ...worldBank({ code: 'SP.POP.TOTL', year: 2025 }),
  }),
  migration: () => {
    const { years, places } = book<StockBook>({ name: 'migration' }), at = years.length - 1
    const source = { label: 'United Nations', href: internationalStock }
    return {
      title: 'Residents born in another country',
      unit: '%',
      when: String(years[at]),
      source,
      ticks: [0, 1, 3, 5, 10, 20, 40, 100],
      values: national((id) => {
        const residents = places[id]?.residents[at], people = places[id]?.population[at]
        return residents == null || !people ? undefined : (100 * residents) / people
      }),
      amount: { unit: 'people', choice: ['% of residents', 'people'], source, values: national((id) => places[id]?.residents[at]) },
    }
  },
  communities: () => {
    const { archive, version } = affiliations({ census: book<CensusBook>({ name: 'census' }), archive: book<Archive>({ name: 'affiliation' }) })
    const filter = faithFilter(new URLSearchParams()), first = new Map(observations.rows.map(({ id }) => [id, subtotal({ profile: archive[id], filter })]))
    // Each country has the year of its own survey, which goes with the name of the group.
    const year = (id: string) => archive[id].year, years = [...first].flatMap(([id, group]) => (group.pct === undefined ? [] : (year(id) ?? [])))
    return {
      title: 'The largest religious group',
      unit: '% of people',
      when: Math.min(...years) + '–' + Math.max(...years),
      source: { label: 'CIA World Factbook', href: archiveRoot + '/tree/' + version },
      ticks: [0, 20, 40, 60, 80, 100],
      values: national((id) => first.get(id)?.pct),
      words: Object.fromEntries([...first].flatMap(([id, group]) => (group.pct === undefined ? [] : [[id, [group.name, year(id)].filter(Boolean).join(' · ')]]))),
    }
  },
  politics: () => {
    const { elections } = records<Expert>('expert')
    return {
      title: 'Electoral democracy',
      unit: 'index from 0 to 1',
      when: '2025',
      source: { label: 'V-Dem', href: politicalSources.vdem },
      ticks: [0, 0.2, 0.4, 0.6, 0.8, 1],
      values: national((id) => elections[id]?.[2025]?.[0]),
    }
  },
  conflict: () => {
    const deaths = records<Record<string, number[]>>('deaths')
    return {
      title: 'People killed in organized violence',
      unit: 'deaths',
      when: '2025',
      source: { label: 'Uppsala Conflict Data Program', href: ucdp.source },
      ticks: [0, 10, 100, 1_000, 10_000, 100_000],
      values: national((id) => deaths[id]?.['2025']?.[0]),
    }
  },
  relations: () => {
    const missions = records<Missions>('missions')
    // An embassy of its own: a chargé d’affaires or above, sent to that country alone.
    const embassies = (id: string): number | undefined =>
      missions[id] &&
      Object.values(missions[id].sent).filter((posts) =>
        posts.some(([first, last, grade, focus]) => first <= 2025 && last >= 2025 && grade >= 4 && focus === 1),
      ).length || undefined
    return {
      title: 'Countries where it keeps an embassy',
      unit: 'countries',
      when: '2025',
      source: { label: 'Diplometrics', href: missionSource.series },
      ticks: [0, 20, 40, 60, 80, 100, 140, 180],
      values: national(embassies),
    }
  },
}
/** The measure a chapter opens on. Climate and heat have no national figure here: they show the map of the ground itself. */
export const chapterStart = ({ chapter }: { chapter: Chapter }): WorldMeasure | undefined => starts[chapter]?.()

const trades = imfTrade as unknown as Record<string, Trade>
const world = 'G001'
export const economyStarts = {
  trade: (): WorldMeasure => ({
    title: 'Goods sold and bought abroad',
    unit: 'US$',
    when: '2025',
    source: { label: 'IMF', href: imf },
    values: national((id) => {
      const { exports, imports, basis } = trades[id] ?? {}
      return basis === 'mirror' || exports?.[world] == null || imports?.[world] == null ? undefined : exports[world] + imports[world]
    }),
  }),
  profile: (): WorldMeasure => ({
    title: 'Income (GDP)',
    unit: 'US$',
    ...worldBank({ code: 'NY.GDP.PCAP.CD', year: 2025 }),
    amount: { ...worldBank({ code: 'NY.GDP.MKTP.CD', year: 2025 }), unit: 'US$', choice: ['dollars per person', 'dollars'] },
  }),
  dependencies: (): WorldMeasure => {
    const names = new Map(observations.rows.map(({ id, name }) => [id, name]))
    const largest = new Map(
      Object.entries(trades).flatMap(([id, { imports, basis }]) => {
        const total = imports[world]
        const [supplier, value] = Object.entries(imports)
          .filter(([partner]) => partner !== id && names.has(partner))
          .sort((a, b) => b[1] - a[1])[0] ?? []
        return basis === 'mirror' || !total || supplier === undefined || value === undefined ? [] : [[id, { supplier, value, part: (100 * value) / total }] as const]
      }),
    )
    return {
      title: 'Goods bought from the largest supplier',
      unit: '%',
      when: '2025',
      source: { label: 'IMF', href: imf },
      ticks: [0, 10, 20, 30, 40, 60, 100],
      values: national((id) => largest.get(id)?.part),
      words: Object.fromEntries([...largest].map(([id, { supplier }]) => [id, names.get(supplier)!])),
      amount: { unit: 'US$', choice: ['% of imports', 'dollars'], source: { label: 'IMF', href: imf }, values: national((id) => largest.get(id)?.value) },
    }
  },
} as const
