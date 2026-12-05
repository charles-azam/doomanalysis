/**
 * A domain page keeps two layers apart.
 * Data: sentences taken from sources (Wikipedia first) and arithmetic on the figures they contain.
 * Experiments: anything a model or an agent generates from that data. Each one names the facts it uses.
 */

export type DomainId = 'compute' | 'robots' | 'energy' | 'materials' | 'climate' | 'war' | 'pandemics' | 'ai'

/** A sentence quoted word for word from a Wikipedia article, at a pinned revision. */
export type WikipediaSource = { kind: 'wikipedia'; article: string; revision: number; date: string }

/** A public source, used only where Wikipedia has no sentence with the figure. Restated in our words, not quoted. */
export type OtherSource = { kind: 'other'; name: string; url: string; date: string }

export type Fact = {
  id: string
  label: string
  value: number
  unit: string
  /** The figure exactly as the text writes it, so a check can confirm the number is really there. */
  written: string
  text: string
  source: WikipediaSource | OtherSource
}

/** A value the reader sets. It starts from a fact where one exists, from a stated assumption otherwise. */
export type Input = {
  id: string
  label: string
  unit: string
  min: number
  max: number
  step: number
  log: boolean
  initial: number
  basis: string
  factIds: string[]
  marks: { value: number; label: string }[]
}

/** One result of the arithmetic, set against a figure from a fact. `share` is value ÷ reference. */
export type Need = {
  id: string
  title: string
  /** The other domain that has to supply it, if any. */
  domain?: DomainId
  value: number
  unit: string
  reference: number
  referenceLabel: string
  share: number
  working: string
  factIds: string[]
}

/** A model's answer to a yes/no statement: the chance it gives to yes. */
export type Answer = { model: string; date: string; yes: number }

/** A narrow yes/no statement put to models, with the facts sent along. No answers means it has not been run. */
export type Question = { id: string; statement: string; factIds: string[]; answers: Answer[] }

/** A model's answer to a judged link: the chance of the downstream event with and without the upstream one. */
export type LinkAnswer = { model: string; date: string; withEvent: number; withoutEvent: number }

/**
 * A link between two domains. `needs` is a quantity, computed. `raises` and `lowers` are judged:
 * the chance of `thenEvent` is asked twice, once if `ifEvent` happens and once if it does not.
 */
export type Link = {
  id: string
  from: DomainId
  to: DomainId
  kind: 'needs' | 'raises' | 'lowers'
  label: string
  ifEvent?: string
  thenEvent?: string
  answers: LinkAnswer[]
}

export type Domain = { id: DomainId; name: string; facts: Fact[]; inputs: Input[]; questions: Question[] }

export const wikipediaRevisionUrl = ({ source }: { source: WikipediaSource }): string =>
  `https://en.wikipedia.org/w/index.php?title=${encodeURIComponent(source.article.replace(/ /g, '_'))}&oldid=${source.revision}`

/** The year the build-out starts from. */
export const startYear = 2026

const hoursPerYear = 8760

export type RobotInputs = { robots: number; byYear: number; kwhPerDay: number; copperKg: number; computeWatts: number }

/** The figures the robot arithmetic is set against. Each comes from one fact. */
export type RobotFigures = { vehiclesBuilt: number; copperMinedMt: number; electricityTwh: number; dataCentreTwh: number }

/** Two or three significant figures, with thousands, millions and billions spelled out. */
export function formatQuantity({ value }: { value: number }): string {
  const abs = Math.abs(value)
  const digits = (scaled: number): string => (scaled >= 100 ? scaled.toFixed(0) : scaled >= 10 ? scaled.toFixed(1).replace(/\.0$/, '') : Number(scaled.toPrecision(2)).toString())
  if (abs >= 1e9) return `${digits(abs / 1e9)} billion`
  if (abs >= 1e6) return `${digits(abs / 1e6)} million`
  if (abs >= 1000) return Math.round(abs).toLocaleString('en-US')
  return digits(abs)
}

/** A share of a reference, ready to stand before its name: "26% of" below the whole, "2.7 times" above it. */
export function formatShare({ share }: { share: number }): string {
  if (share >= 10) return `${share >= 100 ? Math.round(share).toLocaleString('en-US') : share.toFixed(0)} times`
  if (share >= 1) return `${share.toFixed(1)} times`
  const percent = share * 100
  if (percent >= 10) return `${percent.toFixed(0)}% of`
  if (percent >= 1) return `${percent.toFixed(1)}% of`
  if (percent >= 0.01) return `${percent.toFixed(2)}% of`
  return 'under 0.01% of'
}

/**
 * What a fleet of robots takes: a yearly build rate, copper, electricity and computing power.
 * Plain arithmetic, so a reader can redo every line by hand.
 */
export function robotNeeds({ inputs, figures }: { inputs: RobotInputs; figures: RobotFigures }): Need[] {
  const years = Math.max(1, inputs.byYear - startYear)
  const perYear = inputs.robots / years
  const copperMt = (inputs.robots * inputs.copperKg) / 1e9
  const electricityTwh = (inputs.robots * inputs.kwhPerDay * 365) / 1e9
  const computeGw = (inputs.robots * inputs.computeWatts) / 1e9
  const dataCentreGw = (figures.dataCentreTwh * 1000) / hoursPerYear
  const count = (value: number): string => formatQuantity({ value: value })
  return [
    {
      id: 'build',
      title: 'Robots to build each year',
      value: perYear,
      unit: 'a year',
      reference: figures.vehiclesBuilt,
      referenceLabel: 'the motor vehicles built in 2025',
      share: perYear / figures.vehiclesBuilt,
      working: `${count(inputs.robots)} ÷ ${years} years = ${count(perYear)} a year · ${count(figures.vehiclesBuilt)} vehicles built in 2025`,
      factIds: ['vehicles_built'],
    },
    {
      id: 'copper',
      title: 'Copper',
      domain: 'materials',
      value: copperMt,
      unit: 'Mt',
      reference: figures.copperMinedMt,
      referenceLabel: 'the copper produced in 2024',
      share: copperMt / figures.copperMinedMt,
      working: `${count(inputs.robots)} × ${inputs.copperKg} kg = ${count(copperMt)} Mt · ${figures.copperMinedMt} Mt produced in 2024`,
      factIds: ['copper_mined'],
    },
    {
      id: 'electricity',
      title: 'Electricity',
      domain: 'energy',
      value: electricityTwh,
      unit: 'TWh a year',
      reference: figures.electricityTwh,
      referenceLabel: 'the electricity the world used in 2022',
      share: electricityTwh / figures.electricityTwh,
      working: `${count(inputs.robots)} × ${inputs.kwhPerDay} kWh × 365 days = ${count(electricityTwh)} TWh · ${count(figures.electricityTwh)} TWh used in 2022`,
      factIds: ['world_electricity'],
    },
    {
      id: 'compute',
      title: 'Computing power',
      domain: 'compute',
      value: computeGw,
      unit: 'GW',
      reference: dataCentreGw,
      referenceLabel: 'the average draw of all data centres in 2024',
      share: computeGw / dataCentreGw,
      working: `${count(inputs.robots)} × ${inputs.computeWatts} W = ${count(computeGw)} GW · data centres: ${figures.dataCentreTwh} TWh ÷ ${hoursPerYear.toLocaleString('en-US')} h = ${count(dataCentreGw)} GW`,
      factIds: ['data_centres'],
    },
  ]
}

/** Everything wrong with a domain's data, as plain sentences. An empty list means it can be published. */
export function domainProblems({ domain, links }: { domain: Domain; links: Link[] }): string[] {
  const problems: string[] = []
  const ids = new Set<string>()
  for (const fact of domain.facts) {
    if (ids.has(fact.id)) problems.push(`fact ${fact.id} appears twice`)
    ids.add(fact.id)
    if (!fact.text.includes(fact.written)) problems.push(`fact ${fact.id}: "${fact.written}" is not in its text`)
    if (!Number.isFinite(fact.value)) problems.push(`fact ${fact.id} has no value`)
    if (fact.source.kind === 'wikipedia' && (fact.source.article === '' || fact.source.revision <= 0)) problems.push(`fact ${fact.id} has no pinned Wikipedia revision`)
    if (fact.source.kind === 'other' && !fact.source.url.startsWith('https://')) problems.push(`fact ${fact.id} has no source link`)
  }
  const known = (factIds: string[], owner: string): void => {
    for (const id of factIds) if (!ids.has(id)) problems.push(`${owner} uses unknown fact ${id}`)
  }
  for (const input of domain.inputs) {
    known(input.factIds, `input ${input.id}`)
    if (input.initial < input.min || input.initial > input.max) problems.push(`input ${input.id} starts outside its range`)
    for (const mark of input.marks) if (mark.value < input.min || mark.value > input.max) problems.push(`input ${input.id}: mark ${mark.value} is outside its range`)
  }
  for (const question of domain.questions) {
    known(question.factIds, `question ${question.id}`)
    for (const answer of question.answers) if (answer.yes < 0 || answer.yes > 1) problems.push(`question ${question.id}: ${answer.model} answered outside [0, 1]`)
  }
  for (const link of links) {
    if (link.from === link.to) problems.push(`link ${link.id} points at itself`)
    if (link.kind !== 'needs' && (link.ifEvent === undefined || link.thenEvent === undefined)) problems.push(`link ${link.id} is judged but has no events to ask about`)
    for (const answer of link.answers) {
      if (answer.withEvent < 0 || answer.withEvent > 1 || answer.withoutEvent < 0 || answer.withoutEvent > 1) problems.push(`link ${link.id}: ${answer.model} answered outside [0, 1]`)
    }
  }
  return problems
}
