import type { ReactNode } from 'react'
import { longitudinal, type Indicators } from '../../model/earth/national.ts'
import { quantity, type SeriesBook } from '../../model/earth/observations.ts'

type ResourceProps = {
  title: ReactNode
  header?: ReactNode
  indicators: Indicators
  measurements: readonly (readonly [string, string])[]
  choose: (code: string, date: number) => void
  edition?: SeriesBook
  anchor: string
  year: number
  source: (code: string) => string
  unit?: string
}
// Bind a quantity to the publication and the row label to its comparison map.
export function ResourceTable({
  title,
  header,
  indicators,
  measurements,
  choose,
  edition,
  anchor,
  year,
  source,
  unit,
}: ResourceProps) {
  return (
    <div className="earth-ledger">
      <div>
        <h3>{title}</h3>
        <span>{header ?? unit}</span>
      </div>
      {measurements.map(([key, label]) => {
        const metric = indicators[key]
        const number = longitudinal({ data: edition, year, key, metric })
        const row = edition?.[metric.code ?? key]?.[year]
        const bottom = metric.denominator && edition?.[metric.denominator]?.[year]
        const pct = metric.unit === '%'
        const raw = row?.[0]
        const formula =
          raw != null
            ? 'Source value · ' + raw + (bottom ? ' ÷ ' + bottom[0] + ' × ' + metric.factor : '') + ' · ' + row![1]
            : ''
        return (
          <div key={key}>
            <a href={'#' + anchor} onClick={() => choose(key, year)}>
              {label}
            </a>
            {number == null ? (
              <span>—</span>
            ) : (
              <a href={source(key)} title={formula}>
                {quantity(number, 4)}
                {!unit && (pct ? '%' : ' ' + metric.unit)}
                <small>{row?.[1]}</small>
              </a>
            )}
          </div>
        )
      })}
    </div>
  )
}
