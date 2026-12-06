import { nodeFigures, weakestFirst, type Chain, type ChainId } from './chain.ts'
import { formatMeasure, formatPercent } from './world.ts'

/**
 * How a question is put to a decision model, and how its answers are read back.
 * The model receives the quoted facts of the chains the question names, the figures computed from them (it is
 * weak at arithmetic, so the code does the arithmetic), any assumption, and one narrow question: a yes/no
 * statement ("noul"), one ordered scale ("score"), one pick among options ("choice"), or one yes/no statement
 * per danger level ("levels"). Each question is asked in several forms, because these models answer the same
 * request the same way every time: the spread between forms is the honest error bar.
 *
 * A danger level is not asked as a scale. Asked "how bad is the worst catastrophe that starts with war", Jev
 * graded how bad such a catastrophe would be (a nuclear war: more than half of humanity) and gave no weight to
 * it not happening. Asked whether each level is reached, it answers with a chance.
 */

export type Question = {
  id: string
  kind: 'noul' | 'score' | 'choice' | 'levels' | 'grid' | 'horizons' | 'series'
  /** The chains whose facts are sent. */
  chains: ChainId[]
  /** Lines the model must take as given. */
  assume: string[]
  /**
   * The statement to judge, the question the scale answers, or what the levels measure. For a grid, what is added to
   * every case; empty when `note` says it once for all.
   */
  ask: string
  /** For a grid: a line said once, after what is taken as given, instead of in every case. */
  note?: string
  /** For a yes/no statement: the opposite statement. A yes to it is a no. */
  askNot?: string
  /** For a scale: its levels, from the first index up. */
  criteria?: string[]
  /** For a pick: the options, in the order the answer is stored. */
  options?: { id: string; text: string }[]
  /** For danger levels: that level 1, 2, 3, 4 and 5 is reached, each with its opposite. */
  thresholds?: { yes: string; no: string }[]
  /** For horizons: that the thing has happened by each date, earliest first, each with its opposite. The answer is the chance by each date. */
  horizons?: { yes: string; no: string }[]
  /**
   * For a series: several things asked in one request, each with its statements by each date, earliest first (or a
   * single date). The answer is each thing's chances by each date, one thing after the other.
   */
  series?: { id: string; horizons: { yes: string; no: string }[] }[]
  /** For a grid: the same pick among `options`, asked once per case, all in one request. The answer is each case's shares, case after case. */
  cases?: { id: string; text: string }[]
  /** Quoted lines sent besides the chains' facts (a country's rows, a list of conflicts). */
  quotes?: string[]
  /** Figures computed from those lines, sent with the chains' computed figures. */
  computed?: string[]
}

type Asked = { type: 'noul' | 'score' | 'choice'; instructions: string; criteria?: string[] | Record<string, string> }
export type RequestBody = { model: string; state: string; questions: Record<string, Asked> }
export type RawAnswer = { type: string; noul?: number; score?: number; probabilities?: Record<string, number> }
export type Form = { name: 'plain' | 'facts reversed' | 'opposite' | 'scale reversed' | 'options reversed'; body: RequestBody; read: (answers: Record<string, RawAnswer>) => number[] | undefined }
/**
 * One question's stored answer: a chance of yes (one number), a chance per level or per option, with each form's reading.
 * For danger levels a form also keeps what Jev said to each of its five statements, before they are put in order.
 */
export type Stored = { id: string; value: number[]; forms: { name: string; value: number[]; said?: number[] }[]; spread: number; facts: number }

/** What a model said to each yes/no statement of a request, in the order they were asked; empty if it is not that. */
export const saidTo = ({ body, answers }: { body: RequestBody; answers: Record<string, RawAnswer> }): number[] => {
  const said = Object.keys(body.questions).map((key) => (answers[key]?.type === 'noul' ? answers[key].noul : undefined))
  return said.length > 1 && said.every((value) => value !== undefined) ? (said as number[]) : []
}

const definitions = [
  'Superintelligence: AI that outperforms the best humans at virtually every cognitive task.',
  'A catastrophe is measured by the share of humanity that it kills or leaves lastingly without decent living conditions.',
]

/**
 * Every fact of one chain as a line, the figures that name a holder first (weakest node first), then the figures
 * computed from them: each holder's share and each measure, the top node first, then the nodes weakest first.
 * Nothing is left out: the model reads every quote the chain's page shows.
 */
export function factLines({ chain }: { chain: Chain }): { facts: string[]; computed: string[] } {
  const ranked = weakestFirst({ chain: chain })
  const top = chain.nodes.find((node) => node.id === chain.top)
  const nodes = [...(top === undefined ? [] : [{ node: top, figures: nodeFigures({ chain: chain, node: top }) }]), ...ranked]
  const order = new Map<string, number>()
  for (const { node } of ranked) for (const holder of node.holders) if (!order.has(holder.factId)) order.set(holder.factId, order.size)
  const facts = [...chain.facts]
    .sort((a, b) => (order.get(a.id) ?? 1e6) - (order.get(b.id) ?? 1e6))
    .map((fact) => `Wikipedia, "${fact.source.article}" (${fact.source.date})${fact.header === undefined ? '' : `, table row under [${fact.header}]`}: ${fact.quote}`)
  const computed: string[] = []
  for (const { node, figures } of nodes) {
    for (const { holder, share } of figures.holders) if (share !== null && node.holderLabel !== undefined) computed.push(`${node.name}: ${holder.who ?? holder.place} holds ${formatPercent({ share: share })} of ${node.holderLabel}.`)
    for (const { measure, value } of figures.measures) computed.push(`${node.name}. ${measure.label}: ${formatMeasure({ kind: measure.kind, value: value })}.`)
  }
  return { facts: facts, computed: computed }
}

const chainsOf = ({ question, chains }: { question: Question; chains: Chain[] }): Chain[] => question.chains.map((id) => chains.find((chain) => chain.id === id)).filter((chain): chain is Chain => chain !== undefined)

/** The quoted lines a question sends, each once: a sentence that carries two figures, or sits in two chains, is one line. */
export const quotedLines = ({ question, chains, extra }: { question: Question; chains: Chain[]; extra: string[] }): string[] => [
  ...new Set([...chainsOf({ question: question, chains: chains }).flatMap((chain) => factLines({ chain: chain }).facts), ...(question.quotes ?? []), ...extra]),
]

export function stateText({ question, chains, extra, reversed }: { question: Question; chains: Chain[]; extra: string[]; reversed: boolean }): string {
  const facts = quotedLines({ question: question, chains: chains, extra: extra })
  const ordered = reversed ? [...facts].reverse() : facts
  const computed = [...new Set([...chainsOf({ question: question, chains: chains }).flatMap((chain) => factLines({ chain: chain }).computed), ...(question.computed ?? [])])]
  return [
    'Facts quoted word for word from English Wikipedia. Read them with what you know.',
    ...ordered.map((line, index) => `[${index + 1}] ${line}`),
    ...(computed.length === 0 ? [] : ['', 'Figures computed from these facts by arithmetic:', ...computed.map((line) => `- ${line}`)]),
    '',
    'Definitions:',
    ...definitions.map((line) => `- ${line}`),
    ...(question.assume.length === 0 ? [] : ['', 'Take as given:', ...question.assume.map((line) => `- ${line}`)]),
    ...(question.note === undefined ? [] : ['', question.note]),
  ].join('\n')
}

/** The number of quoted lines a question sends. */
export const factCount = ({ question, chains, extra }: { question: Question; chains: Chain[]; extra: string[] }): number => quotedLines({ question: question, chains: chains, extra: extra }).length

const levels = ({ answer, count }: { answer: RawAnswer; count: number }): number[] | undefined => {
  if (answer.type !== 'score') return undefined
  if (answer.probabilities !== undefined) {
    const shares = Array.from({ length: count }, (_, index) => answer.probabilities?.[String(index)] ?? 0)
    const total = shares.reduce((a, b) => a + b, 0)
    return total > 0 ? shares.map((share) => share / total) : undefined
  }
  if (answer.score === undefined) return undefined
  // Only a continuous score: split it between the two nearest levels.
  const low = Math.min(count - 1, Math.max(0, Math.floor(answer.score)))
  const part = Math.min(1, Math.max(0, answer.score - low))
  return Array.from({ length: count }, (_, index) => (index === low ? 1 - part : index === low + 1 ? part : 0))
}

/**
 * Six danger levels from the chances that level 1, 2, 3, 4 and 5 is reached. Reaching a level means reaching every
 * level below it, so the chances must not rise from one level to the next; where they do, the levels involved
 * share their average (pool adjacent violators). Level 0 is what is left.
 */
export function levelsFromThresholds({ reached }: { reached: number[] }): number[] {
  const blocks: { sum: number; count: number }[] = []
  for (const chance of reached.map((value) => Math.min(1, Math.max(0, value)))) {
    blocks.push({ sum: chance, count: 1 })
    while (blocks.length > 1 && blocks[blocks.length - 2].sum / blocks[blocks.length - 2].count < blocks[blocks.length - 1].sum / blocks[blocks.length - 1].count) {
      const last = blocks.pop() as { sum: number; count: number }
      blocks[blocks.length - 1] = { sum: blocks[blocks.length - 1].sum + last.sum, count: blocks[blocks.length - 1].count + last.count }
    }
  }
  const falling = blocks.flatMap((block) => Array.from({ length: block.count }, () => block.sum / block.count))
  return [1, ...falling].map((chance, level) => chance - (falling[level] ?? 0))
}

const thresholdKey = (level: number): string => `level_${level}`
const horizonKey = (index: number): string => `by_${index + 1}`

/**
 * Chances that something has happened by each of several dates, earliest first. A later date can only add to an
 * earlier one, so where the chances fall they share their average (pool adjacent violators).
 */
export function risingChances({ chances }: { chances: number[] }): number[] {
  const blocks: { sum: number; count: number }[] = []
  for (const chance of chances.map((value) => Math.min(1, Math.max(0, value)))) {
    blocks.push({ sum: chance, count: 1 })
    while (blocks.length > 1 && blocks[blocks.length - 2].sum / blocks[blocks.length - 2].count > blocks[blocks.length - 1].sum / blocks[blocks.length - 1].count) {
      const last = blocks.pop() as { sum: number; count: number }
      blocks[blocks.length - 1] = { sum: blocks[blocks.length - 1].sum + last.sum, count: blocks[blocks.length - 1].count + last.count }
    }
  }
  return blocks.flatMap((block) => Array.from({ length: block.count }, () => block.sum / block.count))
}

/** The forms a question is asked in. Each form reads its answer back onto the same scale. */
export function forms({ question, chains, extra, model }: { question: Question; chains: Chain[]; extra: string[]; model: string }): Form[] {
  const state = (reversed: boolean): string => stateText({ question: question, chains: chains, extra: extra, reversed: reversed })
  const chance = (answer: RawAnswer | undefined): number | undefined => (answer?.type === 'noul' ? answer.noul : undefined)
  if (question.kind === 'levels') {
    const thresholds = question.thresholds ?? []
    const body = (statements: string[], reversed: boolean): RequestBody => ({ model: model, state: state(reversed), questions: Object.fromEntries(statements.map((statement, index) => [thresholdKey(index + 1), { type: 'noul', instructions: statement }])) })
    const read =
      (opposite: boolean) =>
      (answers: Record<string, RawAnswer>): number[] | undefined => {
        const reached = thresholds.map((_, index) => chance(answers[thresholdKey(index + 1)]))
        if (reached.some((value) => value === undefined)) return undefined
        return levelsFromThresholds({ reached: (reached as number[]).map((value) => (opposite ? 1 - value : value)) })
      }
    return [
      { name: 'plain', body: body(thresholds.map((threshold) => threshold.yes), false), read: read(false) },
      { name: 'facts reversed', body: body(thresholds.map((threshold) => threshold.yes), true), read: read(false) },
      { name: 'opposite', body: body(thresholds.map((threshold) => threshold.no), false), read: read(true) },
    ]
  }
  if (question.kind === 'horizons') {
    const horizons = question.horizons ?? []
    const body = (statements: string[], reversed: boolean): RequestBody => ({ model: model, state: state(reversed), questions: Object.fromEntries(statements.map((statement, index) => [horizonKey(index), { type: 'noul', instructions: statement }])) })
    const read =
      (opposite: boolean) =>
      (answers: Record<string, RawAnswer>): number[] | undefined => {
        const said = horizons.map((_, index) => chance(answers[horizonKey(index)]))
        if (said.some((value) => value === undefined)) return undefined
        return risingChances({ chances: (said as number[]).map((value) => (opposite ? 1 - value : value)) })
      }
    return [
      { name: 'plain', body: body(horizons.map((horizon) => horizon.yes), false), read: read(false) },
      { name: 'facts reversed', body: body(horizons.map((horizon) => horizon.yes), true), read: read(false) },
      { name: 'opposite', body: body(horizons.map((horizon) => horizon.no), false), read: read(true) },
    ]
  }
  if (question.kind === 'series') {
    const series = question.series ?? []
    const key = (thing: number, index: number): string => `s${thing + 1}_by_${index + 1}`
    const body = (side: 'yes' | 'no', reversed: boolean): RequestBody => ({
      model: model,
      state: state(reversed),
      questions: Object.fromEntries(series.flatMap((thing, at) => thing.horizons.map((horizon, index) => [key(at, index), { type: 'noul', instructions: horizon[side] }]))),
    })
    const read =
      (opposite: boolean) =>
      (answers: Record<string, RawAnswer>): number[] | undefined => {
        const things = series.map((thing, at) => thing.horizons.map((_, index) => chance(answers[key(at, index)])))
        if (things.some((said) => said.some((value) => value === undefined))) return undefined
        return things.flatMap((said) => risingChances({ chances: (said as number[]).map((value) => (opposite ? 1 - value : value)) }))
      }
    return [
      { name: 'plain', body: body('yes', false), read: read(false) },
      { name: 'facts reversed', body: body('yes', true), read: read(false) },
      { name: 'opposite', body: body('no', false), read: read(true) },
    ]
  }
  if (question.kind === 'grid') {
    const options = question.options ?? []
    const cases = question.cases ?? []
    const body = (list: { id: string; text: string }[], reversed: boolean): RequestBody => ({
      model: model,
      state: state(reversed),
      questions: Object.fromEntries(cases.map((entry) => [entry.id, { type: 'choice', instructions: question.ask === '' ? entry.text : `${entry.text} ${question.ask}`, criteria: Object.fromEntries(list.map((option) => [option.id, option.text])) }])),
    })
    const read = (answers: Record<string, RawAnswer>): number[] | undefined => {
      const rows = cases.map((entry) => {
        const answer = answers[entry.id]
        if (answer?.type !== 'choice' || answer.probabilities === undefined) return undefined
        const shares = options.map((option) => answer.probabilities?.[option.id] ?? 0)
        const total = shares.reduce((a, b) => a + b, 0)
        return total > 0 ? shares.map((share) => share / total) : undefined
      })
      return rows.some((row) => row === undefined) ? undefined : (rows as number[][]).flat()
    }
    return [
      { name: 'plain', body: body(options, false), read: read },
      { name: 'facts reversed', body: body(options, true), read: read },
      { name: 'options reversed', body: body([...options].reverse(), false), read: read },
    ]
  }
  if (question.kind === 'choice') {
    const options = question.options ?? []
    const body = (list: { id: string; text: string }[], reversed: boolean): RequestBody => ({ model: model, state: state(reversed), questions: { q: { type: 'choice', instructions: question.ask, criteria: Object.fromEntries(list.map((option) => [option.id, option.text])) } } })
    const read = (answers: Record<string, RawAnswer>): number[] | undefined => {
      const answer = answers.q
      if (answer?.type !== 'choice' || answer.probabilities === undefined) return undefined
      const shares = options.map((option) => answer.probabilities?.[option.id] ?? 0)
      const total = shares.reduce((a, b) => a + b, 0)
      return total > 0 ? shares.map((share) => share / total) : undefined
    }
    return [
      { name: 'plain', body: body(options, false), read: read },
      { name: 'facts reversed', body: body(options, true), read: read },
      { name: 'options reversed', body: body([...options].reverse(), false), read: read },
    ]
  }
  if (question.kind === 'noul') {
    const yes = (answers: Record<string, RawAnswer>): number[] | undefined => {
      const value = chance(answers.q)
      return value === undefined ? undefined : [value]
    }
    const no = (answers: Record<string, RawAnswer>): number[] | undefined => yes(answers)?.map((value) => 1 - value)
    const body = (instructions: string, reversed: boolean): RequestBody => ({ model: model, state: state(reversed), questions: { q: { type: 'noul', instructions: instructions } } })
    return [
      { name: 'plain', body: body(question.ask, false), read: yes },
      { name: 'facts reversed', body: body(question.ask, true), read: yes },
      ...(question.askNot === undefined ? [] : [{ name: 'opposite' as const, body: body(question.askNot, false), read: no }]),
    ]
  }
  const criteria = question.criteria ?? []
  const up = (answers: Record<string, RawAnswer>): number[] | undefined => (answers.q === undefined ? undefined : levels({ answer: answers.q, count: criteria.length }))
  const down = (answers: Record<string, RawAnswer>): number[] | undefined => up(answers)?.reverse()
  const body = (list: string[], reversed: boolean): RequestBody => ({ model: model, state: state(reversed), questions: { q: { type: 'score', instructions: question.ask, criteria: list } } })
  return [
    { name: 'plain', body: body(criteria, false), read: up },
    { name: 'facts reversed', body: body(criteria, true), read: up },
    { name: 'scale reversed', body: body([...criteria].reverse(), false), read: down },
  ]
}

/** The average of the forms, and the widest gap between two forms on any one number. */
export function combine({ question, readings, facts }: { question: Question; readings: { name: string; value: number[]; said?: number[] }[]; facts: number }): Stored {
  const width = readings[0]?.value.length ?? 0
  const value = Array.from({ length: width }, (_, index) => readings.reduce((total, reading) => total + reading.value[index], 0) / readings.length)
  const spread = Math.max(0, ...Array.from({ length: width }, (_, index) => Math.max(...readings.map((reading) => reading.value[index])) - Math.min(...readings.map((reading) => reading.value[index]))))
  const round = (shares: number[]): number[] => shares.map((share) => Number(share.toFixed(5)))
  return {
    id: question.id,
    value: round(value),
    forms: readings.map((reading) => ({ name: reading.name, value: round(reading.value), ...(reading.said === undefined || reading.said.length === 0 ? {} : { said: round(reading.said) }) })),
    spread: Number(spread.toFixed(5)),
    facts: facts,
  }
}
