import assert from 'node:assert/strict'
import test from 'node:test'
import { book, profiles } from '../src/data/atlas/society/books.ts'
import {
  difference,
  groups,
  measure,
  reliability,
  resultLink,
  resultText,
  settings,
  surveyCell,
  type OutcomeBook,
  type Result,
  type Survey,
} from '../src/model/society/outcomes.ts'
import { GET } from '../src/pages/atlas/society/outcomes.json.ts'

test('rates are published values, calculated shares require complete, reliable levels', () => {
  const row: Result = { p: [1500, 'u'], w: [1500, 'u'], rate: [[95.4, 'u']], edu: [[500], [200], [700]] }
  const rate = measure({ row, group: 'outside', field: 'rate' })
  assert.equal(rate?.value, 95.4)
  assert.equal(reliability(rate), undefined)
  assert.equal(difference({ left: rate, right: rate }), undefined)
  const a = measure({ row, group: 'two', field: 'tertiary' })
  assert.equal(a?.value, 50)
  assert.equal(a?.formula, '700 ÷ 1,400')
  row.edu[0] = [500, 'u']
  assert.equal(measure({ row, group: 'two', field: 'tertiary' }), undefined)
  row.edu[0] = null
  assert.equal(measure({ row, group: 'one', field: 'tertiary' }), undefined)
  assert.equal(resultText({ value: 0, percent: true }), '0%')
})

test('survey ratios use each survey column’s own denominator, including nonresponses', () => {
  const survey: Survey = { before: [[1000], [130], [20, 'u'], null], interview: [[900], [180], [20], null] }
  assert.equal(surveyCell({ survey, column: 'before', row: 1, count: false })?.value, 13)
  assert.equal(surveyCell({ survey, column: 'interview', row: 1, count: false })?.value, 20)
  assert.equal(surveyCell({ survey, column: 'before', row: 2, count: true })?.value, 20)
  assert.equal(surveyCell({ survey, column: 'before', row: 2, count: false }), undefined)
  assert.equal(surveyCell({ survey, column: 'before', row: 3, count: false }), undefined)
})

const release = book<OutcomeBook>({ name: 'outcomes' })

test('8 groups × 3 sex series × 5 years for the 35 reporting countries and EU27, with rounding checks', async () => {
  const { places, years } = (await GET().json()) as OutcomeBook
  const codes = new Set(profiles().map((p) => p.params.id))
  assert.deepEqual(years, [2021, 2022, 2023, 2024, 2025])
  assert.equal(Object.keys(places).length, 36)
  let tested = 0
  for (const [id, place] of Object.entries(places)) {
    assert.ok(codes.has(id) || id === 'EU27')
    for (const [sex, series] of Object.entries(place)) {
      assert.match(sex, /^[TMF]$/)
      assert.deepEqual(Object.keys(series), groups)
      for (const group of groups) {
        assert.equal(series[group].length, 5)
        for (const row of series[group]) {
          if (!row) continue
          for (const cell of [row.p, row.w, ...row.rate, ...row.edu])
            if (cell) {
              assert.ok(cell[0] >= 0)
              assert.match(cell[1] ?? '', /^[bud]*$/)
            }
          const n = row.p?.[0],
            w = row.w?.[0],
            r = row.rate[0]?.[0]
          if (n == null || w == null || r == null) continue
          assert.ok(n > 0 && n >= w && r <= 100)
          assert.ok((w - 50) * 100 <= (r + 0.05) * (n + 50))
          assert.ok((w + 50) * 100 >= (r - 0.05) * (n - 50))
          tested++
        }
      }
    }
  }
  assert.equal(tested, 4089)
})

test('France birthplace, foreign-born regions and parents use their own survey rows and weights', () => {
  const fr = release.places.FRA.T
  const row = fr.outside.at(-1)
  assert.deepEqual(row?.p, [3377100, 'd'])
  assert.deepEqual(row?.w, [2243600, 'd'])
  assert.equal(measure({ row, group: 'outside', field: 'rate', level: 3 })?.value, 76)
  assert.equal(measure({ row, group: 'outside', field: 'tertiary' })?.value, 42.3)
  assert.equal(fr.eu.at(-1)?.rate[0]?.[0], 81.7)
  assert.equal(fr.abroad.at(-1)?.rate[0]?.[0], 68.8)
  assert.equal(fr.local.at(-1)?.rate[0]?.[0], 85.7)
  assert.equal(fr.one.at(-1)?.rate[0]?.[0], 83.6)
  assert.equal(fr.two.at(-1)?.rate[0]?.[0], 76.1)
  const higher = measure({ row: fr.two.at(-1), group: 'two', field: 'tertiary' })
  assert.equal(higher?.formula, '703,600 ÷ 1,564,900')
  assert.ok(higher)
  assert.match(resultLink({ book: release, table: higher.table }), /lfsa_pganedm/)
  const left = measure({ row: fr.two.at(-1), group: 'two', field: 'rate' })
  const right = measure({ row: fr.neither.at(-1), group: 'neither', field: 'rate' })
  assert.equal(difference({ left, right }), -10.9)
})

test('the 2021 module keeps weighted survey coverage and the 2021, 2023 and 2025 migration-reason estimates separate', () => {
  const countries = Object.entries(release.survey).filter(([id]) => id !== 'EU27')
  assert.equal(countries.filter(([, p]) => p.T.abroad?.interview).length, 28)
  assert.equal(countries.filter(([, p]) => p.T.abroad?.['2025']).length, 35)
  assert.equal(release.survey.MLT.T.abroad?.interview, undefined)
  assert.equal(release.survey.DEU.T.abroad?.interview?.[7]?.[0], 3276900)
  assert.equal(release.survey.SWE.T.abroad?.interview?.[0]?.[0], 735800)
  assert.equal(release.places.SWE.T.abroad[0]?.p?.[0], 1115900)
  const survey = release.survey.FRA.T.abroad
  assert.equal(surveyCell({ survey, column: 'before', row: 2, count: true })?.value, 926100)
  assert.equal(surveyCell({ survey, column: 'interview', row: 2, count: true })?.value, 1982500)
  assert.equal(surveyCell({ survey, column: '2025', row: 1, count: false })?.formula, '2,024,500 ÷ 3,889,100')
  assert.equal(surveyCell({ survey, column: '2025', row: 1, count: false })?.table, 'BirthReason')
})

test('birthplace splits and parents select comparable series without changing the resident year', () => {
  const view = (q: string) => settings({ book: release, query: new URLSearchParams(q) })
  const selected = view('workSex=F&born=two&workYear=2023&workLevel=3&surveyOrigin=eu&surveyUnit=count')
  assert.equal(selected.sex, 'F')
  assert.equal(selected.reference, 'neither')
  assert.equal(selected.origin, 'eu')
  assert.equal(selected.level, 3)
  assert.equal(selected.index, 2)
  assert.equal(selected.count, true)
  assert.equal(view('born=outside').origin, 'outside')
  assert.equal(view('workLevel=99&workSex=Q').level, 0)
  assert.equal(view('workYear=2090').year, 2025)
  assert.equal(view('born=local').reference, 'abroad')
})
