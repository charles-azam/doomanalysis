/** Authored fiction stays inside the cinema. Numeric interventions are scenario inputs. */
export const motifs = {
  silicon: ['Computing', '#88deff', 'ai'],
  grid: ['Electricity', '#ffda86', 'energy'],
  harvest: ['Food', '#c1eb87', 'food'],
  tide: ['Water', '#7fcaff', 'food'],
  care: ['Health', '#83f4d0', 'health'],
  industry: ['Industry', '#ffb17a', 'materials'],
  fracture: ['Conflict', '#ff8a78', 'struggles'],
  pact: ['Cooperation', '#9af3df', 'struggles'],
  storm: ['Climate', '#b6baff', 'energy'],
  port: ['Trade', '#ffc890', 'goods'],
  money: ['Economy', '#e2bdff', 'systems'],
  orbit: ['Science', '#c8bcff', 'ai'],
} as const
export type Motif = keyof typeof motifs
export type Measure =
  | 'income'
  | 'diet'
  | '1001'
  | '1005'
  | '1006'
  | '1201'
  | '2711'
  | '2709'
  | '2716'
  | '3004'
  | '3102'
  | '7403'
  | '7601'
  | '8471'
  | '8507'
  | '8541'
  | '8542'
  | '8703'
  | '2523'
  | '2601'
  | '2603'
  | '3104'
export type Cue = [iso: string, motif: Motif, headline: string, story: string, measure: Measure, change: number]
export type Plot = { name: string; scenes: [Cue, Cue, Cue, Cue, Cue, Cue] }
export type Scene = {
  iso: string
  motif: Motif
  headline: string
  story: string
  measure: Measure
  change: number
  year: number
  thread: string
  chapter: number
}
