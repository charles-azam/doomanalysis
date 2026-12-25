import type { Disasters } from './setup.ts'

/** How many a great earthquake, flood or storm kills, told in multiples of the least that enters the fit (scripts/century/disasters.py): the sizes on record up to `tail.from`, and a Pareto law above it that ends at `top`. */
type Kind = Disasters['kinds'][keyof Disasters['kinds']]

/** The most that one can kill in a country, in multiples of `least`: the deadliest of its kind in history, and the largest share of a people that any has killed. */
export function topOf({ kind, worst, people, least }: { kind: Kind; worst: number; people: number; least: number }): number {
  return Math.min(kind.tail.most, people * worst) / least
}
/** The part of the disasters of a kind that kills at least `times` the least. */
export function shareOver({ kind, times, top }: { kind: Kind; times: number; top: number }): number {
  const { from, share, shape } = kind.tail
  if (times > top) return 0
  if (times <= from || top <= from) return kind.sizes.filter((size) => size >= times).length / kind.sizes.length
  const end = (from / top) ** shape
  return (share * ((from / times) ** shape - end)) / (1 - end)
}
/** The size at a place between 0 and 1. */
export function sizeAt({ kind, place, top }: { kind: Kind; place: number; top: number }): number {
  const { from, share, shape } = kind.tail
  if (place >= 1 - share && top > from) return from * (1 - ((place - 1 + share) / share) * (1 - (from / top) ** shape)) ** (-1 / shape)
  const low = [...kind.sizes.filter((size) => size < from), from], at = Math.min(1, place / (1 - share)) * (low.length - 1), under = Math.min(low.length - 2, Math.floor(at))
  return Math.min(top, low[under] * (low[under + 1] / low[under]) ** (at - under))
}
