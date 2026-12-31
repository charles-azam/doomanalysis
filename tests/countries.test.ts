import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { economies } from '../src/data/atlas/france-economy.ts'
import { goodsNames } from '../src/data/atlas/goods-names.ts'
import productNames from '../src/data/atlas/product-names.json' with { type: 'json' }
import futures from '../src/data/century/futures.json' with { type: 'json' }
import { ahead, inSentence, lineOf, nationOf, nations } from '../src/data/century/nations.ts'
import levelsFile from '../src/data/century/levels.json' with { type: 'json' }
import openings from '../src/data/century/openings.json' with { type: 'json' }
import { quarrelsOf, risksOf } from '../src/data/century/risks.ts'
import { mapPlaces } from '../src/data/atlas/world-map.ts'
import { aheadTracks, aheadYears } from '../src/model/century/ahead.ts'
import type { Dossier } from '../src/model/century/dossier.ts'
import { century } from '../src/model/century/engine.ts'
import { levelOf, type LevelsFile } from '../src/model/century/levels.ts'
import { loadSetup } from '../src/model/century/load.ts'
import type { Century } from '../src/model/century/setup.ts'
import { anchorOf, headings, subjects } from '../src/model/subjects.ts'

test('A future gets the worst level it reaches, and the levels add up under each assumption', () => {
  const year = ({ at, dead, lost, people = 8e9 }: { at: number; dead: number; lost: number; people?: number }): Century['world'][number] => ({ year: at, killed10: dead, lost: lost, pop: people }) as Century['world'][number]
  const reached = (world: Century['world'], stopped: number | null = null, ending: Century['ending'] = 'muddle'): number[] => { const { dead, lost, both } = levelOf({ run: { world: world, stopped: stopped, ending: ending } }); return [dead, lost, both] }
  assert.deepEqual(reached([year({ at: 2030, dead: 0.001, lost: 0.002 }), year({ at: 2031, dead: 0, lost: 0 })]), [1, 1, 1])
  // The dead and those who lost decent living conditions are never added, and what came back later still counts.
  assert.deepEqual(reached([year({ at: 2030, dead: 0.06, lost: 0.06 }), year({ at: 2060, dead: 0, lost: 0 })]), [2, 2, 2])
  assert.deepEqual(reached([year({ at: 2030, dead: 0.12, lost: 0.06 }), year({ at: 2060, dead: 0, lost: 0.2 })]), [3, 3, 3])
  assert.deepEqual(reached([year({ at: 2030, dead: 0, lost: 0.6 })]), [1, 4, 4])
  // Where more than half die the record stops: level 4, and level 5 if nine in ten are dead or machines have taken over.
  assert.deepEqual(reached([year({ at: 2030, dead: 0, lost: 0 }), year({ at: 2031, dead: 1, lost: 1, people: 3e9 })], 2031, 'war'), [4, 1, 4])
  assert.deepEqual(reached([year({ at: 2030, dead: 0, lost: 0 }), year({ at: 2031, dead: 1, lost: 1, people: 3e8 })], 2031, 'war'), [5, 1, 5])
  assert.deepEqual(reached([year({ at: 2030, dead: 0, lost: 0 }), year({ at: 2031, dead: 1, lost: 1, people: 7e9 })], 2031, 'machines'), [5, 1, 5])

  const file = levelsFile as unknown as LevelsFile
  for (const row of Object.values(file.rows)) {
    for (const counts of [row.levels, row.dead, row.lost, ...row.reached]) assert.equal(counts.reduce((sum, value) => sum + value, 0), file.futures)
    assert.deepEqual(row.reached.at(-1), row.levels)
    assert.equal(Object.values(row.causes).reduce((sum, value) => sum + value, 0), row.levels.slice(2).reduce((sum, value) => sum + value, 0))
    assert.deepEqual(row.quick.levels.map((value, at) => value + row.slow.levels[at]), row.levels)
    // Nobody sees a level left behind.
    row.reached.slice(1).forEach((counts, at) => assert.ok(counts.slice(2).reduce((sum, value) => sum + value, 0) >= row.reached[at].slice(2).reduce((sum, value) => sum + value, 0)))
  }
})

test('Every country has a page: a name, an address, an opening, a past, a range of futures, dangers and divides', () => {
  assert.equal(nations.length, 177)
  assert.equal(new Set(nations.map((nation) => nation.path)).size, 177)
  assert.deepEqual(Object.keys(openings).sort(), nations.map((nation) => nation.iso3).sort())
  assert.equal(nationOf({ iso3: 'TUR' }).path, '/countries/turkey/')
  assert.equal(inSentence({ name: nationOf({ iso3: 'USA' }).name }), 'the United States')
  assert.equal(ahead.futures, futures.futures)
  const firsts = new Map((JSON.parse(readFileSync('src/data/century/starts/2025.json', 'utf8')) as { countries: { iso3: string; first: number | null }[] }).countries.map(({ iso3, first }) => [iso3, first]))
  assert.ok([...firsts.values()].filter((first) => first !== null).length >= 165)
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
    const line = lineOf({ iso3: iso3, track: 'income' }), [year, value] = line.past.at(-2)!
    assert.deepEqual([line.past.at(-1), line.ahead[0][0]], [[2026, line.ahead[0][2]], 2026], 'the futures begin today')
    // 2026 is over: its income is that of 2025 and what the year is known to have done to it. Where nobody has said, it is the middle of the futures.
    const known = firsts.get(iso3)
    assert.ok(year === 2025 && Math.abs(Math.log(line.ahead[0][2] / value) - (known ?? 0)) < (known === null ? 0.06 : 0.005), `${name}: the futures begin where the record stops, ${value} and ${line.ahead[0][2]}`)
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
    run.ids.forEach((iso3, at) => { if (run.stopped !== null || run.series.gdp[75 * run.ids.length + at] < run.series.gdp[run.ids.length + at]) poorer.set(iso3, (poorer.get(iso3) ?? 0) + 1) })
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
  // The list of countries is the map itself: each simulated country opens its page from there.
  assert.deepEqual(mapPlaces.flatMap(({ path }) => (path === undefined ? [] : [path])).sort(), nations.map((nation) => nation.path).sort())
  assert.ok(existsSync('src/pages/countries/[country].astro') && !existsSync('src/pages/countries/index.astro') && existsSync('src/pages/today.astro'))
})
