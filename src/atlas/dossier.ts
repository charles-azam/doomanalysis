import { chainMenu } from './chains.ts'
import { chainData } from './chains-data.ts'
import { locations, pairs, placeName, labels, link, issues } from './struggles.ts'

const chains = chainMenu.map(({ slug }) => chainData({ slug }))

export function contributions({ iso }: { iso: string }) {
  return chains.map((chain) => {
    const stages = chain.steps
      .flatMap((step) => {
        const measure = step.measure
        if (!measure || measure.basis !== 'Exports' || !(measure.total > 0)) return []
        const row = measure.rows.find((r) => r.iso === iso)
        if (!row || row.value <= 0) return []
        return [{ name: step.name, share: row.value / measure.total, value: row.value, total: measure.total, hs: step.hs, id: step.id }]
      })
      .sort((a, b) => b.share - a.share)
    const stage = stages[0]
    const url = '/chains/' + chain.slug + '/?country=' + iso + (stage ? '&stage=' + stage.id : '')
    return { title: chain.title, url, stage }
  })
}

export function countryConflicts({ iso }: { iso: string }) {
  const country = ['ISR', 'PSE'].includes(iso) ? 'GW666' : iso
  const site = locations[country]
  if (!site) return
  const year = site.rows.reduce((max, r) => Math.max(max, r[0]), 0)
  const rows = site.rows
    .filter((row) => row[0] === year)
    .sort((a, b) => b[3] - a[3])
    .map(([, id, kind, best, low, high, , issue]) => {
      const pair = pairs[id]
      return {
        a: pair.a,
        b: pair.b,
        kind: labels[kind],
        issue: issue && issues[issue],
        best,
        low,
        high,
        url: link({ country, year, pair: id }),
      }
    })
  return {
    url: link({ country, year: year || site.end }),
    scope: country === 'GW666' ? placeName(country) : '',
    start: site.start,
    end: site.end,
    year,
    rows,
  }
}
