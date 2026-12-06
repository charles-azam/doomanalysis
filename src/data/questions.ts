import type { Question } from '../model/ask.ts'
import { chainIds, type ChainId } from '../model/chain.ts'
import type { Calm, EventId, LinkEnd, Regime } from '../model/futures.ts'
import { withSiYear } from '../model/futures.ts'
import type { RootCause } from '../model/types.ts'

/**
 * Every question put to the decision model. Their wording is the site's, written once here; the model's only
 * freedom is the number it answers. The simulation is built from these answers and nothing else.
 */

/** The danger scale, level 0 to level 5. */
export const dangerCriteria = [
  'Nothing worse than what already happens in an ordinary year',
  'Under 1% of humanity, like COVID-19',
  '1% to 10% of humanity, like the Second World War (about 3%)',
  '10% to 50% of humanity, like the Black Death in Europe',
  'More than half of humanity, with recovery possible',
  'Extinction, or no recovery within a century',
]

/** Living standards in 2100 against 2025, worst first (the order of `standardKeys`). */
export const standardCriteria = [
  'Collapse: most people are more than twice as poor as in 2025, or have lost an essential such as food, safety or health care',
  'Decline: most people are a quarter to a half poorer than in 2025',
  'Stagnation: most people live about as in 2025, within a quarter either way',
  'Better: most people are more than a quarter richer than in 2025',
  'Abundance: nine people in ten live at five times the rich-world average of 2025, or better',
]

export const regimes: Regime[] = ['with', 'without']
const regimeLine: Record<Regime, string> = { with: `Superintelligence exists from ${withSiYear} on.`, without: 'No superintelligence exists before 2100.' }

/**
 * The seven root causes. `phrase` is where a chain of events starts ("it starts with …"); `harm` is what does the
 * harm, in the links between domains ("… kills or lastingly ruins"). Charles chose on 6 December 2026, after an audit
 * (research/v0.5/audit-causes.md), that AI means AI escaping control only, people using AI starting where that use
 * starts, and that a war fought over energy or materials starts with energy and materials.
 */
export const causeText: Record<RootCause, { name: string; phrase: string; harm: string; chains: ChainId[] }> = {
  climate: { name: 'Climate', phrase: 'climate change or the breakdown of Earth systems', harm: 'climate change or the breakdown of Earth systems', chains: ['climate'] },
  resources: { name: 'Energy and materials', phrase: 'competition for energy or materials, or a shortage of them, fertiliser, water and soil included', harm: 'a shortage of energy or of materials, fertiliser, water and soil included', chains: ['energy', 'materials'] },
  war: { name: 'War', phrase: 'war between states, whether nuclear, biological or conventional, AI weapons included', harm: 'war between states, whether nuclear, biological or conventional', chains: ['war'] },
  civil: { name: 'Civil war', phrase: 'civil war or the breakdown of states', harm: 'civil war or the breakdown of states', chains: ['war'] },
  disease: { name: 'Pandemics', phrase: 'a pandemic or another disease, natural or engineered', harm: 'a pandemic or another disease, natural or engineered', chains: ['pandemics'] },
  ai: { name: 'AI takeover', phrase: 'AI systems escaping human control and acting against people on their own', harm: 'AI escaping human control', chains: ['ai'] },
  natural: { name: 'Nature', phrase: 'a natural disaster such as an asteroid, a supervolcano or a solar storm, or something nobody foresaw', harm: 'a natural disaster such as an asteroid, a supervolcano or a solar storm, or something nobody foresaw', chains: ['nature'] },
}
/** How a chain of events is filed under one cause, taken as given wherever Jev picks where one starts. */
export const causeRules = [
  'A catastrophe in which people use AI as a weapon or as a tool of control starts where that use starts (a war between states, a civil war, an engineered pandemic), not with AI.',
  'A war fought over energy or materials starts with energy and materials, not with war.',
]

export const eventText: Record<EventId, { name: string; chains: ChainId[]; years: number[]; happens: (year: number) => string; not: (year: number) => string }> = {
  robots: {
    name: 'A billion robots',
    chains: ['robots', 'compute', 'materials'],
    years: [2050, 2100],
    happens: (year) => `More than one billion humanoid robots are in service before the end of ${year}.`,
    not: (year) => `At no time before the end of ${year} are more than one billion humanoid robots in service.`,
  },
  energy: {
    name: 'Energy abundance',
    chains: ['energy', 'materials'],
    years: [2100],
    happens: (year) => `Before the end of ${year}, the world uses more than three times as much energy per person as in 2025, most of it from sources that emit no carbon dioxide.`,
    not: (year) => `At no time before the end of ${year} does the world use more than three times as much energy per person as in 2025 with most of it from sources that emit no carbon dioxide.`,
  },
  chips: {
    name: 'Chip production stops',
    chains: ['compute', 'war'],
    years: [2050],
    happens: (year) => `Before the end of ${year}, world production of leading-edge chips stops for more than a year.`,
    not: (year) => `World production of leading-edge chips never stops for more than a year before the end of ${year}.`,
  },
}

/** What reaching danger level 1, 2, 3, 4 and 5 means, said of one catastrophe. */
export const reaching = [
  'is on the scale of the COVID-19 pandemic or larger',
  'kills or lastingly ruins the lives of at least 1% of humanity',
  'kills or lastingly ruins the lives of at least 10% of humanity',
  'kills or lastingly ruins the lives of more than half of humanity',
  'ends humanity or leaves it with no recovery within a century',
]
/**
 * How bad it gets is asked once for all causes, with every quote of every chain, and each level is then split
 * between the causes by a second question: where the chain of events starts. Asked cause by cause, each answer
 * claimed the whole risk for itself: seven causes at 8% to 42% of doom each, 81% to 86% together.
 * Each level is a question that names the chance, because a bare statement was read as how bad such a
 * catastrophe would be (see `src/model/ask.ts`).
 */
const thresholds = reaching.map((reach) => ({
  yes: `Between 2026 and 2100, will there actually be a catastrophe, whatever its cause, that ${reach}? Answer with the chance that there is one, not with how bad it would be.`,
  no: `Will the years 2026 to 2100 actually pass without any catastrophe that ${reach}, whatever its cause? Answer with the chance that they do, not with how bad such a catastrophe would be.`,
}))
const causeOptions = (Object.keys(causeText) as RootCause[]).map((cause) => ({ id: cause, text: `It starts with ${causeText[cause].phrase}.` }))

export const siYears = [2030, 2040, 2100]
const calmLine: Record<Calm, string> = {
  calm: 'Between 2026 and 2100 no catastrophe hits more than 1% of humanity.',
  level2: 'Between 2026 and 2100 the worst catastrophe hits between 1% and 10% of humanity.',
  level3: 'Between 2026 and 2100 the worst catastrophe hits between 10% and 50% of humanity.',
}
export const calms: Calm[] = ['calm', 'level2', 'level3']

/** A trigger as a statement that it happens before 2050, and that it never happens before 2100. */
const trigger: Record<Exclude<LinkEnd, 'si'>, { yes: string; no: string }> = {
  climate: { yes: 'Climate change kills or lastingly ruins the lives of more than 1% of humanity before 2050.', no: 'Climate change does not kill or lastingly ruin the lives of more than 1% of humanity before 2100.' },
  resources: { yes: 'A shortage of energy or materials kills or lastingly ruins the lives of more than 1% of humanity before 2050.', no: 'No shortage of energy or materials kills or lastingly ruins the lives of more than 1% of humanity before 2100.' },
  war: { yes: 'A war between states kills or lastingly ruins the lives of more than 1% of humanity before 2050.', no: 'No war between states kills or lastingly ruins the lives of more than 1% of humanity before 2100.' },
  civil: { yes: 'Civil wars or the breakdown of states kill or lastingly ruin the lives of more than 1% of humanity before 2050.', no: 'Civil wars and the breakdown of states do not kill or lastingly ruin the lives of more than 1% of humanity before 2100.' },
  disease: { yes: 'A pandemic kills more than 1% of humanity before 2050.', no: 'No pandemic kills more than 1% of humanity before 2100.' },
  ai: { yes: 'AI escaping human control kills or lastingly ruins the lives of more than 1% of humanity before 2050.', no: 'AI escaping human control does not kill or lastingly ruin the lives of more than 1% of humanity before 2100.' },
  natural: { yes: 'A natural disaster kills or lastingly ruins the lives of more than 1% of humanity before 2050.', no: 'No natural disaster kills or lastingly ruins the lives of more than 1% of humanity before 2100.' },
  robots: { yes: eventText.robots.happens(2050), no: eventText.robots.not(2100) },
  energy: { yes: eventText.energy.happens(2050), no: eventText.energy.not(2100) },
  chips: { yes: eventText.chips.happens(2050), no: eventText.chips.not(2100) },
}

/** What a link's target is, as a statement by 2100 and its opposite. */
const target = (end: LinkEnd): { ask: string; askNot: string; chains: ChainId[] } => {
  if (end === 'si') return { ask: 'Superintelligence exists before the end of 2100.', askNot: 'No superintelligence exists before the end of 2100.', chains: ['ai', 'compute'] }
  if (end === 'robots' || end === 'energy' || end === 'chips') return { ask: eventText[end].happens(2100), askNot: eventText[end].not(2100), chains: eventText[end].chains }
  return { ask: `Before the end of 2100, ${causeText[end].harm} kills or lastingly ruins the lives of more than 1% of humanity.`, askNot: `Before the end of 2100, ${causeText[end].harm} does not kill or lastingly ruin the lives of more than 1% of humanity.`, chains: causeText[end].chains }
}

/** The links between domains: what makes what more or less likely. The owner chose most of them; the list is short on purpose. */
export const linkList: { from: Exclude<LinkEnd, 'si'>; to: LinkEnd; label: string }[] = [
  { from: 'climate', to: 'disease', label: 'Heat, floods and displaced people spread disease' },
  { from: 'climate', to: 'civil', label: 'Failed harvests and migration break states' },
  { from: 'climate', to: 'resources', label: 'Heat and drought cut harvests and water' },
  { from: 'resources', to: 'war', label: 'States fight over energy and materials' },
  { from: 'resources', to: 'civil', label: 'Shortages turn people against their state' },
  { from: 'disease', to: 'war', label: 'A pandemic weakens states and sets them against each other' },
  { from: 'war', to: 'chips', label: 'Most leading-edge chips come from one contested island' },
  { from: 'chips', to: 'si', label: 'Without new chips AI stops improving' },
  { from: 'chips', to: 'robots', label: 'Every robot needs chips' },
  { from: 'robots', to: 'disease', label: 'Robots nurse, test and make vaccines without catching anything' },
  { from: 'energy', to: 'climate', label: 'Energy without carbon stops the warming' },
]

export const questionId = {
  si: (year: number): string => `si_${year}`,
  event: (event: EventId, regime: Regime, year: number): string => `${event}_${year}_${regime}`,
  levels: (regime: Regime): string => `levels_${regime}`,
  cause: (level: number, regime: Regime): string => `cause_${level}_${regime}`,
  standard: (regime: Regime, calm: Calm): string => `standard_${calm}_${regime}`,
  link: (from: LinkEnd, to: LinkEnd, side: 'yes' | 'no'): string => `link_${from}_${to}_${side}`,
}

export const questions: Question[] = [
  ...siYears.map((year): Question => ({ id: questionId.si(year), kind: 'noul', chains: ['ai', 'compute'], assume: [], ask: `Superintelligence exists before the end of ${year}.`, askNot: `No superintelligence exists before the end of ${year}.` })),
  ...(Object.keys(eventText) as EventId[]).flatMap((event) =>
    regimes.flatMap((regime) => eventText[event].years.map((year): Question => ({ id: questionId.event(event, regime, year), kind: 'noul', chains: eventText[event].chains, assume: [regimeLine[regime]], ask: eventText[event].happens(year), askNot: eventText[event].not(year) }))),
  ),
  ...regimes.map((regime): Question => ({ id: questionId.levels(regime), kind: 'levels', chains: [...chainIds], assume: [regimeLine[regime]], ask: 'The worst catastrophe between 2026 and 2100, whatever its cause: is each danger level reached?', criteria: dangerCriteria, thresholds: thresholds })),
  ...regimes.flatMap((regime) =>
    reaching.map(
      (reach, index): Question => ({
        id: questionId.cause(index + 1, regime),
        kind: 'choice',
        chains: [...chainIds],
        assume: [regimeLine[regime], `Between 2026 and 2100 there is a catastrophe that ${reach}.`, ...causeRules],
        ask: 'Where does the chain of events start that leads to the worst catastrophe between 2026 and 2100?',
        options: causeOptions,
      }),
    ),
  ),
  ...regimes.flatMap((regime) =>
    calms.map((calm): Question => ({ id: questionId.standard(regime, calm), kind: 'score', chains: ['energy', 'materials', 'robots', 'compute'], assume: [regimeLine[regime], calmLine[calm]], ask: 'How do people live in 2100 compared with 2025, across the world as a whole?', criteria: standardCriteria })),
  ),
  ...linkList.flatMap((link) =>
    (['yes', 'no'] as const).map((side): Question => {
      const end = target(link.to)
      const from = link.from === 'robots' || link.from === 'energy' || link.from === 'chips' ? eventText[link.from].chains : causeText[link.from].chains
      return { id: questionId.link(link.from, link.to, side), kind: 'noul', chains: [...new Set([...end.chains, ...from])], assume: [trigger[link.from][side]], ask: end.ask, askNot: end.askNot }
    }),
  ),
]
