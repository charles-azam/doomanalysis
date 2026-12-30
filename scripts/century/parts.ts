import { writeFileSync } from 'node:fs'
import { century } from '../../src/model/century/engine.ts'
import { gradeOf, grades } from '../../src/model/century/grades.ts'
import type { PartsFile } from '../../src/model/century/parts-file.ts'
import { leastPart, partsOfScore, scoreOf } from '../../src/model/century/score.ts'
import type { Century, Setup } from '../../src/model/century/setup.ts'
import type { Counter, Look } from './counter.ts'

/**
 * What the life score of each country is made of today, and what the same futures would show had law and liberties been counted as one part instead of two. Writes src/data/century/parts.json for the front page and the method.
 * pass.ts runs it, on the futures of futures.json.
 */
/** The score of each country in the last year run, by the rule in use and with law and liberties as one part. */
function scoresOf({ run, looks, asked }: { run: Century; looks: readonly Look[]; asked: ReadonlySet<string> }): { used: number[]; once: number[] } {
  const s = run.series, n = run.ids.length, row = (run.to - run.from) * n, used: number[] = [], once: number[] = []
  for (const { at, safe, fear } of looks) {
    const i = row + at, alive = s.pop[i] / (s.pop[i] + s.killed[i] + s.slow[i]), held = (part: number): number => Math.max(leastPart, part)
    const daily = [s.health[i], asked.has(run.ids[at]) ? Math.min(1, safe) * alive : null, s.comfort[i], s.surroundings[i]], law = s.law[i] * alive, liberty = s.liberty[i] * alive
    used[at] = s.score[i]
    once[at] = Math.min(scoreOf({ parts: [...daily, Math.sqrt(held(law) * held(liberty))], calm: fear }), alive)
  }
  return { used: used, once: once }
}
const living = ({ run, scores }: { run: Century; scores: number[] }): number => {
  const n = run.ids.length, row = (run.to - run.from) * n, people = scores.map((_, at) => run.series.pop[row + at])
  return scores.reduce((sum, score, at) => sum + score * people[at], 0) / people.reduce((sum, count) => sum + count, 0)
}
const askedIn = ({ setup }: { setup: Setup }): Set<string> => new Set(setup.start.countries.map(({ iso3 }) => iso3).filter((iso3) => !setup.rights!.unasked.includes(iso3)))

/** Futures by the grade of the average life in 2100, by the rule in use and by the other, and those that end before. */
type Part = { ended: number; used: number[]; once: number[] }
export const parts: Counter<Part> = {
  needs: (futures) => ({ severe: futures }),
  open: ({ setup }) => {
    const asked = askedIn({ setup: setup }), part: Part = { ended: 0, used: grades.map(() => 0), once: grades.map(() => 0) }
    return {
      start: () => ({ run, looks }) => {
        if (run.stopped !== null) { part.ended++; return }
        const { used, once } = scoresOf({ run: run, looks: looks, asked: asked })
        part.used[gradeOf({ share: living({ run: run, scores: used }) })]++; part.once[gradeOf({ share: living({ run: run, scores: once }) })]++
      },
      part: () => part,
    }
  },
  write: ({ parts: all, futures, folder, setup }) => {
    const asked = askedIn({ setup: setup })
    // The first year as it stands before anything is played.
    const start = century({ setup: setup, seed: 1, to: 2025 }), looks: Look[] = []
    century({ setup: setup, seed: 1, to: 2026, watch: ({ countries, when, year }) => { if (year === 2026 && when === 'before moves' && looks.length === 0) looks.push(...countries.map(({ at, safe, fear }) => ({ at: at, safe: safe, fear: fear }))) } })
    const now = scoresOf({ run: start, looks: looks, asked: asked }), s = start.series, short = (value: number): number => Number(value.toFixed(3))
    const places = Object.fromEntries(start.ids.map((iso3, at) => [iso3, { score: short(now.used[at]), once: short(now.once[at]), war: short(1 - Math.sqrt(looks.find((look) => look.at === at)!.fear)), parts: partsOfScore.map((part) => (part === 'safety' && !asked.has(iso3) ? null : short(part === 'safety' ? Math.min(1, looks.find((look) => look.at === at)!.safe) : s[part][at]))) }]))
    const counted = (rule: 'used' | 'once'): number[] => grades.map((_, grade) => all.reduce((sum, part) => sum + part[rule][grade], 0))
    const file: PartsFile = { futures: futures, ended: all.reduce((sum, part) => sum + part.ended, 0), used: counted('used'), once: counted('once'), places: places }
    writeFileSync(`${folder}/parts.json`, `${JSON.stringify(file)}\n`)
    return ['parts.json']
  },
}
