import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { byVoice, handedOn, handedSaid, inTurn, voiceAt, voiceRows, withoutReading, type Futures } from '../src/model/century/by-voice.ts'
import { oneBlind, unreached } from '../src/model/century/limits.ts'
import { loadSetup } from '../src/model/century/load.ts'
import { withDead } from '../src/model/century/measure.ts'
import type { Middle } from '../src/model/century/middle-file.ts'
import { blindly, blindRows, chosenBlind, type Nested } from '../src/model/century/nested.ts'
import { correcting, freed, pooled, suited, taughtBy, type Recalibrated, type Seen } from '../src/model/century/recalibrated.ts'
import { quantities, type Quantity } from '../src/model/century/replay.ts'
import { asked, type Past } from '../src/model/century/widen.ts'

const read = <T>(name: string): T => JSON.parse(readFileSync(`src/data/century/${name}.json`, 'utf8')) as T
const guide = readFileSync('research/century/engine.md', 'utf8')

test('Each start chooses its version by what was known then, and is scored on what came after', () => {
  // Two versions and one simple forecast that always misses by 1. Version A looks best while only the oldest start is known and fails afterwards; B is the one in use.
  const starts = [1980, 1990, 2000], end = 2025, ids = quantities.map(({ id }) => id)
  const each = <T>(value: T): Record<Quantity, T> => Object.fromEntries(ids.map((id) => [id, value])) as Record<Quantity, T>
  const byStop = <T>(from: number, of: (stop: number) => T): Record<string, T> => Object.fromEntries([...starts.filter((year) => year > from), end].map((stop) => [stop, of(stop)]))
  const misses = (of: (from: number, stop: number) => number): Nested['versions'][number]['misses'] => Object.fromEntries(starts.map((from) => [from, byStop(from, (stop) => ({ ...each<[number, number]>([of(from, stop), of(from, stop)]), conflict: 0.1 }))]))
  const made: Nested = {
    starts: starts, end: end, rules: Object.fromEntries(starts.map((from) => [from, byStop(from, () => each({ still: 1, trend: 2 }))])),
    versions: [{ id: 'A', name: 'A', runs: 1, misses: misses((from, stop) => (stop === 1990 ? 0.5 : from === 1990 && stop === end ? 1.2 : 0.99)) }, { id: 'B', name: 'B', runs: 1, misses: misses((_, stop) => (stop === end ? 0.5 : 0.8)) }],
  }
  const blind = chosenBlind({ nested: made })
  assert.deepEqual(blind.starts.map((start) => [start.from, start.by, start.version]), [[1990, [1980], 'A'], [2000, [1980, 1990], 'B']], 'the oldest start has nothing to choose by, and no choice reads a year after its start')
  assert.deepEqual([blind.chosen, blind.used], [{ of: 14, closer: 7, level: 0, further: 7 }, { of: 14, closer: 14, level: 0, further: 0 }])
  assert.match(blindly({ blind: blind, versions: 2 }), /^Chosen blind, each start takes the one of two versions .* From two starts it then came closer .* in 7 of 14 comparisons, was level in 0 and further off in 7\. Its miss was 15% smaller on average\. The version in use was picked after the scores were seen\. On the same 14 it is closer in 14/)

  // The real one: the guide says what the file gives, every version has all starts, and no start chooses by one that is less than ten years older.
  const nested = read<Nested>('nested'), real = chosenBlind({ nested: nested })
  for (const version of nested.versions) assert.deepEqual(Object.keys(version.misses).map(Number), nested.starts, version.name)
  for (const start of real.starts) assert.ok(start.by.length > 0 && start.by.every((from) => from <= start.from - 10) && Object.values(start.asked).every((score) => score >= start.asked[start.version]))
  assert.ok(guide.includes(blindly({ blind: real, versions: nested.versions.length })) && blindRows({ blind: real }).length === 5)
  const page = readFileSync('src/pages/century/method.astro', 'utf8')
  assert.ok(page.indexOf('blindly({') < page.indexOf('onNames({ score: score }).text'), 'the blind choice comes before the score of the engine in use')

  // What no start tests stands beside it, with the one forecast that nobody can have seen.
  const bets = read<{ made: string; from: number; to: number; scoring: { fails: string[] } }>('bets'), said = oneBlind({ bets: bets, engine: read<Record<string, string>>('stamps')['bets.json'] })
  assert.ok(guide.includes(unreached) && guide.includes(said))
  assert.match(said, /2027 to 2029, written on \d+ December 2026 by the engine with the fingerprint [0-9a-f]{12}\./)
})

test('A map of the chances learns from older starts alone', () => {
  // A hundred countries from each start. The engine says one in two, and one in four comes.
  const rows = [1980, 1990, 2000].flatMap((from) => Array.from({ length: 100 }, (_, k): Seen => ({ kind: 'conflict', iso3: `C${k}`, from: from, runs: Array.from({ length: 100 }, (__, run) => (run < 30 + (k % 41) ? from + 3 : 0)), came: k % 4 === 0 ? from + 5 : 0, free: k >= 90 })))
  assert.equal(taughtBy({ rows: rows, on: 1980, kind: 'conflict', end: 2025 }), null)
  const row = taughtBy({ rows: rows, on: 2000, kind: 'conflict', end: 2025 })!
  assert.deepEqual([row.by, row.countries, row.came], [[1980, 1990], 100, 25])
  assert.ok(row.plain.expected > 45 && Math.abs(row.corrected.expected - 25) < 1.5 && row.corrected.brier < row.plain.brier, JSON.stringify(row))
  // What a start is taught does not hang on anything that came after it.
  const later = rows.map((entry) => (entry.from === 2000 ? { ...entry, came: 2005 } : entry))
  assert.deepEqual(taughtBy({ rows: later, on: 2000, kind: 'conflict', end: 2025 })!.learned, row.learned)
  const { level, slope } = suited({ cases: Array.from({ length: 400 }, (_, k) => ({ chance: k % 2 ? 0.2 : 0.8, came: k % 2 ? k % 10 === 1 : k % 10 !== 0 })) })
  assert.ok(Math.abs(level) < 0.01 && Math.abs(slope - 1) < 0.01, 'chances that are right are left alone')
  assert.deepEqual(freed({ rows: rows, end: 2025 }).conflict.cases, 30)

  const file = read<Recalibrated>('recalibrated'), whole = pooled({ taught: file.taught, kind: 'conflict' })
  assert.ok(whole.corrected.brier > 0.97 * whole.plain.brier, 'if a map helps this much, the page says that it should be applied')
  assert.match(correcting({ made: file }), /so nothing is corrected\.$/)
})

test('The headlines are told for each voice, the killed count, and ranges are as wide as the past asks for', () => {
  const judgement = read<{ readings: { nuclearUse: number; wrong?: { reason: number; text: string }[]; reasons: string[] }[]; panels: { panel: string; nuclearUse: number; sources: { quote: string }[] }[] }>('judgement')
  // The voices stand in the order in which the engine draws them.
  const voices = inTurn<{ panel?: string }>({ readings: judgement.readings.map(() => ({})), panels: judgement.panels }), engine = loadSetup({ from: 2025 }).readings!
  assert.deepEqual(voices.map((voice) => voice.panel ?? null), engine.map((voice) => (voice as { panel?: string }).panel ?? null))
  // Forty futures made by hand: those that follow the first panel lose two billion, those that follow the second reading stop.
  const seeds = Array.from({ length: 400 }, (_, k) => 1 + k), heard = seeds.map((seed) => voiceAt({ seed: seed, voices: voices.length }))
  const made: Futures = { futures: seeds.length, first: 1, living: heard.map((voice) => (voice === 2 ? 0 : 700)), income: heard.map((voice) => (voice % 2 ? 500 : 900)), dead: heard.map((voice) => (voice === 1 ? 2e5 : 0)), people: seeds.map(() => 9000) }
  const held = byVoice({ futures: made, voices: voices })
  assert.equal(held.each[1].tenth, 1)
  assert.equal(held.each[2].ends, 1)
  assert.deepEqual([held.readings.tenth, held.panels.ends, held.readings.income, held.panels.income, held.without(1).tenth], [0, 0, 90_000, 50_000, 0])
  assert.equal(held.readings.futures + held.panels.futures, held.all.futures)

  const futures = read<Futures>('futures'), real = byVoice({ futures: futures, voices: voices }), middle = read<Middle>('middle'), handed = handedOn({ each: real.each, panels: judgement.panels })
  assert.deepEqual([real.readings.futures, real.panels.futures], [middle.voices!.readings.futures, middle.voices!.panels.futures], 'the two files count the same futures')
  assert.equal(voiceRows({ held: real, middle: middle }).length, 6)
  assert.deepEqual(handed.map((row) => [row.panel, row.own]), [['Superforecasters of 2022', '9%'], ['Risk experts of 2022', '20%']])
  assert.ok(guide.includes(handedSaid({ rows: handed })))
  // A figure quoted wrongly is marked and not mended, and the guide says what the futures hold without it.
  const wrong = judgement.readings.flatMap((reading, at) => (reading.wrong ?? []).map((entry) => ({ ...entry, at: at })))
  assert.ok(wrong.length === 1 && judgement.readings[wrong[0].at].reasons[wrong[0].reason].includes('4% by 2050') && guide.includes(withoutReading({ held: real, reading: wrong[0].at })))

  assert.deepEqual([withDead({ life: 80, dead: 0, people: 4e9 }), withDead({ life: 80, dead: 4e9, people: 4e9 }), withDead({ life: 0, dead: 5e9, people: 1e9 })], [80, 40, 0])

  const starts = [...Object.values(read<{ starts: Record<string, Past> }>('replay').starts), ...Object.values(read<{ starts: Record<string, Past> }>('fresh').starts)], drawn = read<{ slopes: { y2100: [number, number, number] }[] }>('slope').slopes.at(-1)!.y2100, { range, factor } = asked({ range: drawn, id: 'conflict', starts: starts, whole: true })
  assert.ok(factor > 1 && range[0] < drawn[0] && range[1] === drawn[1] && range[2] > drawn[2], `${range.join(' to ')}, ${factor} times as wide`)
  assert.ok(guide.includes(`(${range[0]} to ${range[2]})`), 'the first page has the wider range of 2100')
})
