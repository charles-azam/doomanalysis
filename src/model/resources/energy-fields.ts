import heatValues from '../../data/atlas/resources/heat-values.json' with { type: 'json' }
import type { FieldLayer } from '../earth/field.ts'
import { energySources as source, zoneReading, landScreen } from './energy.ts'

export const energyLayers = {
  pv: 'Photovoltaic yield',
  sun: 'Sunlight',
  zones: 'Land after exclusions',
  physical: 'PV yield · physical screen',
  land: 'PV yield · land use screen',
  season: 'Summer and winter output',
  cost: 'Modelled generation cost · 2018',
  wind: 'Offshore wind zones',
  heat: 'Geothermal heat flow',
}
export type MapKey = keyof typeof energyLayers
const layers = '/atlas/resources/'
const current = [
  { label: 'World Bank · ESMAP · Solargis · Global Solar Atlas', href: source.solar },
  { label: 'CC BY 4.0 with additional terms', href: source.terms },
]
const study = [
  { label: 'World Bank · ESMAP · Solargis', href: source.study },
  { label: 'Land exclusions', href: source.book + '#page=25' },
  { label: 'CC BY 4.0 with additional terms', href: source.terms },
]
const solar = {
  width: 4320,
  clipToLand: true,
  decode: (raw: number) => raw / 100,
  format: (n: number) => n.toFixed(2),
  unit: 'kWh/kWp/day',
}
const yStops: FieldLayer['stops'] = [
  [1.5, '#ece8dc'],
  [2.5, '#ebdba6'],
  [3.5, '#efc469'],
  [4.5, '#df8a3d'],
  [5.5, '#b14b26'],
  [6.5, '#5e2319'],
]
export const windColors = ['#60aa9c', '#025749', '#70a5d1', '#193964']
const windStops: FieldLayer['stops'] = windColors.flatMap(
  (color, i) =>
    [
      [(i + 1) * 256, color],
      [(i + 2) * 256 - 1, color],
    ] as FieldLayer['stops'],
)
export const fields: Record<MapKey, FieldLayer> = {
  pv: {
    ...solar,
    title: energyLayers.pv,
    url: layers + 'pv-yield.bin',
    stops: yStops,
    detail: 'Free-standing silicon panels · Average daily output per kW of peak capacity · Through 2025',
    note: '© 2026 Solargis · Start year varies by region · 5′ averages',
    credit: current,
  },
  sun: {
    ...solar,
    title: energyLayers.sun,
    url: layers + 'sunlight.bin',
    unit: 'kWh/m²/day',
    detail: 'Sunlight falling on a horizontal surface · Daily average through 2025',
    stops: [
      [1, '#eee9df'],
      [2, '#efe0b3'],
      [3, '#f3d37e'],
      [4, '#eeb552'],
      [5, '#dc863d'],
      [6, '#ad4525'],
      [7, '#5f2116'],
    ],
    note: '© 2026 Solargis · Start year varies by region · 5′ averages',
    credit: current,
  },
  zones: {
    width: 4320,
    clipToLand: true,
    title: energyLayers.zones,
    url: layers + 'pv-zones.bin',
    unit: '',
    detail: 'Utility-scale PV · Number of 30″ sites per 5′ cell that pass the physical screen · 2020 study',
    stops: [
      [0, '#e9e9dc'],
      [25, '#c7dabd'],
      [50, '#83ba9e'],
      [75, '#388678'],
      [100, '#064f4e'],
    ],
    decode: (n) => landScreen(n).clear,
    format: (n) => n + ' of 100',
    note: '© World Bank 2020 · Counts of 30″ source pixels',
    credit: study,
  },
  physical: {
    ...solar,
    title: energyLayers.physical,
    url: layers + 'pv-physical.bin',
    stops: yStops,
    detail: 'Utility-scale PV · Excludes steep, forested, built-up and remote sites and water · 2020 study',
    note: '© World Bank 2020 · 5′ average over eligible sites only',
    credit: study,
  },
  land: {
    ...solar,
    title: energyLayers.land,
    url: layers + 'pv-land.bin',
    stops: yStops,
    detail: 'Utility-scale PV · Also excludes cropland and protected areas · 2020 study',
    note: '© World Bank 2020 · 5′ average over eligible sites only',
    credit: study,
  },
  season: {
    ...solar,
    title: 'Seasonal variation',
    url: layers + 'pv-season.bin',
    unit: '×',
    detail: 'Best month divided by weakest month · Long-term daily output · 2020 study',
    stops: [
      [1, '#ecebd8'],
      [1.5, '#aed2c2'],
      [2, '#70b3a5'],
      [3, '#348680'],
      [5, '#196275'],
      [10, '#174567'],
      [30, '#171e3f'],
    ],
    note: '© World Bank 2020 · 5′ means of local ratios',
    credit: study,
  },
  cost: {
    ...solar,
    title: energyLayers.cost,
    url: layers + 'pv-cost.bin',
    unit: 'US$/MWh',
    detail: 'Utility-scale PV · Historical generation cost over 25 years · Before grid and balancing costs',
    decode: (n) => n / 10,
    format: (v) => v.toFixed(1),
    stops: [
      [40, '#064f4e'],
      [60, '#2c8174'],
      [80, '#8dc1a5'],
      [100, '#e2ddba'],
      [150, '#d7aa69'],
      [250, '#9b512e'],
      [360, '#53251b'],
    ],
    note: '© World Bank 2020 · 2018 cost assumptions · 5′ averages',
    credit: [study[0], { label: 'Cost assumptions', href: source.book + '#page=32' }, study[2]],
  },
  heat: {
    title: energyLayers.heat,
    width: 360,
    url: layers + 'heat.bin',
    oceans: true,
    unit: 'mW/m²',
    detail: 'Heat crossing the surface · Median at sampled locations in each 1° cell · Blank where unobserved',
    decode: (n) => heatValues[n] ?? 0,
    stops: [
      [-100, '#374f72'],
      [0, '#6594a0'],
      [40, '#b2cfc0'],
      [60, '#e5e2c2'],
      [80, '#ebbf7a'],
      [120, '#cb6b36'],
      [250, '#731e1a'],
    ],
    note: 'Global Heat Flow Data Assessment Group et al. (2024) · GFZ Data Services · v2026.03',
    credit: [
      { label: 'Global Heat Flow Database', href: source.heat },
      { label: 'CC BY 4.0', href: source.cc },
    ],
  },
  wind: {
    title: energyLayers.wind,
    width: 4320,
    url: layers + 'offshore.bin',
    oceans: true,
    unit: '',
    stops: windStops,
    format: (n) => zoneReading(n).style,
    detail: 'Wind 100 m above the sea · Within 200 km of shore · 2021 technical screen',
    credit: [
      { label: 'World Bank · ESMAP', href: source.offshore },
      { label: 'Method', href: source.windMethod },
      { label: 'CC BY 4.0', href: source.cc },
    ],
    note: 'World Bank 2021 · Polygon at each 5′ cell centre',
  },
}
