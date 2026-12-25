import { gunzipSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import {
  balanceYear,
  foodCodes,
  type Books,
  type Reliance,
  type Supply,
  type Side,
  type Summary,
} from '../../model/reliance.ts'
import { type Shipping, dependency } from '../../model/shipping.ts'
import { data } from './energy.ts'
import { history, imputed } from './sectors.ts'

const raw: Books = JSON.parse(gunzipSync(readFileSync('src/data/atlas/reliance.json.gz')).toString())
const ocean: Shipping = JSON.parse(gunzipSync(readFileSync('src/data/atlas/shipping.json.gz')).toString())
export function reliance(id: string): Reliance {
  const { food, earlier } = raw.countries[id]
  function sea(side: Side) {
    return Object.entries(ocean.passages)
      .flatMap(([gate, { name }]) => {
        const dep = dependency({ passage: gate, exposure: ocean[side][id] })
        return dep ? [{ gate, name, ...dep }] : []
      })
      .sort((a, b) => b.value - a.value)
  }
  const inputs: Summary[] = []
  const add = (
    code: string,
    title: string,
    slug: string,
    measure: string,
    unit: string,
    read: (year: number) => Supply,
    key?: string,
  ) => {
    const series: Record<number, Supply> = {}
    for (let yr = 2015; yr <= balanceYear; yr++) {
      const row = read(yr)
      if (row.supply != null && row.supply > 0) series[yr] = row
    }
    if (series[balanceYear])
      inputs.push({
        code,
        title,
        series,
        unit,
        path: '/industries/' + slug + '/?country=' + id + '&measure=' + measure,
        imputed: key
          ? Object.keys(series)
              .map(Number)
              .filter((year) => imputed({ id, key, year }))
          : undefined,
      })
  }
  const energy = (year: number) => data[id]?.[year] ?? {}
  const sector = (year: number) => history[id]?.[year] ?? {}
  const ej = (v?: number) => (v == null ? undefined : v / 1e6)
  const sum = (a?: number, b?: number) => (a == null && b == null ? undefined : (a ?? 0) + (b ?? 0))
  const reverse = (v?: number) => (v == null ? undefined : -v)
  add('all', 'Total energy', 'energy', 'dependence', 'EJ', (y) => {
    const r = energy(y)
    return {
      production: ej(r.production),
      imports: ej(r.imports),
      exports: ej(reverse(r.exports)),
      supply: ej(r.supply),
    }
  })
  add('oil', 'Oil & products', 'oil', 'oilDependence', 'EJ', (y) => {
    const r = energy(y)
    return {
      production: ej(r.oilProduction),
      imports: ej(sum(r.oilIn, r.fuelIn)),
      exports: ej(reverse(sum(r.oilOut, r.fuelOut))),
      supply: ej(sum(r.primary, r.refined)),
    }
  })
  for (const k of ['gas', 'coal']) {
    add(
      k,
      k === 'gas' ? 'Natural gas' : 'Coal & peat',
      k === 'gas' ? 'natural-gas' : 'coal',
      k === 'gas' ? 'gasRatio' : 'coalIn',
      'EJ',
      (y) => {
        const r = sector(y)
        return { production: r[k + 'Prod'], imports: r[k + 'In'], exports: r[k + 'Out'], supply: r[k] }
      },
    )
  }
  add('power', 'Electricity', 'electricity', 'elecIn', 'TWh', (y) => {
    const r = sector(y)
    return {
      production: r.power,
      imports: r.elecIn,
      exports: r.elecOut,
      supply: r.power == null ? undefined : r.power + (r.elecIn ?? 0) - (r.elecOut ?? 0),
    }
  })
  for (const [k, name] of [
    ['n', 'Nitrogen · N'],
    ['p', 'Phosphate · P₂O₅'],
    ['k', 'Potash · K₂O'],
  ]) {
    add(
      k,
      name,
      'fertilizers',
      k + 'Prod',
      'Mt',
      (y) => {
        const r = sector(y),
          production = r[k + 'Prod'],
          imports = r[k + 'In'],
          exports = r[k + 'Out']
        return {
          production,
          imports,
          exports,
          supply: [production, imports, exports].every((n) => n != null) ? production + imports - exports : undefined,
        }
      },
      k + 'Prod',
    )
  }
  return {
    inputs,
    earlier,
    food: Object.entries(food).flatMap(([code, series]) => {
      const hs = foodCodes[code]
      return series[balanceYear]?.supply != null
        ? [
            {
              code,
              title: raw.names[code],
              unit: 'kt',
              series,
              path: hs
                ? '/industries/agriculture/?country=' + id + '&product=' + hs + '&view=imports#product'
                : undefined,
            },
          ]
        : []
    }),
    sea: { imports: sea('imports'), exports: sea('exports') },
  }
}
