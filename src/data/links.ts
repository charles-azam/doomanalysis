import type { DomainId, Link } from '../model/domain.ts'

export const domainNames: Record<DomainId, string> = {
  compute: 'Compute',
  robots: 'Robots',
  energy: 'Energy',
  materials: 'Materials',
  climate: 'Climate',
  war: 'War',
  pandemics: 'Pandemics',
  ai: 'AI takeover',
}

export const domainOrder: DomainId[] = ['compute', 'robots', 'energy', 'materials', 'climate', 'war', 'pandemics', 'ai']

/** One colour per domain, kept on every chart. */
export const domainColors: Record<DomainId, string> = {
  compute: '#6250d6',
  robots: '#2a78d6',
  energy: '#eda100',
  materials: '#8a8985',
  climate: '#e34948',
  war: '#eb6834',
  pandemics: '#1baf7a',
  ai: '#3b2f8f',
}

/**
 * How the domains connect. Generated: the list and the wording were written by an agent (Claude Fable 5.2,
 * 5 December 2026) from the owner's notes, and no model has answered the judged links yet.
 * `needs` links are quantities, computed on the domain pages. `raises` and `lowers` are judged: each is one
 * event asked about twice, with and without the upstream event.
 */
export const links: Link[] = [
  { id: 'robots_need_energy', from: 'energy', to: 'robots', kind: 'needs', label: 'Robots run on electricity', answers: [] },
  { id: 'robots_need_compute', from: 'compute', to: 'robots', kind: 'needs', label: 'Each robot carries or calls a computer', answers: [] },
  { id: 'robots_need_materials', from: 'materials', to: 'robots', kind: 'needs', label: 'Motors and wiring are copper', answers: [] },
  { id: 'compute_needs_energy', from: 'energy', to: 'compute', kind: 'needs', label: 'Data centres run on electricity', answers: [] },
  {
    id: 'climate_raises_pandemics',
    from: 'climate',
    to: 'pandemics',
    kind: 'raises',
    label: 'Warming moves animals and diseases toward people',
    ifEvent: 'The world is more than 3 °C warmer than before industry by 2075.',
    thenEvent: 'A pandemic kills more than 1% of humanity before 2100.',
    answers: [],
  },
  {
    id: 'pandemics_raise_war',
    from: 'pandemics',
    to: 'war',
    kind: 'raises',
    label: 'A pandemic weakens states and sets them against each other',
    ifEvent: 'A pandemic kills more than 1% of humanity before 2060.',
    thenEvent: 'A war kills more than 1% of humanity before 2100.',
    answers: [],
  },
  {
    id: 'energy_raises_war',
    from: 'energy',
    to: 'war',
    kind: 'raises',
    label: 'States fight over energy they lack',
    ifEvent: 'World oil and gas supply falls by more than 20% within ten years before 2060.',
    thenEvent: 'A war kills more than 1% of humanity before 2100.',
    answers: [],
  },
  {
    id: 'robots_lower_pandemics',
    from: 'robots',
    to: 'pandemics',
    kind: 'lowers',
    label: 'Robots test, monitor and care without catching the disease',
    ifEvent: 'More than 1 billion humanoid robots are in service at the end of 2050.',
    thenEvent: 'A pandemic kills more than 1% of humanity before 2100.',
    answers: [],
  },
  {
    id: 'compute_lowers_pandemics',
    from: 'compute',
    to: 'pandemics',
    kind: 'lowers',
    label: 'AI speeds up vaccine and drug research',
    ifEvent: 'AI systems outperform the best human scientists at drug and vaccine design before 2040.',
    thenEvent: 'A pandemic kills more than 1% of humanity before 2100.',
    answers: [],
  },
  {
    id: 'compute_lowers_energy_shortfall',
    from: 'compute',
    to: 'energy',
    kind: 'lowers',
    label: 'AI speeds up new energy sources such as fusion',
    ifEvent: 'AI systems outperform the best human physicists and engineers before 2040.',
    thenEvent: 'Low-carbon sources supply less than half of world energy in 2075.',
    answers: [],
  },
  {
    id: 'compute_raises_ai',
    from: 'compute',
    to: 'ai',
    kind: 'raises',
    label: 'Only AI more capable than people could take over',
    ifEvent: 'AI systems outperform the best humans at virtually every cognitive task before 2035.',
    thenEvent: 'AI kills more than 10% of humanity before 2100.',
    answers: [],
  },
  {
    id: 'energy_lowers_climate',
    from: 'energy',
    to: 'climate',
    kind: 'lowers',
    label: 'Clean energy stops the emissions that warm the planet',
    ifEvent: 'Low-carbon sources supply more than half of world energy by 2050.',
    thenEvent: 'The world is more than 3 °C warmer than before industry in 2100.',
    answers: [],
  },
]
