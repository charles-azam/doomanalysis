import { drawsOf } from './draws.ts'
import type { Middle } from './middle-file.ts'

/** What the futures hold, by whose view of AI, the bomb and made epidemics each one follows: read off futures.json, one line for each future (scripts/century/ensemble.ts). */
export type Futures = { futures: number; first: number; living: number[]; income: number[]; dead: number[]; people: number[] }
type Voice = { panel?: string }
/** `ends`: over half of humanity dies within a year, or machines take over, and the record stops. `tenth`: over 900 million killed by 2100, about one person in ten. `half`: over four billion. `income`: the middle of those that reach 2100, dollars a person. */
export type Held = { futures: number; ends: number; tenth: number; half: number; income: number }
export const deaths = { tenth: 9e8, half: 4e9 } as const

/** A reading, then a panel, and so on: with as many of one as of the other, each has half of the weight, and a century that drew an odd place keeps the reading it had. */
export const inTurn = <T>({ readings, panels }: { readings: readonly T[]; panels: readonly T[] }): T[] => readings.flatMap((reading, k) => (panels[k] ? [reading, panels[k]] : [reading]))
/** Which voice a future follows, as engine.ts draws it. */
export const voiceAt = ({ seed, voices }: { seed: number; voices: number }): number => Math.floor(drawsOf({ seed: seed }).uniform('reading', 0, 0) * voices)
export function byVoice({ futures, voices }: { futures: Futures; voices: readonly Voice[] }): { all: Held; readings: Held; panels: Held; each: ({ voice: number; panel: string | null } & Held)[]; without: (voice: number) => Held } {
  const heard = Array.from({ length: futures.futures }, (_, k) => voiceAt({ seed: futures.first + k, voices: voices.length }))
  const held = (follows: (voice: number) => boolean): Held => {
    const at = heard.flatMap((voice, k) => (follows(voice) ? [k] : [])), share = (holds: (k: number) => boolean): number => at.filter(holds).length / Math.max(1, at.length)
    // Dead are kept in tens of thousands and income in hundreds of dollars. The life score is 0 where the record stops.
    const incomes = at.filter((k) => futures.living[k] !== 0).map((k) => futures.income[k]).sort((a, b) => a - b)
    return { futures: at.length, ends: share((k) => futures.living[k] === 0), tenth: share((k) => futures.dead[k] * 1e4 > deaths.tenth), half: share((k) => futures.dead[k] * 1e4 > deaths.half), income: 100 * (incomes[Math.floor(incomes.length / 2)] ?? 0) }
  }
  return {
    all: held(() => true), readings: held((voice) => voices[voice].panel === undefined), panels: held((voice) => voices[voice].panel !== undefined),
    each: voices.map((voice, at) => ({ voice: at, panel: voice.panel ?? null, ...held((other) => other === at) })), without: (voice) => held((other) => other !== voice),
  }
}
/** What a panel of the tournament of 2022 itself said of a catastrophe that kills a tenth of humanity by 2100, out of its quoted sentence; null for those that were not asked. */
export function askedTenth({ sources }: { sources: readonly { quote: string }[] }): number | null {
  const found = sources.map((source) => /(\d+)% chance of catastrophe/.exec(source.quote)).find((match) => match !== null)
  return found ? Number(found[1]) / 100 : null
}

type Side = 'all' | 'readings' | 'panels'
type Row = { name: string } & Record<Side, string>
const percent = (share: number): string => `${(100 * share).toFixed(share < 0.1 ? 1 : 0)}%`
const dollars = (value: number): string => `$${(1000 * Math.round(value / 1000)).toLocaleString('en-US')}`
/** The headlines beside each other: every century, those that follow Claude and those that follow a panel. */
export function voiceRows({ held, middle }: { held: Record<Side, Held>; middle: Middle }): Row[] {
  const { desk, voices, ever, lines } = middle
  if (desk === undefined || voices === undefined || ever.nuclear === undefined) return []
  const [desks, bombs, incomes]: Record<Side, number>[] = [
    { all: desk['2035'], readings: voices.readings.desk['2035'], panels: voices.panels.desk['2035'] }, { all: ever.nuclear.by2100, readings: voices.readings.ever.nuclear, panels: voices.panels.ever.nuclear },
    { all: lines.income.at(-1)![1], readings: voices.readings.income[1], panels: voices.panels.income[1] },
  ]
  const row = (name: string, of: (side: Side) => string): Row => ({ name: name, all: of('all'), readings: of('readings'), panels: of('panels') })
  return [
    row('Over half of humanity dies within a year', (side) => percent(held[side].ends)),
    row('Over 900 million killed by 2100', (side) => percent(held[side].tenth)),
    row('Over 4 billion killed by 2100', (side) => percent(held[side].half)),
    row('A nuclear weapon is used', (side) => percent(bombs[side])),
    row('AI does most desk work by 2035', (side) => percent(desks[side])),
    row('Income a person in 2100', (side) => dollars(incomes[side])),
  ]
}
type Handed = { panel: string; engine: string; own: string }
/** What the engine makes of the panels that were asked for a catastrophe, beside their own answer. */
export function handedOn({ each, panels }: { each: readonly ({ panel: string | null } & Held)[]; panels: readonly { panel?: string; sources?: readonly { quote: string }[] }[] }): Handed[] {
  return each.flatMap(({ panel, tenth }) => {
    const own = askedTenth({ sources: panels.find((entry) => entry.panel === panel)?.sources ?? [] })
    return panel === null || own === null ? [] : [{ panel: panel, engine: percent(tenth), own: `${Math.round(100 * own)}%` }]
  })
}
export function handedSaid({ rows }: { rows: readonly Handed[] }): string {
  if (rows.length === 0) return ''
  const said = rows.map(({ panel, engine, own }) => `in ${engine} of the centuries that follow the ${/^[A-Z][a-z]/.test(panel) ? panel.charAt(0).toLowerCase() + panel.slice(1) : panel}, who said ${own}`).join(', and ')
  return `Two of the panels were asked in 2022 for the chance of a catastrophe that kills a tenth of humanity by 2100. The engine has over 900 million killed ${said}. It was given only their answers on AI, the bomb and made epidemics. So it hands their view on. That does not show they are right.`
}
/** What the futures hold without the reading that quotes a wrong figure, beside all of them. `reading` counts from 0. */
export function withoutReading({ held, reading }: { held: Pick<ReturnType<typeof byVoice>, 'all' | 'without'>; reading: number }): string {
  const { all } = held, left = held.without(2 * reading)
  return `Without this reading, over 900 million people are killed by 2100 in ${(100 * left.tenth).toFixed(1)}% of centuries, against ${(100 * all.tenth).toFixed(1)}%, and the middle income of 2100 is ${dollars(left.income)}, against ${dollars(all.income)}.`
}
