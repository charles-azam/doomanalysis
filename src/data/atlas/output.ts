import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { history, imputed } from './sectors.ts'
import chapters from './resources/minerals.json' with { type: 'json' }
import { mineralSource, type MineralData } from '../../model/resources/minerals.ts'
import { data, places } from './energy.ts'
import { unSource } from '../../model/energy.ts'
import { series, sources, type Sector, type Metric } from '../../model/sector.ts'
import { firstHarvest, crops, fao, type Harvest } from '../../model/agriculture.ts'
import type { Output } from '../../model/reliance.ts'
import { balanceYear } from '../../model/reliance.ts'

const harvest: Record<string, Record<string, Harvest>> = JSON.parse(
  gunzipSync(readFileSync('src/data/atlas/harvest.json.gz')).toString(),
)
const production: [Sector, Metric, string][] = [
  ['automotive', 'vehicles', 'Motor vehicles'],
  ['shipping', 'containers', 'Container throughput'],
  ['electricity', 'power', 'Electricity'],
  ['nuclear', 'reactors', 'Nuclear power'],
  ['solar', 'solar', 'Solar power'],
  ['wind', 'wind', 'Wind power'],
  ['natural-gas', 'gasProd', 'Natural gas'],
  ['coal', 'coalProd', 'Coal & peat'],
  ['steel', 'crudeSteel', 'Crude steel'],
  ['steel', 'ironOre', 'Iron ore'],
  ['cement', 'cement', 'Cement'],
  ['aluminium', 'aluminium', 'Primary aluminium'],
  ['aluminium', 'bauxite', 'Bauxite'],
  ['aluminium', 'alumina', 'Alumina'],
  ['copper', 'copper', 'Copper mining'],
  ['copper', 'refCopper', 'Refined copper'],
  ['critical-minerals', 'cobalt', 'Cobalt mining'],
  ['critical-minerals', 'nickel', 'Nickel mining'],
  ['critical-minerals', 'lithium', 'Lithium mining'],
  ['critical-minerals', 'graphite', 'Natural graphite'],
  ['critical-minerals', 'rareEarth', 'Rare earths'],
  ['fertilizers', 'nProd', 'Nitrogen fertilizer · N'],
  ['fertilizers', 'pProd', 'Phosphate · P₂O₅'],
]
const minerals: MineralData = chapters
// The Yearbook holds no US rows, and the Summaries replace its estimate of Ukrainian ore with a reported figure.
const summaries = ({ id, label }: { id: string; label: string }) =>
  id === 'USA' || (id === 'UKR' && label === 'Iron ore')
export function outputByCountry() {
  const rows: Record<string, Output[]> = Object.fromEntries(places.map((p) => [p.id, []]))
  function add({
    label,
    unit,
    source,
    path,
    value,
    filled = () => false,
  }: {
    label: string
    unit: string
    source: string
    path: (id: string) => string
    value: (id: string, year: number) => number | undefined | null
    filled?: (id: string, year: number) => boolean
  }) {
    const year = balanceYear
    const world = value('WLD', year)
    const list = places
      .flatMap(({ id }) => {
        const v = value(id, year)
        return v != null && v >= 0 ? [{ id, v }] : []
      })
      .sort((a, b) => b.v - a.v)
    let rank = 0
    list.forEach(({ id, v }, index) => {
      if (index === 0 || list[index - 1].v !== v) rank = index + 1
      if (v === 0) return
      const estimate = filled(id, year)
      // The gap between a filled-in value and an earlier one describes the method, so it is no observed change.
      const prev = estimate || filled(id, year - 5) ? undefined : value(id, year - 5)
      rows[id].push({
        label,
        year,
        unit,
        value: v,
        path: path(id),
        source: source === sources['USGS Yearbook'] && summaries({ id, label }) ? sources.USGS : source,
        rank,
        reporters: list.length,
        share: world && world > 0 ? (100 * v) / world : undefined,
        prior: prev ?? undefined,
        imputed: estimate || undefined,
      })
    })
  }
  for (const [slug, metric, label] of production) {
    const [, unit, , src] = series[metric]
    add({
      label,
      unit,
      source: sources[src],
      value: (id, y) => history[id]?.[y]?.[metric],
      filled: (id, y) => imputed({ id, key: metric, year: y }),
      path: (id) => '/industries/' + slug + '/?country=' + id + '&measure=' + metric + '#balance',
    })
  }
  // FAO imputes China’s potash output from 2019. Its 2024 value is 1.1 Mt, where USGS estimates 6.3 Mt mined.
  add({
    label: 'Potash mining · K₂O',
    unit: 'Mt',
    source: mineralSource(minerals.potash),
    value: (id, y) => {
      const v = y === balanceYear ? minerals.potash.rows[id]?.mine24 : undefined
      return typeof v === 'number' ? v / 1e6 : undefined
    },
    path: (id) => '/planet/minerals/?country=' + id + '&mineral=potash&measure=mine&period=2024#mineral-map',
  })
  add({
    label: 'Conventional crude oil',
    unit: 'Mt',
    source: unSource,
    value: (id, y) => {
      const v = data[id]?.[y]?.crude
      return v == null ? undefined : v / 1000
    },
    path: (id) => '/industries/oil/?country=' + id + '&measure=crude#balance',
  })
  for (const [code, [, name]] of Object.entries(crops)) {
    add({
      label: name + (code === '1006' ? ' · paddy' : ''),
      unit: 'Mt',
      source: fao,
      value: (id, y) => {
        const v = harvest[code]?.[id]?.tonnes[y - firstHarvest]
        return v == null ? undefined : v / 1e6
      },
      filled: (id, y) => y === balanceYear && harvest[code]?.[id]?.flags[0] === 'I',
      path: (id) => '/industries/agriculture/?country=' + id + '&product=' + code + '&view=tonnes#product',
    })
  }
  return rows
}
