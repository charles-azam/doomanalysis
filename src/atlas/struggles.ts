import snapshot from '../data/atlas/struggles.json' with { type: 'json' }

import { filters, matches, years, type Selection, type Annual, type Archive, type Filter, type CountryViolence } from './country-violence.ts'
export { count, filters, issues, labels, legend, link, matches, shade, years, type Annual, type Filter, type Kind, type Selection } from './country-violence.ts'

export const { pairs, locations, sources, license } = snapshot as unknown as Archive
export const placeName = (code: string) => {
  const { sourceName, start, end } = locations[code]
  if (code === 'GW666') return 'Israel & Palestinian territories'
  if (code.startsWith('GW') && end < 2025) return sourceName + ' · ' + (start === end ? end : start + '–' + end)
  return sourceName
}

export function selection({ search }: { search: string }): Selection {
  const p = new URLSearchParams(search)
  const raw = p.get('country')?.toUpperCase() ?? ''
  const country = ['ISR', 'PSE'].includes(raw) ? 'GW666' : raw
  const year = Number(p.get('year') || locations[country]?.end)
  const kind = p.get('kind') ?? ''
  const pair = Number(p.get('pair'))
  return {
    country: Object.hasOwn(locations, country) ? country : '',
    year: years.includes(year) ? year : 2025,
    kind: Object.hasOwn(filters, kind) ? kind as Filter : 'all',
    q: p.get('q') ?? '',
    pair: Object.hasOwn(pairs, pair) ? pair : 0,
  }
}

const normalize = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const searchNames = new Map(Object.entries(pairs).map(([id, p]) => [
  Number(id), normalize([p.a, p.b, p.fullA, p.fullB].join(' ')),
]))
function accepts({ kind, q }: Pick<Selection, 'kind' | 'q'>) {
  const terms = normalize(q).trim().split(/\s+/).filter(Boolean)
  const allowed = new Set<number>()
  for (const [id, names] of searchNames) if (terms.every(term => names.includes(term))) allowed.add(id)
  return (row: Annual) => allowed.has(row[1]) && matches({ kind, row })
}

export function byPair({ country, kind, q }: Pick<Selection, 'country' | 'kind' | 'q'>) {
  const keep = accepts({ kind, q })
  const groups = new Map<number, Map<number, number>>()
  for (const row of locations[country].rows) {
    if (!keep(row)) continue
    const [year, pair, , best] = row
    if (!groups.has(pair)) groups.set(pair, new Map())
    groups.get(pair)!.set(year, best)
  }
  return [...groups].map(([pair, values]) => ({
    pair, values, total: [...values.values()].reduce((sum, n) => sum + n, 0),
  })).sort((a, b) => b.total - a.total || a.pair - b.pair)
}

// An absent map key is an uncovered location-year. Only a covered year can have a recorded zero.
export function explore({ country, year, kind, q }: Pick<Selection, 'country' | 'year' | 'kind' | 'q'>) {
  const keep = accepts({ kind, q })
  const totals = new Map<string, number>()
  const annual = new Map<number, number>()
  const entries: { code: string; row: Annual }[] = []
  for (const [code, site] of Object.entries(locations)) {
    const local = !country || country === code
    if (year >= site.start && year <= site.end) totals.set(code, 0)
    if (local) {
      for (let y = site.start; y <= site.end; y++) if (!annual.has(y)) annual.set(y, 0)
    }
    for (const row of site.rows) {
      const [y, , , best] = row
      if ((!local && y !== year) || !keep(row)) continue
      if (local) annual.set(y, annual.get(y)! + best)
      if (y === year) {
        totals.set(code, totals.get(code)! + best)
        if (local) entries.push({ code, row })
      }
    }
  }
  entries.sort((a, b) => b.row[3] - a.row[3] || b.row[6] - a.row[6] || a.row[1] - b.row[1])
  return { totals, annual, entries }
}

/** Hydrate the country view with only the local observations and the names they use. */
export function localViolence({ iso }: { iso: string }): CountryViolence | undefined {
  const { country } = selection({ search: '?country=' + iso })
  const site = locations[country]
  if (!site) return
  const { start, end, rows } = site
  const actor = ({ name, full }: { name: string; full?: string }) =>
    full && /^[A-Z0-9-]+$/.test(name) ? full + ' (' + name + ')' : name
  const actors = Object.fromEntries([...new Set(rows.map(r => r[1]))].map(id => {
    const { a, b, fullA, fullB } = pairs[id]
    return [id, [actor({ name: a, full: fullA }), actor({ name: b, full: fullB })] as [string, string]]
  }))
  return { country, scope: country === iso ? '' : placeName(country), start, end, rows, actors }
}
