import { linesOf, type Point } from '../model/world-map.ts'

const wide = 236, high = 74
/** The history of one figure of one country as a small line, and the range of its futures where it is simulated. The dot is the year of the map. */
export function Trace({ points, until, from, to, year, log, said }: { points: readonly Point[]; until: number; from: number; to: number; year: number; /** Each step up is a multiple, as for income. */ log: boolean; said: (value: number) => string }) {
  const all = points.flatMap((point) => [point.low ?? point.value, point.high ?? point.value]), low = Math.min(...all), top = Math.max(...all)
  const scale = (value: number): number => (log ? Math.log(value) : value), span = scale(top) - scale(low) || 1
  const x = (at: number): number => Number((4 + ((wide - 8) * (at - from)) / Math.max(1, to - from)).toFixed(1)), y = (value: number): number => Number((high - 5 - ((high - 10) * (scale(value) - scale(low))) / span).toFixed(1))
  const path = (line: readonly Point[]): string => line.map((point, at) => `${at === 0 ? 'M' : 'L'}${x(point.year)} ${y(point.value)}`).join('')
  const { past, ahead } = linesOf({ points: points, until: until }), now = points.find((point) => point.year === year), start = points[0], end = points[points.length - 1]
  return (
    <span className="trace">
      <svg viewBox={`0 0 ${wide} ${high}`} role="img" aria-label={`${said(start.value)} in ${start.year}, ${said(end.value)} in ${end.year}`}>
        {ahead.length > 0 && <path className="band" d={`${ahead.map((point, at) => `${at === 0 ? 'M' : 'L'}${x(point.year)} ${y(point.high ?? point.value)}`).join('')}${[...ahead].reverse().map((point) => `L${x(point.year)} ${y(point.low ?? point.value)}`).join('')}Z`} />}
        {past.map((line) => (line.length === 1 ? <circle key={line[0].year} className="lone" cx={x(line[0].year)} cy={y(line[0].value)} r="1.6" /> : <path key={line[0].year} className="past" d={path(line)} />))}
        {ahead.length > 0 && <path className="ahead" d={path(ahead)} />}
        {now !== undefined && <circle className="now" cx={x(now.year)} cy={y(now.value)} r="4" />}
      </svg>
      <span className="ends"><span>{start.year} <b>{said(start.value)}</b></span><span>{end.year} <b>{said(end.value)}</b></span></span>
    </span>
  )
}
