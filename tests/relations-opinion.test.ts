import { test } from 'node:test'
import assert from 'node:assert/strict'
import { GET } from '../src/pages/atlas/relations/opinion.json.ts'
import { GET as old } from '../src/pages/atlas/relations/trust.json.ts'
import {
  figure,
  gapNames,
  gapValue,
  isGap,
  isOpinion,
  opinionKeys,
  opinionScale,
  response,
  waveChoices,
  waves,
  workbook,
  type OpinionBook,
} from '../src/model/relations/opinion.ts'
import { valueKeys } from '../src/model/relations/values.ts'

const book: OpinionBook = await GET().json()
const base: OpinionBook['places'] = await old().json()

test('Gaps are signed percentage-point differences within one wave, with missing comparisons kept blank', () => {
  assert.equal(gapValue({ key: 'voteGap', wave: { votePower: 0, voteOther: 25 } })?.gap, -25)
  assert.equal(gapValue({ key: 'voteGap', wave: { voteOther: 25 } }), undefined)
  assert.equal(gapValue({ key: 'voiceGap', wave: { say: 22, silent: 22 } })?.gap, 0)
  const wave = book.places.FRA[2025]
  assert.equal(response({ wave, key: 'voiceGap' }), 42.3)
  assert.equal(response({ wave, key: 'voteGap' }), 21.9)
  assert.equal(response({ wave, key: 'houseGap' }), 1.52)
  assert.equal(response({ wave, key: 'sexGap' }), -7.92)
  assert.equal(response({ wave, key: 'groupGap' }), undefined)
  assert.equal(response({ wave, key: 'youthGap' }), undefined)
  assert.equal(response({ wave: book.places.FRA[2023], key: 'youthGap' }), -0.67)
  assert.equal(response({ wave: book.places.FRA[2023], key: 'meeting' }), 6.4)
  assert.equal(response({ wave, key: 'meeting' }), undefined)
  assert.equal(wave.petitions, 27.55)
  assert.equal(wave['influence.petitions'], 41.9)
  assert.equal(book.places.NZL[2025].votePower, undefined)
  assert.equal(book.places.IRL[2021].young, undefined)
  assert.equal(book.places.MEX[2021].womenTrust, undefined)
})
test('Coverage is limited to countries with survey sample metadata and the waves each question was fielded in', () => {
  assert.equal(Object.keys(book.places).length, 39)
  assert.equal(book.places.LBN, undefined)
  assert.equal(book.places.DOM, undefined)
  assert.equal(book.samples.FRA[2025].count, 2072)
  assert.equal(book.samples.FRA[2025].field, '10 Sep – 21 Oct 2025')
  assert.equal(book.samples.GBR[2021].field, '11 – 27 Mar 2022')
  assert.equal(book.samples.NOR[2021].field, '6 May 2020 – 16 Aug 2020')
  assert.equal(book.samples.BRA[2025].field, '21 May – 10 Jun 2025')
  assert.equal(book.places.FRA[2021].government, 28.1)
  assert.equal(book.places.FRA[2023].government, 34.3)
  assert.equal(book.places.FRA[2025].government, 22.16)
  assert.equal(book.places.FRA[2025].partiesTrust, 14.7)
  assert.deepEqual(
    waves.map((y) => Object.values(book.samples).reduce((sum, list) => sum + (list[y]?.count ?? 0), 0)),
    [49713, 58230, 77446],
  )
  for (const [code, place] of Object.entries(book.places)) {
    assert.deepEqual(Object.keys(place).sort(), Object.keys(book.samples[code]).sort())
    for (const [y, row] of Object.entries(place)) {
      const year = +y
      assert.ok(Object.values(row).every((v) => v != null && v >= 0 && v <= 100))
      if (row.government != null)
        assert.ok(Math.abs(100 - (row.government + row.neutral! + row.low! + row.unsure!)) < 0.21)
      for (const [key, value] of Object.entries(row)) {
        if (!book.sources[key]?.[year]) assert.equal(base[code][year][key], value)
      }
    }
  }
})
test('All survey maps have numeric scales and source links to the correct report pages', () => {
  assert.equal(new Set(opinionKeys).size, opinionKeys.length)
  assert.equal(valueKeys.some(isOpinion), false)
  assert.equal(isOpinion('constructor'), false)
  for (const key of opinionKeys) {
    const years = waves.filter((y) =>
      Object.values(book.places).some((rows) => response({ wave: rows[y], key }) != null),
    )
    assert.deepEqual(waveChoices(key), years)
    const scale = opinionScale({ book, key })
    assert.notEqual(scale.shade(0), scale.shade(undefined))
    if (isGap(key)) assert.equal(scale.position(0), 0.5)
    for (const year of years) {
      assert.match(workbook({ book, key, year }), /^https:\/\/(stat\.link|sdmx\.oecd\.org)\//)
      assert.match(figure({ book, key, year }), /^https:\/\/www\.oecd\.org\//)
    }
  }
  for (const key of gapNames)
    for (const y of waveChoices(key)) assert.match(figure({ book, key, year: y }), /pdf#page=\d+$/)
  assert.equal(workbook({ book, key: 'voteGap', year: 2025 }), 'https://stat.link/zcp9m0')
  assert.match(figure({ book, key: 'voteGap', year: 2023 }), /#page=53$/)
  assert.match(figure({ book, key: 'houseGap', year: 2025 }), /#page=155$/)
})
