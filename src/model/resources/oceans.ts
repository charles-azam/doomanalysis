import { amount, mass } from './format.ts'
export const first = 1950
export const last = 2024
export const foodFirst = 1961
export const foodLast = 2021
export const production = 'https://www.fao.org/fishery/static/FishStatJ/FAO_FI_Global_Production_2026.1.0.fws'
export const foodWorkbook = 'https://www.fao.org/fishery/static/FishStatJ/FAO_FI_FBS_2026.1.0.fws'
export const balances = 'https://www.fao.org/fishery/collection/global_fish_consump/en'
export const fleetSource = 'https://www.fao.org/statistics/events/events-detail/global-production.-march-2026-update/en'
export const boundaries = 'https://www.fao.org/fishery/area/search/en'
export const assessment =
  'https://openknowledge.fao.org/server/api/core/bitstreams/12715642-41ce-4b25-b1ed-2aa503fba80d/content#page=83'
export const nationalStock = 'https://unstats.un.org/SDGAPI/v1/sdg/Indicator/Data?indicator=14.4.1&pageSize=4000'
export const paper = 'https://www.nature.com/articles/s41586-020-2616-y'
export const supplement =
  'https://media.springernature.com/original/springer-static/esm/art%3A10.1038%2Fs41586-020-2616-y/MediaObjects/41586_2020_2616_MOESM1_ESM.pdf'
export const seaLabels = {
  catch: 'Wild catch',
  marine: 'Marine aquaculture',
  finfish: 'Farmed finfish',
  bivalves: 'Farmed bivalves',
  shellfish: 'Other farmed shellfish',
  brackish: 'Brackish-water farms',
  plants: 'Algae',
  stock: 'Sustainable stocks',
} as const
export const countryLabels = {
  ...seaLabels,
  rivers: 'Inland catch',
  ponds: 'Freshwater farms',
  available: 'Food availability',
  perCapita: 'Food per person',
  nonfood: 'Non-food use',
} as const

export type SeaMetric = keyof typeof seaLabels
export type NationalMetric = keyof typeof countryLabels
export type Mode = Exclude<NationalMetric, 'stock' | 'available' | 'nonfood' | 'perCapita'> | 'inlandPlants'
export type Series = (number | null)[]
type FoodKey = 'production' | 'population' | 'imports' | 'exports' | 'inventory' | 'available' | 'nonfood'
type Food = Partial<Record<FoodKey, number | null>>
export type Stock = { sample: number; share: number; unknown?: number; caution?: boolean }
export type Status = { areas: Record<string, Stock>; countries: Record<string, Stock> }
export type Registry = Partial<Record<Mode, Series>>
export type SeaProfile = {
  id: string
  series: Registry
  modes: Partial<Record<Mode, Record<string, Series>>>
  food: Partial<Record<FoodKey, Series>>
}
export type OceanData = {
  areas: Record<string, string>
  names: Record<string, string>
  species: Record<string, string>
  groups: Record<string, string>
  grounds: Record<string, Registry>
  countries: Record<string, Partial<Record<Mode, number>>>
  main: Record<string, Partial<Record<Mode, string | null>>>
  food: Record<string, Food>
}
export const groupNames: Record<string, string> = {
  '18': 'Arctic Sea',
  '21': 'Northwest Atlantic',
  '27': 'Northeast Atlantic',
  '31': 'Western Central Atlantic',
  '34': 'Eastern Central Atlantic',
  '37': 'Mediterranean & Black Sea',
  '41': 'Southwest Atlantic',
  '47': 'Southeast Atlantic',
  '48': 'Antarctic Atlantic',
  '51': 'Western Indian Ocean',
  '57': 'Eastern Indian Ocean',
  '58': 'Antarctic Indian Ocean',
  '61': 'Northwest Pacific',
  '67': 'Northeast Pacific',
  '71': 'Western Central Pacific',
  '77': 'Eastern Central Pacific',
  '81': 'Southwest Pacific',
  '87': 'Southeast Pacific',
  '88': 'Antarctic Pacific',
}
export const seaAreas = Object.keys(groupNames)
// The importer ranks areas only for the final year in the national snapshot.
export function nationalGround({ data, id, mode }: { data: OceanData; id: string; mode: NationalMetric }) {
  if (mode === 'stock' || isFood(mode) || mode === 'rivers' || mode === 'ponds') return
  const area = data.main[id]?.[mode]
  return area ? { area, mode, year: last } : undefined
}
export function mainArea({ data, id, mode }: { data: OceanData; id: string; mode: SeaMetric }) {
  const candidates = data.main[id]
  if (!candidates) return
  return (
    candidates[mode === 'stock' ? 'catch' : mode] ??
    candidates.catch ??
    candidates.marine ??
    candidates.brackish ??
    candidates.plants ??
    undefined
  )
}
export function areaAt({
  data,
  status,
  area,
  mode,
  year,
}: {
  data: OceanData
  status: Status
  area: string
  mode: SeaMetric
  year: number
}) {
  return mode === 'stock' ? status.areas[area]?.share : (data.grounds[area]?.[mode]?.[year - first] ?? undefined)
}
export function isFood(mode: NationalMetric): mode is 'available' | 'nonfood' | 'perCapita' {
  return mode === 'available' || mode === 'nonfood' || mode === 'perCapita'
}
export function foodRate({ food, pop }: { food?: number | null; pop?: number | null }) {
  return food == null || pop == null || !(pop > 0) ? undefined : food / pop
}
export function nationalValue({
  data,
  status,
  id,
  mode,
}: {
  data: OceanData
  status: Status
  id: string
  mode: NationalMetric
}) {
  if (mode === 'stock') return status.countries[id]?.share
  if (mode === 'perCapita') return foodRate({ food: data.food[id]?.available, pop: data.food[id]?.population })
  if (isFood(mode)) return data.food[id]?.[mode] ?? undefined
  return data.countries[id]?.[mode]
}
export function nationalSeries({
  profile,
  mode,
}: {
  profile?: SeaProfile | null
  mode: NationalMetric
}): Series | undefined {
  if (!profile || mode === 'stock') return
  if (mode === 'perCapita')
    return profile.food.available?.map((food, i) => foodRate({ food, pop: profile.food.population?.[i] }) ?? null)
  if (isFood(mode)) return profile.food[mode]
  return profile.series[mode]
}
export function nationalLabel({ mode, value }: { mode: NationalMetric; value?: number | null }) {
  if (value == null) return '—'
  if (mode === 'stock') return amount(value) + '%'
  if (mode === 'perCapita') return amount(value) + ' kg'
  return mass(value)
}
export function splitMode({
  profile,
  mode,
  part,
  year,
}: {
  profile?: SeaProfile | null
  mode: Mode
  part: 's' | 'p' | 'g'
  year: number
}) {
  return Object.entries(profile?.modes[mode] ?? {})
    .flatMap(([code, series]) => {
      const value = series[year - first]
      return code.startsWith(part) && value != null && value > 0 ? [{ key: code.slice(1), value }] : []
    })
    .sort((a, b) => b.value - a.value)
}
export const oceanProducts = {
  '0301': 'Live fish',
  '0302': 'Fresh or chilled fish',
  '0303': 'Frozen fish',
  '0304': 'Fillets & other fish meat',
  '0305': 'Dried, salted or smoked fish',
  '0306': 'Crustaceans',
  '0307': 'Molluscs',
  '0308': 'Other aquatic invertebrates',
  '0309': 'Edible aquatic meal',
  '1604': 'Preserved fish & caviar',
  '1605': 'Preserved shellfish & invertebrates',
  '1504': 'Fish & marine mammal oils',
  '2301': 'Animal meals, incl. fishmeal',
}
