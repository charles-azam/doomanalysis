import TableScroll from './TableScroll.tsx'
import { useRanking } from '../useRanking.tsx'
import { figure, share } from '../../model/society/figures.ts'
import {
  birthSettings,
  danishGroups,
  descended,
  fertilityText,
  nordicSources as links,
  type BirthBook,
} from '../../model/society/nordic.ts'
import { Series, Waiting } from './Series.tsx'
import { useData, useQuery, updateQuery } from './useData.ts'

const groups: Record<string, string> = {
  ...danishGroups,
  all: 'All women',
  unknown: 'Unknown',
  NOR: 'Norway',
  POL: 'Poland',
  ROU: 'Romania',
  SWE: 'Sweden',
  DEU: 'Germany',
  AFG: 'Afghanistan',
  IND: 'India',
  IRQ: 'Iraq',
  SYR: 'Syria',
  UKR: 'Ukraine',
  LBN: 'Lebanon',
  PAK: 'Pakistan',
  TUR: 'Turkey',
}
const label = (key: string) =>
  key in danishGroups || key === 'unknown'
    ? groups[key]
    : (descended.has(key) ? 'Descendants · ' : 'Immigrants · ') + groups[key]
const count = (value?: number | null) => figure({ value })
const pct = (value?: number | null) => figure({ value, decimals: 1, suffix: '%' })
const chooseAge = (dkAgeGroup: string) => updateQuery({ dkAgeGroup })
type View = ReturnType<typeof birthSettings> & { book: BirthBook }

function RateTable({ view }: { view: View }) {
  const { active, activeParam, year, groups: values, keys, index, href, rates, format, book } = view
  const rank = useRanking('default')
  const rows = rank.sort(
    keys.map((key) => {
      const value = values[key][index]
      return {
        key,
        name: label(key),
        value,
        share: rates ? undefined : share({ count: value, total: values.all[index] }),
      }
    }),
    { name: (r) => r.name, value: (r) => r.value, share: (r) => r.share },
  )
  const pick = (key: string) => updateQuery({ [activeParam]: key, ...(book.reports[key] ? { dkAgeGroup: key } : {}) })
  return (
    <div>
      <TableScroll label="origins in annual birth statistics" className="scroll nordic-list">
        <table>
          <thead>
            <tr>
              <th>{rank.heading('name', 'Mother’s origin', true)}</th>
              <th>{rank.heading('value', rates ? 'Per woman' : 'Births')}</th>
              {!rates && <th>{rank.heading('share', 'Share')}</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key} className={r.key === active ? 'selected' : ''}>
                <th scope="row">
                  <button type="button" className="migration-back" onClick={() => pick(r.key)}>
                    {r.name}
                  </button>
                </th>
                <td>
                  {r.value == null ? (
                    '—'
                  ) : (
                    <a title={rates ? r.value + ' per 1,000 women' : count(r.value)} href={href}>
                      {format(r.value, true)}
                    </a>
                  )}
                </td>
                {!rates && (
                  <td>
                    <a href={href}>{pct(r.share)}</a>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </TableScroll>
      <p className="soc-caption">
        <a href={href}>{rates ? 'FERT1' : 'FODIE'}</a> · {year} ·{' '}
        {rates
          ? 'Statistics Denmark reports births per 1,000 women. Divide by 1,000 for the figures above. A dash means no estimate.'
          : 'Shares of all live births. Country rows follow the selected groups in Statistics Denmark’s 2025 report.'}
      </p>
    </div>
  )
}

function AgeTable({ view }: { view: View }) {
  const { book, report } = view
  const rank = useRanking('default')
  const order = rank.sort(
    Object.entries(book.reports).map(([key, v]) => ({ key, name: label(key), v })),
    {
      name: (r) => r.name,
      births: (r) => r.v.births,
      rate: (r) => r.v.rate,
    },
  )
  return (
    <div>
      <TableScroll label="origins in the fertility report" className="scroll nordic-list">
        <table>
          <thead>
            <tr>
              <th>{rank.heading('name', 'Mother’s origin', true)}</th>
              <th>{rank.heading('births', 'Births')}</th>
              <th>{rank.heading('rate', 'Per woman')}</th>
            </tr>
          </thead>
          <tbody>
            {order.map(({ key, name, v }) => (
              <tr key={key} className={key === report ? 'selected' : ''}>
                <th scope="row">
                  <button type="button" className="migration-back" onClick={() => chooseAge(key)}>
                    {name}
                  </button>
                </th>
                <td>
                  <a href={links.age}>{count(v.births)}</a>
                </td>
                <td>
                  <a href={links.age} title={count(v.rate) + ' per 1,000 women'}>
                    {fertilityText(v.rate)}
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableScroll>
      <p className="soc-caption">
        <a href={links.age}>Statistics Denmark · Table 1.8</a> · Selected origins and overlapping totals. The Lebanon
        row includes some stateless Palestinians.
      </p>
    </div>
  )
}

function AgeCurve({ view }: { view: View }) {
  const { report, book } = view
  const query = useQuery()
  const ages = [15, 20, 25, 30, 35, 40, 45]
  const age = ages.find((n) => query.get('dkBirthAge') === String(n)) ?? 30
  const baseline = report === 'danish' ? 'all' : 'danish'
  const lines = [report, baseline].map((key) => ({
    label: label(key),
    values: book.reports[key].ages,
    href: links.age,
  }))
  const ageLabel = (n: number) => n + '–' + (n + 4)
  return (
    <div>
      <div className="soc-row">
        <h3>Birth rates by age · 2025</h3>
        <select
          aria-label="Danish birth rates by mother’s origin"
          value={report}
          onChange={(e) => chooseAge(e.target.value)}
        >
          {Object.keys(book.reports).map((key) => (
            <option key={key} value={key}>
              {label(key)}
            </option>
          ))}
        </select>
      </div>
      <p className="soc-caption">
        Live births per 1,000 women of each age. The table keeps the published total fertility rate.
      </p>
      <Series
        years={ages}
        year={age}
        lines={lines}
        select={(dkBirthAge) => updateQuery({ dkBirthAge })}
        unit=""
        title="Births by age of mother"
        axisLabel="age group"
        dateLabel={ageLabel}
        tickLabel={ageLabel}
        ticks={[15, 25, 35, 45]}
        zero
        format={(value) => figure({ value, decimals: 1 })}
      />
    </div>
  )
}

function FamilyPanel({ book }: { book: BirthBook }) {
  const query = useQuery()
  const view: View = { ...birthSettings({ book, query }), book }
  const { rates, years, year, active, baseline, groups: rows, keys, activeParam, yearParam, href, format } = view
  const lines = [active, baseline].map((key) => ({ label: label(key), values: rows[key], href }))
  return (
    <div className="nordic-content nordic-births">
      <div className="migration-tools">
        <select
          aria-label="Danish family measure"
          value={rates ? 'rate' : 'births'}
          onChange={(e) => updateQuery({ dkFamily: e.target.value })}
        >
          <option value="rate">Total fertility rate</option>
          <option value="births">Live births</option>
        </select>
        <select
          aria-label="Danish birth statistics year"
          value={year}
          onChange={(e) => updateQuery({ [yearParam]: e.target.value })}
        >
          {years.toReversed().map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
        <select
          aria-label="Danish mother’s origin over time"
          value={active}
          onChange={(e) => updateQuery({ [activeParam]: e.target.value })}
        >
          {keys.map((key) => (
            <option key={key} value={key}>
              {label(key)}
            </option>
          ))}
        </select>
      </div>
      <div className="soc-columns">
        <div>
          <h3>{rates ? 'Births per woman · Period rates' : 'Live births · Mothers in Denmark'}</h3>
          <p className="soc-caption">
            {rates
              ? 'Children per woman if one year’s age-specific rates held from 15 to 49. Actual family sizes can differ.'
              : 'The total depends on the number of women in each age group as well as their birth rates.'}
          </p>
          <Series
            {...{ year, years, lines, format }}
            title={rates ? 'Danish period fertility' : 'Live births to residents of Denmark'}
            unit=""
            zero
            select={(n) => updateQuery({ [yearParam]: n })}
            ticks={rates ? [1986, 1995, 2005, 2015, 2025] : [2007, 2011, 2015, 2020, 2025]}
          />
        </div>
        <RateTable key={String(rates)} view={view} />
      </div>
      <div className="soc-columns">
        <AgeCurve view={view} />
        <AgeTable view={view} />
      </div>
    </div>
  )
}
export default function DanishBirths() {
  const result = useData<BirthBook>('nordic-births')
  if (!result.data) return <Waiting {...result} label="Danish birth statistics" />
  return <FamilyPanel book={result.data} />
}
