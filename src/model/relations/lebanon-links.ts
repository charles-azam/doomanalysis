import type { LebanonBook } from './lebanon.ts'

// A state actor on either side of the documented tie only. No jump from an
// organization, nationality, religious group or UN operation to a country.
// The 18 government IDs are Org 4 in UCDP actor 26.1. Qatar is explicitly
// named as a mediator in the Secretary-General's report S/2008/654, p. 2.
export const governments: Readonly<Record<string, string>> = {
  usa: 'USA',
  france: 'FRA',
  iran: 'IRN',
  israel: 'ISR',
  syria: 'SYR',
  qatar: 'QAT',
  'ucdp-4': 'CAN',
  'ucdp-28': 'GBR',
  'ucdp-30': 'NLD',
  'ucdp-37': 'DEU',
  'ucdp-44': 'ITA',
  'ucdp-53': 'CYP',
  'ucdp-109': 'DZA',
  'ucdp-111': 'LBY',
  'ucdp-115': 'TUR',
  'ucdp-116': 'IRQ',
  'ucdp-120': 'JOR',
  'ucdp-122': 'SAU',
  'ucdp-135': 'CHN',
}

export type LebanonPartner = { actor: string; dates: Record<number, string[]> }
export type LebanonIndex = Record<string, LebanonPartner>

export function governmentIndex({ ties }: Pick<LebanonBook, 'ties'>): LebanonIndex {
  const all = Object.values(ties).flat()
  return Object.fromEntries(
    Object.entries(governments).map(([actor, id]) => {
      const dates: LebanonPartner['dates'] = {}
      for (const r of all) {
        if (r.from !== actor && r.to !== actor) continue
        for (const y of r.observed ?? [r.year]) {
          const labels = (dates[y] ??= [])
          if (!labels.includes(r.kind)) labels.push(r.kind)
        }
      }
      if (!Object.keys(dates).length) throw Error('Missing government records for ' + id)
      return [id, { actor, dates }]
    }),
  )
}

export function lebanonParticipant({ id, partner }: { id: string; partner: string }) {
  const place = id === 'LBN' ? partner : partner === 'LBN' ? id : ''
  return Object.values(governments).includes(place) ? place : ''
}

export function lebanonEntry({ record, year }: { record: LebanonPartner; year: number }) {
  const years = Object.keys(record.dates).map(Number)
  const date = years.sort((a, b) => Math.abs(a - year) - Math.abs(b - year) || a - b)[0]
  return {
    date,
    exact: date === year,
    labels: record.dates[date],
    href: '/societies/lebanon/?country=LBN&year=' + date + '&actor=' + record.actor + '#history',
  }
}
