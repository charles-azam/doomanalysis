import type { Century } from './setup.ts'

/** The five levels of research/century/tests.md. */
export const levels = [
  { level: 1, name: 'Limited', from: 0, says: 'under 1% of humanity' },
  { level: 2, name: 'Serious', from: 0.01, says: '1 to 10%' },
  { level: 3, name: 'Severe', from: 0.1, says: '10 to 50%' },
  { level: 4, name: 'Global catastrophe', from: 0.5, says: 'over 50%, and the world recovers' },
  { level: 5, name: 'Doom', from: 0.9, says: 'no recovery, or the end of human control' },
] as const
export type Level = 1 | 2 | 3 | 4 | 5
export const levelOfShare = (share: number): Level => (share < 0.01 ? 1 : share < 0.1 ? 2 : share < 0.5 ? 3 : 4)

/** The worst level a century reaches: by its dead over any ten years, by the people who have lost decent living conditions, and by both together. */
export function levelOf({ run }: { run: Pick<Century, 'world' | 'stopped' | 'ending'> }): { dead: Level; lost: Level; both: Level; deadMost: number; lostMost: number } {
  const lived = run.world.filter(({ year }) => run.stopped === null || year < run.stopped)
  const deadMost = Math.max(...lived.map(({ killed10 }) => killed10)), lostMost = Math.max(...lived.map(({ lost }) => lost)), bothMost = Math.max(...lived.map(({ killed10, lost }) => killed10 + lost))
  // Nothing is simulated after more than half of all people died in a year. Whether such a world recovers is judged: it does unless nine in ten are dead. Machines that take over leave no way back.
  if (run.stopped !== null) {
    const before = lived[lived.length - 1]?.pop ?? 1, after = run.world.find(({ year }) => year === run.stopped)?.pop ?? 0
    const end: Level = run.ending === 'machines' || after < before * 0.1 ? 5 : 4
    return { dead: end, lost: levelOfShare(lostMost), both: end, deadMost: 1, lostMost: lostMost }
  }
  return { dead: levelOfShare(deadMost), lost: levelOfShare(lostMost), both: levelOfShare(bothMost), deadMost: deadMost, lostMost: lostMost }
}
