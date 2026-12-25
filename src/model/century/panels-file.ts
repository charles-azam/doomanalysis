import type { Judgement } from './setup.ts'

/** When AI outperforms strong professionals at nine tenths of what they do without their hands, as a panel sees it: the chance that it comes by 2100 and, if it does, the years by which it has with these chances. */
export type Timing = { before2100: number; years: [at: number, year: number][] }
/** What a panel may not have been asked. The field then takes the middle of the readings. */
export const openNames = { terminal: 'how many escapes of AI end humanity', nuclear: 'nuclear weapons', made: 'made epidemics', madeLater: 'made epidemics after 2045', robots: 'the billionth robot', misuse: 'a country taken over with AI', taiwan: 'Taiwan' } as const
export type Open = keyof typeof openNames
/** A panel of forecasters written as a reading (scripts/century/panels.ts), with what it said itself. */
export type Panel = Judgement & {
  panel: string; people: string; asked: string
  /** `growth`: output of the United States from 2045 to 2049, in per cent a year: in all, and if progress to 2030 is slow, moderate or rapid. `year` is that of the survey the dates come from. */
  says: { timing: Timing; growth: Record<'all' | 'steady' | 'fast' | 'explosive', number>; year: number }
  reasons: string[]
  silent: Open[]
  sources: { title: string; url: string; quote: string }[]
}

/** The chance a panel gives to AI doing nine tenths of that work by a year: in a line between the years it named, and from nothing in 2025. */
export function chanceBy({ timing, year }: { timing: Timing; year: number }): number {
  const points: [number, number][] = [[0, 2025], ...timing.years, [1, 2100]], next = points.findIndex(([, known]) => known >= year)
  if (next <= 0) return next === 0 ? 0 : timing.before2100
  const [[before, first], [after, last]] = [points[next - 1], points[next]]
  return timing.before2100 * (before + ((after - before) * (year - first)) / (last - first))
}
