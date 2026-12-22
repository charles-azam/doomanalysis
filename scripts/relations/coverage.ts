// Run from the repository root with node --experimental-strip-types scripts/relations/coverage.ts --write.
// Only the table after the marker is generated. Count the same values exposed by the UI.
import { readFileSync, writeFileSync } from 'node:fs'
import { archiveText } from '../../src/model/relations/files.ts'
import type { Alliances } from '../../src/model/relations/alliances.ts'
import { ballotMatches, type CoalitionBook } from '../../src/model/relations/coalitions.ts'
import { measures, deathValue, type Totals, type DeathKey, type History } from '../../src/model/relations/conflict.ts'
import { europeKeys, silc, type SilcData, allPeople } from '../../src/model/relations/europe.ts'
import { banks, type Governance } from '../../src/model/relations/governance.ts'
import { localSeats, type India } from '../../src/model/relations/india.ts'
import type { Missions } from '../../src/model/relations/missions.ts'
import { tradeTitles, tradeKeys, countryRecord, type TradeBook } from '../../src/model/relations/multilateral.ts'
import { opinionKeys, questionTitle, response, type OpinionBook } from '../../src/model/relations/opinion.ts'
import type { Goods, Treaties, Votes } from '../../src/model/relations/pairs.ts'
import type { Operations } from '../../src/model/relations/peacekeeping.ts'
import { peaceKeys, facets, documentCount, type PeaceData } from '../../src/model/relations/peacemaking.ts'
import {
  asReturn,
  eligible,
  electionYear,
  expertKeys,
  returnsKeys,
  title,
  type Elections,
  type Government,
  type Expert,
  type ExpertKey,
  type ReturnKey,
} from '../../src/model/relations/politics.ts'
import { answer, values, valueKeys, type ValuesBook } from '../../src/model/relations/values.ts'
import { type SwissBook } from '../../src/model/relations/switzerland.ts'
import {
  memberKeys,
  memberMeasures,
  memberValue,
  type Members,
  type RepresentationData,
} from '../../src/model/relations/representation.ts'

const load = <T>(name: string) => JSON.parse(archiveText(name)) as T
const history = load<Record<string, History>>('history')
const ids = Object.keys(history)
const chapter = 'https://doomanalysis.com/societies/'
const lines: string[] = []
const number = (n: number) => n.toLocaleString('en-US')
function heading({ title, unit }: { title: string; unit: string }) {
  lines.push(
    '### ' + title,
    '',
    unit,
    '',
    '| Measure | First | Last | Places | Places in last year | Records |',
    '| --- | ---: | ---: | ---: | ---: | ---: |',
  )
}
function counter({ label, link }: { label: string; link: string }) {
  const seen = new Set<string>()
  const current = new Set<string>()
  let start = Infinity,
    stop = 0,
    rows = 0
  return {
    add({ id, partner, year, n = 1 }: { id: string; partner?: string; year: number; n?: number }) {
      if (
        !Number.isInteger(year) ||
        year < 1800 ||
        year > 2026 ||
        !Object.hasOwn(history, id) ||
        (partner && !Object.hasOwn(history, partner))
      )
        throw new Error(id + ' ' + year)
      if (n <= 0) return
      if (year > stop) current.clear()
      start = Math.min(start, year)
      stop = Math.max(stop, year)
      rows += n
      for (const place of partner ? [id, partner] : [id]) {
        seen.add(place)
        if (stop === year) current.add(place)
      }
    },
    publish() {
      if (!rows) throw new Error('Empty row for ' + label)
      lines.push(
        '| [' +
          label +
          '](' +
          chapter +
          link +
          ') | ' +
          [start, stop, seen.size, current.size, number(rows)].join(' | ') +
          ' |',
      )
    },
  }
}
const metric = ({ key, label, page = 'politics' }: { key: string; label: string; page?: string }) =>
  counter({ label, link: page + '/?measure=' + key })
function elections() {
  heading({
    title: 'Election returns',
    unit: 'One complete or partial return per full renewal of the lower or sole chamber. Counts use the election year. The map uses the last such election in a five-year window even when a particular cell is missing.',
  })
  const base = load<Elections>('parline')
  const recent = ids.flatMap((id) => {
    const event = eligible({ list: base[id], year: 2026 })
    return event ? [asReturn(event)] : []
  })
  for (const key of Object.keys(returnsKeys) as ReturnKey[]) {
    const count = metric({ key, label: title(key) })
    for (const id of ids)
      for (const election of base[id] ?? [])
        if (asReturn(election).values[key] != null) count.add({ id, year: electionYear(election) })
    count.publish()
  }
  const ballots = counter({ label: 'Parties with official vote shares', link: 'politics/?country=SGP#ballot' })
  for (const id of ids) {
    for (const election of base[id] ?? []) {
      for (const party of asReturn(election).breakdown)
        if (party.vote != null) ballots.add({ id, year: electionYear(election) })
    }
  }
  ballots.publish()
  lines.push(
    '',
    '2022–26 window · ' +
      recent.length +
      ' latest renewals, ' +
      recent.filter((r) => r.values.turnout != null).length +
      ' with turnout, ' +
      recent.filter((r) => r.values.women != null).length +
      ' with women’s seat share, ' +
      recent.filter((r) => r.values.largest != null).length +
      ' with a complete party breakdown, ' +
      recent.filter((r) => r.record?.votes).length +
      ' with directly matched vote shares. The final row counts party or bloc results. Each vote denominator includes all valid votes for that ballot.',
    '',
  )
  heading({
    title: 'Party archives',
    unit: 'One election or cabinet start per date and source identifier. A change to the cabinet can occur without a new election.',
  })
  const governments = load<Record<string, Government>>('governments')
  const names = { cabinets: 'ParlGov · cabinets', parlgov: 'ParlGov · elections', vparty: 'V-Party · elections' }
  for (const key of Object.keys(names) as (keyof typeof names)[]) {
    const count = counter({
      label: names[key],
      link: 'politics/?country=CHE#' + (key === 'cabinets' ? 'cabinets' : 'earlier'),
    })
    for (const id of ids) for (const entry of governments[id][key]) count.add({ id, year: +entry.date.slice(0, 4) })
    count.publish()
  }
  const books = load<Record<string, CoalitionBook>>('coalitions')
  const rows = {
    polls: counter({ label: 'PPEG · elections', link: 'politics/?country=IND#coalitions' }),
    valid: counter({ label: 'PPEG · verified absolute vote returns', link: 'politics/?country=DEU#coalitions' }),
    matched: counter({ label: 'PPEG · elections matched by date to IPU', link: 'politics/?country=CHE#coalitions' }),
    formed: counter({ label: 'PPEG · cabinet starts', link: 'politics/?country=FRA#coalitions' }),
    ministers: counter({ label: 'PPEG · minister allocations', link: 'politics/?country=IND#coalitions' }),
    government: counter({ label: 'PPEG · government seat total', link: 'politics/?country=DNK#coalitions' }),
    support: counter({
      label: 'PPEG · cabinets with recorded outside support',
      link: 'politics/?country=SWE&cabinet=2022-10-18&caucus=SE25#coalitions',
    }),
  }
  for (const [id, book] of Object.entries(books)) {
    for (const poll of book.polls) {
      const event = { id, year: +poll.date.slice(0, 4) }
      rows.polls.add(event)
      if (poll.valid != null) rows.valid.add(event)
      if (base[id]?.some((election) => ballotMatches({ election, poll }))) rows.matched.add(event)
      for (const cabinet of poll.cabinets) {
        const start = { id, year: +cabinet.date.slice(0, 4) }
        rows.formed.add(start)
        if (cabinet.posts != null) rows.ministers.add(start)
        if (cabinet.seats != null) rows.government.add(start)
        if (cabinet.parties.some((p) => p.role === 'support')) rows.support.add(start)
      }
    }
  }
  for (const row of Object.values(rows)) row.publish()
  lines.push('')
}
function representation() {
  const records = load<RepresentationData>('representation')
  const members = load<Record<string, Members>>('members')
  for (const house of ['LC', 'UC'] as const) {
    const suffix = house === 'UC' ? '&house=upper' : ''
    heading({
      title: 'Representation · ' + (house === 'UC' ? 'upper chamber' : 'lower or sole chamber'),
      unit: 'One chamber per 1 January. December 2026 is separate. Age profiles count dated IPU records including revisions. The last row counts office reports by year, portfolio, sex and age band, including explicit vacancies and zeros.',
    })
    for (const measure of memberKeys) {
      const count = counter({ label: memberMeasures[measure], link: 'politics/?measure=' + measure + suffix })
      for (const [id, body] of Object.entries(records))
        for (const [month, record] of Object.entries(body[house] ?? {})) {
          if (month.endsWith('-01') && memberValue({ record, measure }) != null)
            count.add({ id, year: +month.slice(0, 4) })
        }
      count.publish()
    }
    const age = counter({
      label: 'Age by sex · effective profiles',
      link: 'politics/?country=GBR&measure=youngRatio' + suffix + '#composition',
    })
    const office = counter({
      label: 'Speakers and committee chairs',
      link: 'politics/?country=FRA&measure=youngRatio' + suffix + '#leadership',
    })
    for (const [id, body] of Object.entries(members)) {
      for (const p of body.profiles) if (p.code.slice(3, 5) === house) age.add({ id, year: +p.from.slice(0, 4) })
      for (const [year, chamber] of body.roles) if (chamber === house) office.add({ id, year })
    }
    age.publish()
    office.publish()
    lines.push('')
  }
}
function opinions() {
  heading({
    title: 'Reported confidence and participation',
    unit: 'One OECD estimate per place and survey wave. Both components are required for a difference. Wave labels can differ from fieldwork dates.',
  })
  const oecd = load<OpinionBook>('opinion')
  for (const key of opinionKeys) {
    const count = metric({ key, label: questionTitle(key) })
    for (const id of ids)
      for (const [year, wave] of Object.entries(oecd.places[id] ?? {}))
        if (response({ wave, key }) != null) count.add({ id, year: +year })
    count.publish()
  }
  lines.push('')
  heading({
    title: 'EVS and WVS',
    unit: 'One response distribution per country and study, dated to the end of fieldwork. Two studies can cover the same country. Great Britain and Northern Ireland appear separately in the app and are excluded from these national counts.',
  })
  const book = load<ValuesBook>('values')
  for (const key of valueKeys) {
    const count = metric({ key, label: values[key][4] })
    for (const id of ids)
      for (const sample of book.places[id] ?? [])
        if (answer({ sample, key })) count.add({ id, year: +sample.end.slice(0, 4) })
    count.publish()
  }
  lines.push('')
  heading({
    title: 'EU-SILC',
    unit: 'One national estimate per survey year, using the age table’s total for people aged 16+. Estimates by age, sex, income, dependent children and locality are additional.',
  })
  const europe = load<SilcData>('silc')
  for (const key of europeKeys) {
    const count = metric({ key, label: silc[key].title })
    for (const id of ids)
      for (const [year, sample] of Object.entries(europe.metrics[key][id] ?? {}))
        if (sample[allPeople]) count.add({ id, year: +year })
    count.publish()
  }
  lines.push('')
  heading({
    title: 'Expert assessments',
    unit: 'One V-Dem national estimate per year. The West Bank and Gaza Strip have separate charts outside this national count.',
  })
  const expert = load<Record<ExpertKey, Expert>>('expert')
  for (const key of Object.keys(expertKeys) as ExpertKey[]) {
    const count = metric({ key, label: title(key) })
    for (const id of ids)
      if (id !== 'PSE') for (const year of Object.keys(expert[key][id] ?? {})) count.add({ id, year: +year })
    count.publish()
  }
  lines.push('')
}
function conflicts() {
  heading({
    title: 'Organized violence',
    unit: 'One UCDP event-location estimate per place and year in the coverage window, including recorded zeros. The rate requires a population denominator for the same geography and year.',
  })
  const deaths = load<Totals>('deaths')
  for (const key of Object.keys(measures) as DeathKey[]) {
    const count = metric({ key, label: measures[key], page: 'conflict' })
    for (const id of ids)
      for (const [year, row] of Object.entries(deaths[id] ?? {}))
        if (deathValue({ row, key }) != null) count.add({ id, year: +year })
    count.publish()
  }
  lines.push('')
  heading({
    title: 'Actors and decisions',
    unit: 'One record per place linked to a source observation. The same conflict, external intervention or agreement can involve several places.',
  })
  const campaigns = counter({ label: 'UCDP · state conflict pairs', link: 'conflict/?country=LBN#records' })
  const aid = counter({ label: 'UCDP · external support', link: 'conflict/?country=LBN#records' })
  const agreements = counter({ label: 'UCDP · peace agreements', link: 'conflict/?country=LBN#records' })
  for (const id of ids) {
    for (const row of history[id].campaigns) campaigns.add({ id, year: row.year })
    for (const row of history[id].support) aid.add({ id, year: row.year })
    for (const row of history[id].treaties) agreements.add({ id, year: +row.date.slice(0, 4) })
  }
  for (const item of [campaigns, aid, agreements]) item.publish()
  lines.push('')
  heading({
    title: 'PA-X peace processes',
    unit: 'One document per tagged place with that provision, stage or status. A document can have several tags and several provisions. Here the last year is the last year with a positive count.',
  })
  const book = load<PeaceData>('peacemaking')
  for (const key of peaceKeys) {
    const count = metric({ key, label: facets[key][0], page: 'conflict' })
    for (const id of ids)
      for (const date of Object.keys(book.years[id] ?? {})) {
        const year = +date
        count.add({ id, year, n: documentCount({ book, id, year, key })?.value ?? 0 })
      }
    count.publish()
  }
  lines.push('')
}
function pairs() {
  heading({
    title: 'Bilateral records',
    unit: 'The unit varies by row. Places count reporters for goods, senders for missions, member delegations for recorded UN votes, contributors for peacekeeping, and both parties for undirected pairs. The last three rows count each pair only once.',
  })
  const item = ({ label, anchor = '' }: { label: string; anchor?: string }) =>
    counter({ label, link: 'relations/?country=FRA&partner=DEU' + anchor })
  const goods = load<Record<string, Goods>>('goods')
  const imts = item({ label: 'IMF · reported annual goods flows' })
  const derived = item({ label: 'IMF · counterpart annual goods flows' })
  for (const id of ids)
    for (const line of Object.values(goods[id].flows)) {
      for (let i = 1; i < line.length; i++)
        if (line[i] != null) {
          const year = line[0] + Math.floor((i - 1) / 2)
          const record = goods[id].mirror.includes(year) ? derived : imts
          record.add({ id, year })
        }
    }
  imts.publish()
  derived.publish()
  const votes = load<Votes>('votes')
  const un = item({ label: 'UN · recorded vote positions including X', anchor: '#votes' })
  for (const [year, rolls] of Object.entries(votes.years))
    for (const [i, id] of votes.members.entries())
      un.add({ id, year: +year, n: rolls.filter((v) => 'YNAX'.includes(v[i])).length })
  un.publish()
  const missions = load<Record<string, Missions>>('missions')
  const posts = item({ label: 'Diplometrics · directed mission years', anchor: '#missions' })
  for (const id of ids)
    for (const data of Object.values(missions[id].sent))
      for (const [first, last] of data) for (let year = first; year <= last; year++) posts.add({ id, year })
  posts.publish()
  const operations = load<Operations>('peacekeeping')
  const pko = item({ label: 'UN · positive contributor mission months', anchor: '#peacekeeping' })
  for (const operation of Object.values(operations))
    for (const [date, participants] of Object.entries(operation.members))
      for (const [id, months] of Object.entries(participants))
        pko.add({ id, year: +date, n: months.toString(2).replaceAll('0', '').length })
  pko.publish()
  const agreements = load<Treaties>('treaties')
  const alliances = load<Alliances>('alliances')
  const dta = item({ label: 'DTA · agreement pair years', anchor: '#treaties' })
  const defence = item({ label: 'ATOP · alliance pair years', anchor: '#security' })
  const dcad = item({ label: 'DCAD · cooperation agreements by signature', anchor: '#cooperation' })
  function pair({ count, id, year }: { count: ReturnType<typeof item>; id: string; year: number }) {
    count.add({ id: id.slice(0, 3), partner: id.slice(3), year })
  }
  for (const [id, records] of Object.entries(agreements.pairs))
    for (const [, first, last] of records) for (let year = first; year <= last; year++) pair({ count: dta, id, year })
  for (const [id, records] of Object.entries(alliances.pairs))
    for (const [first, last] of records) for (let year = first; year <= last; year++) pair({ count: defence, id, year })
  for (const [id, records] of Object.entries(alliances.cooperation))
    for (const row of records) pair({ count: dcad, id, year: +row.signed.slice(0, 4) })
  for (const count of [dta, defence, dcad]) count.publish()
  lines.push('')
}
function institutions() {
  heading({
    title: 'Multilateral institutions',
    unit: 'One date per customs territory or member, with the EU instrument shown for each of the 27 participating states. Vote allocations count dated institutional reports, including the 2021 IMF count without a share. Cook Islands votes stay in the AIIB denominator outside the atlas.',
  })
  const book = load<TradeBook>('multilateral')
  for (const key of tradeKeys) {
    const count = counter({ label: tradeTitles[key], link: 'relations/?country=FRA&partner=DZA#multilateral' })
    for (const id of ids) {
      const event = countryRecord({ book, id })[key]
      if (event) count.add({ id, year: +event.date.slice(0, 4) })
    }
    count.publish()
  }
  const governance = load<Governance>('governance')
  for (const bank of banks) {
    const count = counter({
      label: bank + ' · voting rights',
      link: 'relations/?country=FRA&partner=DZA&bank=' + bank + '#institutions',
    })
    for (const [year, allocation] of Object.entries(governance.annual[bank]))
      for (const id of ids) if (allocation.votes[id] != null) count.add({ id, year: +year })
    count.publish()
  }
  lines.push('')
}
function india() {
  const data = load<India>('india')
  const regions = Object.keys(data)
  const seats = regions.flatMap((state) => localSeats({ data, state }))
  const rows = seats.flatMap((s) => s.poll?.[7] ?? [])
  lines.push(
    '### India',
    '',
    '[2024 Lok Sabha](https://doomanalysis.com/societies/politics/?country=IND#india) · ' +
      regions.length +
      ' states and territories, ' +
      seats.length +
      ' seats, ' +
      seats.filter((s) => s.poll).length +
      ' contested. ' +
      number(rows.length) +
      ' candidate counts including ' +
      number(rows.filter(([code]) => code === 'IND').length) +
      ' independent candidates. ' +
      number(rows.reduce((n, [, votes]) => n + votes, 0)) +
      ' candidate votes.',
    '',
  )
}
function switzerland() {
  const book = load<SwissBook>('switzerland')
  const rows: [string, number, number, number][] = []
  const measure = ({ label, from }: { label: string; from: number[] }) =>
    rows.push([label, Math.min(...from), Math.max(...from), from.length])
  const year = ({ date }: { date: string }) => Number(date.slice(0, 4))
  measure({ label: 'Federal yes or no proposals', from: book.votes.map(year) })
  measure({ label: 'Both majorities required', from: book.votes.filter((v) => v.cantonRule).map(year) })
  measure({ label: 'Proposals with turnout', from: book.votes.filter((v) => v.returns.CH[2] != null).map(year) })
  measure({
    label: 'Canton proposal results',
    from: book.votes.flatMap((v) =>
      Object.keys(v.returns)
        .filter((key) => key !== 'CH')
        .map(() => year(v)),
    ),
  })
  measure({
    label: 'Yes or no recommendations used in comparisons',
    from: book.votes
      .filter((v) => v.date >= '1971')
      .flatMap((v) =>
        Array.from(v.positions)
          .filter((c) => c === '1' || c === '2')
          .map(() => year(v)),
      ),
  })
  const years = Object.keys(book.parliament).map(Number)
  measure({ label: 'National Council elections', from: years })
  measure({
    label: 'Canton election returns',
    from: years.flatMap((y) =>
      Object.keys(book.parliament[y].regions)
        .filter((code) => code !== 'CH')
        .map(() => y),
    ),
  })
  measure({
    label: 'Members of the cabinet on 1 January after each election',
    from: years.flatMap((y) =>
      Object.values(book.parliament[y].cabinet)
        .flat()
        .map(() => y + 1),
    ),
  })
  lines.push(
    '### Switzerland',
    '',
    'The seven cabinet seats are counted afresh after each National Council election.',
    '',
    '| Measure | First | Last | Records |',
    '| --- | ---: | ---: | ---: |',
  )
  for (const [label, start, end, total] of rows)
    lines.push(
      '| [' +
        label +
        '](' +
        chapter +
        'politics/?country=CHE#swiss) | ' +
        [start, end, number(total)].join(' | ') +
        ' |',
    )
  lines.push('')
}
elections()
representation()
opinions()
conflicts()
pairs()
institutions()
india()
switzerland()
const report = lines.join('\n')
const source = 'research/relations-coverage.md'
const marker = '<!-- scripts/relations/coverage.ts -->'
if (process.argv.includes('--write') || process.argv.includes('--check')) {
  const text = readFileSync(source, 'utf8')
  if (text.split(marker).length !== 2) throw new Error('Missing or ambiguous coverage marker')
  const next = text.slice(0, text.indexOf(marker) + marker.length) + '\n\n' + report
  if (process.argv.includes('--write')) writeFileSync(source, next)
  else if (next !== text) throw new Error('Update ' + source + ' via scripts/relations/coverage.ts --write')
} else process.stdout.write(report)
