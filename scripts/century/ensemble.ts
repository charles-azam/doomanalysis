import { writeFileSync } from 'node:fs'
import { opening, today } from '../../src/model/century/clock.ts'
import type { Century } from '../../src/model/century/setup.ts'
import type { Counter } from './counter.ts'
import { gatherer, middleOf, report, type Gathered } from './middle.ts'

/**
 * What the pages need of all the futures: futures.json, one line of figures for each, spread.json, what they hold for each country, and middle.json, what the method page and the guide say of the world (middle.ts).
 * `drawn` counts middle-drawn.json: the same for the futures in which the year of AI is drawn, by which long-run growth was set and is held against published forecasts. pass.ts runs both.
 */
const decades = [2030, 2040, 2050, 2060, 2070, 2080, 2090, 2100]
const measures = ['gdp', 'life', 'pop', 'libdem', 'share', 'fertility'] as const
type Line = { seed: number; living: number; low: number; high: number; income: number; warming: number; people: number; dead: number; wars: number; ending: string; spread: number }
/** The clouds hold the measures of every future of a batch, in the order of `lines`. */
type Part = { lines: Line[]; clouds: Float32Array[]; ever: Uint16Array; middle: Gathered[] }
/** What a country lives through from 2027 on: which of these it has seen by the end of each decade. */
const kinds = ['civil war', 'war with a state', 'coup', 'stops being a democracy', 'becomes a democracy', 'peace treaty'] as const

const cellOf = ({ run, measure, at }: { run: Century; measure: (typeof measures)[number]; at: number }): number =>
  measure === 'share' ? run.series.score[at] : run.series[measure][at]


export const spread: Counter<Part> = {
  needs: (futures) => ({ severe: futures }),
  open: ({ setup }) => {
    const n = setup.start.countries.length, part: Part = { lines: [], clouds: [], ever: new Uint16Array(decades.length * kinds.length * n), middle: [] }, { ever } = part
    return {
      start: ({ first, count }) => {
        const cloud = new Float32Array(count * decades.length * measures.length * n), middle = gatherer({ setup: setup, count: count })
        part.clouds.push(cloud); part.middle.push(middle.gathered)
        return ({ run, seed }) => {
          const k = seed - first, last = run.world[run.world.length - 1]
          middle.add({ run: run, k: k })
          let wars = 0
          for (let at = (opening - run.from) * n; at < run.series.civil.length; at++) wars += Number(run.series.civil[at] === 2)
          part.lines.push({ seed: seed, living: last.living, low: last.livingLow, high: last.livingHigh, income: last.gdp / last.pop, warming: last.warming, people: last.pop, dead: last.dead, wars: wars, ending: run.ending, spread: run.spread ?? 0 })
          decades.forEach((year, d) => measures.forEach((measure, m) => { for (let i = 0; i < n; i++) cloud[(((k * decades.length + d) * measures.length) + m) * n + i] = cellOf({ run: run, measure: measure, at: (year - 2025) * n + i }) }))
          const seen = new Set<string>()
          const mark = (iso3: string, kind: (typeof kinds)[number], year: number): void => {
            const i = run.ids.indexOf(iso3)
            decades.forEach((until, d) => { const id = `${i}|${kind}|${d}`; if (i >= 0 && year <= until && !seen.has(id)) { seen.add(id); ever[(d * kinds.length + kinds.indexOf(kind)) * n + i]++ } })
          }
          for (const event of run.events) {
            if (event.year < opening) continue
            if (event.type === 'war-start' || event.type === 'conflict-rise') mark(event.places[0], 'civil war', event.year)
            if (event.type === 'interstate-war' || event.type === 'interstate-rise') for (const iso3 of event.places) mark(iso3, 'war with a state', event.year)
            if (event.type === 'coup') mark(event.places[0], 'coup', event.year)
            if (event.type === 'conflict-end' && event.detail === 'agreement') mark(event.places[0], 'peace treaty', event.year)
          }
          // A democracy scores 0.5 or more on V-Dem's liberal democracy index; it has stopped being one below 0.4.
          run.ids.forEach((iso3, i) => {
            let was = run.series.libdem[(today - run.from) * n + i] >= 0.5
            for (let year = opening; year <= 2100; year++) {
              const now = run.series.libdem[(year - 2025) * n + i]
              if (was && now < 0.4) { was = false; mark(iso3, 'stops being a democracy', year) } else if (!was && now >= 0.5) { was = true; mark(iso3, 'becomes a democracy', year) }
            }
          })
        }
      },
      part: () => part,
    }
  },
  write: ({ parts, futures, folder, setup }) => {
    const ids = setup.start.countries.map((country) => country.iso3), n = ids.length, lines = parts.flatMap((part) => part.lines).sort((a, b) => a.seed - b.seed)
    const pack = (f: (line: Line) => number): number[] => lines.map((line) => Math.round(f(line)))
    writeFileSync(`${folder}/futures.json`, `${JSON.stringify({
      futures: futures, first: 1,
      // Per thousand, dollars, hundredths of a degree, millions of people, tens of thousands of dead, country-years, and tenths of a year until AI has taken half of the office work that it will take.
      living: pack((l) => l.living * 1000), low: pack((l) => l.low * 1000), high: pack((l) => l.high * 1000), income: pack((l) => l.income / 100), warming: pack((l) => l.warming * 100), people: pack((l) => l.people / 1e6), dead: pack((l) => l.dead / 1e4), wars: pack((l) => l.wars),
      ending: lines.map((l) => l.ending), spread: pack((l) => l.spread * 10),
    })}\n`)
    const clouds = parts.flatMap((part) => part.clouds)
    const quantile = (values: Float32Array, q: number): number => values[Math.min(values.length - 1, Math.floor(q * values.length))]
    const countries = Object.fromEntries(ids.map((iso3, i) => {
      const spread = Object.fromEntries(measures.map((measure, m) => [measure, decades.map((_, d) => {
        const values = new Float32Array(futures)
        let at = 0
        for (const cloud of clouds) for (let k = 0; k < cloud.length / (decades.length * measures.length * n); k++) values[at++] = cloud[(((k * decades.length + d) * measures.length) + m) * n + i]
        values.sort()
        return [0.1, 0.5, 0.9].map((q) => Number(quantile(values, q).toPrecision(4)))
      })]))
      const ever = Object.fromEntries(kinds.map((kind, k) => [kind, decades.map((_, d) => Number((parts.reduce((sum, part) => sum + part.ever[(d * kinds.length + k) * n + i], 0) / futures).toFixed(4)))]))
      return [iso3, { ...spread, ever: ever }]
    }))
    writeFileSync(`${folder}/spread.json`, `${JSON.stringify({ futures: futures, decades: decades, hundredths: [10, 50, 90], countries: countries })}\n`)
    const middle = middleOf({ setup: setup, parts: parts.flatMap((part) => part.middle) })
    writeFileSync(`${folder}/middle.json`, `${JSON.stringify(middle)}\n`)
    console.log(report({ middle: middle }))
    return ['futures.json', 'spread.json', 'middle.json']
  },
}

/** Futures run once more with nothing added to growth, to show what the fitted rule gives alone. */
const bareFutures = 1000
export const drawn: Counter<Record<'drawn' | 'bare', Gathered[]>> = {
  needs: (futures) => ({ drawn: futures, bare: Math.min(bareFutures, futures) }),
  open: ({ setup }) => {
    const part: Record<'drawn' | 'bare', Gathered[]> = { drawn: [], bare: [] }, alone = { ...setup, tuned: { ...setup.tuned, outlooks: [] } }
    return {
      start: ({ arm, first, count }) => {
        const own = arm === 'bare' ? 'bare' : 'drawn', middle = gatherer({ setup: own === 'bare' ? alone : setup, count: count })
        part[own].push(middle.gathered)
        return ({ run, seed }) => middle.add({ run: run, k: seed - first })
      },
      part: () => part,
    }
  },
  write: ({ parts, folder, setup }) => {
    const { plain, all, tame } = middleOf({ setup: setup, parts: parts.flatMap((part) => part.bare) }), middle = middleOf({ setup: setup, parts: parts.flatMap((part) => part.drawn) })
    writeFileSync(`${folder}/middle-drawn.json`, `${JSON.stringify({ ...middle, ...(plain && all ? { bare: { tame: tame, plain: plain, all: all } } : {}) })}\n`)
    console.log(report({ middle: middle }))
    return ['middle-drawn.json']
  },
}
