import {
  actors,
  entries,
  eu,
  periods,
  references,
  somaliaAccounts,
  unityMembers,
} from '../../data/atlas/relations/lebanon-history.ts'
import {
  actorName,
  aidLabels,
  govt,
  groupYears,
  spans,
  ucdp,
  type Actors,
  type Events,
  type History,
} from './conflict.ts'
import { includesYear, type Relationship } from './lebanon.ts'

// Explicit crosswalk. Keep civil war forces apart from a politician or
// modern party with the same name. Do not equate UCDP's historical NSF
// umbrella code with the 1975 movement in the Library of Congress study.
const known: Partial<Record<number, keyof typeof actors>> = {
  3: 'usa',
  33: 'france',
  114: 'iran',
  118: 'syria',
  119: 'lebanon',
  121: 'israel',
  204: 'plo',
  207: 'fatah',
  238: 'laa',
  239: 'amal',
  242: 'loyalists',
  243: 'lf',
  366: 'hezbollah',
  879: 'psp',
}
const labels: Record<number, string> = {
  209: 'Hamas',
  234: 'Islamic State',
  237: 'LNM / NSF · UCDP 237',
  240: 'National Union Front',
  241: 'Lebanese Forces · Hobeika faction',
  505: 'Somalia · ARS/UIC',
  827: 'South Lebanon Army',
  1170: 'Jabhat al-Nusra / Fatah al-Sham',
  6815: 'HTS · UCDP 6815',
  6866: 'HTS and Saraya Ahl al-Sham',
}
function actorKey({
  id,
  label,
  names,
  dictionary,
}: {
  id: number
  label: string
  names: Record<string, string>
  dictionary: Actors
}) {
  const key = known[id] ?? 'ucdp-' + id
  if (!Object.hasOwn(names, key)) names[key] = labels[id] ?? govt(actorName({ actors: dictionary, id, name: label }))
  return key
}

export function connections({ history, events }: { history: Record<string, History>; events: Events }) {
  const names: Record<string, string> = { ...actors }
  const actorIds: Record<string, number> = {}
  const dictionary = { ...history.ISR.actors, ...history.LBN.actors }
  const tag = (id: number, label: string) => {
    const key = actorKey({ id, label, names, dictionary })
    if (actorIds[key] !== undefined && actorIds[key] !== id) throw Error('Ambiguous actor ' + key)
    actorIds[key] = id
    return key
  }
  const ties: Record<string, Relationship[]> = {}
  const cabinet: Relationship[] = unityMembers.map((from) => ({
    from,
    to: 'hariri',
    directed: true,
    kind: 'Cabinet',
    year: 2019,
    date: 'Jan 2019',
    source: eu(2022, 10),
    note: 'The party joined the national unity government formed after the 2018 election.',
  }))
  // Only Lebanon as the physical location. UCDP also records collective
  // group labels, attacks on civilians and unidentified insurgents. Those
  // remain in the full conflict record, outside the organization index.
  const incidents = Object.entries(events).flatMap(([year, book]) =>
    book.actors
      .filter(([type, , , b]) => type !== 3 && ![1195, 4456].includes(b))
      .map((row) => ({ year: Number(year), dyad: row[1], row })),
  )
  // ESD uses the government party's country for the conflict label.
  // Southern Lebanon is a subject of Israel–Hezbollah records under ISR.
  // Two 1983 rows with Israel as a provider occur in both country indexes.
  const support = [
    ...history.LBN.support.filter((r) => r.location.startsWith('Lebanon:')),
    ...history.ISR.support.filter((r) => r.location === 'Israel: Southern Lebanon'),
  ]
  const campaigns = history.LBN.campaigns.filter(
    (r) => r.year < 1989 && r.geo.includes('LBN') && r.aIds.length === 1 && r.bIds.length === 1,
  )

  for (const period of periods) {
    const active = (r: { year: number }) => includesYear(period, r.year)
    const lead: Relationship[] = [...entries, ...cabinet]
      .filter(active)
      .sort((a, b) => a.year - b.year || Number(b.kind === 'Cabinet') - Number(a.kind === 'Cabinet'))
    const records: Relationship[] = []
    for (const { row, years } of groupYears({ rows: campaigns.filter(active), key: (r) => String(r.id) })) {
      records.push({
        year: years[0],
        observed: years,
        date: spans(years),
        from: tag(row.aIds[0], row.first),
        to: tag(row.bIds[0], row.second),
        kind: 'Fighting',
        via: 'dyad',
        note: 'State conflict over control of the government.',
        source: { label: 'UCDP · pair ' + row.id, href: ucdp.dyad },
      })
    }
    const series = incidents.filter(active)
    for (const grouped of groupYears({ rows: series, key: (r) => String(r.dyad) })) {
      const {
        years,
        row: { row },
      } = grouped
      const [, dyad, a, b, first, second] = row
      const details = series
        .filter((r) => r.dyad === dyad)
        .map(({ year, row: r }) => ({ year, best: r[6], low: r[7], high: r[8] }))
      records.push({
        year: years[0],
        observed: years,
        date: spans(years),
        from: tag(a, first),
        to: tag(b, second),
        kind: 'Fighting',
        via: 'events',
        eventPair: dyad,
        note: 'Direct deaths in Lebanon',
        details,
        source: { label: 'UCDP · pair ' + dyad, href: ucdp.events },
        also: b === 1170 ? { label: '2016 name change · note 3', href: references.groupNames } : undefined,
      })
    }
    const assistance = support.filter(active)
    const signature = (r: (typeof support)[number]) => [r.fromId, r.toId, r.againstId, r.kinds].join('.')
    for (const { row, years, records: annual } of groupYears({ rows: assistance, key: signature })) {
      const ids = annual.map((r) => r.id)
      const disputed = ids.includes(8638)
      const retrospective = ids.includes(10249)
      records.push({
        year: years[0],
        observed: years,
        date: spans(years),
        directed: true,
        from: tag(row.fromId, row.from),
        to: tag(row.toId, row.to),
        against: tag(row.againstId, row.against),
        kind: 'Support',
        via: 'support',
        support: annual.map((r) => ({
          year: r.year,
          id: r.id,
          country: r.location === 'Israel: Southern Lebanon' ? 'ISR' : 'LBN',
        })),
        note: aidLabels(row.kinds),
        caution: disputed
          ? 'Disputed deployment'
          : retrospective
            ? 'UCDP uses a later name. The HTS coalition formed in January 2017.'
            : undefined,
        views: disputed ? somaliaAccounts : undefined,
        also: retrospective ? { label: 'UN inquiry · note 3', href: references.groupNames } : undefined,
        source: { label: 'UCDP · ' + (ids.length > 1 ? 'IDs ' : 'ID ') + ids.join(', '), href: ucdp.support },
      })
    }
    ties[period.id] = [...lead, ...records.sort((a, b) => a.year - b.year || a.kind.localeCompare(b.kind))]
  }
  return { ties, names, actorIds }
}
