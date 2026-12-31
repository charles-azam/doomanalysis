/** What the runs of scripts/century/ensemble.ts leave for the method page and the guide (worked out by scripts/century/middle.ts). A future that stops counts up to the year before. */
export type Line = 'people' | 'income' | 'life' | 'births' | 'child' | 'warming' | 'carbon' | 'energy' | 'oil' | 'clean' | 'conflict' | 'wars'
export type Kind =
  | 'starts' | 'grows' | 'ends' | 'coups' | 'regimes' | 'states' | 'slumps'
  | 'hazards' | 'pandemics' | 'allies' | 'dates' | 'votes'
  | 'famines' | 'harvests' | 'shortages'
  | 'technologies' | 'stories' | 'moves' | 'taiwan' | 'nuclear' | 'made' | 'escape' | 'takeover'
/** One future in ten below, the middle, one in ten above. */
export type Range = [number, number, number]
export const middleYears = Array.from({ length: 16 }, (_, k) => 2025 + 5 * k)
/** A group of countries or one country in 2100, beside the United Nations' medium projection: people in millions, births per woman, life expectancy, the last two averaged over people. */
/** `income` is what a person earns, `usual` the middle of it where AI stalls or is steady (only where the year of AI is drawn), and `today` that of 2025. */
export type Nation = { name: string; countries: number; now: number; income?: { today: number; engine: Range; usual?: number }; engine: { people: Range; births: Range; life: Range }; un: { people: number; births: number; life: number } }
/** What income becomes on some of the paths of AI, in the futures that reach 2100. */
export type Road = {
  futures: number; income: Range; richest: Range
  /** How many of them reach 2100: the ranges rest on these. Growth in per cent a year, and the share where the average person is poorer in 2100 than in 2025. A file written before these were kept lacks them. */
  reached?: number; growth?: Range; poorer?: number
  /** Income in 2050, in the same futures. */
  halfway?: Range
}
/** A range is drawn from this many futures or more. */
export const fewest = 200
/** How many futures the ranges of a year rest on. A file written before this was kept counts them all. */
export const behind = ({ middle, year }: { middle: Middle; year: number }): number => middle.running?.[middleYears.indexOf(year)] ?? middle.futures
export type Middle = {
  futures: number; countries: number
  /** The futures whose record still runs in each of the years above. */
  running?: number[]
  /** The world and its countries by income in 2025, then the twenty with most people. */
  nations: { groups: Nation[]; largest: Nation[] }
  /** Events in an average century, moves and stories of single countries included. */
  events: number
  /** Averages over people for life, births and child deaths; `carbon` in billion tonnes a year, ships and aircraft between countries included, `energy` and `oil` in times the use of 2025, `clean` in per cent of power; `conflict` is the share of countries with fighting inside, `wars` the number at civil war. */
  lines: Record<Line, Range[]>
  /** Growth of world income per person from 2025 to 2100, in per cent a year. */
  growth: Range
  /** How often each kind comes in an average century, and the share of futures that see one by 2050 and by 2100. */
  often: Partial<Record<Kind, number>>
  ever: Partial<Record<Kind, { by2050: number; by2100: number }>>
  /** World income per person in 2100, and that of the richest country. */
  all?: Road
  /** The same by the path of AI, and where it stalls or is steady. These and `tame`, `outlooks`, `bare` and `desk` are told only where the year of AI is drawn (middle-drawn.json). */
  roads?: Record<string, Road>
  plain?: Road
  /** The same where AI does not explode: on these paths the level of growth is that of published sources. All of them, then by the source that a future takes (projections.json). */
  tame?: Road
  outlooks?: ({ id: string } & Road)[]
  /** The share of futures with a country above a million dollars a person in 2100, and the income of the average person that one future in a hundred passes. */
  rich?: { million: number; most: number }
  /** The same in 1,000 futures with nothing added to growth: what the fitted rule gives alone. */
  bare?: { tame?: Road; plain: Road; all: Road }
  richest: Range
  /** Carbon dioxide of the largest emitters in the years of emitters.json, in million tonnes, and what the engine starts from. */
  emitters?: { name: string; now: number; years: Range[] }[]
  /** Of the futures that reach 2100, the shares that reach net zero with land use counted (`zero`), that see a year under one billion tonnes of carbon dioxide from fuel, and that stand under 2 °C and under 1.5 °C in 2100. */
  goals?: { zero?: number; carbon: number; two: number; half: number }
  /** How many futures stop before 2100, by the event that killed most people in that year. A file written before this was kept lacks it. */
  stops?: Partial<Record<Kind, number>>
  /** How many countries have a conflict inside, each year from 2025. */
  conflicts?: Range[]
  /** The share of futures that use more energy in 2100 than the highest scenario of projections.json, and less than the lowest. `counted`: the same energy against 2025 with a clean kilowatt-hour counted as the fuel that would have made it, and the share under the lowest scenario then. */
  energies?: { counted?: Range; countedBelow?: number; above: number; below: number }
  /** The share of all futures in which AI does nine tenths of computer work by a year. */
  desk?: Record<string, number>
  /** Growth of output from 2045 to 2049, in per cent a year, in the United States and the world, by the path of AI and for all. */
  window?: Record<string, { futures: number; states: Range; world: Range }>
  /** What the futures hold that follow one of Claude's readings, and those that follow a panel of forecasters. */
  voices?: Record<'readings' | 'panels', Voice>
  /** What the engine guide (scripts/century/guide.ts) holds against the record. A file written before these were kept lacks them. */
  checks?: Checks
}
/** `ever` holds the share of futures that see each by 2100. */
export type Voice = { futures: number; growth: Range; income: Range; energy: Range; warming: Range; desk: Record<string, number>; ever: Record<'escape' | 'takeover' | 'made' | 'nuclear' | 'taiwan', number> }
export type Checks = {
  /** Fights between two states that begin in the 25 years after 2026, in an average future, without allies who join: all, between states far apart, between rivals a country file names. New wars that kill 1,000 in a year. */
  states: { fights: number; distant: number; named: number; wars: number; american?: number }
  /** The share of futures that hold a war between two states with ten million killed in battle. */
  greatWars: number
  /** Coups tried a year, all countries, from 2027 to 2036 and from 2091 to 2100. */
  coups: { first: number; last: number }
  /** How conflicts inside countries end, as shares, and the share of each kind that had returned within ten years. */
  ends: Record<string, { share: number; back: number }>
  /** New conflicts by what the country file names on the divide that broke: an armed group, only a criminal group or an army, neither. */
  arms: { armed: number; some: number; none: number }
  /** How much world income per person jumps from year to year over 25 years, in points: the middle future among those where AI does not explode. None where it does in all. */
  jumps: number | null
  /** Countries with fewer than 1 child death per 1,000 births in 2100, and fewer than 0.5. */
  few: { one: Range; half: Range }
  /** Births 25 years after 2025, as a change in logarithms: one in ten below, the middle, one in ten above, one in a hundred above. Countries with more than 4 children per woman, and with 2.5 to 4. */
  births: { many: number[]; some: number[] }
  /** How far countries spread: the standard deviation of the change of income over the 65 years from 2025, in logarithms, in the middle future. */
  apart: number
  /** How far the seven areas spread over the same years: the standard deviation between their middle countries, in points of growth a year, in the middle future. */
  areas: number
  /** The share of countries left with under a half, a third, a fifth and a tenth of their income 65 years on (`deepFalls`), where AI stalls or is steady, and the share of all futures in which a country goes from over $8,000 a person to under $1,000. A file written before these were kept lacks them. */
  deep?: { left: number[] | null; ruined: number }
  /** Where the carbon of a unit of energy is held to its fastest fall: the share of futures in which it happens, and of all years. */
  floor: { futures: number; years: number }
  /** Up to 2050, how often a new conflict followed a year of peace, by how long the peace had lasted (`calmBand`), and how many countries see the first conflict of their record in the 25 years from 2027. */
  peace?: { broken: number[]; first: number; /** The share of peaces that broke within three years. */ three: number }
  /** The share of futures in which a new conflict inside each country begins from 2027 to 2050. */
  soon?: Record<string, number>
  /** Fights that one of the five great powers begins or meets far from home, in an average future, and the share whose event carries no reason. */
  afar?: { fights: number; bare: number; /** New wars between neighbours that no file, fight or claim sets against each other. */ strangers: number; /** The fights of an average future by their reason, without those of allies and false alarms. A file written before these were kept lacks them. */ reasons?: Record<string, number> }
  /** The share of futures in which India and Pakistan fight ten times or more by 2100. */
  ten?: number
  /** The share of years in which the life expectancy of the world falls by more than half a year. */
  falls: number
  /** The share of votes that change who governs, by the democracy score of the year: over 0.65, from 0.45, from 0.25, below. */
  votes: { free: number; mixed: number; tight: number; closed: number }
  /** Nuclear use in a year, over the years from 2027 to 2050 and from 2051 on, and the share of the uses that no fight between the two came before. */
  nuclear: { before: number; after: number; alarm?: number }
  /** Wars that end between two of the five great powers (`fiveGreats`): how many in all futures together, those killed in battle in the middle one, and the share of them with more than 150,000 killed. In the record since 1823, half of eleven. A file written before these three were kept lacks them. */
  greats?: { wars: number; toll: number; large: number }
  /** The pairs of states that use a nuclear weapon in most futures, 24 at most, the likeliest first: the share of all futures that see it by 2100. */
  nuclearBy?: { places: [string, string]; names: [string, string]; share: number }[]
  /** The share of centuries with a general nuclear war, by the panel of forecasters that they follow, or by the readings together. */
  generals?: { voice: string; share: number }[]
  /** How fights between two states end, as shares of all ends told, and the share of futures in which Beijing comes to govern Taiwan by 2050 and by 2100. */
  outcomes?: Record<string, number>
  taken?: { by2050: number; by2100: number }
  /** The pairs whose armies begin to fight in most futures by 2050 or by 2100, at an ally's side too: the shares of all futures that see it by 2050, by 2100, a war by 2100 and a new war by 2050. The same for any two great powers, and for Russia with any member of NATO. */
  pairs?: { places: [string, string]; names: [string, string]; by2050: number; by2100: number; war: number; soon?: number }[]
  groups?: Record<'greats' | 'nato', { by2050: number; by2100: number; war: number; soon: number }>
  /** The ten countries where rebels take power in most futures, the likeliest first: the share of all futures that see it by 2100. */
  rebels?: { place: string; name: string; share: number }[]
  /** The groups that take a capital in more than one future in twenty, by the quarrel they fight in: the shares of all futures that see it by 2050 and by 2100. */
  capitals?: { place: string; name: string; divide: string; by2050: number; by2100: number }[]
}
/** Seven spans of peace: the first, second and third year, the fourth and fifth, the sixth to tenth, any later one, and peace that no conflict came before. */
export const calmBand = (calm: number | null): number => (calm === null ? 6 : calm <= 3 ? calm - 1 : calm <= 5 ? 3 : calm <= 10 ? 4 : 5)
export const deepFalls = [0.5, 0.33, 0.2, 0.1] as const
export const fiveGreats = ['USA', 'CHN', 'RUS', 'GBR', 'FRA'] as const
/** The standard deviation between areas of what the middle country of each shows. */
export function betweenAreas({ values, areas }: { values: number[]; areas: string[] }): number {
  const middles = [...new Set(areas)].map((area) => { const held = values.filter((_, at) => areas[at] === area).sort((a, b) => a - b); return held[Math.floor(held.length / 2)] })
  const mean = middles.reduce((sum, value) => sum + value, 0) / middles.length
  return Math.sqrt(middles.reduce((sum, value) => sum + (value - mean) ** 2, 0) / middles.length)
}
