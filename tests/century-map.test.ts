import assert from 'node:assert/strict'
import { test } from 'node:test'
import { century } from '../src/model/century/engine.ts'
import { grades, gradeOf } from '../src/model/century/grades.ts'
import { loadSetup } from '../src/model/century/load.ts'
import { scoreOf } from '../src/model/century/score.ts'

/** The checks of research/century/life-score.md, written before the formula, on the map a reader sees first. */
test('the map of today shows where life is good and where it is not', () => {
  assert.equal(scoreOf({ parts: [0.8, 0.8, 0.8] }).toFixed(6), '0.800000')
  assert.ok(scoreOf({ parts: [1, 1, 1, 0] }) < 0.57, 'one terrible part weighs on the whole')
  assert.equal(scoreOf({ parts: [0.5, null, 0.5] }).toFixed(6), '0.500000', 'a part that nobody measured is left out')

  const setup = loadSetup({ from: 2025 }), run = century({ setup: setup, seed: 1, to: 2026, quiet: true }), rights = setup.rights!
  const at = (iso3: string): number => run.ids.indexOf(iso3), score = (iso3: string): number => run.series.score[at(iso3)]
  const place = (iso3: string): number => grades.length - 1 - gradeOf({ share: score(iso3) })
  const parts = (iso3: string): number[] => { const s = run.series, i = at(iso3); return [s.health[i], ...(rights.unasked.includes(iso3) ? [] : [s.safety[i]]), s.comfort[i], s.surroundings[i], s.law[i], s.liberty[i]] }
  const named = (test: (iso3: string) => boolean): string[] => run.ids.filter(test)
  assert.equal(Object.keys(rights.places).length, run.ids.length)

  // 1. Nobody lives well without rights.
  assert.deepEqual(named((iso3) => (rights.places[iso3].law + 2 * rights.places[iso3].liberty) / 3 < 0.3 && score(iso3) >= 0.5), [])
  // 2. "Great" needs every part. 3. "Good" has no hole: three countries fail this one, and the guide says so.
  assert.deepEqual(named((iso3) => score(iso3) >= 0.8 && Math.min(...parts(iso3)) < 0.5), [])
  assert.deepEqual(named((iso3) => score(iso3) >= 0.65 && Math.min(...parts(iso3)) < 0.3).sort(), ['CHL', 'MUS', 'XKX'])
  // 4. Order.
  assert.ok(place('ESP') - place('MAR') >= 2, 'Spain stands two grades above Morocco')
  assert.ok(score('MAR') > score('DZA') && score('DZA') > score('LBY'), 'Morocco, Algeria, Libya')
  for (const low of ['PRK', 'AFG']) for (const high of ['MEX', 'IND']) assert.ok(score(high) > score(low), `${high} above ${low}`)
  assert.equal(grades[gradeOf({ share: score('LBY') })].name, 'Harsh')
  // 7. War. Added after a first look at the map.
  for (const iso3 of ['SYR', 'YEM', 'SDN', 'SOM', 'MMR', 'COD']) assert.ok(score(iso3) < score('IND'), `${iso3} below India`)
  assert.ok(score('UKR') < score('MDA') - 0.15, 'the war weighs on Ukraine')
  assert.deepEqual(rights.before, ['MMR', 'PSE'], 'surveys older than the war of today')
  // 6. It is not only money.
  const rank = (values: number[]): number[] => { const order = values.map((_, i) => i).sort((a, b) => values[a] - values[b]), out: number[] = []; order.forEach((i, r) => { out[i] = r }); return out }
  const a = rank(run.ids.map(score)), b = rank(run.ids.map((iso3) => run.series.gdp[at(iso3)])), n = a.length, middle = (n - 1) / 2
  const top = a.reduce((sum, x, i) => sum + (x - middle) * (b[i] - middle), 0), under = a.reduce((sum, x) => sum + (x - middle) ** 2, 0)
  assert.ok(top / under < 0.9, `rank correlation with income ${(top / under).toFixed(2)}`)
})
