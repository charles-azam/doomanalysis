import type { Response } from '../../src/model/century/engine.ts'
import type { Work } from '../../src/model/century/jobs.ts'
import type { Century, Setup } from '../../src/model/century/setup.ts'

/**
 * The ways in which pass.ts plays the futures numbered from 1. The first three are the futures of the site. `later` draws the year of AI from what the voices expect.
 * `drawn` does so under the rules by which growth was set, and `bare` with nothing added to growth. The last three spare the world the slow dangers of dangers.ts.
 */
export const arms = {
  severe: { response: 'severe', work: 'agi', spared: false }, mild: { response: 'mild', work: 'agi', spared: false }, extreme: { response: 'extreme', work: 'agi', spared: false },
  later: { response: 'severe', work: 'later', spared: false }, drawn: { response: 'severe', work: 'drawn', spared: false }, bare: { response: 'severe', work: 'drawn', spared: false },
  'severe spared': { response: 'severe', work: 'agi', spared: true }, 'mild spared': { response: 'mild', work: 'agi', spared: true }, 'extreme spared': { response: 'extreme', work: 'agi', spared: true },
} as const satisfies Record<string, { response: Response; work: Work; spared: boolean }>
export type Arm = keyof typeof arms
/** The bodies and the fear of a country at the end of the last year, which only parts.ts asks for. */
export type Look = { at: number; safe: number; fear: number }
export type Seen = { run: Century; seed: number; looks: Look[] }
export type Batch = { arm: Arm; first: number; count: number }
/** What one script counts on the futures. Every worker opens it once, starts it for each batch and hands its part over at the end; `write` puts the parts together and returns the names of the files it wrote. */
export type Counter<Part> = {
  /** How many futures it wants of each arm, when `futures` are asked for. */
  needs: (futures: number) => Partial<Record<Arm, number>>
  open: (given: { setup: Setup }) => { start: (batch: Batch) => (seen: Seen) => void; part: () => Part }
  write: (given: { parts: Part[]; futures: number; folder: string; setup: Setup }) => string[]
}
