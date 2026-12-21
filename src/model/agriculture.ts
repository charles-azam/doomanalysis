import { productYear, industryFor } from './trade-products.ts'
export const firstHarvest = 2000
export const fao = 'https://www.fao.org/faostat/en/#data/QCL'
export const archive = 'https://bulks-faostat.fao.org/production/Production_Crops_Livestock_E_All_Data_(Normalized).zip'
export const crops: Record<string, [number, string, string]> = {
  '1001': [15, 'Wheat', 'Trade includes meslin, a wheat and rye mixture.'],
  '1005': [56, 'Maize', 'Dry grain. Sweet corn is classified separately.'],
  '1006': [27, 'Rice', 'Harvest is paddy rice. Trade includes husked, milled and broken rice.'],
  '1201': [236, 'Soybeans', 'Trade includes broken beans. Oil and meal have separate codes.'],
  '1801': [661, 'Cocoa beans', 'Trade includes raw and roasted beans.'],
  '0901': [
    656,
    'Coffee',
    'Harvest is green coffee. Trade includes roasted coffee, husks and coffee substitutes containing coffee.',
  ],
  '1003': [44, 'Barley', 'Grain only. Malt has a separate code.'],
  '1002': [71, 'Rye', 'Grain only.'],
  '1004': [75, 'Oats', 'Grain only.'],
  '1007': [83, 'Sorghum', 'Grain sorghum.'],
  '1205': [270, 'Rapeseed', 'Trade includes broken seeds.'],
  '1206': [267, 'Sunflower seeds', 'Trade includes broken seeds.'],
  '1204': [333, 'Linseed', 'Trade includes broken seeds.'],
  '0701': [116, 'Potatoes', 'Trade covers fresh and chilled potatoes.'],
  '0702': [388, 'Tomatoes', 'Trade covers fresh and chilled tomatoes.'],
  '0806': [560, 'Grapes', 'Trade includes dried grapes. Wine has a separate code.'],
  '0902': [667, 'Tea', 'Harvest is tea leaves. Trade covers tea, including flavoured tea.'],
}
export const staples = ['1001', '1005', '1006', '1201', '1801', '0901']
export const farmInputs: Record<string, string> = {
  '3101': 'Animal or vegetable fertilizers',
  '3102': 'Nitrogen fertilizers',
  '3103': 'Phosphate fertilizers',
  '3104': 'Potassium fertilizers',
  '3105': 'Mixed and other fertilizers',
  '8432': 'Planting and soil machinery',
  '8433': 'Harvesting and threshing machinery',
  '8434': 'Milking and dairy machinery',
  '8436': 'Other farm machinery',
  '3808': 'Pesticides and disinfectants',
}
export const isFarm = (code: string) => industryFor(code) === 'agriculture' || Object.hasOwn(farmInputs, code)
export type Series = (number | null)[]
export type Harvest = { tonnes: Series; ha: Series; yield: Series; flags: string[] }
export type Geography = { inAtlas?: boolean; id: string; name: string; numeric: string; point?: [number, number] }
export type CountryData = { id: string; harvest?: Harvest; exports?: number; imports?: number }
export type Lens = 'tonnes' | 'exports' | 'imports'
export type Route = [seller: string, buyer: string, value: number]
export type Market = { code: string; countries: CountryData[]; routes: Route[]; world?: Harvest; trade: number }
export function market({
  code,
  harvest,
  routes,
}: {
  code: string
  harvest?: Record<string, Harvest>
  routes: Route[]
}): Market {
  const data = new Map<string, CountryData>()
  function row(id: string) {
    let r = data.get(id)
    if (!r) data.set(id, (r = { id }))
    return r
  }
  for (const [id, h] of Object.entries(harvest ?? {})) if (id !== 'WLD') row(id).harvest = h
  let trade = 0
  for (const [seller, buyer, value] of routes) {
    const from = row(seller),
      to = row(buyer)
    from.exports = (from.exports ?? 0) + value
    to.imports = (to.imports ?? 0) + value
    trade += value
  }
  return { code, countries: [...data.values()], routes: routes.sort((a, b) => b[2] - a[2]), world: harvest?.WLD, trade }
}
export const measure = ({ row, lens }: { row: CountryData; lens: Lens }) =>
  lens === 'tonnes' ? row.harvest?.tonnes[productYear - firstHarvest] : row[lens]
export function ranking({ data, lens }: { data: Market; lens: Lens }) {
  const total = lens === 'tonnes' ? data.world?.tonnes[productYear - firstHarvest] : data.trade
  return data.countries
    .flatMap((row) => {
      const value = measure({ row, lens })
      return value != null && value > 0 ? [{ id: row.id, value, share: total ? (100 * value) / total : undefined }] : []
    })
    .sort((a, b) => b.value - a.value)
}
