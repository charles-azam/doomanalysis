import { readFileSync } from 'node:fs'
import { gradeOf } from '../../src/model/century/grades.ts'
import type { Facts } from './agi-runs.ts'

/**
 * Counts what `agi-runs.ts` wrote: where the futures end, the years on the way, tests 33 to 38 and the median year of each technology.
 * node --experimental-strip-types scripts/century/agi-read.ts <file>
 */
const all = JSON.parse(readFileSync(process.argv[2], 'utf8')) as Facts[]
const mean = (values: number[]): number => values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length)
const at = ({ values, part }: { values: number[]; part: number }): number => [...values].sort((a, b) => a - b)[Math.min(values.length - 1, Math.floor(part * values.length))]
const range = (values: number[], digits = 1): string => [0.1, 0.5, 0.9].map((part) => at({ values: values, part: part }).toFixed(digits)).join(' / ')
const share = (runs: Facts[], test: (run: Facts) => boolean): string => `${(100 * mean(runs.map((run) => Number(test(run))))).toFixed(1)}%`
const endOf = (run: Facts): 'good' | 'fair' | 'hard' | 'ended' => { const grade = gradeOf({ share: run.living }); return run.stopped !== null ? 'ended' : grade <= 1 ? 'good' : grade === 2 ? 'fair' : 'hard' }
const by = (work: Facts['work']): Facts[] => all.filter((run) => run.work === work)

for (const work of ['drawn', 'agi', 'agi-kept'] as const) {
  const runs = by(work)
  if (runs.length === 0) continue
  console.log(`\n${work}, ${runs.length} futures: good or great ${share(runs, (run) => endOf(run) === 'good')}, fair ${share(runs, (run) => endOf(run) === 'fair')}, hard or harsh ${share(runs, (run) => endOf(run) === 'hard')}, ended ${share(runs, (run) => endOf(run) === 'ended')}; one in ten killed within ten years, or ended: ${share(runs, (run) => run.struck !== null || run.stopped !== null)}`)
  for (const year of [2030, 2035, 2040, 2050, 2075, 2100]) {
    const seen = runs.flatMap((run) => (run.at[year] ? [run.at[year]] : [])), of = (value: (entry: (typeof seen)[number]) => number, digits?: number): string => range(seen.map(value), digits)
    console.log(`${year}: world output, trillion $ ${of((s) => s.gdp / 1e12, 0)}; out of work, rich democracies % ${of((s) => 100 * s.idleRich)}, world % ${of((s) => 100 * s.idle)}; income their households miss % ${of((s) => 100 * s.pay)}; life expectancy ${of((s) => s.life)}; life score ${of((s) => s.living, 3)}; warming ${of((s) => s.warming, 2)}`)
  }
  const kinds = (name: string): string => mean(runs.filter((run) => run.stopped === null).map((run) => run.kinds[name] ?? 0)).toFixed(1)
  console.log(`a future holds ${kinds('coup')} coups, ${kinds('conflict-start')} new conflicts, ${kinds('democracy-falls')} falls of democracy, ${kinds('technology')} of the named advances`)
  if (work === 'drawn') continue
  const dangers = runs.flatMap((run) => [...(run.escape ? [run.escape] : []), ...run.takeovers])
  console.log(`31. added in 2026, points: ${range(runs.map((run) => 100 * run.adds2026), 2)}\n33. best ten years of the United States, % a year: ${range(runs.map((run) => 100 * run.best10))}\n34. longest national life expectancy, years a year, 2030 to 2055: ${range(runs.flatMap((run) => (run.longer === null ? [] : [run.longer])), 3)}`)
  console.log(`35. escapes: ${share(runs, (run) => run.escape !== null)}, and ${(100 * mean(runs.map((run) => run.voice.escape))).toFixed(1)}% by the voices\n36. dangers before 2050: ${(100 * mean(dangers.map((year) => Number(year < 2050)))).toFixed(1)}%`)
}
const [lost, kept] = [by('agi'), by('agi-kept')]
if (kept.length > 0) {
  const pairs = lost.map((run) => [run, kept.find((other) => other.seed === run.seed)!] as const)
  console.log(`\n38. rich democracies that fall by 2037: ${(100 * mean(lost.map((run) => run.fallen))).toFixed(2)}% with the jobs lost, ${(100 * mean(kept.map((run) => run.fallen))).toFixed(2)}% with every job kept, ${(100 * (mean(lost.map((run) => run.fallen)) / mean(kept.map((run) => run.fallen)) - 1)).toFixed(1)}% more`)
  for (const year of [2035, 2050, 2100]) { const gaps = pairs.flatMap(([a, b]) => (a.at[year] && b.at[year] ? [100 * (a.at[year].living - b.at[year].living)] : [])), middle = mean(gaps); console.log(`life score ${year}, jobs lost less jobs kept: ${middle.toFixed(2)} points, give or take ${(1.96 * Math.sqrt(mean(gaps.map((gap) => (gap - middle) ** 2)) / gaps.length)).toFixed(2)}`) }
}
const drawn = by('drawn'), ids = [...new Set(all.flatMap((run) => Object.keys(run.learned)))].sort()
if (drawn.length > 0) for (const id of ids) { const [before, now] = [drawn, lost].map((runs) => at({ values: runs.map((run) => run.learned[id] ?? 2101), part: 0.5 })); console.log(`${id}: ${before > 2100 ? 'after 2100' : before} with the date drawn, ${now > 2100 ? 'after 2100' : now} with AGI by 2027`) }
