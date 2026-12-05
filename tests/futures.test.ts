import test from 'node:test'
import assert from 'node:assert/strict'
import { buildModel, causeIds, drawFuture, reproduce, summarize, type Answers } from '../src/model/futures.ts'
import type { RootCause } from '../src/model/types.ts'

/** Mock answers: superintelligence likely, war and disease the main dangers, and four links. */
const level = (two: number, three: number, four: number, five: number): number[] => [0.3, 0.7 - two - three - four - five, two, three, four, five]
const mock: Answers = {
  si: [
    { year: 2030, chance: 0.3 },
    { year: 2040, chance: 0.6 },
    { year: 2100, chance: 0.8 },
  ],
  levels: Object.fromEntries(
    causeIds.map((cause): [RootCause, Answers['levels'][RootCause]] => [
      cause,
      cause === 'war' ? { with: level(0.2, 0.1, 0.03, 0.01), without: level(0.25, 0.12, 0.04, 0.01) } : cause === 'ai' ? { with: level(0.08, 0.05, 0.03, 0.03), without: level(0.01, 0, 0, 0) } : { with: level(0.1, 0.04, 0.01, 0.002), without: level(0.15, 0.06, 0.02, 0.003) },
    ]),
  ) as Answers['levels'],
  events: {
    robots: { with: [{ year: 2050, chance: 0.3 }, { year: 2100, chance: 0.7 }], without: [{ year: 2050, chance: 0.01 }, { year: 2100, chance: 0.1 }] },
    energy: { with: [{ year: 2100, chance: 0.5 }], without: [{ year: 2100, chance: 0.15 }] },
    chips: { with: [{ year: 2050, chance: 0.2 }], without: [{ year: 2050, chance: 0.2 }] },
  },
  standards: {
    with: { calm: [0.02, 0.08, 0.2, 0.5, 0.2], level2: [0.05, 0.2, 0.3, 0.35, 0.1], level3: [0.3, 0.4, 0.2, 0.08, 0.02] },
    without: { calm: [0.03, 0.17, 0.4, 0.39, 0.01], level2: [0.1, 0.4, 0.3, 0.2, 0], level3: [0.4, 0.4, 0.15, 0.05, 0] },
  },
  links: [
    { from: 'disease', to: 'war', ifYes: 0.55, ifNo: 0.3 },
    { from: 'war', to: 'chips', ifYes: 0.6, ifNo: 0.15 },
    { from: 'chips', to: 'si', ifYes: 0.6, ifNo: 0.85 },
    { from: 'robots', to: 'disease', ifYes: 0.15, ifNo: 0.25 },
  ],
}

test('mock answers: the simulation reproduces every answer, links change what happens together, a seed is a future', () => {
  const model = buildModel({ answers: mock, futures: 6000, rounds: 8 })
  const count = 30_000

  // Every answer is reproduced within two points, whatever the links do.
  for (const row of reproduce({ model: model, futures: count })) {
    assert.ok(Math.abs(row.simulated - row.answer) < 0.02, `${row.id} ${row.regime} ${row.year}: answered ${row.answer}, simulated ${row.simulated.toFixed(3)}`)
  }

  const summary = summarize({ model: model, futures: count })
  assert.ok(Math.abs(summary.si - 0.8) < 0.02, `superintelligence arrives in ${summary.si}`)
  assert.ok(Math.abs(Object.values(summary.outcomes).reduce((a, b) => a + b, 0) - 1) < 1e-9, 'outcomes add up to 1')
  assert.ok(Math.abs(summary.outcomes.doom - summary.atLeast[4]) < 1e-9, 'doom is level 5')
  assert.ok(summary.outcomes.collapse >= summary.atLeast[3] - summary.atLeast[4] - 1e-9, 'every level 4 future is a collapse')
  for (let level = 1; level < 5; level++) assert.ok(summary.atLeast[level] <= summary.atLeast[level - 1], 'worse levels are rarer')
  for (const [at, causes] of summary.byCause.entries()) assert.ok(Math.abs(Object.values(causes).reduce((a, b) => a + b, 0) - summary.atLeast[at + 1]) < 1e-9, `causes add up to level ${at + 2}`)
  const last = summary.timeline.at(-1)
  assert.ok(last !== undefined && Math.abs(last.si - summary.si) < 1e-9 && Math.abs(last.atLeast[0] - summary.atLeast[1]) < 1e-9, 'the timeline ends on the totals')
  for (let at = 1; at < summary.timeline.length; at++) assert.ok(summary.timeline[at].si >= summary.timeline[at - 1].si && summary.timeline[at].atLeast[0] >= summary.timeline[at - 1].atLeast[0], 'the timeline only rises')
  assert.ok(summary.withSi.outcomes.abundance > summary.withoutSi.outcomes.abundance, 'abundance needs superintelligence here')

  // A seed gives one future, always the same; abundance never comes without robots.
  assert.deepEqual(drawFuture({ model: model, seed: 48_213 }), drawFuture({ model: model, seed: 48_213 }))
  let warAfterDisease = 0
  let diseaseFirst = 0
  let warOtherwise = 0
  let otherwise = 0
  for (let seed = 1; seed <= count; seed++) {
    const future = drawFuture({ model: model, seed: seed })
    if (future.outcome === 'abundance') assert.ok(future.events.some((event) => event.kind === 'robots'), `future ${seed} reaches abundance without robots`)
    for (let at = 1; at < future.events.length; at++) assert.ok(future.events[at].year >= future.events[at - 1].year)
    const disease = future.events.find((event) => event.kind === 'disease' && event.level >= 2)
    const war = future.events.find((event) => event.kind === 'war' && event.level >= 2)
    if (disease !== undefined && (war === undefined || disease.year < war.year)) {
      diseaseFirst += 1
      warAfterDisease += war === undefined ? 0 : 1
    } else {
      otherwise += 1
      warOtherwise += war === undefined ? 0 : 1
    }
    if (future.worst >= 2) assert.ok(future.root !== null && future.worstCause !== null)
  }
  // The link: a war is more common after a pandemic than without one.
  assert.ok(warAfterDisease / diseaseFirst > warOtherwise / otherwise + 0.03, `war after disease ${(warAfterDisease / diseaseFirst).toFixed(3)} against ${(warOtherwise / otherwise).toFixed(3)}`)
})
