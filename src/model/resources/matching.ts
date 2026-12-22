export const markets = { IE: 'Ireland', DE: 'Germany', DK: 'West Denmark · DK1', PL: 'Poland' }
export const menus = { p1: 'Wind, PV and batteries', p2: 'Also hydrogen storage', p3: 'Also advanced firm power' }
export const policies = ['ref', 'res100', 'cfe80', 'cfe85', 'cfe90', 'cfe95', 'cfe98', 'cfe99', 'cfe100'] as const
export const palettes = Object.keys(menus) as (keyof typeof menus)[]
export const assets = [
  'Onshore wind',
  'Solar PV',
  'Battery',
  'Hydrogen',
  'Gas with capture',
  'Other firm plant',
  'Grid purchases',
]
export type Zone = keyof typeof markets
export type Palette = keyof typeof menus
export type Policy = (typeof policies)[number]
export type Query = { zone: Zone; buyers: number; plan: number; matching: Policy; palette: Palette }
export type Solve = { gross: number; revenue: number; capacity: number[]; euros: number[]; grid: number; local: number }
export type Sheet = { zone: string; buyers: number; year: number; mw: number; cases: Record<Palette, Solve[]> }

export function readMatching(params: URLSearchParams): Query {
  const areas: Record<string, Zone> = { IRL: 'IE', DEU: 'DE', DNK: 'DK', POL: 'PL' }
  const zone = params.get('zone') ?? areas[params.get('country') ?? '']
  const matching = params.get('matching') as Policy
  const palette = params.get('palette')
  return {
    zone: zone && Object.hasOwn(markets, zone) ? (zone as Zone) : 'IE',
    buyers: params.get('buyers') === '25' ? 25 : 10,
    plan: params.get('plan') === '2030' ? 2030 : 2025,
    matching: policies.includes(matching) ? matching : 'cfe100',
    palette: palette === 'p2' || palette === 'p3' ? palette : 'p1',
  }
}
export function rule(policy: Policy) {
  return policy === 'ref' ? 'Grid only' : policy === 'res100' ? 'Annual' : policy.slice(3) + '%'
}
export function procurement({ sheet, matching, palette }: { sheet: Sheet; matching: Policy; palette: Palette }) {
  const row = sheet.cases[palette][policies.indexOf(matching)]
  const annual = sheet.cases[palette][policies.indexOf('res100')]
  const selected = assets
    .map((name, index) => ({
      name,
      index,
      euro: row.euros[index],
      mw: row.capacity[index] as number | undefined,
      enabled: index < 3 || index === 6 || (index === 3 && palette !== 'p1') || palette === 'p3',
    }))
    .filter((r) => r.enabled)
  return {
    row,
    annual,
    selected,
    net: row.gross - row.revenue,
    relative: (row.gross / annual.gross - 1) * 100,
    achieved: Math.max(0, Math.min(1, row.local + row.grid)),
    twh: (sheet.mw * 8760) / 1e6,
    installed: row.capacity[0] + row.capacity[1],
  }
}
