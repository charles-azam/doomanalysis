import { withDead } from '../../model/century/measure.ts'

/** One future on the shelf. `worth` is its place from the worst to the best: the life score of 2100 with everyone killed in the century counted as 0 (withDead); below everything when the record stops. */
export type Spine = { seed: number; worth: number; stops: number | null; title: string; line: string }
/** What scripts/century/shelf.ts writes: the spines that stand on the shelf, the worst first, chosen from all the futures. `stopped` counts the futures whose record stops. `check` tells whether the engine has changed since. */
export type ShelfFile = { check: { seed: number; living: number }; futures: number; stopped: number; spines: Spine[] }

/** The place of a future in the order. A record that stops early is worse than one that stops late, and any that stops is worse than all that go on. */
export const worthOf = ({ life, dead, people, stops }: { /** The life score of 2100, out of 100. */ life: number; dead: number; people: number; stops: number | null }): number => (stops === null ? withDead({ life: life, dead: dead, people: people }) : -1000 + stops - 2025)
