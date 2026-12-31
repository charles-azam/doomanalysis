import middleFile from '../../data/century/middle-drawn.json' with { type: 'json' }
import projections from '../../data/century/projections.json' with { type: 'json' }
import { inWords } from './measure.ts'
import type { Middle } from './middle-file.ts'

type Told = { /** What the rule fitted on the past gives, and what the published futures have, in the middle of those where AI does not explode: growth in per cent a year and income a person in 2100. */ rule: { growth: number; income: number }; set: { growth: number; income: number }; /** The published sources that the setting follows, in per cent a year from 2025 to 2100. */ aims: number[] }
const dollars = (value: number): string => `$${(1000 * Math.round(value / 1000)).toLocaleString('en-US')}`
/** The level of growth, which is set by hand, told from the rule to the setting and never back. The two directions, of growth and of income, are read from the figures. */
export function growthWords({ rule, set, aims }: Told): string {
  const up = set.growth > rule.growth, more = 1000 * (Math.round(set.income / 1000) - Math.round(rule.income / 1000))
  const first = `The rule fitted on the past gives ${rule.growth.toFixed(2)}% growth a year in the middle of a separate set of futures, those that draw the year of AI and where it does not explode.`
  const sources = `Each century takes one of ${inWords(aims.length)} published sources, from ${Math.min(...aims).toFixed(2)}% to ${Math.max(...aims).toFixed(2)}%.`
  if (Math.abs(set.growth - rule.growth) < 0.05) return `${first} ${sources} That moves the middle little.`
  const income = more === 0 ? 'The middle income in 2100 stays the same.' : `That ${more > 0 ? 'adds' : 'takes'} ${dollars(Math.abs(more))} ${more > 0 ? 'to' : 'from'} their middle income in 2100: ${dollars(set.income)} a person, not ${dollars(rule.income)}.`
  return `${first} ${sources} We ${up ? 'raised' : 'lowered'} it to ${set.growth.toFixed(2)}% with them. ${income}`
}
/** The published sources of growth: what each has to 2050 and after it, over the 75 years, and the share of the centuries that take it. */
export const growthSources = (projections as { id: string; who: string; aim?: number[]; weight?: number }[]).flatMap(({ id, who, aim, weight }) => (aim && weight ? [{ id: id, who: who, aim: aim, whole: (25 * aim[0] + 50 * aim[1]) / 75, weight: weight }] : []))
const { bare, tame } = middleFile as unknown as Middle
/** The same sentence for every page that tells it. Empty while the file lacks one of the two. */
export const growthSet = bare?.tame?.growth === undefined || tame?.growth === undefined ? '' : growthWords({
  rule: { growth: bare.tame.growth[1], income: bare.tame.income[1] }, set: { growth: tame.growth[1], income: tame.income[1] }, aims: growthSources.map(({ whole }) => whole),
})
