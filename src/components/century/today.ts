import { wordingOf, wordings } from '../../model/century/offices.ts'
import { homes } from './homes.ts'
import type { Spine } from './shelf.ts'

/**
 * Which future comes first, and which next. The first one dealt on a day is the same for everybody: the histories written in full that reach 2100 take turns, one a day.
 * After it a future is dealt at random, never with a frame story that this browser has already opened, nor in the wording of one of the last five.
 */
const register = (seed: number): boolean => homes[seed]?.register ?? false

/** The futures that take turns: written in full, and long enough to hold a whole life. The books of an office with a register stand as far apart as their number lets them. */
export function turnsOf({ spines }: { spines: Spine[] }): number[] {
  const whole = spines.filter((spine) => spine.stops === null && homes[spine.seed] !== undefined).map((spine) => spine.seed).reverse()
  const voices = whole.filter((seed) => !register(seed)), logs = whole.filter(register)
  const place = (list: number[], from: number): { seed: number; at: number }[] => list.map((seed, k) => ({ seed: seed, at: (k + from) / list.length }))
  return [...place(voices, 0.25), ...place(logs, 0.75)].sort((a, b) => a.at - b.at).map((entry) => entry.seed)
}

/** The first of them came on 24 December 2026. The day is the one on the reader's own calendar, the date that the page prints. */
const first = Date.UTC(2026, 11, 24)
export function futureOf({ turns, date }: { turns: number[]; date: Date }): number {
  const days = Math.round((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - first) / 86_400_000)
  return turns[((days % turns.length) + turns.length) % turns.length]
}
/** The futures of the day before and of the day after. */
export function beside({ turns, date }: { turns: number[]; date: Date }): { before: number; after: number } {
  const on = (days: number): number => futureOf({ turns: turns, date: new Date(date.getFullYear(), date.getMonth(), date.getDate() + days) })
  return { before: on(-1), after: on(1) }
}
/** 24 December 2026. */
export const dateSaid = ({ date }: { date: Date }): string => `${date.getDate()} ${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][date.getMonth()]} ${date.getFullYear()}`

/** A future at random that nobody has written out, with a frame story this browser has not opened. Once all of them have been opened, any but the last ones. */
export function anotherFuture({ futures, written, opened, frameOf, luck = Math.random }: {
  futures: number; written: number[]; /** The futures this browser has opened, the last one last. */ opened: number[]
  /** The frame story in which the program tells a future. */ frameOf: (asked: { seed: number }) => string | number; luck?: () => number
}): number {
  const told = opened.filter((seed) => !written.includes(seed)), deal = (): number => 1 + Math.floor(luck() * futures)
  // The frames opened longest ago come back first.
  for (let kept = told.length; kept >= 0; kept -= Math.max(1, Math.ceil(kept / 4))) {
    const last = told.slice(told.length - kept), seen = new Set(last.map((seed) => frameOf({ seed: seed })))
    // The sentences written for all histories come in as many wordings. Those of the last ones are fresh in the reader’s mind.
    const fresh = new Set(last.slice(1 - wordings).map((seed) => wordingOf({ seed: seed })))
    for (let k = 0; k < 400; k++) { const seed = deal(); if (!written.includes(seed) && !opened.includes(seed) && !seen.has(frameOf({ seed: seed })) && !fresh.has(wordingOf({ seed: seed }))) return seed }
  }
  return deal()
}

/**
 * What to read after a history: first those that this browser has neither opened nor offered yet, then those offered longest ago, and those already opened last. Never two offices
 * with a register in a row, the history just read among them. A history told by the program begins its offers at a place of its own, so that not all of them end on the same two.
 */
export function nextOf({ written, seed, opened, offered = [], count = 2 }: { written: number[]; seed: number; opened: number[]; /** Those offered under other last pages, the last ones last. */ offered?: number[]; count?: number }): number[] {
  const own = written.indexOf(seed), from = own < 0 ? seed % written.length : own + 1, around = [...written.slice(from), ...written.slice(0, from)].filter((entry) => entry !== seed)
  const tier = (entry: number): number => (opened.includes(entry) ? 2 : offered.includes(entry) ? 1 : 0), since = (entry: number): number => (tier(entry) === 2 ? opened : offered).lastIndexOf(entry)
  const order = [...around].sort((a, b) => tier(a) - tier(b) || since(a) - since(b))
  const row: number[] = []
  while (row.length < count) {
    const last = row.at(-1) ?? seed, left = order.filter((entry) => !row.includes(entry)), first = left.filter((entry) => tier(entry) === tier(left[0]))
    // After a voice comes a register, so that the voices last as long as they can.
    const next = register(last) ? left.find((entry) => !register(entry)) : (first.find(register) ?? left[0])
    if (next === undefined) break
    row.push(next)
  }
  return row
}

/** The next future of a reader who asks for another: a history written in full that this browser has not opened, and one told by the program once all of them have been. */
export function anotherOf({ written, seed, opened, deal }: { written: number[]; seed: number; opened: number[]; deal: () => number }): number {
  const left = written.filter((entry) => entry !== seed && !opened.includes(entry))
  return left.length === 0 ? deal() : nextOf({ written: written, seed: seed, opened: opened, count: 1 })[0]
}

/** Where a stranger begins: the one whose first sentence stands on the first screen, and after the book of the day the strongest, a love story and a dark one. Each gives way to the next of its row once it has been opened, or on the day on which it is today's future. */
const ways: { kind: string; seed: number }[][] = [
  [{ kind: 'Funny', seed: 366 }, { kind: 'Funny', seed: 887 }, { kind: 'Funny', seed: 1270 }],
  [{ kind: 'Solemn', seed: 242 }, { kind: 'Moving', seed: 377 }, { kind: 'Grave', seed: 1256 }],
  [{ kind: 'A love story', seed: 9694 }, { kind: 'Warm', seed: 585 }, { kind: 'Warm', seed: 379 }],
  [{ kind: 'Dark', seed: 1968 }, { kind: 'Dark', seed: 1093 }, { kind: 'Tense', seed: 6873 }],
]
export function waysOf({ written, opened, today = null }: { written: number[]; opened: number[]; /** The future of the day, which stands on the page already. */ today?: number | null }): { kind: string; seed: number }[] {
  return ways.flatMap((row) => { const all = row.filter(({ seed }) => written.includes(seed) && seed !== today), way = all.find(({ seed }) => !opened.includes(seed)) ?? all[0]; return way === undefined ? [] : [way] })
}
