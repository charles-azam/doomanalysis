import type { Stored } from '../../src/model/ask.ts'
import { questions } from '../../src/data/questions.ts'

/**
 * Made-up answers for every question, for tests and for looking at the pages before the decision model has run.
 * They are plausible in shape only. Nothing published may come from this file.
 */
/** Where the worst catastrophe starts, in the order of the causes: climate, resources, war, civil, disease, ai, natural. */
const causeShares = (level: number, withSi: boolean): number[] => {
  const ai = withSi ? 0.04 + 0.06 * level : 0.01
  const rest = [0.26, 0.14, 0.24, 0.14, 0.16, 0, 0.06]
  const total = rest.reduce((a, b) => a + b, 0)
  return rest.map((share, index) => (index === 5 ? ai : (share * (1 - ai)) / total))
}

function value({ id }: { id: string }): number[] {
  const withSi = id.endsWith('_with')
  if (id === 'si_2030') return [0.35]
  if (id === 'si_2040') return [0.65]
  if (id === 'si_2100') return [0.82]
  if (id.startsWith('robots_2050')) return [withSi ? 0.3 : 0.01]
  if (id.startsWith('robots_2100')) return [withSi ? 0.75 : 0.08]
  if (id.startsWith('energy_')) return [withSi ? 0.45 : 0.1]
  if (id.startsWith('chips_')) return [0.18]
  if (id.startsWith('levels_')) return withSi ? [0.2, 0.33, 0.3, 0.12, 0.02, 0.03] : [0.18, 0.3, 0.33, 0.14, 0.03, 0.02]
  if (id.startsWith('cause_')) return causeShares(Number(id.split('_')[1]), withSi)
  if (id.startsWith('standard_calm')) return withSi ? [0.02, 0.06, 0.17, 0.55, 0.2] : [0.03, 0.17, 0.42, 0.37, 0.01]
  if (id.startsWith('standard_level2')) return withSi ? [0.05, 0.15, 0.3, 0.4, 0.1] : [0.1, 0.35, 0.35, 0.2, 0]
  if (id.startsWith('standard_level3')) return withSi ? [0.3, 0.35, 0.22, 0.11, 0.02] : [0.45, 0.35, 0.15, 0.05, 0]
  if (id.startsWith('link_')) {
    const yes = id.endsWith('_yes')
    const lowers = id.includes('link_chips_') || id.includes('link_robots_') || id.includes('link_energy_')
    const base = id.includes('_si_') ? 0.82 : id.includes('chips_robots') ? 0.6 : 0.28
    return [yes ? (lowers ? base * 0.6 : Math.min(0.95, base * 1.8)) : base]
  }
  throw new Error(`no mock answer for ${id}`)
}

export const mockStored: Record<string, Stored> = Object.fromEntries(questions.map((question) => [question.id, { id: question.id, value: value({ id: question.id }), forms: [], spread: 0, facts: 0 }]))
