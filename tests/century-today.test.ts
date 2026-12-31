import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { frontReel } from '../src/components/century/front-film.ts'
import { frontOf } from '../src/components/century/opened.ts'
import { ahead, lineOf, nations } from '../src/data/century/nations.ts'
import { aheadYears } from '../src/model/century/ahead.ts'
import { opening, today } from '../src/model/century/clock.ts'
import { century } from '../src/model/century/engine.ts'
import { loadSetup } from '../src/model/century/load.ts'
import { asked, nowOf } from '../src/model/century/now.ts'

const read = <T>(name: string): T => JSON.parse(readFileSync(`src/data/century/${name}`, 'utf8')) as T
const near = ({ one, other, by }: { one: number; other: number; by: number }): boolean => Math.abs(one - other) <= by * Math.abs(other) + 1e-9

test('today is one year everywhere: the end of 2026, as the middle of the futures has it, and nothing before 2027 is told as the future', () => {
  const setup = loadSetup({ from: 2025 }), now = nowOf({ setup: setup }), at = new Map(now.ids.map((iso3, i) => [iso3, i]))
  assert.deepEqual([today, opening, aheadYears[0], asked % 2], [2026, 2027, 2026, 1])
  // What is known of 2026 is the same in every future: who is at war and how many died of it. What is not counted yet differs a little.
  const [one, other] = [3, 4].map((seed) => century({ setup: setup, seed: seed, to: today, quiet: true })), count = one.ids.length
  assert.deepEqual(one.series.civil.slice(count, 2 * count), other.series.civil.slice(count, 2 * count))
  assert.deepEqual(one.series.interstate.slice(count, 2 * count), other.series.interstate.slice(count, 2 * count))
  // The pages of the countries, the maps of the front page and its squares start from the same world.
  const parts = read<{ places: Record<string, { score: number }> }>('parts.json').places, ends = read<{ now: number }>('ends.json')
  for (const { iso3, name } of nations) {
    const own = ahead.countries[iso3], i = at.get(iso3)!
    for (const [track, series] of [['income', 'gdp'], ['life', 'life'], ['people', 'pop'], ['score', 'score']] as const) {
      const [low, middle, high] = own[track][0]
      assert.ok(low === middle && middle === high && near({ one: middle, other: now.of({ series: series, at: i }), by: 1e-3 }), `${name}, ${track}: ${middle}`)
    }
    assert.ok(Math.abs(parts[iso3].score - own.score[0][1]) < 1e-3, `${name}: ${parts[iso3].score} and ${own.score[0][1]}`)
    assert.equal(lineOf({ iso3: iso3, track: 'people' }).past.at(-1)![0], today, name)
  }
  assert.ok(near({ one: ends.now, other: now.world({ read: ({ living }) => living }), by: 1e-3 }))
  for (const seed of [1305, 7]) {
    const film = frontOf({ seed: seed })
    assert.ok(film.entries.every(({ year }) => year >= opening) && frontReel({ film: film })[0].year === today, String(seed))
  }
})
