import { century } from '../../src/model/century/engine.ts'
import { loadSetup } from '../../src/model/century/load.ts'
import type { World } from '../../src/model/century/setup.ts'

/** Prints how the futures spread: node --experimental-strip-types scripts/century/look.ts [runs] [seed to list] */
const runs = Number(process.argv[2] ?? 200)
const setup = loadSetup({ from: 2025 })
const began = performance.now()
const all = Array.from({ length: runs }, (_, seed) => century({ setup: setup, seed: seed, to: 2100 }))
console.log(`${((performance.now() - began) / runs).toFixed(0)} ms a run, ${Object.keys(setup.casts).length} country files, ${setup.technologies.length} technologies, ${setup.hazards.length} hazards, ${setup.scheduled.length} dates, judgement ${setup.judgement ? 'yes' : 'no'}`)
const spread = (values: number[], digits = 3): string => {
  const sorted = [...values].sort((a, b) => a - b)
  return [0.05, 0.25, 0.5, 0.75, 0.95].map((q) => Number(sorted[Math.min(runs - 1, Math.floor(q * runs))].toPrecision(digits))).join('  ')
}
const world = (f: (w: World) => number, year: number): string => spread(all.map((run) => f(run.world[year - 2025])))
console.log('hundredths 5, 25, 50, 75, 95')
for (const year of [2025, 2030, 2050, 2075, 2100]) {
  console.log(`${year}  people bn ${world((w) => w.pop / 1e9, year)} | output/person ${world((w) => w.gdp / w.pop, year)} | warming ${world((w) => w.warming, year)} | CO2 ${world((w) => w.co2 + w.ships, year)} | clean ${world((w) => w.cleanEnergy, year)} | oil ${world((w) => w.oil, year)} | under $10 ${world((w) => w.under10, year)} | living well ${world((w) => w.livingLow, year)} to ${world((w) => w.livingHigh, year)}`)
}
for (const [first, last] of [[2026, 2035], [2036, 2050], [2051, 2075], [2076, 2100]]) {
  const cells = (f: (run: (typeof all)[number], at: number) => boolean): number => all.reduce((sum, run) => { for (let year = first; year <= last; year++) for (let i = 0; i < run.ids.length; i++) if (f(run, (year - 2025) * run.ids.length + i)) sum++; return sum }, 0) / runs / (last - first + 1)
  console.log(`${first}–${last}: countries at civil war a year ${cells((run, at) => run.series.civil[at] === 2).toFixed(1)}, in any conflict ${cells((run, at) => run.series.civil[at] > 0).toFixed(1)}, at war with a state ${cells((run, at) => run.series.interstate[at] === 2).toFixed(1)}, new wars between states a year ${(all.reduce((sum, run) => sum + run.events.filter((event) => event.year >= first && event.year <= last && (event.type === 'interstate-war' || event.type === 'interstate-rise')).length, 0) / runs / (last - first + 1)).toFixed(2)}`)
}
const types = new Map<string, number>()
for (const run of all) for (const event of run.events) types.set(event.type, (types.get(event.type) ?? 0) + 1)
console.log([...types].sort((a, b) => b[1] - a[1]).map(([type, count]) => `${type} ${(count / runs).toFixed(1)}`).join(', '))
const share = <T extends string>(values: T[]): string => [...new Set(values)].map((value) => `${value} ${((100 * values.filter((v) => v === value).length) / runs).toFixed(1)}%`).join(', ')
console.log('ending:', share(all.map((run) => run.ending)), '| path:', share(all.map((run) => run.path)))
const pairs = new Map<string, number>()
for (const run of all) for (const pair of new Set(run.events.filter((event) => event.type === 'interstate-war' || event.type === 'interstate-rise').map((event) => event.places.join('-')))) pairs.set(pair, (pairs.get(pair) ?? 0) + 1)
console.log('wars between states, share of futures:', [...pairs].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([pair, count]) => `${pair} ${((100 * count) / runs).toFixed(0)}%`).join(' '))
const wars = new Map<string, number>()
for (const run of all) run.ids.forEach((iso3, i) => { for (let k = 1; k <= 75; k++) if (run.series.civil[k * run.ids.length + i] === 2) { wars.set(iso3, (wars.get(iso3) ?? 0) + 1); break } })
const ranked = [...wars].sort((a, b) => b[1] - a[1])
console.log('any year of civil war:', ranked.slice(0, 24).map(([iso3, count]) => `${iso3} ${((100 * count) / runs).toFixed(0)}`).join(' '), '…', ['FRA', 'USA', 'CHN', 'BRA', 'POL', 'JPN', 'CHE'].map((iso3) => `${iso3} ${((100 * (wars.get(iso3) ?? 0)) / runs).toFixed(1)}`).join(' '))
for (const iso3 of ['USA', 'CHN', 'IND', 'NGA', 'FRA', 'COL', 'COD', 'LBN']) { const i = all[0].ids.indexOf(iso3); console.log(iso3, 'income 2100', spread(all.map((run) => run.series.gdp[75 * run.ids.length + i])), '| people m', spread(all.map((run) => run.series.pop[75 * run.ids.length + i] / 1e6)), '| life', spread(all.map((run) => run.series.life[75 * run.ids.length + i]))) }
if (process.argv[3] !== undefined) for (const event of all[Number(process.argv[3])].events.slice(-60)) console.log(event.n, event.year, event.type, event.places.join(','), event.about ?? '', event.actors?.join(' vs ') ?? '', event.detail ?? '', event.size?.toPrecision(3) ?? '', `<- ${event.because.join(',')}`)
