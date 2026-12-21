import { regionalSources as sources, areaOrigin } from '../../data/atlas/society/regional.ts'
import { figure } from '../../model/society/figures.ts'
import {
  areaAt,
  areaText,
  availableAges,
  regionalMeasures,
  usBalance,
  type LocalReading,
  type RegionalSheet,
  type RegionSelection,
} from '../../model/society/regions.ts'
import { Series } from './Series.tsx'
import { updateQuery } from './useData.ts'

type Props = {
  data: RegionalSheet
  selected: LocalReading
  settings: RegionSelection
  id: string
}

const shareText = (value?: number) => areaText({ value, unit: 'share', short: true })
const n = (value?: number, signed = false) => figure({ value, signed })

function Composition({ data, selected, settings }: Props) {
  const { year, prior, measure } = settings
  const { area } = selected
  const cells = area.values[data.years.indexOf(year)]
  const reference = prior ? area.values[data.years.indexOf(prior)] : null
  const counts = data.kind === 'count'
  return (
    <>
      <table className="area-composition">
        <thead>
          <tr>
            <th>Age</th>
            {counts && <th>People</th>}
            {prior != null && <th>{prior}</th>}
            <th>{year}</th>
          </tr>
        </thead>
        <tbody>
          {availableAges(data).map((metric) => {
            const current = areaAt({ data, values: cells, measure: metric })
            const before = areaAt({ data, values: reference, measure: metric })
            return (
              <tr key={metric} className={metric === measure ? 'selected' : ''}>
                <th scope="row">
                  <button
                    type="button"
                    onClick={() => updateQuery({ regional: metric })}
                    aria-pressed={metric === measure}
                  >
                    {regionalMeasures[metric]}
                  </button>
                </th>
                {counts && (
                  <td>
                    <a href="#regional-method">{n(current?.count)}</a>
                  </td>
                )}
                {prior != null && <td>{shareText(before?.percent)}</td>}
                <td>{shareText(current?.percent)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <p className="soc-caption">
        Groups overlap · {counts ? 'Share of residents with recorded age' : 'Weighted share within this area'}.
      </p>
    </>
  )
}

function Breakdown({ settings, selected, id }: Props) {
  const { year, prior } = settings
  const { area } = selected
  if (!area.balance) return null
  if (id === 'FRA') {
    return (
      <>
        <h3>Population change</h3>
        <p className="soc-caption">
          <a href={sources.frenchBalance}>Average annual rates · Insee ↓</a> · Select a period to map growth
        </p>
        <table>
          <thead>
            <tr>
              <th>Period</th>
              <th>Total</th>
              <th>Natural</th>
              <th>Net moves¹</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(area.balance).map(([end, row]) => (
              <tr key={end} className={Number(end) === year && row[0] === prior ? 'selected' : ''}>
                <th scope="row">
                  <button
                    type="button"
                    className="area-pick"
                    onClick={() =>
                      updateQuery({ areaYear: end, areaFrom: row[0], regional: 'all', regionalUnit: 'growth' })
                    }
                  >
                    {row[0]}–{end}
                  </button>
                </th>
                {row.slice(1).map((v, i) => (
                  <td key={i}>
                    <a href={sources.frenchBalance}>{figure({ value: v, decimals: 1, signed: true, suffix: '%' })}</a>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="soc-caption">
          ¹ Growth less births minus deaths. This residual includes statistical adjustments. Rates round separately.
        </p>
      </>
    )
  }
  const components = usBalance({ area, year, prior })
  if (!components) return null
  const { births, deaths, domestic, international, residual } = components
  const entries: [string, number][] = [
    ['Births', births],
    ['Deaths', -deaths],
    ['Net domestic migration', domestic],
    ['Net international migration', international],
    ['Residual', residual],
    ['Population change', births - deaths + domestic + international + residual],
  ]
  return (
    <>
      <h3>Population change</h3>
      <p className="soc-caption">
        <a href={sources.usChange}>
          1 Jul {prior} – 30 Jun {year} · US Census Bureau ↓
        </a>
      </p>
      <table className="area-balance">
        <tbody>
          {entries.map(([label, total]) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              <td>
                <a href={sources.usChange}>{n(total, true)}</a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}

function AgeTable({ data, selected, settings }: Props) {
  const { year, prior } = settings
  const { area, current } = selected
  const { bands } = data
  const size = bands.length
  const cells = area.values[data.years.indexOf(year)]
  const baseline = prior ? area.values[data.years.indexOf(prior)] : null
  if (!cells || !current) return null
  const display = (i: number) => shareText((100 * cells[i]) / current.recorded)
  const width = Math.max(...cells.slice(1))
  const counts = data.kind === 'count'
  return (
    <details className="soc-notes">
      <summary>Age and sex · {bands.length} age bands</summary>
      <table className="area-pyramid">
        <caption>
          {year} · Share of {area.name} by age and sex
        </caption>
        <thead>
          <tr>
            <th>Age</th>
            <th>Male</th>
            <th>Female</th>
            {counts && <th>Total</th>}
            {prior && <th>{prior}</th>}
          </tr>
        </thead>
        <tbody>
          {bands.map((start, i) => {
            const age = i === size - 1 ? start + '+' : start + '–' + (bands[i + 1] - 1)
            const other =
              baseline && selected.earlier
                ? (100 * (baseline[i + 1] + baseline[i + 1 + size])) / selected.earlier.recorded
                : undefined
            return (
              <tr key={age}>
                <th scope="row">{age}</th>
                {[i + 1, i + 1 + size].map((j) => (
                  <td key={j} className="age-bar">
                    <i style={{ width: (100 * cells[j]) / width + '%' }} />
                    <a href="#regional-method" title={counts ? n(cells[j]) : display(j)}>
                      {display(j)}
                    </a>
                  </td>
                ))}
                {counts && <td>{n(cells[i + 1] + cells[i + 1 + size])}</td>}
                {prior && <td>{shareText(other)}</td>}
              </tr>
            )
          })}
        </tbody>
      </table>
      {prior && <p className="soc-caption">{prior} column · Both sexes, share of all recorded ages.</p>}
    </details>
  )
}

function LocalTrend({ data, selected, settings, id }: Props) {
  const { year, measure, unit } = settings
  const { years } = data
  if (years.length < 3) return null
  const share = unit === 'share' || unit === 'change'
  const values = selected.area.values.map((values) => {
    const reading = areaAt({ data, values, measure })
    return share ? reading?.percent : reading?.count
  })
  const label = regionalMeasures[measure]
  return (
    <div className="area-series">
      <h3>
        {label} · {years[0]}–{years.at(-1)}
      </h3>
      <Series
        years={years}
        year={year}
        lines={[{ label, values, href: (date) => areaOrigin({ id, source: data.sources[years.indexOf(date)] }).href }]}
        title={selected.area.name + ' · ' + label}
        unit={share ? '% of recorded ages' : 'People'}
        select={(date) => updateQuery({ areaYear: date })}
        format={(value, full) =>
          areaText({ value: value ?? undefined, unit: share ? 'share' : 'people', short: !full })
        }
      />
    </div>
  )
}

export default function RegionalDetail(props: Props) {
  const { selected, settings, data, id } = props
  const { current, earlier, area } = selected
  const { year, prior } = settings
  const more = data.years.length >= 3 || id === 'FRA'
  return (
    <div className={more ? 'soc-columns regional-detail' : 'regional-detail'}>
      <div>
        <h3>
          {area.name} · {year}
        </h3>
        {!current ? (
          <p className="soc-caption">No separate observation in this release.</p>
        ) : (
          <>
            <p className="soc-caption">
              <a href="#regional-method">
                {current.total != null ? n(current.total) + ' residents' : n(current.sample) + ' people surveyed'}
              </a>
              {earlier && (
                <>
                  {' '}
                  · {prior} · {n(earlier.total ?? earlier.sample)}
                </>
              )}
              {current.total != null && current.total !== current.recorded && (
                <> · {n(current.total - current.recorded)} without recorded age</>
              )}
            </p>
            <Composition {...props} />
            <AgeTable {...props} />
          </>
        )}
      </div>
      {more && (
        <div>
          <LocalTrend {...props} />
          <Breakdown {...props} />
        </div>
      )}
    </div>
  )
}
