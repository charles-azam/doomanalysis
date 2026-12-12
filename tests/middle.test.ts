import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { test } from 'node:test'
import { middle, profiles, surveyKeys, women } from '../src/atlas/women.ts'

// Independently selected from the 12 December UNICEF CSVs. See research/v1/middle.md.
const reference = {
  cm: { places: 112, age: 'Y20T24', digest: 'eff53aa39acac70d34c16309cdc31ffe9268080d2346b8b29c2293a102bc225d' },
  fgm: { places: 29, age: 'Y15T49', digest: 'b768ad95a96341bf518cf6fe928223ed7c4f1261b1e248ed99ef62cfce26576a' },
  birth: { places: 121, age: 'Y15T49', digest: 'c7bd1afa878a186da3983923f5ff3c9f906b3978176f52c10edc1605c32eeee2' },
}

test('every selected UNICEF survey matches the original country, fieldwork year, source, status, note and five shares', () => {
  assert.equal(middle.retrieved, '2026-12-12')
  assert.equal(women.filter((p) => surveyKeys.some((key) => p.surveys[key])).length, 126)
  for (const key of surveyKeys) {
    const { countries, age, url, code } = middle.series[key]
    assert.equal(age, reference[key].age)
    assert.equal(new URL(url).hostname, 'sdmx.data.unicef.org')
    assert.ok(new URL(url).pathname.endsWith('/.' + code + '.'))
    const ids = Object.keys(countries).sort()
    assert.equal(ids.length, reference[key].places)
    const lines = ids.map((iso) => {
      const { year, source, status, note, values } = countries[iso]
      assert.deepEqual(profiles[iso].surveys[key], countries[iso])
      assert.equal(values.length, 5)
      assert.notEqual(values[2], null)
      assert.ok(values.every((v) => v === null || (v >= 0 && v <= 100)))
      return [iso, year, source.toLowerCase(), status, note, ...values].join('|')
    })
    assert.equal(createHash('sha256').update(lines.join('\n')).digest('hex'), reference[key].digest)
  }
})

test('the middle fifth is observed independently for each outcome, with its own cohort and survey limits', () => {
  const { cm, fgm, birth } = profiles.EGY.surveys
  assert.deepEqual([cm?.year, cm?.source, cm?.status, cm?.values[2]], [2021, 'EFHS 2021', 'Reanalysed', 18.3])
  assert.match(cm?.note ?? '', /North Sinai/)
  assert.deepEqual([fgm?.year, fgm?.source, fgm?.values[2]], [2015, 'HIS 2015', 92.2])
  assert.deepEqual([birth?.year, birth?.values[2]], [2021, 97.7])
  assert.match(profiles.BGD.surveys.cm?.note ?? '', /formal marriages only/)
  assert.match(profiles.SOM.surveys.fgm?.note ?? '', /heard of FGM/)
  assert.match(profiles.PAK.surveys.birth?.note ?? '', /3 years/)
})

test('low reliability and absent groups stay missing while a published zero survives', () => {
  for (const iso of ['TUV', 'NRU']) assert.equal(profiles[iso].surveys.cm, null)
  assert.deepEqual(profiles.MNE.surveys.cm?.values, [18.5, 4.2, 8.4, null, null])
  assert.deepEqual(profiles.URY.surveys.cm?.values, [45.7, 43.4, 10.3, 1.6, null])
  assert.equal(profiles.XKX.surveys.cm?.values[4], 0)
  assert.deepEqual(profiles.FRA.surveys, { cm: null, fgm: null, birth: null })
})

test('duplicate 2024 delivery labels in Malawi and Zambia preserve one unaltered row each', () => {
  assert.deepEqual(profiles.MWI.surveys.birth?.values, [94, 96.7, 96.7, 97.3, 97.9])
  assert.deepEqual(profiles.ZMB.surveys.birth?.values, [88.8, 93, 93.9, 97.6, 98.6])
})

test('only three surveys supply the unweighted middle-fifth sample size', () => {
  const known: Record<string, number> = { COD: 2070, MLI: 1464, TJK: 369 }
  for (const key of surveyKeys) {
    for (const [iso, survey] of Object.entries(middle.series[key].countries)) {
      assert.equal(survey.middleSample, key === 'birth' ? (known[iso] ?? null) : null)
    }
  }
})
