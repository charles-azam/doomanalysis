import { test } from 'node:test'
import assert from 'node:assert/strict'
import { gunzipSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import {
  airLayer,
  airURL,
  airBytes,
  airFormat,
  airValue,
  measures,
  firstYear,
  monthlyCount,
  fromAirQuery,
  humidPoint,
  humidCSV,
  qualityLabel,
  isExtreme,
  type AirMeasure,
  type AirView,
} from '../src/model/earth/humidity.ts'
import { combine } from '../src/components/earth/useGrid.ts'
import { missing, reading, type Coordinate } from '../src/model/earth/field.ts'
const point: Coordinate = [77.2, 28.6]
const file = (view: AirView) => new Uint8Array(gunzipSync(readFileSync('public' + airLayer(view).url))).buffer
const delhi: AirView = { measure: 'wet29', year: 2024, month: 7 }

test('humidity links keep the annual selection when available and bound all slice offsets', () => {
  assert.deepEqual(fromAirQuery(new URLSearchParams('air=invalid&year=1750&month=-1')), {
    measure: 'rh',
    year: 2024,
    month: 7,
  })
  assert.deepEqual(fromAirQuery(new URLSearchParams('air=tw&year=1991&month=12')), {
    measure: 'tw',
    year: 1991,
    month: 12,
  })
  assert.deepEqual(fromAirQuery(new URLSearchParams('air=wet29&year=2025&airYear=2024&month=7')), delhi)
  const layer = airLayer(delhi)
  const raw = new ArrayBuffer(airBytes)
  assert.equal(combine({ layer, main: new ArrayBuffer(72 * 72) }), undefined)
  assert.equal(
    combine({ layer: { ...layer, frames: { count: layer.frames!.count, index: -1 } }, main: raw }),
    undefined,
  )
  assert.equal(airFormat(airValue(60001)), '<0.005')
  assert.equal(airFormat(airValue(10000)), '0')
  assert.deepEqual([0, 1, 4, 5, 6, 7, 9, 10, 20].map(qualityLabel), [
    'Excellent',
    'Good',
    'Good',
    'Moderate',
    'Moderate',
    'Poor',
    'Poor',
    'Very poor',
    'Very poor',
  ])
})
test('every humidity grid reconciles to the source monthly records and its quality cut', () => {
  const summary = JSON.parse(readFileSync('public/atlas/earth/humidity/index.json', 'utf8'))
  const len = 72 * 36 * monthlyCount
  let previous: Uint16Array | undefined
  for (const measure of measures) {
    const view = { ...delhi, measure },
      layer = airLayer(view)
    assert.equal(airURL(measure), summary[measure].url)
    assert.deepEqual(layer.stops, airLayer({ ...view, year: firstYear }).stops)
    assert.equal(layer.width, 72)
    const buffer = file(view)
    assert.equal(buffer.byteLength, airBytes)
    const data = new Uint16Array(buffer)
    let received = 0,
      published = 0,
      negative = 0,
      broken = 0
    for (let i = 0; i < len; i++) {
      const actual = data[i],
        stations = data[len + i],
        score = data[len * 2 + i]
      if (stations !== missing) received++
      if (actual !== missing) published++
      if (actual < 10000) negative++
      if ((stations === missing) !== (score === missing) || stations === 0) broken++
      if ((actual !== missing) !== (stations !== missing && (!isExtreme(measure) || score < 7))) broken++
      if (measure.startsWith('wet') && previous && previous[i] < actual) broken++
    }
    assert.equal(broken, 0)
    assert.equal(received, summary[measure].received)
    assert.equal(published, summary[measure].published)
    if (layer.unit === '%') assert.equal(negative, 0)
    if (measure.startsWith('wet')) previous = data
  }
})
test('Delhi · July 2024 station observations, uncertainty, selected map frame and CSV agree', () => {
  const values: [AirMeasure, number, number, number, number][] = [
    ['wet29', 60.48, 11.91, 4, 0],
    ['rh', 79.68, 74.55, 6, 3.18],
    ['hot', 47.58, 50.61, 4, 0],
    ['tw', 27.76, 26.24, 5, 0.29],
    ['peak', 30.68, 29.61, 4, 0],
  ]
  for (const [measure, value, reference, stations, flag] of values) {
    const view = { ...delhi, measure },
      layer = airLayer(view),
      buffer = file(view)
    const at = humidPoint({ view, point, buffer })!
    assert.deepEqual(at.cell.center, [77.5, 27.5])
    assert.equal(at.current.value, value)
    assert.equal(at.current.reference, reference)
    assert.equal(at.current.stations, stations)
    assert.equal(at.current.score ?? at.current.uncertainty, flag)
    assert.equal(at.series[51], value)
    assert.deepEqual(at.current, at.seasonal[6])
    assert.equal(reading({ point, layer, data: combine({ layer, main: buffer }) }), value)
    const rows = humidCSV({ view, point, buffer })!.trim().split('\n')
    assert.equal(rows.length, 625)
    assert.equal(rows[619].split(',').length, 12)
    assert.deepEqual(rows[619].split(',').slice(6, 9), [value, reference, stations].map(String))
  }
})
test('poor-quality observations retain their flag and count, and uncovered oceans remain empty', () => {
  const view: AirView = { year: 2019, month: 10, measure: 'wet29' }
  const buffer = file(view),
    layer = airLayer(view)
  const north: Coordinate = [7.5, 27.5]
  const at = humidPoint({ view, point: north, buffer })!
  assert.equal(at.current.value, undefined)
  assert.equal(at.current.score, 7)
  assert.equal(at.current.stations, 1)
  assert.equal(reading({ point: north, layer, data: combine({ layer, main: buffer }) }), undefined)
  const sea = humidPoint({ view, point: [-143, 5], buffer })!
  assert.equal(sea.current.value, undefined)
  assert.equal(sea.current.score, undefined)
  assert.equal(sea.current.stations, undefined)
  assert.equal(humidPoint({ view, point, buffer: new ArrayBuffer(2) }), undefined)
  assert.equal(at.sample({ year: 1972, month: 10 }), undefined)
  assert.equal(at.sample({ year: 1975, month: 14 }), undefined)
})
