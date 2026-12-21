import type { MultiPolygon, Polygon } from 'geojson'
export type OffshoreResource = 'oil' | 'gas'
export type OffshoreVolume = { low: number; technical: number; high: number; economic: number[] }
export type OffshoreArea = {
  group: boolean
  name: string
  region: string
  page: number
  oil: OffshoreVolume
  gas: OffshoreVolume
}
export type OffshoreBook = {
  areas: Record<string, OffshoreArea>
  boundaries: Record<string, Polygon | MultiPolygon>
  oil: number[]
  gas: number[]
  alaska: number[]
}
export const boem = {
  site: 'https://www.boem.gov/oil-gas-energy/resource-evaluation/2026-assessment-undiscovered-oil-and-gas-resources-united-states',
  report:
    'https://www.boem.gov/sites/default/files/documents/oil-gas-energy/resource-evaluation/resource-assessment/2026-National-Assessment-Report.pdf?VersionId=3Wz6ZddfsQvdVxJ3Is5ZqfD2pOYC29Dm',
  gis: 'https://boem.maps.arcgis.com/home/item.html?id=49604c94c8244f5fb42d6b021446b0d6',
}
export function boemPage(page: number) {
  return boem.report + '#page=' + page
}
export function areaName(area: OffshoreArea) {
  return area.name.replace('Gulf of America', 'Gulf').replace(' OCS', ' shelf')
}
export function offer({
  book,
  code,
  barrel,
  product,
}: {
  book: OffshoreBook
  code: string
  barrel: number
  product: OffshoreResource
}) {
  const i = book.oil.indexOf(barrel)
  if (i < 0 || !Object.hasOwn(book.areas, code)) return
  const area = book.areas[code]
  const gas = (area.region === 'Alaska' ? book.alaska : book.gas)[i]
  const volume = area[product]
  const economic = volume.economic[i]
  const technical = volume.technical
  return {
    code,
    name: areaName(area),
    area,
    barrel,
    gas,
    economic,
    technical,
    percent: technical > 0 ? (100 * economic) / technical : undefined,
    source: boemPage(area.page),
  }
}
export type OffshoreOffer = NonNullable<ReturnType<typeof offer>>
