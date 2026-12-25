export const productYear = 2024
export const baci = 'https://www.cepii.fr/CEPII/en/bdd_modele/bdd_modele_item.asp?id=37'
export const release = 'https://www.cepii.fr/DATA_DOWNLOAD/baci/data/BACI_HS22_V202601.zip'
export const classification = 'https://comtradeapi.un.org/files/v1/app/reference/H6.json'
// BACI has no entry named Taiwan. UN Comtrade reports its trade under code 490, “Other Asia, not elsewhere specified”.
export const asiaNes = 'S19'
export const taiwan = 'TWN'
export const taiwanEntry = 'https://uncomtrade.org/docs/taiwan-province-of-china-trade-data/'
export const baciPlace = (code: string) => (code === asiaNes ? taiwan : code)
export type Purchases = Record<string, [origin: string, usd: number][]>

export function flows({ purchases, seller }: { purchases: Purchases; seller: string }) {
  return Object.entries(purchases)
    .flatMap(([code, suppliers]) => {
      const value = suppliers.find(([id]) => id === seller)?.[1]
      if (!value) return []
      const total = suppliers.reduce((sum, [, usd]) => sum + usd, 0)
      return [{ code, value, share: (100 * value) / total, total, suppliers }]
    })
    .sort((a, b) => b.value - a.value)
}
export const commonNames: Record<string, string> = {
  '8703': 'Passenger cars',
  '8807': 'Aircraft and spacecraft parts',
  '8708': 'Vehicle parts and accessories',
  '3004': 'Medicines in doses or retail packs',
  '3002': 'Blood products, vaccines and cultures',
  '8701': 'Tractors',
  '8471': 'Computers and peripherals',
  '9403': 'Other furniture and parts',
  '8411': 'Jet engines and gas turbines',
  '8802': 'Aircraft and spacecraft',
  '2710': 'Refined petroleum and waste oils',
  '8507': 'Rechargeable batteries',
  '8517': 'Phones and networking equipment',
  '8504': 'Transformers and power converters',
  '8541': 'Semiconductor devices and solar cells',
  '8528': 'Monitors, projectors and TVs',
  '8542': 'Integrated circuits',
  '2709': 'Crude petroleum',
  '2711': 'Petroleum gases and other hydrocarbons',
  '2716': 'Electricity',
  '7108': 'Gold',
  '8704': 'Goods vehicles',
  '9018': 'Medical and surgical instruments',
  '8473': 'Parts for computers and office machines',
  '8702': 'Buses and other large passenger vehicles',
  '8409': 'Engine parts',
  '8501': 'Electric motors and generators',
  '8536': 'Low-voltage switches and connectors',
  '8537': 'Electrical control panels',
  '8443': 'Printers and printing machinery',
  '9401': 'Seats and parts',
  '2204': 'Wine and grape must',
  '1201': 'Soybeans',
  '1001': 'Wheat and meslin',
  '2601': 'Iron ore and concentrates',
  '2701': 'Coal',
  '7403': 'Unwrought refined copper and alloys',
  '7601': 'Unwrought aluminium',
}
export function industryFor(code: string) {
  if (code === '8609' || code.startsWith('89')) return 'shipping'
  if (code.startsWith('86') || code === '7302') return 'railways'
  if (['8702', '8703', '8704', '8708'].includes(code.slice(0, 4))) return 'automotive'
  if (code.startsWith('88') || code === '8411') return 'aviation'
  if (code === '850231') return 'wind'
  if (code === '854142' || code === '854143') return 'solar'
  if (code.startsWith('8507')) return 'batteries'
  if (['3818', '8486', '8541', '8542'].includes(code)) return 'semiconductors'
  if (code === '2709' || code === '2710') return 'oil'
  if (code === '2711') return 'natural-gas'
  if (['2701', '2702', '2704'].includes(code)) return 'coal'
  if (['8401', '2844', '2612'].includes(code)) return 'nuclear'
  if (['2504', '2604', '2605', '2822', '2825', '2836', '2846', '7502', '8105'].includes(code))
    return 'critical-minerals'
  if (code === '2716') return 'electricity'
  if (code === '2601' || code.startsWith('72') || code.startsWith('73')) return 'steel'
  if (['2520', '2523', '6810'].includes(code)) return 'cement'
  if (code === '2603') return 'copper'
  if (['2510', '2814', '3102', '3103', '3104', '3105'].includes(code)) return 'fertilizers'
  if (code === '2606' || code === '2818') return 'aluminium'
  if (code.startsWith('30') || ['2937', '2941', '3822', '9018', '9021', '9022'].includes(code.slice(0, 4)))
    return 'medicine'
  const chapter = Number(code.slice(0, 2))
  if (chapter <= 24 || chapter === 31) return 'agriculture'
  if (chapter === 27) return 'oil-gas-coal'
  if ([44, 47, 48].includes(chapter)) return 'forestry'
  if (chapter === 74) return 'copper'
  if (chapter === 39) return 'plastics'
  if (chapter === 76) return 'aluminium'
  if (chapter >= 86 && chapter <= 89) return 'transport'
  return undefined
}
