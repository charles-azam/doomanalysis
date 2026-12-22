import sales from '../../data/atlas/resources/salmon-auctions.json' with { type: 'json' }
import balance from '../../data/atlas/resources/salmon-costs.json' with { type: 'json' }
import feed from '../../data/atlas/resources/feed.json' with { type: 'json' }

export type AreaSale = { area: number; offered: number; sold: number; floor?: number; paid?: number }
export type Bid = { area: number; price: number; tonnes: number }
export type Auction = {
  key: string
  url: string
  areas: AreaSale[]
  paid?: number
  bids?: Bid[]
}
export const auctions: Auction[] = sales.rounds
export const auctionSource = {
  book: sales.book,
  results: 'https://www.regjeringen.no/no/aktuelt/resultat-fra-auksjon-av-nye-loyve-til-oppdrett-av-laks/id3192412/',
  limits: 'https://www.regjeringen.no/no/aktuelt/ny-fargelegging-i-trafikklyssystemet-for-havbruk/id3167021/',
  rules: 'https://www.regjeringen.no/no/aktuelt/ny-side8/id3172358/',
  biomass: 'https://www.fiskeridir.no/akvakultur/biomasse',
}
export const auctionLabels: Record<string, string> = {
  '2018': 'Jun 2018',
  '2018r': 'Sep 2018 · resale',
  '2020': '2020',
  '2022': '2022',
  '2023': '2023 · resale',
  '2024': '2024',
  '2026': '2026',
}
export const areaName = (id: number) => feed.areas.find((r) => r.code === id)?.name ?? String(id)
// Ministry decision of 2026, for open-water farms before individual exceptions.
export function capacityRule({ area }: { area: number }) {
  if ([1, 12, 13].includes(area)) return 'Up to +6%'
  if (area === 3) return '−6%'
  if (area >= 1 && area <= 13) return 'Held'
  return '—'
}
export type Block = { id: number; tonnes: number; price: number; url: string }
export type Step = Block & { start: number; end: number }
// Ordered observations, no interpolation or implied marginal production.
export function steps({ blocks }: { blocks: Block[] }): Step[] {
  let end = 0
  return [...blocks]
    .sort((a, b) => a.price - b.price || a.id - b.id)
    .map((b) => {
      const start = end
      end += b.tonnes
      return { ...b, start, end }
    })
}
export function permitCurve({ auction }: { auction: Auction }) {
  const sold = auction.areas.reduce((s, r) => s + r.sold, 0)
  const offered = auction.areas.reduce((s, r) => s + r.offered, 0)
  const floorOnly = auction.areas.every((r) => r.paid == null)
  const basis = auction.bids ? 'bid' : floorOnly ? 'floor' : 'mean'
  const url = auction.key === '2024' ? auctionSource.book : auction.url
  const blocks: Block[] = auction.bids
    ? auction.bids.map((r) => ({ id: r.area, tonnes: r.tonnes, price: r.price, url }))
    : auction.areas.flatMap((r) => {
        if (floorOnly) return r.floor == null ? [] : [{ id: r.area, tonnes: r.offered, price: r.floor, url }]
        return r.sold > 0 && r.paid != null ? [{ id: r.area, tonnes: r.sold, price: r.paid / r.sold, url }] : []
      })
  return { sold, offered, basis, rows: steps({ blocks }) }
}
export const costSource = (page: number) => balance.report + '#page=' + page
export const permitSize = ['All', '1–9', '10–19', '20+']
export function productionCurve({ year }: { year: number }) {
  const entries = balance.cohorts.filter((r) => r.year === year)
  const sample = entries.find((r) => r.group === 0)
  if (!sample) return
  const groups = entries.filter((r) => r.group > 0)
  const rows = steps({
    blocks: groups.map((r) => ({
      id: r.group,
      tonnes: (r.firms * r.kg) / 1000,
      price: r.unit,
      url: costSource(r.page + 2),
    })),
  })
  return { sample, groups, rows }
}
