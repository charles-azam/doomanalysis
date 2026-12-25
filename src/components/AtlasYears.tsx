import { useEffect, useState } from 'react'
import { axisYears } from '../model/atlas-history.ts'
import { YearSlider } from './YearSlider.tsx'

/** The years of a map: one bar per year for the places that report, a slider over them, and a way to play them. */
export function AtlasYears({
  counts,
  places,
  year,
  title,
  ready,
  loading,
  failed,
  retry,
  approach,
  preview,
  select,
}: {
  counts: Map<number, number>
  places: number
  year: number
  title: string
  ready: boolean
  loading: boolean
  failed: boolean
  retry: () => void
  approach: () => void
  preview: (year?: number) => void
  select: (year: number) => void
}) {
  const [hover, setHover] = useState<number>()
  const [playing, play] = useState(false)
  const years = [...counts.keys()].sort((a, b) => a - b)
  const from = years[0],
    to = years.at(-1)!
  const next = years.find((y) => y > year)
  const running = playing && ready
  useEffect(() => {
    if (!running) return
    const timer = setTimeout(() => {
      if (next == null) {
        play(false)
        select(year)
      } else preview(next)
    }, 190)
    return () => clearTimeout(timer)
  }, [running, next, year, preview, select])
  if (years.length < 2) return null
  const shown = hover ?? year
  const x = (y: number) => ((y - from + 0.5) * 100) / (to - from + 1)
  return (
    <div className="atlas-years">
      <button
        type="button"
        className="play-years"
        aria-label={playing ? 'Pause' : 'Play ' + from + ' to ' + to}
        disabled={failed}
        onPointerEnter={approach}
        onFocus={approach}
        onClick={() => {
          if (playing) select(year)
          else {
            approach()
            if (next == null) preview(from)
          }
          play(!playing)
        }}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d={playing ? 'M4 3h3v10h-3zM9 3h3v10h-3z' : 'M4.5 2.5L13 8L4.5 13.5Z'} fill="currentColor" />
        </svg>
      </button>
      <div className="years-chart">
        <div className="years-caption">
          <span>Places with data</span>
          <span>
            {failed && loading ? (
              <button type="button" onClick={retry}>
                Earlier years did not load · Retry
              </button>
            ) : loading ? (
              <span role="status">Loading {year}…</span>
            ) : (
              <>
                <b>{shown}</b> · {counts.get(shown) ?? 0} of {places}
              </>
            )}
          </span>
        </div>
        <div className="years-bars">
          <svg viewBox={'0 0 ' + (to - from + 1) + ' ' + places} preserveAspectRatio="none" aria-hidden="true">
            {years.map((y) => (
              <rect
                key={y}
                x={y - from + 0.12}
                width={0.76}
                y={places - counts.get(y)!}
                height={counts.get(y)}
                fill={y === year ? '#036452' : y === hover ? '#5a9a89' : '#bcd4cb'}
              />
            ))}
          </svg>
          <YearSlider
            label={'Year of the map · ' + title}
            years={years}
            from={from - 0.5}
            to={to + 0.5}
            year={year}
            text={year + ' · ' + (counts.get(year) ?? 0) + ' places with data'}
            inspect={setHover}
            drag={(y) => {
              play(false)
              setHover(undefined)
              preview(y)
            }}
            select={(y) => {
              play(false)
              select(y)
            }}
            approach={approach}
          />
        </div>
        <div className="years-axis" aria-hidden="true">
          {axisYears({ from, to, selected: year }).map(({ year: y, close }) => (
            <span key={y} className={y === year ? 'current' : close ? 'close' : undefined} style={{ left: `min(${x(y)}%, 100% - 2.3ch)` }}>
              {y}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
