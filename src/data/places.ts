import { geoArea, geoCentroid } from 'd3-geo'
import countries from 'i18n-iso-countries'
import { feature } from 'topojson-client'
import type { Feature, FeatureCollection, Geometry, Polygon } from 'geojson'
import type { GeometryCollection, Topology } from 'topojson-specification'
import detailed from 'world-atlas/countries-50m.json' with { type: 'json' }

/** A country as the globe needs it: its ISO numeric code, a short name, and a point to turn the globe to. */
export type Place = { iso3: string; numeric: string; name: string; point: [number, number] }

const topology = detailed as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>
const features = (feature(topology, topology.objects.countries) as FeatureCollection<Geometry, { name: string }>).features
const shortNames: Record<string, string> = { 'United States of America': 'United States', 'Dem. Rep. Congo': 'DR Congo', 'Central African Rep.': 'Central African Republic', 'Dominican Rep.': 'Dominican Republic', 'Bosnia and Herz.': 'Bosnia and Herzegovina', 'Eq. Guinea': 'Equatorial Guinea', 'S. Sudan': 'South Sudan', 'W. Sahara': 'Western Sahara' }

/** The middle of a country's largest piece of land, so France is not placed in the Atlantic. */
function middle({ shape }: { shape: Feature<Geometry, { name: string }> }): [number, number] {
  if (shape.geometry.type !== 'MultiPolygon') return geoCentroid(shape)
  const pieces = shape.geometry.coordinates.map((coordinates): Polygon => ({ type: 'Polygon', coordinates: coordinates }))
  const largest = pieces.reduce((best, piece) => (geoArea(piece) > geoArea(best) ? piece : best))
  return geoCentroid(largest)
}

// The map gives some territories their state's code (the Ashmore and Cartier Islands carry Australia's): the largest shape is the country.
const byNumeric = new Map<string, Feature<Geometry, { name: string }>>()
for (const shape of features) {
  if (shape.id === undefined) continue
  const known = byNumeric.get(String(shape.id))
  if (known === undefined || geoArea(shape) > geoArea(known)) byNumeric.set(String(shape.id), shape)
}

/** The place for an ISO 3166-1 alpha-3 code, or undefined if the code is unknown or the map does not have it. */
const placeCache = new Map<string, Place | undefined>()
export function placeOf({ iso3 }: { iso3: string }): Place | undefined {
  if (placeCache.has(iso3)) return placeCache.get(iso3)
  const numeric = countries.alpha3ToNumeric(iso3)
  const shape = numeric === undefined ? undefined : byNumeric.get(numeric)
  const [lon, lat] = shape === undefined ? [0, 0] : middle({ shape: shape })
  const place = numeric === undefined || shape === undefined ? undefined : { iso3: iso3, numeric: numeric, name: shortNames[shape.properties.name] ?? shape.properties.name, point: [Number(lon.toFixed(2)), Number(lat.toFixed(2))] as [number, number] }
  placeCache.set(iso3, place)
  return place
}

/** Every valid ISO 3166-1 alpha-3 code. */
export const isoCodes = new Set(Object.keys(countries.getAlpha3Codes()))

/** Names Wikipedia's tables use that the ISO list does not know. */
const nameAliases: Record<string, string> = {
  Korea: 'KOR',
  'Republic of Korea': 'KOR',
  'DR Congo': 'COD',
  'DRC': 'COD',
  'Congo, Democratic Republic of the': 'COD',
  'Democratic Republic of Congo': 'COD',
  'Congo, Rep.': 'COG',
  'Congo-Kinshasa': 'COD',
  'Congo-Brazzaville': 'COG',
  Congo: 'COG',
  Syria: 'SYR',
  Laos: 'LAO',
  Brunei: 'BRN',
  Moldova: 'MDA',
  'East Timor': 'TLS',
  'Timor-Leste': 'TLS',
  Micronesia: 'FSM',
  'Federated States of Micronesia': 'FSM',
  'Türkiye': 'TUR',
  'Côte d\'Ivoire': 'CIV',
  'Cote d\'Ivoire': 'CIV',
  'Republic of China': 'TWN',
  'People\'s Republic of China': 'CHN',
  'Mainland China': 'CHN',
  'Hong Kong': 'HKG',
  Macau: 'MAC',
  'Vatican City': 'VAT',
  'São Tomé and Príncipe': 'STP',
  'Sao Tome and Principe': 'STP',
  'Saint Kitts and Nevis': 'KNA',
  'Saint Vincent and the Grenadines': 'VCT',
  'Saint Lucia': 'LCA',
  'Gambia': 'GMB',
  'Bahamas, The': 'BHS',
  'Gambia, The': 'GMB',
  'Burma': 'MMR',
  'Swaziland': 'SWZ',
  'Macedonia': 'MKD',
  'Czechia': 'CZE',
  'U.S.': 'USA',
  'US': 'USA',
  'USA': 'USA',
  'UK': 'GBR',
  'Great Britain': 'GBR',
  'Russian Federation': 'RUS',
  'Iran, Islamic Republic of': 'IRN',
  'Venezuela, Bolivarian Republic of': 'VEN',
  'Bolivia, Plurinational State of': 'BOL',
  'Tanzania, United Republic of': 'TZA',
  'Viet Nam': 'VNM',
  'Lao PDR': 'LAO',
  'Kyrgyz Republic': 'KGZ',
  'Slovak Republic': 'SVK',
  'Egypt, Arab Rep.': 'EGY',
  'Yemen, Rep.': 'YEM',
  'Korea, Rep.': 'KOR',
  "Korea, Dem. People's Rep.": 'PRK',
  'Sudan (former)': 'SDN',
}

/** The ISO 3166-1 alpha-3 code of a country as a table names it, or null when the name is no country. */
export function countryCode({ name }: { name: string }): string | null {
  const plain = name.replace(/^the /i, '').trim()
  if (plain === '') return null
  const known = nameAliases[plain] ?? countries.getAlpha3Code(plain, 'en')
  return known ?? null
}
