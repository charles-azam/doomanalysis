import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { panelsOf, pathsOf } from '../scripts/century/panels.ts'
import { drawsOf } from '../src/model/century/draws.ts'
import { century } from '../src/model/century/engine.ts'
import { loadSetup } from '../src/model/century/load.ts'
import { chanceBy, type Panel, type Timing } from '../src/model/century/panels-file.ts'
import type { Judgement } from '../src/model/century/setup.ts'

const { middle, readings, panels } = JSON.parse(readFileSync('src/data/century/judgement.json', 'utf8')) as { middle: Judgement; readings: Judgement[]; panels: Panel[] }
const speeds = ['steady', 'fast', 'explosive'] as const

test('A panel’s own dates come back out of the paths they are turned into', () => {
  // By hand: half sure of it at all, and if it comes, one time in two by 2045.
  const timing: Timing = { before2100: 0.5, years: [[0.05, 2030], [0.25, 2037], [0.5, 2045], [0.75, 2060], [0.95, 2085]] }
  assert.equal(chanceBy({ timing: timing, year: 2025 }), 0)
  assert.equal(chanceBy({ timing: timing, year: 2045 }), 0.25)
  assert.ok(Math.abs(chanceBy({ timing: timing, year: 2041 }) - 0.1875) < 1e-9, 'half of the way between two named years')
  assert.ok(chanceBy({ timing: timing, year: 2100 }) === 0.5)

  for (const { timing: asked, rapid } of [{ timing: timing, rapid: 0.1 }, ...panels.map((panel) => ({ timing: panel.says.timing, rapid: panel.paths.explosive }))]) {
    const { paths, remoteWork, worst } = pathsOf({ timing: asked, rapid: rapid })
    assert.ok(worst < 0.06, `the worst of the five dates is off by ${worst.toFixed(3)}`)
    assert.ok(Math.abs(paths.stall + paths.steady + paths.fast + paths.explosive - 1) < 1e-3 && Math.abs(paths.stall - (1 - asked.before2100)) < 1e-9)
    assert.ok(remoteWork.explosive < remoteWork.fast && remoteWork.fast < remoteWork.steady)
    // The engine’s own way to draw the year: e to the power 0.3 z on the distance from 2025.
    const draws = drawsOf({ seed: 7 }), years = Array.from({ length: 20000 }, (_, k) => { const u = draws.uniform('path', k, 0), speed = u < paths.explosive ? 'explosive' : u < paths.explosive + paths.fast ? 'fast' : u < 1 - paths.stall ? 'steady' : null; return speed === null ? Infinity : 2025 + (remoteWork[speed] - 2025) * Math.exp(0.3 * draws.normal('year', k, 0)) })
    for (const [, year] of asked.years) { const came = years.filter((value) => value <= year).length / years.length; assert.ok(Math.abs(came - chanceBy({ timing: asked, year: year })) < 0.06, `${came.toFixed(3)} by ${year}, the panel says ${chanceBy({ timing: asked, year: year }).toFixed(3)}`) }
  }
})

test('Half of the centuries follow a reading and half a panel, and a panel speaks only of what it was asked', () => {
  const voices = loadSetup({ from: 2025 }).readings!
  assert.equal(voices.filter((voice) => voice.panel !== undefined).length, voices.length / 2)
  assert.deepEqual(voices.filter((voice) => voice.panel === undefined), readings)
  // A century that drew an even place keeps the reading it had when there were no panels.
  for (let k = 0; k < readings.length; k++) assert.deepEqual(voices[2 * k], readings[k])

  assert.deepEqual(JSON.parse(JSON.stringify(panelsOf({ middle: middle }))), panels, 'judgement.json holds what panels.ts writes: run judgement.ts')
  for (const panel of panels) {
    assert.ok(panel.sources.length > 0 && panel.sources.every((source) => source.url.startsWith('https://') && source.quote.split(/\s+/).length < 15), panel.panel)
    const open = new Set(panel.silent)
    if (open.has('terminal')) assert.equal(panel.lossOfControl.terminal, middle.lossOfControl.terminal)
    if (open.has('nuclear')) assert.deepEqual([panel.nuclearUse, panel.nuclearScale], [middle.nuclearUse, middle.nuclearScale])
    if (open.has('made')) assert.deepEqual(panel.engineeredPandemic, middle.engineeredPandemic)
    if (open.has('madeLater')) assert.equal(panel.engineeredPandemic.later, middle.engineeredPandemic.later)
    assert.deepEqual([panel.robots, panel.misuse, panel.taiwan], [middle.robots, middle.misuse, middle.taiwan])
    assert.ok(Math.abs(panel.nuclearScale.few + panel.nuclearScale.regional + panel.nuclearScale.general - 1) < 1e-3)
    for (const speed of speeds) assert.ok(Math.abs(panel.growthBoost[speed] - (panel.says.growth[speed] - 1.3)) < 1e-9, `${panel.panel}: growth, ${speed}`)
  }
})

test('An escape kills a tenth of humanity at least where the century follows a panel, which was asked of nothing smaller', () => {
  const setup = loadSetup({ from: 2025 }), sure = { ...middle, paths: { stall: 0, steady: 0, fast: 0, explosive: 1 }, lossOfControl: { steady: 0.9999, fast: 0.9999, explosive: 0.9999, terminal: 0 } }
  const least = (floor: number | undefined): number => Math.min(...[1, 2, 3, 4].flatMap((seed) => {
    const run = century({ setup: { ...setup, readings: [{ ...sure, lossOfControl: { ...sure.lossOfControl, ...(floor === undefined ? {} : { least: floor }) } }] }, seed: seed, to: 2070, quiet: true })
    return run.events.filter((event) => event.about === 'escape').map((event) => event.size! / run.world[event.year - 1 - run.from].pop)
  }))
  assert.ok(least(0.1) >= 0.1 - 1e-9)
  assert.ok(least(undefined) < 0.1)
})
