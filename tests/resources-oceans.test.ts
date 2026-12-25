import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import {
  areaAt,
  first,
  last,
  foodRate,
  mainArea,
  nationalGround,
  seaAreas,
  nationalSeries,
  nationalValue,
  splitMode,
  type SeaProfile,
  type OceanData,
  type Status,
} from '../src/model/resources/oceans.ts'

const raw = (file: string) => readFileSync('src/data/atlas/resources/' + file)
const data = JSON.parse(raw('oceans.json').toString()) as OceanData
const status = JSON.parse(raw('stock-status.json').toString()) as Status
const curves = JSON.parse(raw('sea-supply.json').toString()) as Record<string, [number, number][]>
const details = JSON.parse(gunzipSync(raw('ocean-details.json.gz')).toString()) as Record<string, SeaProfile>

test('a missing observation is distinct from a recorded zero, also in per-person series', () => {
  const profile: SeaProfile = {
    id: 'AAA',
    series: { catch: [null, 0, 9] },
    food: { available: [0, null, 5, 12], population: [5, 5, 0, 6] },
    modes: { catch: { pAAA: [null, 0, 5], pBBB: [0, 0, 4], sCOD: [null, null, 9] } },
  }
  assert.deepEqual(nationalSeries({ profile, mode: 'perCapita' }), [0, null, null, 2])
  assert.deepEqual(nationalSeries({ profile, mode: 'catch' }), [null, 0, 9])
  assert.deepEqual(splitMode({ profile, mode: 'catch', year: 1952, part: 'p' }), [
    { key: 'AAA', value: 5 },
    { key: 'BBB', value: 4 },
  ])
  assert.equal(foodRate({ food: 0, pop: 9 }), 0)
  assert.equal(foodRate({ food: 12, pop: 0 }), undefined)
})
test('FAO annual live weight agrees with published global totals, with algae measured separately', () => {
  const all = data.grounds.world
  const animals = ['catch', 'rivers', 'ponds', 'brackish', 'marine'] as const
  assert.equal(all.catch!.at(-1), 79619643.538)
  assert.equal(all.marine!.at(-1), 27050235.083)
  assert.equal(animals.reduce((sum, key) => sum + all[key]!.at(-1)!, 0).toFixed(3), '194587465.754')
  assert.equal(((all.plants!.at(-1) ?? 0) + (all.inlandPlants!.at(-1) ?? 0)).toFixed(3), '40236207.712')
  assert.equal(Object.keys(data.countries).length, 219)
  assert.equal(Object.keys(data.food).length, 214)
  assert.equal(Object.keys(details).length, 240)
  assert.equal(nationalValue({ data, status, id: 'VAT', mode: 'catch' }), undefined)
})
test('every positive area total reconciles with the fleets, species and ISSCAAP groups shown, 1950–2024', () => {
  const paths = JSON.parse(readFileSync('public/atlas/resources/marine-areas.json', 'utf8')) as Record<string, string>
  assert.deepEqual(Object.keys(paths), seaAreas)
  for (const area of seaAreas) {
    assert.match(paths[area], /^M[0-9 ,MZ]+Z$/)
    const profile = details[area]
    assert.deepEqual(data.grounds[area], profile.series)
    for (const [mode, series] of Object.entries(profile.series)) {
      assert.equal(series.length, last - first + 1)
      const block = profile.modes[mode as keyof SeaProfile['modes']]
      for (const kind of ['p', 's', 'g']) {
        const rows = Object.entries(block ?? {}).filter(([field]) => field.startsWith(kind))
        const expected = kind === 'p' ? data.names : kind === 's' ? data.species : data.groups
        for (const [key] of rows) assert.ok(expected[key.slice(1)])
        for (const [ix, n] of series.entries()) {
          const sum = rows.reduce((total, [, values]) => total + (values[ix] ?? 0), 0)
          assert.ok(Math.abs((n ?? 0) - sum) < 0.01, area + ' ' + mode + ' ' + kind + ' ' + (first + ix))
        }
      }
    }
  }
})
test('every species in an area or country list has a name, scientific where FAO gives no English one', () => {
  const used = new Set<string>()
  for (const profile of Object.values(details)) {
    for (const block of Object.values(profile.modes)) {
      for (const field of Object.keys(block ?? {})) if (/^s[A-Z0-9]{3}$/.test(field)) used.add(field.slice(1))
    }
  }
  assert.ok(used.size > 3000)
  for (const code of used) assert.ok(data.species[code], code)
  for (const [code, name] of Object.entries(data.species)) {
    assert.match(code, /^[A-Z0-9]{3}$/)
    assert.doesNotMatch(name, /^[A-Z0-9]{3}$/, code)
  }
  const top = (id: string, mode: 'ponds' | 'catch', rank: number) => {
    const { key, value } = splitMode({ profile: details[id], mode, year: 2024, part: 's' })[rank - 1]
    return [data.species[key], value]
  }
  assert.deepEqual(top('CHN', 'ponds', 6), ['Carassius spp', 2819735])
  assert.deepEqual(top('BEN', 'catch', 1), ['Cypselurus spp', 4580])
  assert.equal(data.species.ULL, 'Arthrospira platensis')
  assert.equal(data.species.LJZ, 'Lessonia trabeculata')
  assert.equal(data.species.COD, 'Atlantic cod')
})
test('the national map opens the leading area in the snapshot year even when the profile shows older catches', () => {
  const ranking = (year: number) => splitMode({ profile: details.PAN, mode: 'catch', part: 'p', year })
  assert.equal(ranking(2023)[0].key, '77')
  assert.equal(ranking(2024)[0].key, '87')
  assert.deepEqual(nationalGround({ data, id: 'PAN', mode: 'catch' }), { area: '87', mode: 'catch', year: 2024 })
  assert.equal(nationalGround({ data, id: 'PER', mode: 'finfish' }), undefined)
  assert.equal(nationalGround({ data, id: 'PER', mode: 'stock' }), undefined)
  assert.equal(nationalGround({ data, id: 'PER', mode: 'rivers' }), undefined)
})
test('Peru and Norway resolve to different grounds and different units of analysis', () => {
  assert.equal(mainArea({ data, id: 'PER', mode: 'catch' }), '87')
  assert.equal(mainArea({ data, id: 'NOR', mode: 'marine' }), '27')
  assert.equal(areaAt({ data, status, area: '87', mode: 'catch', year: 2024 }), 9003534.21)
  assert.equal(areaAt({ data, status, area: '87', mode: 'stock', year: 2023 }), 52)
  assert.equal(areaAt({ data, status, area: '48', mode: 'stock', year: 2023 }), undefined)
  assert.deepEqual(status.areas.antarctic, { sample: 15, share: 100 })
  assert.equal(status.areas['87'].sample, 98)
  assert.equal(status.countries.PER.sample, 10)
  assert.equal(status.countries.PER.share, 90)
  assert.equal(status.countries.NOR.sample, 11)
  assert.equal(Object.keys(status.countries).length, 69)
  assert.deepEqual(splitMode({ profile: details['87'], mode: 'catch', year: 2024, part: 'p' })[0], {
    key: 'PER',
    value: 5725393.784,
  })
  assert.deepEqual(splitMode({ profile: details['87'], mode: 'catch', year: 2024, part: 's' })[0], {
    key: 'VET',
    value: 5037453.939,
  })
  assert.deepEqual(splitMode({ profile: details.NOR, mode: 'marine', year: 2024, part: 's' })[0], {
    key: 'SAL',
    value: 1552887.32,
  })
  assert.equal(nationalValue({ data, status, id: 'NOR', mode: 'marine' }), 1665984.318)
  assert.equal(nationalValue({ data, status, id: 'NOR', mode: 'catch' }), 2155517.835)
})
test('food balances use their own 2021 release, stock adjustment sign and thousands of residents', () => {
  for (const [id, food] of Object.entries(data.food)) {
    const { production, imports, exports, inventory, nonfood, available } = food
    assert.ok(available != null)
    assert.equal(available, details[id].food.available!.at(-1))
    assert.equal(details[id].food.available!.length, 61)
    assert.equal(
      nationalSeries({ profile: details[id], mode: 'perCapita' })!.at(-1),
      nationalValue({ data, status, id, mode: 'perCapita' }),
    )
    if (production == null || imports == null || exports == null || inventory == null || nonfood == null) continue
    assert.ok(Math.abs(production + imports - exports + inventory - nonfood - available) < 0.01, id)
  }
  assert.ok(data.food.PER.nonfood! > 5_200_000)
  assert.equal(nationalValue({ data, status, id: 'PER', mode: 'perCapita' })!.toFixed(2), '26.48')
})
test('model supply is sampled at published prices, with no geographic allocation', () => {
  for (const [name, price, at] of [
    ['reform', 1154, 51.3],
    ['original', 4408, 8.2],
    ['half', 4408, 17.2],
    ['low', 4408, 174.5],
    ['bivalves', 1700, 80.5],
  ] as const) {
    assert.equal(curves[name].find(([p]) => p === price)?.[1], at)
  }
  for (const values of Object.values(curves)) {
    assert.ok(values.every(([p, q], i) => p > 0 && q >= 0 && (i === 0 || p > values[i - 1][0])))
  }
  assert.deepEqual(
    curves.original.map(([p]) => p),
    curves.low.map(([p]) => p),
  )
  assert.deepEqual(
    curves.effort.map(([p]) => p),
    curves.reform.map(([p]) => p),
  )
})

test('the steep finfish onset is left blank between resolved figure samples', () => {
  for (const curve of [curves.original, curves.half, curves.low]) {
    assert.deepEqual(
      curve.slice(0, 2).map(([price]) => price),
      [3130, 3260],
    )
    assert.equal(
      curve.some(([price]) => price === 3200),
      false,
    )
  }
})
test('Costello market equilibria distinguish regional scope, price substitution and edible mass', () => {
  const tables = JSON.parse(raw('sea-demand.json').toString()) as {
    number: number
    page: number
    rows: Record<'wild' | 'finfish' | 'bivalves' | 'inland' | 'reported', Record<string, number>>
  }[]
  assert.deepEqual(
    tables.map((t) => [t.number, t.page]),
    [
      [13, 37],
      [14, 38],
      [15, 38],
      [16, 38],
    ],
  )
  for (const { rows } of tables) {
    for (const k of ['base', 'flat', 'growth', 'high']) {
      const marine = rows.wild[k] + rows.finfish[k] + rows.bivalves[k]
      assert.ok(Math.abs(rows.reported[k] - marine - rows.inland[k]) < 0.021)
      if (rows.reported[k] === 158.86) assert.equal(marine.toFixed(2), '80.08')
    }
  }
  assert.deepEqual(
    tables.map((t) => t.rows.finfish.growth),
    [13.98, 0, 16.08, 0],
  )
  assert.deepEqual(
    tables.map((t) => t.rows.bivalves.growth),
    [9.07, 85.48, 54.44, 512.86],
  )
  assert.equal(tables[1].rows.finfish.high, 72.69)
})
