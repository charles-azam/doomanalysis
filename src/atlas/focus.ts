import { balances, countries, indicatorMap, trade, tradeName, tradeURL } from './data.ts'
import { numberText, short, type Point } from './format.ts'

type Fact = { name: string; value: string; when: string; href: string; math?: string }
type Card = { name: string; lead: Fact; facts: Fact[] }
type Direction = 'imports' | 'exports'
type Maybe = Fact | undefined

/** Compute on unrounded, same-scope amounts. A missing numerator is not a zero. */
export function share({ parts, total }: { parts: (number | undefined)[]; total?: number }): number | undefined {
  if (total == null || !Number.isFinite(total) || total <= 0 || !parts.length) return
  let sum = 0
  for (const part of parts) {
    if (part == null || !Number.isFinite(part)) return
    sum += part
  }
  return (sum / total) * 100
}

export function borrowing({ series }: { series: Point[] }): Maybe {
  const sample = series.slice(-10)
  const first = sample[0]?.[0]
  if (sample.length !== 10 || !sample.every(([year, v], i) => year === first + i && Number.isFinite(v))) return
  return {
    name: 'Years of net government borrowing',
    href: '#fiscal_balance',
    when: first + '–' + sample[9][0],
    value: sample.filter(([, value]) => value < 0).length + ' of 10',
    math: 'Annual net lending or borrowing below zero · ' + sample.map(([, v]) => numberText(v) + '%').join(', ') + ' of GDP',
  }
}

const quantity = ({ value, unit }: { value: number; unit: string }) =>
  unit === 'current US$'
    ? '$' + short(value)
    : unit === 'people'
      ? short(value)
      : unit === 'thousand t'
        ? short(value * 1000) + ' t'
        : unit.startsWith('%')
          ? short(value) + unit
          : short(value) + ' ' + unit

/** Themes are editorial. Every measurement comes from a linked row, ledger or balance. */
export function focus({ iso }: { iso: string }): Card[] {
  const series = countries[iso]?.series
  if (!series) return []
  const sheets = balances.countries[iso]
  const cards: Card[] = []
  function card({ name, lead, facts }: { name: string; lead: Maybe; facts: Maybe[] }) {
    const present = facts.filter((f): f is Fact => f !== undefined)
    if (lead && present.length) cards.push({ name, lead, facts: present })
  }
  function metric({ id, name, year }: { id: string; name?: string; year?: number }): Maybe {
    const point = year ? series[id]?.find((v) => v[0] === year) : series[id]?.at(-1)
    const i = indicatorMap[id]
    if (!point || !i) return
    return { name: name ?? i.name, href: '#' + id, when: String(point[0]), value: quantity({ value: point[1], unit: i.unit }) }
  }
  function field({ id, term, name }: { id: string; term: string; name: string }): Maybe {
    const sheet = sheets?.[id]
    const balance = balances.systems.find((b) => b.id === id)
    if (!sheet || !balance || sheet.values[term] == null) return
    const unit = balance.terms.find((t) => t.id === term)?.unit ?? balance.unit
    return { name, when: String(sheet.year), href: '#balance-' + id, value: quantity({ value: sheet.values[term], unit }) }
  }
  function fraction({ id, top, base, name }: { id: string; top: string; base: string; name: string }): Maybe {
    const sheet = sheets?.[id]
    const unit = balances.systems.find((s) => s.id === id)?.unit
    if (!sheet || !unit) return
    const a = sheet.values[top],
      b = sheet.values[base]
    const pct = share({ parts: [a], total: b })
    if (pct === undefined) return
    return {
      name,
      when: String(sheet.year),
      href: '#balance-' + id,
      value: short(pct) + '%',
      math:
        a.toLocaleString('en-US', { maximumFractionDigits: 9 }) +
        ' ' +
        unit +
        ' ÷ ' +
        b.toLocaleString('en-US', { maximumFractionDigits: 9 }) +
        ' ' +
        unit +
        ' × 100',
    }
  }
  function goods({ code, direction, name, leader = false }: { code: string; direction: Direction; name: string; leader?: boolean }): Maybe {
    const ledger = code.length === 2 ? trade : trade.essentials
    const entry = ledger?.countries[iso]?.[direction].products.find((p) => p[0] === code)
    if (!entry) return
    const [, amount, partner, partnerAmount] = entry
    const when = String(trade.year)
    const href = tradeURL(code) + '#' + direction + '-' + iso
    if (!leader) return { name, value: '$' + short(amount), when, href }
    const pct = share({ parts: [partnerAmount], total: amount })
    if (pct === undefined) return
    return {
      name: name + ' ' + tradeName(partner),
      value: short(pct) + '%',
      when,
      href,
      math: 'HS ' + code + ' · $' + partnerAmount.toLocaleString('en-US') + ' ÷ $' + amount.toLocaleString('en-US') + ' × 100',
    }
  }
  function basket({ codes, direction, name }: { codes: string[]; direction: Direction; name: string }): Maybe {
    const side = trade.countries[iso]?.[direction]
    if (!side) return
    const values = codes.map((code) => {
      const ledger = code.length === 2 ? trade : trade.essentials
      return ledger?.countries[iso]?.[direction].products.find((p) => p[0] === code)?.[1]
    })
    if (new Set(codes).size !== codes.length || codes.some((code) => codes.some((other) => other !== code && code.startsWith(other)))) {
      throw new Error('Overlapping trade categories')
    }
    const pct = share({ parts: values, total: side.total })
    if (pct === undefined) return
    return {
      name,
      href: '#exchange',
      when: String(trade.year),
      value: short(pct) + '%',
      math:
        'HS ' +
        codes.join(' + ') +
        ' · (' +
        values.map((v) => '$' + v?.toLocaleString('en-US')).join(' + ') +
        ') ÷ $' +
        side.total.toLocaleString('en-US') +
        ' × 100',
    }
  }
  function power({ fuel, name }: { fuel: string; name: string }) {
    card({
      name: 'Electricity and primary energy',
      lead: fraction({ id: 'electricity', top: fuel, base: 'generation', name: name + ' share of generation' }),
      facts: [
        field({ id: 'electricity', term: fuel, name: name + ' generation' }),
        field({ id: 'electricity', term: 'netImports', name: 'Net electricity imports' }),
        metric({ id: 'energy_imports', name: 'Net imports / total energy use' }),
      ],
    })
  }
  function grains({ id, product, code }: { id: string; product: string; code: string }) {
    card({
      name: product + ' supply and trade',
      lead: field({
        id,
        term: 'netShare',
        name: id === 'soybeans' ? 'Net imports / domestic supply by weight' : 'Net imports / supply by weight, including products',
      }),
      facts: [
        field({ id, term: 'production', name: product + ' production' }),
        goods({ code, direction: 'imports', name: trade.essentials?.products[code] + ' imports' }),
        goods({ code, direction: 'imports', name: 'Share of import value from', leader: true }),
      ],
    })
  }
  function demographics() {
    card({
      name: 'Age structure',
      lead: metric({ id: 'elderly' }),
      facts: [metric({ id: 'elderly', year: 2000 }), metric({ id: 'children' }), metric({ id: 'fertility' })],
    })
  }
  function fiscal() {
    card({
      name: 'Public finances',
      lead: borrowing({ series: series.fiscal_balance ?? [] }),
      facts: [metric({ id: 'fiscal_balance' }), metric({ id: 'interest' }), metric({ id: 'tax_revenue' })],
    })
  }
  function water() {
    card({
      name: 'Farming and water',
      lead: field({ id: 'water', term: 'agricultureShare', name: 'Agriculture’s share of withdrawals' }),
      facts: [
        field({ id: 'water', term: 'agriculture', name: 'Water withdrawn for farming' }),
        metric({ id: 'water_stress' }),
        metric({ id: 'irrigation' }),
      ],
    })
  }
  function youngWomen() {
    card({
      name: 'Girls and women',
      lead: metric({ id: 'child_marriage' }),
      facts: [metric({ id: 'female_literacy' }), metric({ id: 'female_labor' }), metric({ id: 'skilled_births' })],
    })
  }
  function petroleum() {
    card({
      name: 'Petroleum trade',
      lead: basket({ direction: 'exports', codes: ['2709'], name: 'Crude oil share of goods exports' }),
      facts: [
        goods({ code: '2709', direction: 'exports', name: 'Crude oil exports' }),
        goods({ code: '2709', direction: 'exports', name: 'Share of crude export value to', leader: true }),
        goods({ code: '2710', direction: 'imports', name: 'Non-crude petroleum product imports' }),
      ],
    })
  }
  function industry() {
    card({
      name: 'Industry and research',
      lead: metric({ id: 'manufacturing' }),
      facts: [
        metric({ id: 'manufacturing', year: 2000 }) ?? metric({ id: 'manufacturing', year: 2010 }),
        metric({ id: 'research_spending' }),
        goods({ code: '8703', direction: 'exports', name: 'Passenger vehicle exports' }),
      ],
    })
  }
  const wheat = () => grains({ id: 'wheat', product: 'Wheat', code: '1001' })
  const maize = () => grains({ id: 'maize', product: 'Maize', code: '1005' })
  const soya = () => grains({ id: 'soybeans', product: 'Soya bean', code: '1201' })
  switch (iso) {
    case 'FRA':
      power({ fuel: 'nuclear', name: 'Nuclear' })
      card({
        name: 'Grain exports and fertiliser inputs',
        lead: fraction({ id: 'nitrogen', top: 'netImports', base: 'use', name: 'Net nitrogen fertiliser imports / agricultural use' }),
        facts: [
          field({ id: 'nitrogen', term: 'production', name: 'Nitrogen fertiliser production' }),
          field({ id: 'wheat', term: 'exports', name: 'Wheat and products exported' }),
          goods({ code: '1001', direction: 'exports', name: 'Wheat and meslin exports' }),
        ],
      })
      fiscal()
      demographics()
      industry()
      card({
        name: 'Women, work and health',
        lead: metric({ id: 'female_labor' }),
        facts: [
          metric({ id: 'female_labor', year: 2000 }),
          metric({ id: 'female_unemployment' }),
          metric({ id: 'female_life_expectancy' }),
        ],
      })
      break
    case 'EGY':
      wheat()
      water()
      card({
        name: 'Population and farmland',
        lead: metric({ id: 'population' }),
        facts: [
          metric({ id: 'population', year: 2000 }),
          metric({ id: 'arable_per_capita', year: 2000 }),
          metric({ id: 'arable_per_capita' }),
        ],
      })
      card({
        name: 'Debt and foreign exchange',
        lead: metric({ id: 'import_cover' }),
        facts: [metric({ id: 'external_debt' }), metric({ id: 'debt_service' }), metric({ id: 'remittances_in' })],
      })
      power({ fuel: 'gas', name: 'Gas' })
      youngWomen()
      break
    case 'BGD':
      card({
        name: 'Clothing exports and cotton imports',
        lead: basket({ direction: 'exports', codes: ['61', '62'], name: 'Clothing share of goods exports' }),
        facts: [
          goods({ code: '61', direction: 'exports', name: 'Knitted clothing exports' }),
          goods({ code: '62', direction: 'exports', name: 'Other clothing exports' }),
          goods({ code: '52', direction: 'imports', name: 'Cotton and cotton textile imports' }),
        ],
      })
      youngWomen()
      wheat()
      water()
      break
    case 'COL':
      card({
        name: 'Displacement and security',
        lead: metric({ id: 'displaced' }),
        facts: [metric({ id: 'refugees_hosted' }), metric({ id: 'homicide' }), metric({ id: 'battle_deaths' })],
      })
      petroleum()
      maize()
      power({ fuel: 'hydro', name: 'Hydro' })
      break
    case 'NGA':
      petroleum()
      card({
        name: 'Access to power',
        lead: metric({ id: 'rural_electricity' }),
        facts: [metric({ id: 'electricity_access' }), metric({ id: 'clean_cooking' }), metric({ id: 'outages' })],
      })
      youngWomen()
      wheat()
      break
    case 'JPN':
    case 'DEU':
      demographics()
      industry()
      power({ fuel: 'fossil', name: 'Fossil fuel' })
      soya()
      break
    case 'SAU':
      petroleum()
      water()
      wheat()
      power({ fuel: 'gas', name: 'Gas' })
      break
    case 'IND':
    case 'PAK':
      water()
      youngWomen()
      power({ fuel: iso === 'IND' ? 'coal' : 'hydro', name: iso === 'IND' ? 'Coal' : 'Hydro' })
      card({
        name: 'Farming and diets',
        lead: field({ id: 'rice', term: 'kcal', name: 'Rice energy supply' }),
        facts: [
          field({ id: 'wheat', term: 'kcal', name: 'Wheat energy supply' }),
          metric({ id: 'food_insecurity' }) ?? metric({ id: 'undernourishment' }),
          metric({ id: 'stunting' }),
        ],
      })
      break
    case 'CHN':
      industry()
      demographics()
      soya()
      power({ fuel: 'coal', name: 'Coal' })
      break
    case 'USA':
      petroleum()
      fiscal()
      industry()
      power({ fuel: 'gas', name: 'Gas' })
      break
    case 'BRA':
    case 'NOR':
      power({ fuel: 'hydro', name: 'Hydro' })
      petroleum()
      wheat()
      fiscal()
      break
  }
  return cards
}
