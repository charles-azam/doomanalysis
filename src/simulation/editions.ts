import {
  isGrain,
  adaptive,
  reference,
  keys,
  firstYear,
  lastYear,
  type Plan,
  type Product,
  type Rules,
  type Shock,
  type World,
} from './types.ts'
import { checkPlan } from './solve.ts'
import { reserveArea } from '../atlas/reserves.ts'
export type Edition = {
  id: string
  name: string
  title: string
  description: string
  focus: string
  market: Product
  year: number
  plan: Plan
}
function cut(iso: string, key: Product, pct: number, start: number, end: number): Shock {
  return { key, iso, kind: 'exports', pct: -pct, start, end }
}
function crop(iso: string, key: Product, pct: number, start: number, end: number): Shock {
  return { key, iso, kind: 'production', pct, start, end }
}

/** Fictional interventions. Names and descriptions are only displayed on unmodified inputs. */
export const editions: Edition[] = [
  {
    id: 'generation',
    name: 'A generation of harvests',
    title: 'Who gets through the next 24 harvests?',
    description:
      'Replay historical harvests on a 2024 base. Grain demand follows population. No long-term yield growth is assumed.',
    focus: 'KEN',
    market: 'rice',
    year: 2029,
    plan: {
      seed: 1,
      rules: { ...adaptive, nutrition: 'population', fertilizer: 0.1 },
      shocks: [
        cut('IND', 'rice', 67, 2028, 2030),
        cut('THA', 'rice', 35, 2029, 2030),
        cut('RUS', 'urea', 40, 2028, 2030),
        cut('KOR', 'memory', 45, 2028, 2029),
        cut('S19', 'processors', 65, 2027, 2029),
        cut('JPN', 'equipment', 32, 2028, 2030),
        cut('UKR', 'maize', 65, 2032, 2034),
        cut('RUS', 'wheat', 75, 2032, 2035),
        cut('UKR', 'wheat', 85, 2032, 2034),
        cut('QAT', 'lng', 70, 2036, 2037),
        cut('QAT', 'urea', 60, 2036, 2038),
        cut('SAU', 'oil', 50, 2036, 2037),
        cut('OMN', 'urea', 50, 2036, 2038),
        cut('ARE', 'oil', 45, 2036, 2037),
        cut('CHN', 'solar', 30, 2040, 2042),
        cut('CHL', 'copper', 15, 2040, 2042),
        cut('MYS', 'processors', 25, 2042, 2042),
        crop('NGA', 'rice', 35, 2040, 2050),
        crop('ETH', 'wheat', 35, 2042, 2050),
        crop('KEN', 'maize', 25, 2040, 2050),
        cut('ALL', 'insulin', 15, 2044, 2045),
        cut('ALL', 'wheat', 15, 2046, 2048),
        cut('ALL', 'rice', 15, 2046, 2048),
        cut('ALL', 'maize', 15, 2046, 2048),
      ],
    },
  },
  {
    id: 'monsoon',
    name: 'The missing monsoon',
    title: 'What if the monsoon fails twice?',
    description:
      'India limits rice exports after a bad harvest. The next rains fail in Thailand. Buyers are competing for the same remaining shipments.',
    focus: 'KEN',
    market: 'rice',
    year: 2029,
    plan: {
      rules: adaptive,
      shocks: [
        crop('IND', 'rice', -12, 2028, 2029),
        cut('IND', 'rice', 67, 2028, 2030),
        crop('THA', 'rice', -22, 2029, 2030),
        cut('THA', 'rice', 35, 2029, 2030),
        crop('CAN', 'wheat', -18, 2027, 2028),
        crop('BGD', 'rice', -9, 2029, 2029),
        cut('RUS', 'urea', 40, 2028, 2030),
        crop('VNM', 'rice', 12, 2030, 2032),
        crop('AUS', 'wheat', 15, 2029, 2032),
        crop('BRA', 'maize', 8, 2029, 2031),
        cut('PAK', 'rice', 25, 2031, 2031),
      ],
    },
  },
  {
    id: 'strait',
    name: 'The interrupted crossing',
    title: 'What if Gulf exports fall together?',
    description:
      'An interruption to shipping leaves fuel and fertiliser cargoes waiting in port. In this experiment a urea import gap also affects the following harvest.',
    focus: 'IND',
    market: 'urea',
    year: 2028,
    plan: {
      rules: { ...adaptive, fertilizer: 0.1 },
      shocks: [
        ...['QAT', 'OMN', 'SAU'].map((iso) => cut(iso, 'urea', 60, 2028, 2029)),
        cut('QAT', 'lng', 70, 2028, 2029),
        cut('ARE', 'lng', 50, 2028, 2028),
        ...['SAU', 'IRQ', 'ARE', 'KWT'].map((iso) => cut(iso, 'oil', 50, 2028, 2029)),
        cut('SAU', 'oil', 15, 2030, 2030),
        crop('ARG', 'maize', -12, 2029, 2029),
        crop('USA', 'maize', 6, 2030, 2032),
      ],
    },
  },
  {
    id: 'bread',
    name: 'The grain corridor',
    title: 'Who gets the last wheat shipment?',
    description:
      'Two suppliers suspend contracts. The countries still exporting wheat have their own harvests to protect. Change who gets served first.',
    focus: 'EGY',
    market: 'wheat',
    year: 2028,
    plan: {
      rules: adaptive,
      shocks: [
        cut('RUS', 'wheat', 75, 2027, 2029),
        cut('UKR', 'wheat', 85, 2027, 2028),
        cut('UKR', 'maize', 65, 2027, 2029),
        crop('EU27', 'wheat', -25, 2028, 2029),
        crop('EGY', 'wheat', -10, 2028, 2028),
        crop('TUR', 'wheat', -23, 2028, 2029),
        cut('RUS', 'urea', 40, 2027, 2028),
        crop('CAN', 'wheat', 14, 2029, 2033),
        crop('AUS', 'wheat', 20, 2030, 2033),
        crop('ARG', 'maize', 13, 2029, 2032),
      ],
    },
  },
  {
    id: 'silicon',
    name: 'The broken foundry',
    title: 'How far does a chip shortage travel?',
    description:
      'Processor shipments fall as several governments restrict sales of machinery and memory. The customs categories include many uses beyond AI.',
    focus: 'CHN',
    market: 'processors',
    year: 2028,
    plan: {
      rules: adaptive,
      shocks: [
        cut('S19', 'processors', 65, 2027, 2029),
        cut('KOR', 'memory', 45, 2028, 2029),
        cut('MYS', 'processors', 25, 2028, 2028),
        cut('NLD', 'equipment', 50, 2027, 2030),
        cut('JPN', 'equipment', 32, 2028, 2029),
        cut('CHN', 'solar', 30, 2028, 2029),
        cut('CHL', 'copper', 15, 2028, 2028),
        cut('S19', 'processors', 20, 2030, 2030),
      ],
    },
  },
  {
    id: 'harvest',
    name: 'A second harvest',
    title: 'Can harvests keep up with population?',
    description: 'More people, the same grain use per person. Several countries sustain higher yields. What happens when the gains stop?',
    focus: 'NGA',
    market: 'rice',
    year: 2035,
    plan: {
      rules: { ...adaptive, nutrition: 'population' },
      shocks: [
        crop('NGA', 'rice', 35, 2030, 2040),
        crop('NGA', 'maize', 25, 2030, 2040),
        crop('KEN', 'maize', 25, 2029, 2045),
        crop('IND', 'wheat', 15, 2030, 2050),
        crop('IND', 'rice', 18, 2030, 2050),
        crop('ETH', 'wheat', 35, 2032, 2050),
        crop('EGY', 'wheat', 20, 2032, 2050),
        crop('BGD', 'rice', 22, 2030, 2050),
        crop('IDN', 'rice', 15, 2030, 2050),
      ],
    },
  },
  {
    id: 'breakup',
    name: 'A world apart',
    title: 'What if every border got harder to cross?',
    description: 'Export limits cut shipments by 25% across all twelve markets at once. The barriers lift after three years.',
    focus: 'SEN',
    market: 'rice',
    year: 2029,
    plan: { rules: adaptive, shocks: [] },
  },
  {
    id: 'blank',
    name: 'Start from scratch',
    title: 'Build a future',
    description: 'Begin with a balanced world. Change a harvest, demand or exports, then follow the effects through 2050.',
    focus: 'KEN',
    market: 'rice',
    year: 2027,
    plan: { rules: reference, shocks: [] },
  },
]
export function expand({ world, plan }: { world: World; plan: Plan }): Plan {
  if (plan.shocks.length > 64) throw Error('Use up to 64 input changes per experiment.')
  if (plan.shocks.some((s) => !keys.includes(s.key) || (!isGrain(s.key) && s.kind !== 'exports'))) throw Error('No matching series.')
  const shocks = plan.shocks.flatMap((s) =>
    s.iso === 'ALL'
      ? Object.values(world.books[s.key].nodes)
          .filter((n) => (s.kind === 'exports' ? n.exports : s.kind === 'production' ? n.harvest : n.use))
          .map((n) => ({ ...s, iso: n.iso, global: true }))
      : s,
  )
  const result = { ...plan, shocks }
  checkPlan({ world, plan: result })
  return result
}
export function initial({ edition }: { edition: Edition }): Plan {
  return edition.id === 'breakup' ? { ...edition.plan, shocks: keys.map((k) => cut('ALL', k, 25, 2028, 2030)) } : edition.plan
}
export type Setup = { edition: Edition; plan: Plan; market: Product; focus: string; year: number; custom: boolean; warning?: string }
export const regionFor = ({ focus, market }: { focus: string; market: Product }) =>
  ['rice', 'maize', 'wheat'].includes(market) ? reserveArea({ iso: focus }) : focus
export const packed = ({ shocks }: Plan) => shocks.map((s) => [s.key, s.iso, s.kind, s.pct, s.start, s.end].join('.')).join('~')
function decode({ text }: { text: string }): Shock[] {
  if (!text) return []
  if (text.length > 5000) throw Error('Too many changes')
  return text.split('~').map((raw) => {
    const [key, iso, kind, pct, start, end] = raw.split('.')
    if (
      !keys.includes(key as Product) ||
      !/^([A-Z0-9]{3}|EU27)$/.test(iso) ||
      !['exports', 'production', 'demand'].includes(kind) ||
      raw.split('.').length !== 6 ||
      !Number.isInteger(Number(pct))
    )
      throw Error('Invalid change')
    return { key: key as Product, iso, kind: kind as Shock['kind'], pct: Number(pct), start: Number(start), end: Number(end) }
  })
}
const policies = (r: Rules) => [r.priority, r.draw, r.reroute, r.sow, r.nutrition, r.fertilizer, r.brake ?? 0].join(',')
export function address({ plan, edition, market, focus, year }: Setup) {
  const p = new URLSearchParams({ case: edition.id, year: String(year), country: focus, market })
  if (plan.seed !== edition.plan.seed) p.set('calendar', String(plan.seed ?? 0))
  if (packed(plan) !== packed(initial({ edition }))) p.set('events', packed(plan))
  if (policies(plan.rules) !== policies(edition.plan.rules)) p.set('response', policies(plan.rules))
  return '?' + p.toString()
}
export function readSetup({ query, world }: { query: string; world: World }): Setup {
  const p = new URLSearchParams(query)
  const edition = editions.find((e) => e.id === p.get('case')) ?? editions[0]
  const market = keys.find((k) => k === p.get('market')) ?? edition.market
  const focus = p.get('country') ?? ''
  const year = Number(p.get('year'))
  const base = {
    edition,
    market,
    year: Number.isInteger(year) && year >= firstYear && year <= lastYear ? year : edition.year,
    focus: Object.hasOwn(world.places, focus) ? focus : edition.focus,
    plan: initial({ edition }),
    custom: false,
  }
  if (!p.has('events') && !p.has('response') && !p.has('calendar')) return base
  try {
    const shocks = p.has('events') ? decode({ text: p.get('events')! }) : base.plan.shocks
    const values = (p.get('response') ?? policies(base.plan.rules)).split(',')
    if (values.length !== 7 || values.some((v) => !v.trim())) throw Error('Invalid rules')
    const [priority, draw, reroute, sow, nutrition, fertilizer, brake] = values
    const rules = {
      priority,
      draw: Number(draw),
      reroute: Number(reroute),
      sow: Number(sow),
      nutrition,
      fertilizer: Number(fertilizer),
      brake: Number(brake),
    } as Rules
    const n = p.has('calendar') ? Number(p.get('calendar')) : base.plan.seed
    const plan = { shocks, rules, ...(n !== undefined && n !== 0 ? { seed: n } : {}) }
    expand({ world, plan })
    return {
      ...base,
      plan,
      custom:
        packed(plan) !== packed(base.plan) ||
        (edition.id === 'generation' && (!plan.seed || rules.nutrition !== 'population' || rules.sow === 0)) ||
        (edition.id === 'strait' && !rules.fertilizer),
    }
  } catch {
    return { ...base, warning: 'This link contains invalid settings. Showing the original experiment.' }
  }
}
