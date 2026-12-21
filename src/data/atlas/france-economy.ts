// Server build only. Keep the two sides of each transaction on the same BACI basis.
import { buyers } from './product-routes.ts'
import { physicalCodes } from './france.ts'
import { industries } from '../../model/industry-present.ts'
import { nationalAccounts, type Account } from '../../model/economy.ts'

export function economies(countries: string[]): Map<string, Account> {
  const output = physicalCodes.map((code) => {
    const sector = industries.find((s) => s.measures.some((m) => m.code === code))!
    const m = sector.measures.find((m) => m.code === code)!
    const index = m.places.findIndex((r) => r.id === 'FRA')
    if (index < 0) throw Error('Missing French observation: ' + code)
    return {
      slug: sector.slug,
      code,
      title: code === 'materials-water' ? 'Water withdrawals' : m.title,
      source: m.source,
      period: m.period,
      unit: m.unit,
      value: m.places[index].value,
      rank: index + 1,
    }
  })
  const books = nationalAccounts({ countries, buyers: buyers() })
  return new Map([...books].map(([id, goods]) => [id, { goods, output: id === 'FRA' ? output : [] }]))
}
export function frenchEconomy(): Account {
  return economies(['FRA']).get('FRA')!
}
