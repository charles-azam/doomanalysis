export const workbook = 'https://www.insee.fr/fr/statistiques/fichier/8988821/T_6201_6203_fr.xlsx'
export const accounts = 'https://www.insee.fr/fr/statistiques/8988821'
export const gdpAccount = 'https://www.insee.fr/fr/statistiques/fichier/8988934/Note_revisions_2023a2025.pdf#page=6'
export const netTaxes = 326.2
export const gdp = 2991.1
export const baseYear = 2005
export const lastAccount = 2025
export const labels: Record<string, string> = {
  _T: 'France',
  A5_AZ: 'Agriculture, forestry & fishing',
  A5_BE: 'Industry',
  A17_DE: 'Mining, utilities & waste',
  A38_BZ: 'Mining & quarrying',
  A38_DZ: 'Electricity, gas & steam',
  A38_EZ: 'Water & waste',
  A17_C1: 'Food, drinks & tobacco',
  A17_C2: 'Coke & refined petroleum',
  A17_C3: 'Electronics & machinery',
  A38_CI: 'Computers, electronics & optics',
  A38_CJ: 'Electrical equipment',
  A38_CK: 'Machinery',
  A17_C4: 'Transport equipment',
  A17_C5: 'Other manufacturing',
  A38_CB: 'Textiles, clothing & leather',
  A38_CC: 'Wood, paper & printing',
  A38_CE: 'Chemicals',
  A38_CF: 'Pharmaceuticals',
  A38_CG: 'Rubber, plastics & minerals',
  A38_CH: 'Metals & metal goods',
  A38_CM: 'Other manufacturing & repairs',
  A5_FZ: 'Construction',
  A5_GU: 'Mainly market services',
  A10_GI: 'Trade, transport & hospitality',
  A17_GZ: 'Trade & vehicle repair',
  A17_HZ: 'Transport & storage',
  A17_IZ: 'Accommodation & food',
  A10_JZ: 'Information & communication',
  A38_JA: 'Publishing & broadcasting',
  A38_JB: 'Telecoms',
  A38_JC: 'IT & information services',
  A10_KZ: 'Finance & insurance',
  A10_LZ: 'Real estate',
  A10_MN: 'Business services & research',
  A38_MA: 'Legal, management & engineering',
  A38_MB: 'Scientific R&D',
  A38_MC: 'Other professional services',
  A38_NZ: 'Administrative & support services',
  A10_RU: 'Other services',
  A38_RZ: 'Arts & recreation',
  A38_SZ: 'Other personal & membership services',
  A38_TZ: 'Households as employers',
  A5_OQ: 'Mainly non-market services',
  A38_OZ: 'Public administration',
  A38_PZ: 'Education',
  A38_QA: 'Healthcare',
  A38_QB: 'Residential & social care',
}
// INSEE publishes an aggregate row only when an activity is split further.
export const branches: Record<string, string[]> = {
  _T: ['A5_GU', 'A5_OQ', 'A5_BE', 'A5_FZ', 'A5_AZ'],
  A5_BE: ['A17_DE', 'A17_C1', 'A17_C2', 'A17_C3', 'A17_C4', 'A17_C5'],
  A17_DE: ['A38_BZ', 'A38_DZ', 'A38_EZ'],
  A17_C3: ['A38_CI', 'A38_CJ', 'A38_CK'],
  A17_C5: ['A38_CB', 'A38_CC', 'A38_CE', 'A38_CF', 'A38_CG', 'A38_CH', 'A38_CM'],
  A5_GU: ['A10_GI', 'A10_JZ', 'A10_KZ', 'A10_LZ', 'A10_MN', 'A10_RU'],
  A10_GI: ['A17_GZ', 'A17_HZ', 'A17_IZ'],
  A10_JZ: ['A38_JA', 'A38_JB', 'A38_JC'],
  A10_MN: ['A38_MA', 'A38_MB', 'A38_MC', 'A38_NZ'],
  A10_RU: ['A38_RZ', 'A38_SZ', 'A38_TZ'],
  A5_OQ: ['A38_OZ', 'A38_PZ', 'A38_QA', 'A38_QB'],
}
export const fortune = 'https://fortune.com/ranking/global500/2025/?fg500_country=France'
// World rank, group, activity and consolidated revenue ($m), 2025 edition.
export const companies: [number, string, string, number][] = [
  [32, 'TotalEnergies', 'Oil & gas', 195610],
  [54, 'BNP Paribas', 'Banking', 146390.2],
  [69, 'EDF', 'Electricity', 128355.1],
  [103, 'AXA', 'Insurance', 98686.1],
  [113, 'Carrefour', 'Retail', 94376.6],
  [117, 'Christian Dior', 'Luxury goods', 91578.9],
  [125, 'Crédit Agricole', 'Banking', 90552.6],
  [152, 'Groupe BPCE', 'Banking', 81716.2],
  [156, 'Engie', 'Energy', 79822.7],
  [160, 'Vinci', 'Infrastructure', 78692.6],
]
export const rte =
  'https://assets.rte-france.com/prod/public/pdf/web_download/public/2026-04/2026-04-15-annual-electricity-review-2025-full-report.pdf#page=22'
export const generation: [string, number][] = [
  ['Nuclear', 373],
  ['Hydro', 62.4],
  ['Wind', 49.6],
  ['Solar', 32.9],
  ['Gas', 16.4],
  ['Renewable heat & waste', 10.9],
  ['Oil', 1.6],
  ['Coal', 0.7],
  ['Other', 0.1],
]
export const electricity = 547.5
export const sdes = 'https://www.statistiques.developpement-durable.gouv.fr/infographies/9771'
export const energyBill: [string, number][] = [
  ['Oil & biofuels', 34.9],
  ['Natural gas', 15],
  ['Coal & wood', 1.4],
  ['Electricity', -5.5],
]
export const physicalCodes = [
  'AG.LND.ARBL.HA',
  'AG.LND.FRST.K2',
  'AG.PRD.CREL.MT',
  'energy-aluminium',
  'materials-steel',
  'robots-factories',
  'energy-wind',
  'IS.SHP.GOOD.TU',
  'IS.AIR.PSGR',
  'materials-water',
]
