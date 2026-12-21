import { test } from 'node:test'
import assert from 'node:assert/strict'
import { GET } from '../src/pages/atlas/relations/europe.json.ts'
import observations from '../src/data/atlas/observations.json' with { type: 'json' }
import {
  allPeople,
  baseFor,
  byHome,
  cohorts,
  displayPoint,
  europeKeys,
  europeScale,
  flagLabel,
  groupName,
  isEurope,
  silc,
  sourceTable,
  type SilcData,
  type Cohort,
} from '../src/model/relations/europe.ts'
import { indicators } from '../src/model/relations/politics.ts'
import { opinionKeys } from '../src/model/relations/opinion.ts'
import { valueKeys } from '../src/model/relations/values.ts'

const book: SilcData = await GET().json()
test('Eurostat keeps missing values, zeros, flags and separate survey bases', () => {
  assert.equal(displayPoint({ key: 'support' }), '—')
  assert.equal(displayPoint({ key: 'formal', point: [0, ''] }), '0.0%')
  assert.equal(displayPoint({ key: 'socialTrust', point: [4, 'bu'] }), '4.0‡†')
  assert.equal(flagLabel([8, 'p']), 'Provisional')
  assert.equal(flagLabel([7, 'bu']), 'Low reliability · Break in series')
  assert.equal(baseFor('FY16-24'), allPeople)
  assert.equal(baseFor('QU1'), 'households')
  assert.equal(groupName('FY16-24'), 'Women · 16–24')
  assert.equal(groupName('QU5'), 'Highest fifth by income')
  assert.equal(new Set(cohorts).size, 32)
  assert.equal(cohorts.filter(byHome).length, 11)
  assert.equal([...indicators, ...opinionKeys, ...valueKeys, 'constructor'].some(isEurope), false)
  const { formal, socialTrust, support, leftOut, citizenship } = book.metrics
  assert.deepEqual(formal.TUR[2022].FY_GE75, [0, ''])
  assert.deepEqual(socialTrust.FRA[2018].TY_GE16, [5.9, 'bu'])
  assert.deepEqual(socialTrust.FRA[2025]['FY16-24'], [3.6, 'u'])
  assert.deepEqual(socialTrust.FRA[2025].QU1, [3.5, 'u'])
  assert.deepEqual(socialTrust.FRA[2025].QU5, [4.8, 'u'])
  assert.equal(socialTrust.CHE[2025], undefined)
  assert.equal(socialTrust.GBR[2022], undefined)
  assert.deepEqual(socialTrust.LTU[2025].FY_GE75, [3.8, 'p'])
  assert.equal(support.XKX[2018]['MY25-34']?.[0], 62.6)
  assert.deepEqual(support.DEU[2022].households, [79.7, ''])
  assert.deepEqual(support.DEU[2022].TY_GE16, [79.8, ''])
  assert.equal(leftOut.CHE[2022].TY_GE16?.[0], 6.4)
  assert.equal(citizenship.FRA[2022].TY_GE16?.[0], 11.9)
})
test('All 17,628 published estimates match a documented category, source table, wave and common scale', () => {
  const flags: Record<string, number> = {}
  let mismatches = 0,
    count = 0
  for (const key of europeKeys) {
    const scale = europeScale(key)
    assert.notEqual(scale.shade(undefined), scale.shade(0))
    const years = new Set<number>()
    for (const obs of Object.values(book.metrics[key])) {
      for (const [year, wave] of Object.entries(obs)) {
        years.add(+year)
        assert.ok(wave.TY_GE16)
        if (wave.households && wave.households[0] !== wave.TY_GE16[0]) mismatches++
        for (const [group, [v, flag]] of Object.entries(wave)) {
          assert.ok(cohorts.includes(group as Cohort))
          assert.ok(v >= scale.ticks[0].value && v <= scale.ticks.at(-1)!.value)
          assert.ok(scale.position(v) >= 0 && scale.position(v) <= 1)
          flags[flag] = (flags[flag] ?? 0) + 1
          count++
        }
      }
    }
    assert.deepEqual([...years].sort(), silc[key].years)
    assert.ok(sourceTable({ group: 'TY_GE16', key }).includes('/ilc_' + silc[key].tables[0] + '/'))
    assert.ok(sourceTable({ group: 'NDCH', key }).includes('/ilc_' + silc[key].tables[1] + '/'))
    for (const tick of scale.ticks) assert.equal(tick.at, scale.position(tick.value))
  }
  assert.equal(count, 17628)
  assert.equal(mismatches, 79)
  assert.deepEqual(flags, { '': 14856, u: 1315, b: 1126, bu: 267, p: 64 })
  assert.deepEqual(
    europeScale('support').ticks.map((t) => t.label),
    ['60%', '70%', '80%', '90%', '100%'],
  )
})
test('Regional land includes one selectable feature per reporting place, including the small islands and Kosovo', () => {
  assert.equal(Object.keys(book.codes).length, 37)
  assert.equal(book.codes.XKX, 'XK')
  assert.equal(book.codes.GRC, 'EL')
  assert.equal(book.codes.GBR, 'UK')
  assert.equal(book.codes.LBN, undefined)
  for (const id of Object.keys(book.codes)) {
    const c = observations.rows.find((c) => c.id === id)
    assert.ok(c)
    const features = book.shapes.filter((f) => f.numeric === c.numeric)
    assert.equal(features.length, 1, id)
    const [
      {
        d,
        center: [x, y],
        area,
      },
    ] = features
    assert.match(d, /^M/)
    assert.doesNotMatch(d, /NaN|Infinity/)
    assert.ok(x > 0 && x < 640 && y > 0 && y < 490 && area > 0)
  }
  assert.ok(book.shapes.some((f) => f.name === 'N. Cyprus' && f.numeric !== '196'))
})
