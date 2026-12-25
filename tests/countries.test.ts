import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { economies } from '../src/data/atlas/france-economy.ts'
import { goodsNames } from '../src/data/atlas/goods-names.ts'
import productNames from '../src/data/atlas/product-names.json' with { type: 'json' }
import futures from '../src/data/century/futures.json' with { type: 'json' }
import { ahead, inSentence, lineOf, nationOf, nations } from '../src/data/century/nations.ts'
import openings from '../src/data/century/openings.json' with { type: 'json' }
import { quarrelsOf, risksOf } from '../src/data/century/risks.ts'
import { lands } from '../src/data/today-map.ts'
import { aheadTracks, aheadYears } from '../src/model/century/ahead.ts'
import { endParts, squaresOf } from '../src/model/century/end-parts.ts'
import type { Dossier } from '../src/model/century/dossier.ts'
import { century } from '../src/model/century/engine.ts'
import { loadSetup } from '../src/model/century/load.ts'
import { anchorOf, headings, subjects } from '../src/model/subjects.ts'

test('The ends of a few futures become parts and squares', () => {
  const parts = endParts({ futures: { futures: 8, ending: ['abundance', 'abundance', 'muddle', 'muddle', 'decline', 'collapse', 'war', 'machines'], dead: [10_000, 10_001, 3, 20_000, 0, 50_000, 500_000, 0] } })
  assert.deepEqual(parts.map((part) => [part.id, part.count]), [['great', 1], ['better', 1], ['after', 2], ['worse', 2], ['ended', 2]])
  assert.deepEqual(squaresOf({ parts: parts, all: 16 }), [2, 2, 4, 4, 4])
  assert.deepEqual(squaresOf({ parts: parts, all: 10 }), [1, 1, 3, 3, 2])
})

test('Every country has a page: a name, an address, an opening, a past, a range of futures, dangers and divides', () => {
  assert.equal(nations.length, 177)
  assert.equal(new Set(nations.map((nation) => nation.path)).size, 177)
  assert.deepEqual(Object.keys(openings).sort(), nations.map((nation) => nation.iso3).sort())
  assert.equal(nationOf({ iso3: 'TUR' }).path, '/countries/turkey/')
  assert.equal(inSentence({ name: nationOf({ iso3: 'USA' }).name }), 'the United States')
  assert.equal(ahead.futures, futures.futures)
  assert.equal(ahead.still.at(-1), futures.living.filter((life) => life > 0).length)
  for (const { iso3, name } of nations) {
    const own = ahead.countries[iso3]
    for (const track of aheadTracks) {
      assert.equal(own[track].length, aheadYears.length)
      for (const [low, middle, high] of own[track]) assert.ok(low <= middle && middle <= high, `${name}, ${track}`)
    }
    for (const share of Object.values(own.dangers)) assert.ok(share >= 0 && share <= 1, name)
    // A civil war is fighting too, and a war with one state is a war with a state.
    assert.ok(own.dangers.civil <= own.dangers.fighting && (own.wars[0]?.[1] ?? 0) <= own.dangers.war, name)
    const line = lineOf({ iso3: iso3, track: 'income' }), [year, value] = line.past.at(-1)!
    assert.ok(year >= 2024 && Math.abs(Math.log(line.ahead[0][2] / value)) < 0.15, `${name}: the futures begin where the record stops, ${value} and ${line.ahead[0][2]}`)
    const dossier = JSON.parse(readFileSync(`src/data/century/countries/${iso3}.json`, 'utf8')) as Dossier, { all, shown } = quarrelsOf({ dossier: dossier, most: 5 })
    assert.equal(all, dossier.divides.length)
    assert.ok(shown.length === Math.min(5, all) && shown.every((quarrel) => quarrel.sides.length > 1), name)
    const risks = risksOf({ dossier: dossier })
    assert.equal(new Set(risks.map((risk) => risk.name)).size, risks.length, name)
    assert.ok(risks.some((risk) => risk.name === 'A civil war') && risks.some((risk) => risk.all), name)
  }
})

test('A new count of a few futures agrees with the published shares', () => {
  const setup = loadSetup({ from: 2025 }), many = 24, poorer = new Map<string, number>()
  for (let seed = 1; seed <= many; seed++) {
    const run = century({ setup: setup, seed: seed, to: 2100, quiet: true })
    if (run.stopped === null) run.ids.forEach((iso3, at) => { if (run.series.gdp[75 * run.ids.length + at] < run.series.gdp[at]) poorer.set(iso3, (poorer.get(iso3) ?? 0) + 1) })
  }
  const far = nations.filter(({ iso3 }) => { const share = ahead.countries[iso3].dangers.poorer; return Math.abs((poorer.get(iso3) ?? 0) / many - share) > 0.03 + 4 * Math.sqrt((share * (1 - share)) / many) })
  assert.deepEqual(far.map((nation) => nation.name), [])
})

test('What each country sells most has a short name', () => {
  const official = productNames as Record<string, string>, accounts = economies(nations.map((nation) => nation.iso3))
  assert.deepEqual(Object.keys(goodsNames).filter((code) => official[code] === undefined), [])
  const bare = nations.flatMap(({ iso3 }) => [...(accounts.get(iso3)?.goods ?? [])].filter((good) => good.sold > 0).sort((a, b) => b.sold - a.sold).slice(0, 5).filter((good) => goodsNames[good.code] === undefined).map((good) => good.code))
  assert.deepEqual(bare, [])
})

test('The page of today leads to every subject once, and its map to the countries', () => {
  assert.equal(headings.length, 7)
  assert.equal(subjects.length, 41)
  assert.equal(new Set(subjects.map((subject) => subject.pages[0].href)).size, subjects.length)
  assert.equal(new Set(headings.map((heading) => anchorOf({ heading: heading }))).size, headings.length)
  const paths = new Set(nations.map((nation) => nation.path)), drawn = lands.flatMap((land) => (land.path === null ? [] : [land.path]))
  assert.ok(drawn.every((path) => paths.has(path)))
  assert.equal(new Set(drawn).size, drawn.length, 'no two lands lead to one country')
  assert.ok(lands.filter((land) => land.years === null).length < 10)
  assert.ok(existsSync('src/pages/countries/[country].astro') && existsSync('src/pages/countries/index.astro') && existsSync('src/pages/today.astro'))
})
