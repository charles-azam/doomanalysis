import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import {
  cellAt,
  reading,
  globalView,
  magnify,
  positionInUrl,
  pointFor,
  palette,
  populationLayer,
  type Coordinate,
} from '../src/model/earth/field.ts'
import { mapToPixel, pixelToMap } from '../src/model/earth/projection.ts'
import {
  weatherLayer,
  weatherPoint,
  climateTile,
  tileBytes,
  annualChange,
  type Nations,
} from '../src/model/earth/weather.ts'
import { changePlace, chapterPath, placeInUrl, chapters, published } from '../src/model/atlas-sections.ts'

const raw = (url: string) => new Uint8Array(gunzipSync(readFileSync('public' + url))).buffer
const source = JSON.parse(readFileSync('public/atlas/earth/countries.json', 'utf8')) as Nations

test('geography preserves sign, order, hemisphere and location during zoom', () => {
  for (const p of [
    [-179, -72],
    [31.22, 30.05],
    [2.35, 48.86],
    [35.55, 33.85],
    [0, 0],
    [138, 55],
  ] as Coordinate[]) {
    const pos = mapToPixel({ point: p, view: globalView })
    const view = magnify({ view: globalView, pivot: pos, ratio: 4 })
    const at = mapToPixel({ point: p, view })
    assert.deepEqual(pixelToMap({ pixel: at, view }), p)
    assert.ok(Math.hypot(at[0] - pos[0], at[1] - pos[1]) < 0.001)
  }
  assert.equal(pixelToMap({ pixel: [0, 0], view: globalView }), undefined)
  assert.deepEqual(cellAt({ point: [31.22, 30.05], width: 720 }).center, [31.25, 30.25])
  assert.equal(cellAt({ point: [-180, 90], width: 720 }).index, 0)
  assert.equal(cellAt({ point: [180, -90], width: 720 }).index, 360 * 720 - 1)
})
test('gridded layers preserve no-data, numeric zero and logarithmic population encoding', () => {
  const layer = { ...populationLayer, width: 2 }
  const data = new Uint16Array([0, 65535])
  assert.equal(reading({ layer, point: [0, 0], data }), undefined)
  assert.equal(reading({ layer, point: [-75, 0], data }), 0)
  data[0] = Math.round(3000 * Math.log1p(123.4))
  assert.ok(Math.abs(reading({ layer, point: [-75, 0], data })! - 123.4) < 0.03)
  assert.ok(palette(layer).length === 65536 * 3)
})
test('country and coordinate links restore locations, and changing country clears stale pairs', () => {
  const countries = Object.keys(source).map((id) => ({ id, numeric: '', name: source[id].file }))
  const original = new URL(
    'https://doomanalysis.com/planet/?country=LBN&partner=EGY&layer=pre&lon=35.55&lat=33.85#test',
  )
  assert.deepEqual(positionInUrl(original), [35.55, 33.85])
  assert.equal(placeInUrl({ url: original, countries, key: 'climate' }), 'LBN')
  const url = changePlace({ url: original, id: 'EGY' })
  assert.deepEqual(pointFor({ countries, id: 'EGY', url }), [31.22, 30.05])
  assert.equal(url.search, '?country=EGY&layer=pre')
  assert.equal(url.hash, '')
  assert.equal(positionInUrl(new URL('https://example.test/?lon=&lat=-1')), undefined)
  assert.equal(positionInUrl(new URL('https://example.test/?lon=33&lat=91')), undefined)
  for (const key of published) {
    assert.ok(chapterPath({ key, id: 'LBN' }).startsWith('/' + chapters[key][0] + '/'))
  }
})
test('weather files cover every tile and have the expected binary layout', () => {
  const folder = '/atlas/earth/points/'
  const names = readdirSync('public' + folder)
  assert.equal(names.length, 72)
  for (const file of names) assert.equal(raw(folder + file).byteLength, tileBytes, file)
  for (const file of readdirSync('public/atlas/earth/weather/'))
    assert.equal(raw('/atlas/earth/weather/' + file).byteLength, 720 * 360 * 2, file)
  assert.equal(raw('/atlas/earth/light.bin').byteLength, 2160 * 1080)
  assert.equal(raw('/atlas/earth/elevation.bin').byteLength, 4320 * 2160 * 2)
})
test('national series are complete and geographically distinct from local climate estimates', () => {
  assert.equal(Object.keys(source).length, 204)
  for (const row of Object.values(source))
    for (const key of ['pre', 'tmp'] as const) {
      assert.equal(row[key].length, 125)
      assert.ok(row[key].every((n) => Number.isFinite(n)))
    }
  assert.equal(source.EGY.pre.at(-1), 19.3)
  assert.equal(source.FRA.tmp.at(-1), 12.7)
  assert.ok(Math.abs(annualChange(source.FRA.tmp)! - 1.1133333) < 0.00001)
  assert.equal(
    annualChange([...source.FRA.tmp.slice(0, 120), null, ...source.FRA.tmp.slice(121)]),
    annualChange(source.FRA.tmp),
  )
  const missing = source.FRA.pre.slice() as (number | null)[]
  missing[100] = null
  assert.equal(annualChange(missing), undefined)
  const tile = climateTile([31.22, 30.05])
  const p = weatherPoint({ index: tile.index, data: raw(tile.url) })
  assert.equal(p.history('pre').at(-1), 8)
  assert.equal(p.monthly('tmp', '91')[0], 14.1)
  assert.equal(p.history('tmp').at(-1), 23.2)
})
test('derived changes match raw fields and exclude insufficient station coverage', () => {
  for (const key of ['pre', 'tmp'] as const)
    for (const which of ['91', '25'] as const) {
      const before = which === '91' ? '61' : '91'
      const layer = weatherLayer({ key, era: which === '91' ? 'd91' : 'd25' })
      const values = (suffix: string) => new Uint16Array(raw('/atlas/earth/weather/' + key + '-' + suffix + '.bin'))
      const a = values(before),
        b = values(which),
        validA = values('n' + before),
        validB = values('n' + which)
      const data = new Uint16Array(raw(layer.url))
      let count = 0
      for (let i = 0; i < data.length; i++) {
        const valid = a[i] !== 65535 && b[i] !== 65535 && validA[i] >= 288 && validB[i] >= (which === '91' ? 288 : 10)
        if (valid) count++
        assert.equal(data[i], valid ? b[i] - a[i] + 32768 : 65535)
      }
      assert.equal(count, key === 'pre' ? (which === '91' ? 56003 : 46222) : which === '91' ? 66988 : 64547)
    }
})

test('changing the home country holds a counterpart fixed or reverses the pair', () => {
  const url = new URL(
    'https://doomanalysis.com/societies/migration/?country=LBN&partner=SYR&asylumYear=2026&asylumUnit=country#refugees',
  )
  assert.equal(changePlace({ url, id: 'JOR' }).searchParams.get('partner'), 'SYR')
  assert.equal(changePlace({ url, id: 'SYR' }).searchParams.get('partner'), 'LBN')
  assert.equal(changePlace({ url, id: 'JOR' }).hash, '#refugees')
  const compare = new URL('https://doomanalysis.com/societies/politics/?country=LBN&peer=CHE&year=2020')
  assert.equal(changePlace({ url: compare, id: 'CHE' }).searchParams.get('peer'), 'LBN')
})
