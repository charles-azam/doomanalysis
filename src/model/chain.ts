import { squash } from './wikitext.ts'

/**
 * A chain is what one domain rests on, drawn as nodes that need other nodes.
 * For an enabler (compute, robots, energy, materials) it is the supply chain, down to mines and plants.
 * For a cause (climate, war, pandemics, AI, nature) it is the ways it can hurt people.
 * Every figure is a sentence or a table row quoted word for word from Wikipedia at a pinned revision,
 * or arithmetic on such figures written as a formula the code evaluates. Nothing else carries a number.
 */

export type ChainId = 'compute' | 'robots' | 'energy' | 'materials' | 'climate' | 'war' | 'pandemics' | 'ai' | 'nature'
export const chainIds: ChainId[] = ['compute', 'robots', 'energy', 'materials', 'climate', 'war', 'pandemics', 'ai', 'nature']

export type WikiSource = { article: string; revision: number; date: string }

export type ChainFact = {
  id: string
  /** What the figure is, in a few words. */
  label: string
  value: number
  unit: string
  /** The year the figure is for, when the quote or its table says so. */
  year: number | null
  /** The figure exactly as the quote writes it. */
  written: string
  /** One sentence, or one table row with its cells joined by " | ", word for word. */
  quote: string
  /** For a table row: the table's header row, word for word, so the cells can be read. */
  header?: string
  source: WikiSource
}

/**
 * Who makes or holds a node. `place` is an ISO 3166-1 alpha-3 code; `who` names a company.
 * `share` is a formula giving a share of the world, 0 to 1: "chile_mine / world_mine", or "0.9" when the
 * quote states the share itself. `factId` is the quote that names this holder.
 */
export type Holder = { place: string; who?: string; share: string | null; factId: string }

export type MeasureKind = 'need' | 'years' | 'growth' | 'exposure' | 'frequency'

/**
 * A computed figure. `formula` is arithmetic on fact ids, scenario ids and plain numbers: + - * / ( ).
 *   need: demand ÷ supply (1 means all of it) · years: a stock ÷ a yearly flow, or a lead time
 *   growth: a yearly rate (0.07 is 7% a year) · exposure: a share of humanity, 0 to 1 · frequency: events per century
 */
export type Measure = { kind: MeasureKind; label: string; formula: string }

/** A target being tested, never a property of the world: "one billion robots", "every person". */
export type ScenarioValue = { id: string; label: string; value: number; unit: string }

export type ChainNode = {
  id: string
  name: string
  /** One plain line: what it is. */
  what: string
  /** Ids of the nodes this one cannot do without. */
  needs: string[]
  /** What the holders' shares are a share of: "world mine production in 2024". */
  holderLabel?: string
  holders: Holder[]
  measures: Measure[]
  /** Figures that matter here and that Wikipedia does not give. */
  missing: string[]
}

export type Chain = { id: ChainId; kind: 'enabler' | 'cause'; top: string; scenario: ScenarioValue[]; nodes: ChainNode[]; facts: ChainFact[] }

type Token = { kind: 'number'; value: number } | { kind: 'name'; name: string } | { kind: 'symbol'; symbol: string }

function tokens({ formula }: { formula: string }): Token[] {
  const found: Token[] = []
  const pattern = /\s*(?:(\d+(?:\.\d+)?(?:e[+-]?\d+)?)|([a-z_][a-z0-9_]*)|([-+*/()]))/gy
  let index = 0
  while (index < formula.length) {
    if (/^\s*$/.test(formula.slice(index))) break
    pattern.lastIndex = index
    const match = pattern.exec(formula)
    if (match === null) throw new Error(`cannot read "${formula.slice(index)}"`)
    if (match[1] !== undefined) found.push({ kind: 'number', value: Number(match[1]) })
    else if (match[2] !== undefined) found.push({ kind: 'name', name: match[2] })
    else found.push({ kind: 'symbol', symbol: match[3] })
    index = pattern.lastIndex
  }
  return found
}

/** A formula as a reader sees it: each name a figure to show in its place, the rest as written (÷ and × for / and *). */
export function formulaParts({ formula }: { formula: string }): ({ kind: 'name'; name: string } | { kind: 'text'; text: string })[] {
  const signs: Record<string, string> = { '/': ' ÷ ', '*': ' × ', '+': ' + ', '-': ' − ', '(': '(', ')': ')' }
  return tokens({ formula: formula }).map((token) =>
    token.kind === 'name' ? { kind: 'name', name: token.name } : { kind: 'text', text: token.kind === 'number' ? token.value.toLocaleString('en-US') : signs[token.symbol] },
  )
}

const numberWords = new Set(['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'hundred', 'thousand', 'million', 'billion', 'trillion'])

/** A fact's figure as quoted, with its unit unless the quote already says it: "84,533 thousand barrels a day", "25%". */
export function factFigure({ written, unit }: { written: string; unit: string }): string {
  const words = written.toLowerCase().split(/\s+/)
  const says = words.some((word) => /[a-z%]/.test(word) && !numberWords.has(word))
  if (says || unit.trim() === '') return written
  const last = words.at(-1) ?? ''
  const rest = unit.split(/\s+/)
  return numberWords.has(last) && rest[0]?.toLowerCase() === last ? `${written} ${rest.slice(1).join(' ')}` : `${written} ${unit}`
}

/** The names a formula uses. */
export const formulaNames = ({ formula }: { formula: string }): string[] => [...new Set(tokens({ formula: formula }).flatMap((token) => (token.kind === 'name' ? [token.name] : [])))]

/** Evaluates a formula with the usual precedence. Throws on a name it does not know or a malformed formula. */
export function evaluate({ formula, values }: { formula: string; values: Record<string, number> }): number {
  const list = tokens({ formula: formula })
  let at = 0
  const symbol = (): string | undefined => {
    const token = list[at]
    return token?.kind === 'symbol' ? token.symbol : undefined
  }
  const factor = (): number => {
    const token = list[at++]
    if (token === undefined) throw new Error('formula ends too early')
    if (token.kind === 'number') return token.value
    if (token.kind === 'name') {
      if (!(token.name in values)) throw new Error(`unknown name ${token.name}`)
      return values[token.name]
    }
    if (token.symbol === '-') return -factor()
    if (token.symbol === '(') {
      const inner = sum()
      if (symbol() !== ')') throw new Error('missing )')
      at++
      return inner
    }
    throw new Error(`unexpected ${token.symbol}`)
  }
  const product = (): number => {
    let value = factor()
    for (let next = symbol(); next === '*' || next === '/'; next = symbol()) {
      at++
      value = next === '*' ? value * factor() : value / factor()
    }
    return value
  }
  function sum(): number {
    let value = product()
    for (let next = symbol(); next === '+' || next === '-'; next = symbol()) {
      at++
      value = next === '+' ? value + product() : value - product()
    }
    return value
  }
  const result = sum()
  if (at !== list.length) throw new Error('formula has something left over')
  return result
}

/** Every name a formula may use in this chain, with its value. */
export const chainValues = ({ chain }: { chain: Chain }): Record<string, number> => Object.fromEntries([...chain.facts.map((fact) => [fact.id, fact.value]), ...chain.scenario.map((entry) => [entry.id, entry.value])])

export type HolderShare = { holder: Holder; share: number | null }
export type NodeFigures = { holders: HolderShare[]; topHolder: Holder | null; topShare: number | null; measures: { measure: Measure; value: number }[] }

/** A node's holders with their shares worked out, largest first, and its measures evaluated. */
export function nodeFigures({ chain, node }: { chain: Chain; node: ChainNode }): NodeFigures {
  const values = chainValues({ chain: chain })
  const holders = node.holders
    .map((holder): HolderShare => ({ holder: holder, share: holder.share === null ? null : evaluate({ formula: holder.share, values: values }) }))
    .sort((a, b) => (b.share ?? -1) - (a.share ?? -1))
  return { holders: holders, topHolder: holders[0]?.holder ?? null, topShare: holders[0]?.share ?? null, measures: node.measures.map((measure) => ({ measure: measure, value: evaluate({ formula: measure.formula, values: values }) })) }
}

/**
 * The nodes from weakest to strongest, by one stated rule.
 * Enabler: first the nodes whose need exceeds supply, largest first; then by the top holder's share.
 * Cause: by the largest share of humanity exposed, then by how often it happens.
 * `ranked` is false for a node Wikipedia gives no such figure for.
 */
export type Ranked = { node: ChainNode; figures: NodeFigures; score: number[]; ranked: boolean }

/** The largest value among a node's measures of one kind, 0 when it has none. */
export const largestMeasure = ({ figures, kind }: { figures: NodeFigures; kind: MeasureKind }): number => Math.max(0, ...figures.measures.filter((entry) => entry.measure.kind === kind).map((entry) => entry.value))

export function weakestFirst({ chain }: { chain: Chain }): Ranked[] {
  return chain.nodes
    .filter((node) => node.id !== chain.top)
    .map((node) => {
      const figures = nodeFigures({ chain: chain, node: node })
      const need = largestMeasure({ figures: figures, kind: 'need' })
      const score = chain.kind === 'enabler' ? [need >= 1 ? need : 0, figures.topShare ?? 0, need] : [largestMeasure({ figures: figures, kind: 'exposure' }), largestMeasure({ figures: figures, kind: 'frequency' }), 0]
      // A node with no figure of the kinds the rule reads keeps the order of the file and carries no rank.
      return { node: node, figures: figures, score: score, ranked: score.some((value) => value > 0) }
    })
    .sort((a, b) => b.score[0] - a.score[0] || b.score[1] - a.score[1] || b.score[2] - a.score[2])
}

/** The value of a formula, or the reason it cannot be evaluated. */
function tryFormula({ formula, values }: { formula: string; values: Record<string, number> }): number | string {
  try {
    return evaluate({ formula: formula, values: values })
  } catch (error) {
    return (error as Error).message
  }
}

const idPattern = /^[a-z][a-z0-9_]*$/
const kindsFor: Record<Chain['kind'], MeasureKind[]> = { enabler: ['need', 'years', 'growth'], cause: ['exposure', 'frequency', 'years', 'growth'] }

/**
 * Everything wrong with a chain, as plain sentences; an empty list means it can be published.
 * `textOf` gives the plain text of an article at a revision (undefined if it could not be read);
 * `places` is the set of valid ISO 3166-1 alpha-3 codes.
 */
export function chainProblems({ chain, textOf, places, minimumNodes, minimumFacts }: { chain: Chain; textOf: (source: WikiSource) => string | undefined; places: Set<string>; minimumNodes: number; minimumFacts: number }): string[] {
  const problems: string[] = []
  const factIds = new Set<string>()
  for (const fact of chain.facts) {
    const where = `fact ${fact.id}`
    if (!idPattern.test(fact.id)) problems.push(`${where}: the id must be lower case with underscores`)
    if (factIds.has(fact.id)) problems.push(`${where} appears twice`)
    factIds.add(fact.id)
    if (typeof fact.value !== 'number' || !Number.isFinite(fact.value)) problems.push(`${where} has no numeric value`)
    if (fact.label.trim() === '' || fact.label.length > 90) problems.push(`${where}: the label must be 1 to 90 characters`)
    if (fact.unit.trim() === '') problems.push(`${where} has no unit`)
    if (fact.written.trim() === '' || !fact.quote.includes(fact.written)) problems.push(`${where}: "${fact.written}" is not written in its quote`)
    if (fact.quote.length > 700) problems.push(`${where}: the quote is longer than 700 characters; quote one sentence or one table row`)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fact.source.date) || !(fact.source.revision > 0) || fact.source.article.trim() === '') problems.push(`${where} has no pinned Wikipedia revision`)
    const text = textOf(fact.source)
    if (text === undefined) problems.push(`${where}: Wikipedia has no article "${fact.source.article}" at revision ${fact.source.revision}`)
    else {
      const flat = squash({ text: text })
      if (!flat.includes(squash({ text: fact.quote }))) problems.push(`${where}: the quote is not word for word in "${fact.source.article}" at revision ${fact.source.revision}`)
      if (fact.header !== undefined && !flat.includes(squash({ text: fact.header }))) problems.push(`${where}: the header row is not word for word in "${fact.source.article}"`)
    }
  }
  const scenarioIds = new Set<string>()
  for (const entry of chain.scenario) {
    if (!idPattern.test(entry.id) || factIds.has(entry.id) || scenarioIds.has(entry.id)) problems.push(`scenario ${entry.id}: the id must be new, lower case with underscores`)
    scenarioIds.add(entry.id)
    if (!Number.isFinite(entry.value)) problems.push(`scenario ${entry.id} has no value`)
  }
  const values = chainValues({ chain: chain })
  const nodeIds = new Set<string>()
  for (const node of chain.nodes) {
    if (!idPattern.test(node.id)) problems.push(`node ${node.id}: the id must be lower case with underscores`)
    if (nodeIds.has(node.id)) problems.push(`node ${node.id} appears twice`)
    nodeIds.add(node.id)
  }
  if (!nodeIds.has(chain.top)) problems.push(`the top node ${chain.top} does not exist`)
  for (const node of chain.nodes) {
    const where = `node ${node.id}`
    if (node.name.trim() === '' || node.name.length > 60) problems.push(`${where}: the name must be 1 to 60 characters`)
    if (node.what.trim() === '' || node.what.length > 140) problems.push(`${where}: "what" must be one line of at most 140 characters`)
    for (const need of node.needs) if (!nodeIds.has(need) || need === node.id) problems.push(`${where} needs unknown node ${need}`)
    if (node.holders.length > 0 && (node.holderLabel ?? '').trim() === '') problems.push(`${where} has holders but no holderLabel saying what the shares are a share of`)
    let total = 0
    for (const holder of node.holders) {
      if (!places.has(holder.place)) problems.push(`${where}: ${holder.place} is not an ISO 3166-1 alpha-3 country code`)
      if (!factIds.has(holder.factId)) problems.push(`${where}: holder ${holder.place} uses unknown fact ${holder.factId}`)
      if (holder.share === null) continue
      const share = tryFormula({ formula: holder.share, values: values })
      if (typeof share === 'string') problems.push(`${where}: share "${holder.share}" of ${holder.place}: ${share}`)
      else if (!(share > 0 && share <= 1.001)) problems.push(`${where}: the share of ${holder.place}, "${holder.share}", gives ${share}; a share is between 0 and 1`)
      else total += holder.who === undefined ? share : 0
    }
    if (total > 1.05) problems.push(`${where}: the country shares add up to ${total.toFixed(2)}, more than the world`)
    for (const measure of node.measures) {
      if (!kindsFor[chain.kind].includes(measure.kind)) problems.push(`${where}: a ${chain.kind} chain has no "${measure.kind}" measure`)
      if (measure.label.trim() === '' || measure.label.length > 120) problems.push(`${where}: a measure label must be 1 to 120 characters`)
      const value = tryFormula({ formula: measure.formula, values: values })
      if (typeof value === 'string') problems.push(`${where}: formula "${measure.formula}": ${value}`)
      else if (!Number.isFinite(value) || value < 0) problems.push(`${where}: formula "${measure.formula}" gives ${value}`)
      else if (measure.kind === 'exposure' && value > 1) problems.push(`${where}: an exposure is a share of humanity, at most 1; "${measure.formula}" gives ${value}`)
    }
    for (const line of node.missing) if (line.length > 160) problems.push(`${where}: a "missing" line is longer than 160 characters`)
  }
  // Every node hangs under the top one, and nothing needs itself through others.
  const byId = new Map(chain.nodes.map((node) => [node.id, node]))
  const reached = new Set<string>()
  const visit = (id: string, path: string[]): void => {
    if (path.includes(id)) {
      problems.push(`the chain loops: ${[...path, id].join(' → ')}`)
      return
    }
    if (reached.has(id)) return
    reached.add(id)
    for (const need of byId.get(id)?.needs ?? []) visit(need, [...path, id])
  }
  if (nodeIds.has(chain.top)) visit(chain.top, [])
  for (const node of chain.nodes) if (!reached.has(node.id)) problems.push(`node ${node.id} is not reached from the top node`)
  if (chain.nodes.length < minimumNodes) problems.push(`the chain has ${chain.nodes.length} nodes; walk it down to at least ${minimumNodes}`)
  if (chain.facts.length < minimumFacts) problems.push(`the chain has ${chain.facts.length} facts; at least ${minimumFacts} are needed`)
  const namesIn = (formula: string): string[] => (typeof tryFormula({ formula: formula, values: values }) === 'string' ? [] : formulaNames({ formula: formula }))
  const used = new Set<string>(chain.nodes.flatMap((node) => [...node.holders.flatMap((holder) => [holder.factId, ...(holder.share === null ? [] : namesIn(holder.share))]), ...node.measures.flatMap((measure) => namesIn(measure.formula))]))
  const figured = chain.nodes.filter((node) => node.id !== chain.top && (node.holders.length > 0 || node.measures.length > 0)).length
  if (figured < (chain.nodes.length - 1) * 0.6) problems.push(`only ${figured} of ${chain.nodes.length - 1} nodes carry a figure; a node with no holder and no measure cannot be ranked`)
  if (used.size < chain.facts.length * 0.4) problems.push(`only ${used.size} of ${chain.facts.length} facts are used by a node; hang the figures on the nodes they describe`)
  return problems
}
