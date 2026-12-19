import assert from 'node:assert/strict'
import test from 'node:test'
import { tasks } from '../src/data/robot-work.ts'
import { parts } from '../src/data/robot-atlas.ts'
import { labourThreshold, station, studies } from '../src/model/robot-work.ts'
import { GET as data } from '../src/pages/technologies/robotics/data.json.ts'
import { GET as notes } from '../src/pages/technologies/robotics/notes.md.ts'

test('one-minute mock station spends a cycle on every failure, plus time on assisted resets', () => {
  const task = { ...tasks.tote, resetMinutes: 2 }
  const settings = { handlingSeconds: 60, offlineMinutes: 30, miss: .25, manual: .5 }
  const result = station({ task, settings })
  assert.equal(result.attempts, 360)
  assert.equal(result.units, 270)
  assert.equal(result.stops, 45)
  assert.equal(result.humanMinutes, 105)
  assert.equal(result.costUSD, 40 + .6 + 35)
  assert.equal(result.costPerUnit, result.costUSD / 270)
  assert.equal(result.breakEvenMinutes, result.costPerUnit * 60 / 20)
})

test('the external line caps output even if loading becomes instantaneous', () => {
  const task = tasks.sheet
  const settings = { handlingSeconds: 0, offlineMinutes: 60, miss: 0, manual: 0 }
  assert.equal(station({ task, settings }).units, 900)
  assert.equal(station({ task, settings: { ...settings, handlingSeconds: 37 } }).units, 900)
  assert.equal(station({ task, settings: { ...settings, handlingSeconds: 38 } }).cycle, 85)
  assert.equal(studies[0].ranked.find(r => r.key === 'handlingSeconds')?.gain, 0)
  assert.equal(studies[0].ranked[0].key, 'offlineMinutes')
  const { ceiling } = studies[0]
  assert.equal(ceiling.maxOfflineMinutes, 60)
  assert.equal(ceiling.meetsTarget, false)
  assert.ok(ceiling.units > 892 && ceiling.units < 893)
})

test('same baseline and distinct AI and hardware assumptions with computed target years', () => {
  for (const { task, series, ranked } of studies) {
    for (const id of [task.hardware,task.software]) assert.ok(parts.some(p => p.id === id))
    const [gradual,ai,both] = series
    for (const { years, firstYear } of series) {
      assert.equal(years.length, 25)
      assert.deepEqual(years[0], gradual.years[0])
      assert.ok(years.every(r => r.year < (firstYear ?? 2051) ? r.units < task.target : r.units >= task.target))
      for (const r of years) {
        const used = r.attempts * r.cycle + r.stops * task.resetMinutes * 60
        assert.ok(Math.abs(used - r.available * 60) < 1e-8)
      }
    }
    for (const [i, row] of ai.years.entries()) {
      assert.equal(row.cycle, gradual.years[i].cycle)
      assert.equal(row.available, gradual.years[i].available)
      assert.equal(row.settings.miss, both.years[i].settings.miss)
      assert.equal(row.settings.manual, both.years[i].settings.manual)
    }
    assert.equal(ai.years.at(-1)!.settings.miss, task.missedPercent / 100 / 16)
    assert.equal(both.years.at(-1)!.settings.handlingSeconds, task.handlingSeconds / 2)
    assert.ok(ranked.every((r,i) => r.gain >= 0 && (!i || ranked[i-1].gain >= r.gain)))
  }
})

test('break-even hours use the same equipment costs as the task models and deduct supervision once', () => {
  const row = labourThreshold.rows[1]
  assert.equal(row.installedUSD, 50_000)
  assert.equal(row.annualUSD, 5_000 + 5_000 + 150)
  assert.equal(row.rates[1].netHours, 507.5)
  for (const { series } of studies) {
    for (const { years } of series) {
      for (const { costUSD, humanMinutes } of years) {
        const netHours = (costUSD / 20 - humanMinutes / 60) * 250
        assert.ok(Math.abs(netHours - row.rates[1].netHours) < 1e-8)
      }
    }
  }
})

test('both downloads carry the evidence, task assumptions, outputs and limits', async () => {
  const json = await data().json()
  const md = await notes().text()
  assert.deepEqual(json.illustrativeWorkScenarios.studies, studies)
  assert.deepEqual(json.illustrativeWorkScenarios.labourThreshold, labourThreshold)
  assert.ok(md.includes('507.5 h'))
  for (const { deployment,task,series,ranked } of studies) {
    for (const text of [deployment.detail, deployment.gap, task.acceptance, task.verify, task.improvement]) assert.ok(md.includes(text))
    for (const r of ranked) assert.ok(md.includes(r.label+' +'+r.gain.toFixed(3)))
    for (const path of series) assert.ok(md.includes(path.years.at(-1)!.costPerUnit.toFixed(3)))
  }
})
