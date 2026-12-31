/** What scripts/century/weights.ts writes and the method page draws. */

const climate = /^(warming|damage|energy|harvest|ai-power)/
/** The groups that the chances of a century are sorted into: every process the engine draws from belongs to exactly one, or to `idle`. */
export const groups: { id: string; name: string; takes: (process: string, place: string | number) => boolean }[] = [
  { id: 'escape', name: 'Whether an AI escapes control', takes: (process) => process.startsWith('escape') },
  { id: 'ai', name: 'How fast AI and robots come and take jobs', takes: (process) => /^(ai |agi |robot |jobs |lost )/.test(process) || process === 'graduates' },
  { id: 'misuse', name: 'Whether someone takes power with AI', takes: (process) => process.startsWith('misuse') },
  { id: 'reading', name: 'Who is right about AI and the bomb', takes: (process) => process === 'reading' },
  { id: 'record', name: 'Which past sets the rates', takes: (process) => process === 'fitted again' },
  { id: 'world growth', name: 'Growth of the world', takes: (process) => ['long-run growth', 'growth source', 'world growth'].includes(process) },
  { id: 'growth', name: 'Growth of each country', takes: (process) => ['catch-up', 'own pace', 'slow growth', 'area growth', 'growth', 'region growth', 'catch-up switch', 'bad year', 'bad year size', 'debt', 'debt size'].includes(process) },
  { id: 'climate', name: 'Climate and energy', takes: (process, place) => ['clean trend', 'clean pace', 'clean year', 'energy levels off', 'land', 'carbon', 'slow carbon', 'area carbon'].includes(process) || (['era health', 'world slow'].includes(process) && place === 'carbon') || (process === 'number' && climate.test(String(place))) },
  { id: 'lives', name: 'Health, births and migration', takes: (process, place) => ['child', 'child pace', 'child rule', 'births', 'life', 'slow child', 'slow births', 'slow life', 'area child', 'area births', 'area life', 'settled births', 'migration', 'flight'].includes(process) || (['era health', 'world slow'].includes(process) && place !== 'carbon') || (process === 'number' && /^arrivals and /.test(String(place))) },
  { id: 'inside', name: 'Fighting inside countries', takes: (process, place) => ['fighting', 'era fighting', 'era war', 'what development brings', 'war at once', 'which divide', 'how it ends', 'uprising', 'aim', 'rebel strength', 'main front', 'fronts', 'which joins', 'which leaves', 'civil dead', 'strain', 'acts', 'who acts', 'which side', 'actor', 'move', 'last story'].includes(process) || (process === 'number' && /^conflict-per-/.test(String(place))) },
  { id: 'between', name: 'Wars between states and the bomb', takes: (process, place) => /^(between|era between|war size|war small|who attacks|ally joins|ally able|war won|who won|capital falls|island taken|nuclear)/.test(process) || (process === 'number' && ['trade-lost-to-great-war', 'pacts-honoured'].includes(String(place))) },
  { id: 'rule', name: 'Votes, coups and democracy', takes: (process) => ['coup', 'coup wins', 'coup keeps', 'era coups', 'democracy', 'democracy still', 'era wave', 'era tide', 'votes', 'vote put off'].includes(process) },
  { id: 'disaster', name: 'Pandemics, famines and disasters', takes: (process, place) => /^(hazard|famine|harvest|made |great |slow epidemic)/.test(process) || (process === 'number' && /^(pandemic|famine)-/.test(String(place))) },
  { id: 'technology', name: 'Other technologies', takes: (process) => process === 'technology' },
  { id: 'prices', name: 'How hard scarcity hits prices', takes: (process, place) => ['strait shut', 'strait loss'].includes(process) || (process === 'number' && /^(oil|grain)-price-/.test(String(place))) },
]
/** Draws that only choose words: who is named, which story, date or vote is told. No number of the world depends on them. */
export const idle = ['thread', 'plan', 'who can', 'leader', 'vote told', 'alarm or crisis']

/** `living` is the life score with everyone killed in the century counted as 0. */
export const outcomes = ['living', 'income', 'people', 'warming', 'dead', 'wars'] as const
export type Weight = {
  id: string; name: string
  /** The share of the spread between futures that would remain if everything but this group were known, and the range that holds nine in ten resamplings of the futures. */
  share: number; low: number; high: number
}
/** `outcomes` over all futures; `lasting` over those where neither the future nor its swapped twin stops, because the few that stop set most of the spread. */
export type Weights = { futures: number; outcomes: Record<(typeof outcomes)[number], Weight[]>; stopped: number; lasting: Record<(typeof outcomes)[number], Weight[]> }

/** The groups that weigh most on an outcome: the first, and each other that weighs at least six tenths as much. */
export const heaviest = ({ weights, set, id }: { weights: Weights; set: 'outcomes' | 'lasting'; id: (typeof outcomes)[number] }): Weight[] => {
  const all = [...weights[set][id]].sort((a, b) => b.share - a.share)
  return all.filter((entry) => entry.share >= 0.6 * all[0].share)
}
const inside = (name: string): string => `${name.charAt(0).toLowerCase()}${name.slice(1)}`
/** The two answers to what matters most, always side by side: over all futures, and over those that reach 2100. The first counts the few that stop, which lie far from the rest. */
export function rests({ weights, id, name }: { weights: Weights; id: (typeof outcomes)[number]; name: string }): string {
  const said = (set: 'outcomes' | 'lasting'): string => heaviest({ weights: weights, set: set, id: id }).map((entry) => `${inside(entry.name)} (${Math.round(100 * Math.min(1, entry.share))}%)`).join(' and ')
  return `Over all futures, ${name} in 2100 rests most on ${said('outcomes')}. Among the futures that reach 2100, it rests most on ${said('lasting')}.`
}
