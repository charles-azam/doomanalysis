import test from 'node:test'
import assert from 'node:assert/strict'
import { book } from '../src/data/atlas/society/books.ts'
import {
  birthSettings,
  fertilityText,
  nationalWork,
  nordicSources,
  workReading,
  type BirthBook,
  type WorkBook,
} from '../src/model/society/nordic.ts'
import { GET as Denmark } from '../src/pages/atlas/society/nordic-dk.json.ts'
import { GET as Sweden } from '../src/pages/atlas/society/nordic-se.json.ts'
import { GET as Fertility } from '../src/pages/atlas/society/nordic-births.json.ts'

test('Danish register rates use counts and Swedish rates preserve rounded source shares', () => {
  assert.deepEqual(workReading([300, 200]), { total: 300, positive: 200, rate: 20000 / 300 })
  assert.deepEqual(workReading([300, 200, 66.7]), { total: 300, positive: 200, rate: 66.7 })
  assert.equal(workReading([99, 40]), undefined)
  assert.equal(workReading(null), undefined)
  assert.equal(workReading([100, 0])?.rate, 0)
  assert.equal(workReading([100, 104]), undefined)
})

const DK = book<WorkBook>({ name: 'nordic-dk' })
const SE = book<WorkBook>({ name: 'nordic-se' })
const DKBirths = book<BirthBook>({ name: 'nordic-births' })
const dk = (q = '') => nationalWork({ id: 'DNK', book: DK, query: new URLSearchParams(q) })
const se = (q = '') => nationalWork({ id: 'SWE', book: SE, query: new URLSearchParams(q) })

test('Denmark RAS208 totals match the disjoint origin categories at both age ranges', async () => {
  const { years, rows, labels } = (await Denmark().json()) as WorkBook
  assert.equal(Object.keys(labels!).length, 41)
  assert.equal(Object.keys(rows).length, 1350)
  assert.equal(Object.values(rows).flat().filter(Boolean).length, 22799)
  assert.equal(years[0], 2008)
  assert.equal(years.at(-1), 2025)
  for (const age of [16, 25])
    for (const sex of ['T', 'F', 'M'])
      for (const i of years.keys()) {
        const get = (group: string, j: number) => rows[[group, age, sex, 0].join('.')][i]![j]!
        for (const column of [0, 1]) {
          assert.equal(
            get('all', column),
            get('danish', column) + get('immigrants', column) + get('descendants', column),
          )
          assert.equal(get('immigrants', column), get('immWest', column) + get('immOther', column))
          assert.equal(get('descendants', column), get('descWest', column) + get('descOther', column))
        }
      }
  assert.deepEqual(rows['all.16.T.0'].at(-1), [3754303, 2913079])
  assert.deepEqual(rows['BGD.16.T.0'].at(-1), [6927, 5233])
})

test('Permit durations describe immigrants. An unavailable category never becomes a zero', () => {
  const sy = dk('partner=SYR')
  assert.equal(sy.active, 'SYR')
  assert.equal(sy.row('SYR').total, 21965)
  assert.equal(sy.row('SYR').positive, 12956)
  assert.equal(sy.url('SYR'), nordicSources.employment)
  const filtered = dk('dkOrigin=danish&dkYears=1')
  assert.equal(filtered.active, 'immigrants')
  assert.equal(filtered.origins.length, 44)
  assert.equal(filtered.duration, 1)
  assert.equal(filtered.url('SYR'), nordicSources.permits)
  assert.equal(filtered.row('SYR').total, 1458)
  assert.equal(filtered.row('SYR').rate, 55500 / 1458)
  assert.equal(filtered.row('danish').rate, undefined)
  let reconciled = 0
  for (const [key, annual] of Object.entries(DK.rows)) {
    if (!key.endsWith('.0')) continue
    const bins = [1, 2, 3, 4].map((i) => DK.rows[key.slice(0, -1) + i])
    if (!bins[0]) continue
    for (const [i, total] of annual.entries()) {
      if (!total || bins.some((series) => series[i] == null)) continue
      for (const col of [0, 1])
        assert.equal(
          total[col],
          bins.reduce((n, series) => n + series[i]![col]!, 0),
        )
      reconciled++
    }
  }
  assert.ok(reconciled > 2000)
})

test('Swedish published shares use annual income against three income base amounts', async () => {
  const { years, rows, thresholds } = (await Sweden().json()) as WorkBook
  assert.equal(years.length, 12)
  assert.equal(years[0], 2013)
  assert.equal(years.at(-1), 2024)
  assert.equal(thresholds?.[0], 3 * 56600)
  assert.equal(thresholds?.at(-1), 3 * 76200)
  assert.equal(Object.keys(rows).length, 1326)
  assert.equal(Object.values(rows).flat().filter(Boolean).length, 12939)
  for (const series of Object.values(rows)) {
    assert.equal(series.length, years.length)
    for (const item of series)
      if (item) {
        const [n, k, rate] = item
        assert.ok(n >= 100 && k >= 0 && k <= n)
        assert.ok(Math.abs((k * 100) / n - rate!) < 0.050001)
      }
  }
  assert.deepEqual(rows['samt.Tot.T.0'].at(-1), [5871132, 4370692, 74.4])
  assert.deepEqual(rows['in.Tot.T.0'].at(-1), [4338714, 3410805, 78.6])
  assert.deepEqual(rows['ut.Tot.T.0'].at(-1), [1532419, 959890, 62.6])
})

test('The Swedish grounds and education breakdowns always keep their own origin coverage', () => {
  const broad = se()
  assert.equal(broad.active, 'ut')
  assert.equal(broad.origins.length, 14)
  assert.equal(broad.baseline, 'in')
  assert.equal(broad.url('in'), nordicSources.education)
  const narrow = se('seRegion=as&seSubset=Fl&seYears=1&residentSex=F')
  assert.equal(narrow.row('as').rate, 7.6)
  assert.equal(narrow.row('as').total, 5148)
  assert.equal(narrow.row('as').positive, 393)
  assert.equal(narrow.url('as'), nordicSources.income)
  assert.equal(narrow.row('in').total, undefined)
  assert.equal(narrow.baseline, 'ut')
  const school = se('seRegion=utee&seSubset=education3&seYears=2&residentSex=M')
  assert.equal(school.duration, 0)
  assert.equal(school.origins.length, 5)
  assert.equal(school.row('utee').rate, 72.4)
  assert.equal(school.url('utee'), nordicSources.education)
  assert.equal(school.row('as').rate, undefined)
  assert.equal(se('seDate=2025&seSubset=constructor&seRegion=toString').active, 'ut')
})

test('Danish period rates retain publication units, annual births and the 2025 age table are separate observations', async () => {
  const { years, rates, reports, births, birthYears } = (await Fertility().json()) as BirthBook
  assert.equal(years[0], 1986)
  assert.equal(years.length, 40)
  assert.equal(birthYears[0], 2007)
  assert.equal(birthYears.at(-1), 2025)
  assert.deepEqual(rates.descOther.slice(0, 7), Array(7).fill(null))
  assert.equal(fertilityText(null), '—')
  assert.equal(fertilityText(rates.immOther[9]), '3.185')
  assert.equal(fertilityText(rates.immOther.at(-1)), '1.381')
  assert.equal(fertilityText(rates.all.at(-1)), '1.506')
  assert.equal(fertilityText(rates.danish.at(-1)), '1.570')
  for (const i of birthYears.keys()) {
    assert.equal(births.all[i], births.descendants[i] + births.immigrants[i] + births.danish[i] + births.unknown[i])
  }
  assert.equal(Object.keys(reports).length, 19)
  for (const [k, item] of Object.entries(reports)) {
    assert.equal(item.ages.length, 7)
    if (k in births) assert.equal(item.births, births[k].at(-1))
  }
  assert.equal(reports.POL.ages[1], 16.7)
  assert.deepEqual(reports.SYR.ages, [1.6, 94.2, 144.3, 106.2, 56, 19.4, 2])
  assert.equal(reports.LBN.births, 483)
  assert.equal(reports.LBN.ages[6], null)
  assert.equal(reports.all.births, 59443)
  assert.equal(reports.AFG.rate, 2176)
})

test('The birth comparison restores the supported series and dates only', () => {
  const select = (q: string) => birthSettings({ book: DKBirths, query: new URLSearchParams(q) })
  const rates = select('partner=PAK&dkRateYear=1995')
  assert.equal(rates.active, 'all')
  assert.equal(rates.report, 'PAK')
  assert.equal(rates.year, 1995)
  const births = select('partner=PAK&dkFamily=births&dkBirthYear=1995')
  assert.equal(births.active, 'PAK')
  assert.equal(births.year, 2025)
  assert.equal(births.groups.PAK.at(-1), 235)
  assert.equal(select('partner=DNK&dkFamily=births&dkBirthGroup=__proto__').active, 'immigrants')
})
