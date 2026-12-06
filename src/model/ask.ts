import { nodeFigures, weakestFirst, type Chain, type ChainId } from './chain.ts'
import { formatMeasure, formatPercent } from './world.ts'

/**
 * How a question is put to a decision model, and how its answers are read back.
 * The model receives the quoted facts of the chains the question names, the figures computed from them (it is
 * weak at arithmetic, so the code does the arithmetic), any assumption, and one narrow question: a yes/no
 * statement ("noul") or one ordered scale ("score"). Each question is asked in several forms, because these
 * models answer the same request the same way every time: the spread between forms is the honest error bar.
 */

export type Question = {
  id: string
  kind: 'noul' | 'score'
  /** The chains whose facts are sent. */
  chains: ChainId[]
  /** Lines the model must take as given. */
  assume: string[]
  /** The statement to judge, or the question the scale answers. */
  ask: string
  /** For a yes/no statement: the opposite statement. A yes to it is a no. */
  askNot?: string
  /** For a scale: its levels, from the first index up. */
  criteria?: string[]
}

export type RequestBody = { model: string; state: string; questions: { q: { type: 'noul' | 'score'; instructions: string; criteria?: string[] } } }
export type RawAnswer = { type: string; noul?: number; score?: number; probabilities?: Record<string, number> }
export type Form = { name: 'plain' | 'facts reversed' | 'opposite' | 'scale reversed'; body: RequestBody; read: (answer: RawAnswer) => number[] | undefined }
/** One question's stored answer: a chance of yes (one number) or a chance per level, with each form's reading. */
export type Stored = { id: string; value: number[]; forms: { name: string; value: number[] }[]; spread: number; facts: number }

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
  ...new Set([...chainsOf({ question: question, chains: chains }).flatMap((chain) => factLines({ chain: chain }).facts), ...extra]),
]

export function stateText({ question, chains, extra, reversed }: { question: Question; chains: Chain[]; extra: string[]; reversed: boolean }): string {
  const facts = quotedLines({ question: question, chains: chains, extra: extra })
  const ordered = reversed ? [...facts].reverse() : facts
  const computed = [...new Set(chainsOf({ question: question, chains: chains }).flatMap((chain) => factLines({ chain: chain }).computed))]
  return [
    'Facts quoted word for word from English Wikipedia. Read them with what you know.',
    ...ordered.map((line, index) => `[${index + 1}] ${line}`),
    '',
    'Figures computed from these facts by arithmetic:',
    ...computed.map((line) => `- ${line}`),
    '',
    'Definitions:',
    ...definitions.map((line) => `- ${line}`),
    ...(question.assume.length === 0 ? [] : ['', 'Take as given:', ...question.assume.map((line) => `- ${line}`)]),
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

/** The forms a question is asked in. Each form reads its answer back onto the same scale. */
export function forms({ question, chains, extra, model }: { question: Question; chains: Chain[]; extra: string[]; model: string }): Form[] {
  const state = (reversed: boolean): string => stateText({ question: question, chains: chains, extra: extra, reversed: reversed })
  if (question.kind === 'noul') {
    const yes = (answer: RawAnswer): number[] | undefined => (answer.type === 'noul' && answer.noul !== undefined ? [answer.noul] : undefined)
    const no = (answer: RawAnswer): number[] | undefined => (answer.type === 'noul' && answer.noul !== undefined ? [1 - answer.noul] : undefined)
    const body = (instructions: string, reversed: boolean): RequestBody => ({ model: model, state: state(reversed), questions: { q: { type: 'noul', instructions: instructions } } })
    return [
      { name: 'plain', body: body(question.ask, false), read: yes },
      { name: 'facts reversed', body: body(question.ask, true), read: yes },
      ...(question.askNot === undefined ? [] : [{ name: 'opposite' as const, body: body(question.askNot, false), read: no }]),
    ]
  }
  const criteria = question.criteria ?? []
  const up = (answer: RawAnswer): number[] | undefined => levels({ answer: answer, count: criteria.length })
  const down = (answer: RawAnswer): number[] | undefined => levels({ answer: answer, count: criteria.length })?.reverse()
  const body = (list: string[], reversed: boolean): RequestBody => ({ model: model, state: state(reversed), questions: { q: { type: 'score', instructions: question.ask, criteria: list } } })
  return [
    { name: 'plain', body: body(criteria, false), read: up },
    { name: 'facts reversed', body: body(criteria, true), read: up },
    { name: 'scale reversed', body: body([...criteria].reverse(), false), read: down },
  ]
}

/** The average of the forms, and the widest gap between two forms on any one number. */
export function combine({ question, readings, facts }: { question: Question; readings: { name: string; value: number[] }[]; facts: number }): Stored {
  const width = readings[0]?.value.length ?? 0
  const value = Array.from({ length: width }, (_, index) => readings.reduce((total, reading) => total + reading.value[index], 0) / readings.length)
  const spread = Math.max(0, ...Array.from({ length: width }, (_, index) => Math.max(...readings.map((reading) => reading.value[index])) - Math.min(...readings.map((reading) => reading.value[index]))))
  return { id: question.id, value: value.map((share) => Number(share.toFixed(5))), forms: readings.map((reading) => ({ name: reading.name, value: reading.value.map((share) => Number(share.toFixed(5))) })), spread: Number(spread.toFixed(5)), facts: facts }
}
