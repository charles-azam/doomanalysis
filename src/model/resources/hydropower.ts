import type { Coordinate } from '../earth/field.ts'
import { mapScale } from '../map-scale.ts'
import { total } from './format.ts'
export type RiverEstimate = { river: number; under500: number; under100: number; page: number }
export type RiverBook = Record<string, RiverEstimate>
export const riverLabels = {
  river: 'Hydro · theoretical',
  under500: 'Unused hydro · <$500/MWh',
  under100: 'Unused hydro · <$100/MWh',
}
export type RiverMetric = keyof typeof riverLabels
export const hydroSources = {
  study: 'https://doi.org/10.1038/s44221-022-00004-1',
  paper: 'https://eprints.whiterose.ac.uk/id/eprint/196753/1/Nature%20Water%20hydropower.pdf',
  tables:
    'https://media.springernature.com/original/springer-static/esm/art%3A10.1038%2Fs44221-022-00004-1/MediaObjects/44221_2022_4_MOESM1_ESM.pdf',
  data: 'https://doi.org/10.5281/zenodo.14526360',
  records: 'https://zenodo.org/records/14526360/files/GloHydroRes_vs1.csv?download=1',
  gdw: 'https://doi.org/10.6084/m9.figshare.25988293.v1',
  storage: 'https://doi.org/10.5281/zenodo.7855477',
  nve: 'https://www.nve.no/energi/energisystem/vannkraft/oversikt-over-vannkraft/',
  terms: 'https://www.nve.no/kart/kartdata/',
  projects: 'https://kart.nve.no/enterprise/rest/services/Smakraftverk1/MapServer/0',
  projectFile: '/atlas/resources/norway-hydro.json',
}
export function hydroMetric({ book, metric }: { book: RiverBook; metric: RiverMetric }) {
  const unit = 'TWh/year'
  const values = Object.values(book).map((row) => (metric === 'river' ? row.river : row.under500))
  return {
    title:
      metric === 'river'
        ? 'Hydropower · Theoretical river energy'
        : metric === 'under100'
          ? 'Hydropower · Unused sites below $100/MWh'
          : 'Hydropower · Unused sites below $500/MWh',
    unit,
    scale: mapScale({ unit, values }),
    at: (id: string) => book[id]?.[metric],
    label: (v: number) => total(v) + ' TWh/yr',
    source: hydroSources.tables + '#page=21',
    sourceFor: (id: string) => (book[id] ? hydroSources.tables + '#page=' + book[id].page : undefined),
    credit: 'Xu et al. · 2023 · Table S2',
    extra: (id: string) => {
      const site = book[id]
      if (!site) return
      return metric === 'under100'
        ? total(site.under500) + ' TWh/yr under $500/MWh'
        : total(site.under100) + ' TWh/yr under $100/MWh'
    },
  }
}
export const stationTypes = {
  STO: 'Reservoir',
  ROR: 'Run of river',
  PS: 'Pumped storage',
  Canal: 'Canal',
  '': 'Type unreported',
}
export type HydroPlant = {
  id: string
  name: string
  type: keyof typeof stationTypes
  mw: number
  head?: number
  dam?: string
  reservoir?: string
  river?: string
  point?: Coordinate
  grand?: number
  duplicate?: boolean
}
// GloHydroRes combines identifiers, aliases and power-station descriptions.
// Preserve unit or scheme names when the last alias alone would be ambiguous.
const stationNames: Record<string, string> = {
  GHR06043: 'Nant de Drance',
  GHR02923: 'Grand’Maison',
  GHR05661: 'Salime 1',
  GHR05662: 'Salime 3',
  GHR05186: 'Salamonde II · G3',
  GHR05447: 'Bajina Basta · RHE',
  GHR05438: 'Bajina Basta · HE',
}
export function stationLabel({ id, name }: Pick<HydroPlant, 'id' | 'name'>) {
  if (Object.hasOwn(stationNames, id)) return stationNames[id]
  if (!name.includes(' - ') && !/hydroelectric/i.test(name)) return name
  const last = (name.split(' - ').at(-1) || name).replace(/([a-z])Hydroelectric/g, '$1 Hydroelectric')
  const qualifier =
    /(?:\s+(?:pump(?:ed)?[- ]?storage|hydro[- ]?(?:electric(?:ity)?|electic|power)?|power|poqwer|generating))+\s+(?:plant|station|project)(?:\s.*)?$/i
  const label = last.replace(qualifier, '').trim()
  return label.length > 1 && label !== last ? label : name
}
export function stationKey(text: string) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/['’\s-]/g, '')
}

export type SmallProject = {
  id: string
  object: number
  point: Coordinate
  name: string
  county: string
  head: number
  flow: number
  kw: number
  intake: number
  line: number
  road: number
  price: number
  cost: number
  gwh: number
}
export function hydroFile(id: string) {
  return '/atlas/resources/hydro/' + id + '.json'
}
export function projectLink(project: SmallProject) {
  return hydroSources.projects + '/query?objectIds=' + project.object + '&outFields=*&outSR=4326&f=pjson'
}
export function plantAt({ plants, requested }: { plants: HydroPlant[]; requested?: string | null }) {
  return plants.find((r) => r.id === requested) ?? plants[0]
}
export function plantEnergy({ head, volume = 1_000_000 }: { head?: number; volume?: number }) {
  if (!(head != null && head > 0 && Number.isFinite(head) && volume > 0 && Number.isFinite(volume))) return
  // Joules = density × volume × gravity × drop. One MWh = 3.6 billion joules.
  return (1000 * volume * 9.81 * head) / 3_600_000_000
}

export const distances = { all: 'Any distance', near: '≤ 500 m', one: '≤ 1 km', two: '≤ 2.5 km', five: '≤ 5 km' }
export type NetworkReach = keyof typeof distances
const meters: Record<NetworkReach, number> = { all: Infinity, near: 500, one: 1000, two: 2500, five: 5000 }
export function budget(raw: string | null) {
  const n = Number(raw)
  return raw?.trim() && n >= 0 && n <= 8 ? Math.round(n * 100) / 100 : 8
}
export type CapitalFilter = { reach: NetworkReach; limit: number }
export function inside({ site, reach, limit }: CapitalFilter & { site: SmallProject }) {
  return site.price <= limit && site.line <= meters[reach]
}
export function screenProjects({ sites, reach, limit }: CapitalFilter & { sites: SmallProject[] }) {
  const included = sites.filter((site) => inside({ site, reach, limit }))
  const tenths = included.reduce((amount, r) => amount + Math.round(10 * r.gwh), 0)
  const kw = included.reduce((amount, r) => amount + r.kw, 0)
  const cost = included.reduce((amount, r) => amount + r.cost, 0)
  return { included, gwh: tenths / 10, kw, cost }
}

export function costSteps({ sites, reach }: { sites: SmallProject[]; reach: NetworkReach }) {
  const byCost = sites.filter((r) => r.line <= meters[reach]).sort((a, b) => a.price - b.price)
  const steps = [{ price: 0, gwh: 0 }]
  let tenths = 0
  for (const site of byCost) {
    const before = steps[steps.length - 1]
    tenths += Math.round(10 * site.gwh)
    if (site.price === before.price) before.gwh = tenths / 10
    else steps.push({ price: site.price, gwh: tenths / 10 })
  }
  return steps
}
export function outputHours(site: SmallProject) {
  return Math.round((site.gwh * 1e6) / site.kw)
}

/** A small cross-section of the country files. Tests check each ID, head and name. */
export const headExamples = [
  { country: 'EGY', id: 'GHR02684', name: 'Esna', head: 5.7 },
  { country: 'EGY', id: 'GHR02685', name: 'High Dam', head: 74 },
  { country: 'CHN', id: 'GHR02329', name: 'Three Gorges Dam', head: 80.6 },
  { country: 'NOR', id: 'GHR04608', name: 'Kvilldal', head: 530 },
] as const
