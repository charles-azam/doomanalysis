import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { typedNumber } from '../scripts/century/typed.ts'
import { century } from '../src/model/century/engine.ts'
import { loadSetup } from '../src/model/century/load.ts'
import type { Famines } from '../src/model/century/replay.ts'

const record = JSON.parse(readFileSync('src/data/century/famines.json', 'utf8')) as Famines

test('Famines come as often as on record, where there is war and poverty, and a war between great powers kills as it did', () => {
  const before = loadSetup({ from: 2000 })
  // From 2000 the runs expect about as many famines as came, and put them in poor countries at war.
  const past = Array.from({ length: 20 }, (_, seed) => century({ setup: before, seed: seed, to: record.last, quiet: true })), came = record.began.filter(([, first]) => first > 2000).length
  const famines = past.flatMap((run) => run.events.filter((event) => event.type === 'famine').map((event) => ({ event: event, place: run.ids.indexOf(event.places[0]), run: run })))
  const each = famines.length / past.length
  assert.ok(each > came / 2 && each < came * 2, `${each.toFixed(1)} famines a run, ${came} on record`)
  assert.ok(famines.every(({ event }) => event.size! >= 20_000), 'a famine kills many')

  // The futures: most famines come with a war, none in a rich country, and the dead are counted in the years they die.
  const setup = loadSetup({ from: 2025 }), runs = Array.from({ length: 24 }, (_, seed) => century({ setup: setup, seed: 900 + seed, to: 2100, quiet: true }))
  const later = runs.flatMap((run) => run.events.filter((event) => event.type === 'famine').map((event) => ({ event: event, at: run.ids.indexOf(event.places[0]), run: run })))
  const wars = later.filter(({ event, at, run }) => run.series.civil[at + run.ids.length * (event.year - run.from)] === 2)
  assert.ok(wars.length / later.length > 0.5, `${wars.length} of ${later.length} famines come in a war`)
  const named = wars.filter(({ event, run }) => event.because.some((n) => ['conflict-start', 'war-start', 'conflict-rise'].includes(run.events.find((entry) => entry.n === n)!.type)))
  assert.ok(named.length / wars.length > 0.8, `${named.length} of ${wars.length} name it`)
  const rich = later.filter(({ event, at, run }) => run.series.gdp[at + run.ids.length * (event.year - run.from)] > 15_000)
  assert.ok(rich.length / later.length < 0.03, `${rich.length} of ${later.length} famines began above $15,000 a person: ${rich.map(({ event }) => event.key).join(' ')}`)
  for (const { event, at, run } of later) {
    const year = event.year - run.from
    assert.ok(run.series.killed[at + run.ids.length * year] >= event.size! / 6 - 1, `${event.key}: its dead are not in the year`)
  }

  // Failed harvests: four years in sixty on record.
  const failed = runs.flatMap((run) => run.events.filter((event) => event.detail === 'harvest')).length / runs.length
  assert.ok(failed > 1.5 && failed < 9, `${failed.toFixed(1)} failed harvests a century`)

  // Half of the eleven wars between great powers since 1823 killed more than 150,000 in battle.
  const usual = Math.exp(typedNumber({ id: 'sizes', at: 2 }))
  assert.ok(usual > 75_000 && usual < 300_000, `a war between great powers usually kills ${Math.round(usual)}`)
})
