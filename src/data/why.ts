import type { Question, Stored } from '../model/ask.ts'
import type { ChainId } from '../model/chain.ts'
import { causeIds, standardKeys, withSiYear, type Calm, type Regime, type Summary } from '../model/futures.ts'
import type { OutcomeKey, RootCause } from '../model/types.ts'
import { chainMeta, levelText, outcomeText } from './chain-meta.ts'
import { calms, causeText, eventText, linkList, questionId, questions, regimes, siYears } from './questions.ts'

/**
 * Where a figure of the site comes from, shown when it is clicked: the questions Jev was asked, word for word, what
 * it answered in each form, and the arithmetic or simulation that turns the answers into the figure.
 */
export type WhyRow = { label: string; value: number; forms: { name: string; value: number }[] }
export type WhyAsked = { question: string; option: string | null; given: string[]; rows: WhyRow[]; chains: ChainId[]; facts: number }
export type Why = { id: string; figure: number; title: string; line: string; asked: WhyAsked[]; then: string[]; see: { label: string; why: string }[] }

const formName: Record<string, string> = { plain: 'Plainly', 'facts reversed': 'Facts reversed', opposite: 'Turned around', 'options reversed': 'Options reversed', 'scale reversed': 'Scale reversed' }
export const formNames = Object.values(formName)
const regimeLabel: Record<Regime, string> = { with: `Superintelligence from ${withSiYear}`, without: 'No superintelligence before 2100' }
const regimeGiven = new Set([`Superintelligence exists from ${withSiYear} on.`, 'No superintelligence exists before 2100.'])
const calmLabel: Record<Calm, string> = { calm: 'Worst under 1% of humanity', level2: 'Worst 1% to 10%', level3: 'Worst 10% to 50%' }
const percent = (share: number): string => `${(share * 100).toFixed(share < 0.1 ? 1 : 0)}%`

const questionOf = ({ id }: { id: string }): Question => {
  const found = questions.find((question) => question.id === id)
  if (found === undefined) throw new Error(`no question ${id}`)
  return found
}
/** One row of answers: the average and each form's reading, through `pick` (one number of the stored answer). */
const rowOf = ({ label, answer, pick }: { label: string; answer: Stored | undefined; pick: (value: number[]) => number }): WhyRow[] =>
  answer === undefined ? [] : [{ label: label, value: pick(answer.value), forms: answer.forms.map((form) => ({ name: formName[form.name] ?? form.name, value: pick(form.value) })) }]
const given = (question: Question): string[] => question.assume.filter((line) => !regimeGiven.has(line))
const factsOf = ({ stored, ids }: { stored: Record<string, Stored>; ids: string[] }): number => Math.max(0, ...ids.map((id) => stored[id]?.facts ?? 0))

/** The chance that the worst catastrophe reaches `level` or worse, from a stored answer over levels 0 to 5. */
const reaching = (level: number) => (value: number[]) => value.slice(level).reduce((a, b) => a + b, 0)

export function whyDoom({ stored, summary }: { stored: Record<string, Stored>; summary: Summary }): Why {
  const levels = questionOf({ id: questionId.levels('with') })
  const si = questionOf({ id: questionId.si(2100) })
  return {
    id: 'doom',
    figure: summary.outcomes.doom,
    title: 'P(doom) by 2100',
    line: 'Share of the simulated futures whose worst catastrophe ends humanity or leaves it with no recovery within a century',
    asked: [
      {
        question: levels.thresholds?.[4].yes ?? '',
        option: null,
        given: [],
        rows: regimes.flatMap((regime) => rowOf({ label: regimeLabel[regime], answer: stored[questionId.levels(regime)], pick: reaching(5) })),
        chains: levels.chains,
        facts: factsOf({ stored: stored, ids: regimes.map((regime) => questionId.levels(regime)) }),
      },
      { question: si.ask, option: null, given: [], rows: rowOf({ label: '', answer: stored[si.id], pick: (value) => value[0] }), chains: si.chains, facts: stored[si.id]?.facts ?? 0 },
    ],
    then: [`${summary.futures.toLocaleString('en-US')} futures drawn year by year from these chances: ${percent(summary.outcomes.doom)} end in doom, ${percent(summary.withSi.outcomes.doom)} of those where superintelligence arrives and ${percent(summary.withoutSi.outcomes.doom)} of the others.`],
    see: [{ label: 'When superintelligence arrives', why: 'si' }, ...causeIds.map((cause) => ({ label: `Doom started by ${causeText[cause].name}`, why: `cause-${cause}-5` }))],
  }
}

export function whySi({ stored, summary }: { stored: Record<string, Stored>; summary: Summary }): Why {
  return {
    id: 'si',
    figure: summary.si,
    title: 'Superintelligence arrives',
    line: 'Share of the simulated futures in which superintelligence exists before 2100',
    asked: siYears.map((year) => {
      const question = questionOf({ id: questionId.si(year) })
      return { question: question.ask, option: null, given: [], rows: rowOf({ label: '', answer: stored[question.id], pick: (value) => value[0] }), chains: question.chains, facts: stored[question.id]?.facts ?? 0 }
    }),
    then: [`Each future draws the year superintelligence arrives from these three chances: it arrives in ${percent(summary.si)} of them.`],
    see: [{ label: 'P(doom)', why: 'doom' }],
  }
}

export function whyCause({ stored, summary, cause, level }: { stored: Record<string, Stored>; summary: Summary; cause: RootCause; level: number }): Why {
  const index = causeIds.indexOf(cause)
  const question = questionOf({ id: questionId.cause(level, 'with') })
  const share = summary.byCause[level - 2][cause]
  const total = summary.atLeast[level - 1]
  const what = level === 5 ? 'doom' : `level ${level} or worse`
  return {
    id: `cause-${cause}-${level}`,
    figure: share,
    title: level === 5 ? `Doom started by ${causeText[cause].name}` : `${causeText[cause].name}: level ${level} or worse`,
    line: `Share of all the simulated futures whose worst catastrophe reaches ${what} with a chain of events that starts here`,
    asked: [
      {
        question: question.ask,
        option: question.options?.[index].text ?? null,
        given: given(question),
        rows: regimes.flatMap((regime) => rowOf({ label: regimeLabel[regime], answer: stored[questionId.cause(level, regime)], pick: (value) => value[index] })),
        chains: question.chains,
        facts: factsOf({ stored: stored, ids: regimes.map((regime) => questionId.cause(level, regime)) }),
      },
    ],
    then: [`Six other options, one per cause, share the rest. Each future that reaches ${what} takes its cause from these shares: ${percent(share)} of all futures, ${percent(total > 0 ? share / total : 0)} of those that reach ${what}.`],
    see: [{ label: level === 5 ? 'P(doom)' : `Level ${level} or worse`, why: level === 5 ? 'doom' : `level-${level}` }],
  }
}

export function whyLevel({ stored, summary, level }: { stored: Record<string, Stored>; summary: Summary; level: number }): Why {
  const question = questionOf({ id: questionId.levels('with') })
  return {
    id: `level-${level}`,
    figure: summary.atLeast[level - 1],
    title: `Level ${level}${level < 5 ? ' or worse' : ''}: ${levelText[level]}`,
    line: 'Share of the simulated futures whose worst catastrophe between 2026 and 2100 reaches this level',
    asked: [
      {
        question: question.thresholds?.[level - 1].yes ?? '',
        option: null,
        given: [],
        rows: regimes.flatMap((regime) => rowOf({ label: regimeLabel[regime], answer: stored[questionId.levels(regime)], pick: reaching(level) })),
        chains: question.chains,
        facts: factsOf({ stored: stored, ids: regimes.map((regime) => questionId.levels(regime)) }),
      },
    ],
    then: [
      'The five levels are asked in one request; a level is never given a higher chance than the one below it.',
      `${summary.futures.toLocaleString('en-US')} futures: ${percent(summary.atLeast[level - 1])} reach it. Its colours are where the chain of events starts.`,
    ],
    see: level === 2 ? causeIds.map((cause) => ({ label: causeText[cause].name, why: `cause-${cause}-2` })) : [],
  }
}

export function whyOutcome({ stored, summary, outcome }: { stored: Record<string, Stored>; summary: Summary; outcome: Exclude<OutcomeKey, 'doom'> }): Why {
  const index = standardKeys.indexOf(outcome)
  const standard = questionOf({ id: questionId.standard('with', 'calm') })
  const levels = questionOf({ id: questionId.levels('with') })
  const robots = questionOf({ id: questionId.event('robots', 'with', 2100) })
  const asked: WhyAsked[] = [
    {
      question: standard.ask,
      option: standard.criteria?.[index] ?? null,
      given: [],
      rows: regimes.flatMap((regime) => calms.flatMap((calm) => rowOf({ label: `${calmLabel[calm]} · ${regime === 'with' ? 'superintelligence' : 'none'}`, answer: stored[questionId.standard(regime, calm)], pick: (value) => value[index] / value.reduce((a, b) => a + b, 0) }))),
      chains: standard.chains,
      facts: factsOf({ stored: stored, ids: regimes.flatMap((regime) => calms.map((calm) => questionId.standard(regime, calm))) }),
    },
  ]
  if (outcome === 'collapse')
    asked.unshift({
      question: levels.thresholds?.[3].yes ?? '',
      option: null,
      given: [],
      rows: regimes.flatMap((regime) => rowOf({ label: regimeLabel[regime], answer: stored[questionId.levels(regime)], pick: (value) => value[4] })),
      chains: levels.chains,
      facts: factsOf({ stored: stored, ids: regimes.map((regime) => questionId.levels(regime)) }),
    })
  if (outcome === 'abundance')
    asked.push({
      question: robots.ask,
      option: null,
      given: [],
      rows: regimes.flatMap((regime) => rowOf({ label: regimeLabel[regime], answer: stored[questionId.event('robots', regime, 2100)], pick: (value) => value[0] })),
      chains: robots.chains,
      facts: factsOf({ stored: stored, ids: regimes.map((regime) => questionId.event('robots', regime, 2100)) }),
    })
  return {
    id: `outcome-${outcome}`,
    figure: summary.outcomes[outcome],
    title: outcomeText[outcome].name,
    line: outcomeText[outcome].text,
    asked: asked,
    then: [
      ...(outcome === 'collapse' ? ['A future whose worst catastrophe hits more than half of humanity, recovery possible, ends in collapse (only the share of exactly level 4 is shown; level 5 is doom).'] : []),
      'Below level 4, a future takes how people live in 2100 from these answers, by how bad its worst catastrophe was; the answer with superintelligence counts in proportion to how long it has existed.',
      ...(outcome === 'abundance' ? [`Abundance also needs more than a billion humanoid robots in service; without them it counts as better.`] : []),
      `${summary.futures.toLocaleString('en-US')} futures: ${percent(summary.outcomes[outcome])} end so.`,
    ],
    see: [{ label: 'P(doom)', why: 'doom' }],
  }
}

export function whyLink({ stored, from, to }: { stored: Record<string, Stored>; from: (typeof linkList)[number]['from']; to: (typeof linkList)[number]['to'] }): Why {
  const link = linkList.find((entry) => entry.from === from && entry.to === to)
  const name = (end: string): string => (end === 'si' ? 'Superintelligence' : end === 'robots' || end === 'energy' || end === 'chips' ? eventText[end].name : causeText[end as RootCause].name)
  const sides = (['yes', 'no'] as const).map((side) => questionOf({ id: questionId.link(from, to, side) }))
  return {
    id: `link-${from}-${to}`,
    figure: stored[sides[0].id]?.value[0] ?? 0,
    title: `${name(from)} → ${name(to)}`,
    line: link?.label ?? '',
    asked: sides.map((question) => ({ question: question.ask, option: null, given: question.assume, rows: rowOf({ label: '', answer: stored[question.id], pick: (value) => value[0] }), chains: question.chains, facts: stored[question.id]?.facts ?? 0 })),
    then: ['In the simulation the link makes the second more likely in the years after the first happens; the chances of each are then scaled so that every answer of Jev comes back out.'],
    see: [],
  }
}

/** Every explanation of the home page, once each. */
export function homeWhys({ stored, summary }: { stored: Record<string, Stored>; summary: Summary }): Why[] {
  return [
    whyDoom({ stored: stored, summary: summary }),
    whySi({ stored: stored, summary: summary }),
    ...[2, 5].flatMap((level) => causeIds.map((cause) => whyCause({ stored: stored, summary: summary, cause: cause, level: level }))),
    ...[2, 3, 4, 5].map((level) => whyLevel({ stored: stored, summary: summary, level: level })),
    ...(['abundance', 'better', 'stagnation', 'decline', 'collapse'] as const).map((outcome) => whyOutcome({ stored: stored, summary: summary, outcome: outcome })),
    ...linkList.map((link) => whyLink({ stored: stored, from: link.from, to: link.to })),
  ]
}

export const chainLinks = (chains: ChainId[]): { label: string; href: string }[] => chains.map((chain) => ({ label: chainMeta[chain].name, href: `/${chain}/` }))
